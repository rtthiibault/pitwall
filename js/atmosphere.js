/* Éclairage et météo des maquettes. Les ombres des bâtiments restent statiques.
   Les nuages, les flaques et le faisceau des projecteurs sont calculés dans le repère du circuit. */
import * as T from 'three';
const {floor, min, max, sin, cos, exp} = Math;
const clamp = (x) => min(1, max(0, x));
const V = (a) => new T.Vector3(...a);
const unit = (v) => ({value: v});
function random(seed) {
  return () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
}
function texture(data, n, repeat = false) {
  const t = new T.DataTexture(data, n, n, T.RGBAFormat);
  t.magFilter = t.minFilter = T.LinearFilter;
  if (repeat) {
    t.wrapS = t.wrapT = T.RepeatWrapping;
    t.generateMipmaps = true;
    t.minFilter = T.LinearMipmapLinearFilter;
  }
  t.needsUpdate = true;
  return t;
}

// Bruit périodique à six fréquences. Texture partagée entre l’ombre des nuages et les reflets.
let noisePixels;
function cloudField() {
  const n = 256;
  if (!noisePixels) {
    const randomValue = random(71201),
      field = new Float32Array(n * n);
    const smooth = (x) => x * x * (3 - 2 * x);
    for (let k = 4; k <= 128; k *= 2) {
      const samples = Float32Array.from({length: k * k}, () => randomValue() - 0.5);
      const at = (x, y) => samples[(y % k) * k + (x % k)];
      const scale = 0.96 * (4 / k) ** 0.83;
      for (let j = 0; j < n; j++) {
        const y = (k * j) / n,
          Y = floor(y),
          b = smooth(y - Y);
        for (let i = 0; i < n; i++) {
          const x = (k * i) / n,
            X = floor(x),
            a = smooth(x - X);
          field[j * n + i] +=
            scale * ((1 - b) * (at(X, Y) * (1 - a) + at(X + 1, Y) * a) + b * (at(X, Y + 1) * (1 - a) + at(X + 1, Y + 1) * a));
        }
      }
    }
    noisePixels = new Uint8Array(4 * n * n);
    for (let i = 0; i < n * n; i++) {
      const p = field[i];
      noisePixels.set(
        [
          255 * clamp(0.5 + p * 0.76),
          255 * clamp(0.5 + (p - field[(i + n * 3 + 2) % (n * n)]) * 1.6),
          randomValue() * 255,
          255,
        ],
        i * 4
      );
    }
  }
  return texture(noisePixels, n, true);
}

// Une seule carte d’éclairement pour tous les mâts. Pas de boucle sur les lampes dans le fragment shader.
function lightField(lamps) {
  const n = lamps.length ? 512 : 1,
    k = n / 128,
    bytes = new Uint8Array(n * n * 4);
  for (const {head, target} of lamps) {
    const [x, , z] = target,
      dx = head[0] - x,
      dz = head[2] - z,
      norm = Math.hypot(dx, dz);
    for (let j = max(0, floor((z + 54) * k)); j < min(n, (z + 74) * k); j++) {
      for (let i = max(0, floor((x + 54) * k)); i < min(n, (x + 74) * k); i++) {
        const a = (i + 0.5) / k - 64 - x,
          b = (j + 0.5) / k - 64 - z;
        const u = (a * dz - b * dx) / norm,
          v = (a * dx + b * dz) / norm;
        const d = (u * u) / 14 + (v * v) / 6.4,
          idx = (i + j * n) * 4;
        bytes[idx] = min(255, bytes[idx] + 221 * exp(-d));
        bytes[idx + 1] = max(bytes[idx + 1], 255 * exp(-u * u * 0.62 - v * v * 0.24));
        bytes[idx + 2] = max(bytes[idx + 2], 255 * exp(-d * 0.34));
      }
    }
  }
  return texture(bytes, n);
}
const common = `
  uniform sampler2D pwNoise;
  uniform vec2 pwDrift;
  uniform float pwRain, pwWet, pwCloud, pwTime, pwFocusDepth, pwLights, pwRubber;
  uniform bool pwNight;
`;
function materialForTrack(mesh, uniforms) {
  mesh.material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    const vars = 'varying vec2 pwTread; varying vec3 pwWorld; varying float pwKind;\n';
    shader.vertexShader =
      vars +
      'attribute vec2 pwLine; attribute float pwSurface;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
      pwTread=pwLine; pwWorld=position;
      pwKind=pwSurface;`
      );
    shader.fragmentShader =
      vars +
      common +
      'uniform sampler2D pwLamps;\n' +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
      // Lors du suivi, estomper les obstacles entre la caméra et la voiture.
      // Les bâtiments restent opaques dans les vues d’ensemble et les vignettes.
      if(vViewPosition.z<pwFocusDepth-1.25){
        float radius=length(vViewPosition.xy);
        float coverage=smoothstep(1.35,2.52,radius);
        float threshold=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))));
        if(coverage<=threshold) discard;
      }
      vec2 p = pwWorld.xz;
      vec3 albedo=diffuseColor.rgb;
      float cloudNoise=texture2D(pwNoise,p*.009+pwDrift).r;
      float shade=smoothstep(.69-.48*pwCloud,.89-.48*pwCloud,cloudNoise)*smoothstep(.02,.58,pwCloud);
      vec3 pool=texture2D(pwLamps,p/128.+.5).rgb;
      bool road=pwKind>.5 && pwKind<1.5;
      bool kerb=pwKind>1.5 && pwKind<2.5;
      bool windowLight=pwKind>2.5 && pwKind<3.5;
      bool lamp=pwKind>3.5 && pwKind<4.5;
      bool monument=pwKind>4.5 && pwKind<5.5;
      bool sea=pwKind>5.5 && pwKind<6.5;
      if(pwNight){
        float spill=pool.r*clamp(1.11-pwWorld.y*.185,0.,1.);
        vec3 ambientNight=vec3(.014,.024,.062)*(1.-.75*shade);
        if(road){
          outgoingLight=vec3(.03,.052,.095)+pool.r*vec3(.124,.163,.208);
        }else if(kerb){
          outgoingLight=albedo*(.62+pool.r*.53);
        }else if(windowLight){
          outgoingLight+=albedo*(.86+.15*sin(p.x*3.1+p.y*.47));
        }else if(lamp){
          outgoingLight=vec3(1.,1.,1.);
        }else{
          outgoingLight+=ambientNight*(.22+.42*albedo.b);
          outgoingLight+=albedo*spill*vec3(.45,.61,.85);
          outgoingLight+=pool.b*vec3(.006,.011,.029);
          if(monument)outgoingLight+=albedo*vec3(.15,.16,.28);
        }
      }else{
        outgoingLight*=vec3(1.)-vec3(.59,.51,.36)*shade;
        // Lumière rasante sur le bitume et sur le relief par temps clair.
        float sunlit=(1.-pwCloud)*(1.-pwWet);
        float stripe=sin(dot(p,vec2(.089,.043)))+.29*sin(dot(p,vec2(.26,.12)));
        outgoingLight+=vec3(.98,.741,.38)*sunlit*(.018+.046*smoothstep(.3,1.24,stripe))*(.2+albedo);
        outgoingLight=mix(outgoingLight,vec3(dot(outgoingLight,vec3(.21,.72,.07)))*vec3(.76,.92,1.12),.41*pwRain+.23*pwCloud);
      }
      if(pwKind>12.5){
        vec2 weave=vec2(p.x+p.y*.63+pwWorld.y,p.y-p.x*.63-pwWorld.y)*4.;
        vec2 dist=abs(fract(weave)-.5);
        if(min(dist.x,dist.y)>.046 || fwidth(weave.x)>.68)discard;
      }
      if(road||pwKind==12.){
        vec2 cell=floor(p*(road?19.:8.));
        float grit=fract(52.982*fract(dot(cell,vec2(.06711,.005837))));
        outgoingLight*=1.+(grit-.5)*(road?.23:.49)*(1.-smoothstep(.05,.4,length(fwidth(p))));
        if(road && pwTread.x>0.){
          float across=abs(pwTread.x-.502);
          float tracks=1.-smoothstep(.012,.036,abs(across-.094));
          float rubber=(1.-smoothstep(.07,.18,across))*.16+tracks*(.08+.31*pwTread.y);
          outgoingLight*=1.-rubber*(.7+pwRubber*.6)*(1.-.52*pwWet);
        }
      }
      if(pwKind>6.5 && pwKind<11.5) outgoingLight=pwKind-6.<=pwLights?vec3(1.,.008,.005):vec3(.055,.007,.013);
      // Mouillage progressif : asphalte sombre et reflets discontinus le long de la trajectoire.
      if((road && pwWet>.002)||sea){
        vec2 uv=vec2(p.x*.029,p.y*.217);
        float ripples=texture2D(pwNoise,uv+vec2(.014,-.017)*pwTime).r;
        float patches=texture2D(pwNoise,p*.048).r;
        float glint=smoothstep(.5,.84,ripples+.18*patches);
        float damp=sea?1.:pwWet;
        float shine=sea?.39:smoothstep(.28,.91,patches+.32*pwWet);
        vec3 reflection=pwNight
          ?vec3(.58,.8,1.)*(pool.g*(.23+glint*.97)+.062*glint+.06*pool.r)
          :vec3(.49,.65,.83)*(.098+glint*.61);
        if(sea && pwNight)reflection+=vec3(.31,.14,.53)*pow(glint,3.)*.55;
        outgoingLight=outgoingLight*(1.-damp*(sea?.08:.51))+damp*shine*reflection;
      }
      if(!lamp && pwKind<6.5){
        float haze=smoothstep(208.,278.,vViewPosition.z);
        outgoingLight=mix(outgoingLight,pwNight?vec3(.028,.046,.09):vec3(.53,.66,.8),haze*(.055+.064*pwCloud));
      }
      if(pwRain>.0 && !lamp){
        float depth=smoothstep(145.,280.,vViewPosition.z);
        vec3 mist=pwNight?vec3(.067,.126,.211):vec3(.344,.454,.558);
        outgoingLight=mix(outgoingLight,mist,pwRain*(.014+.146*depth));
      }
      #include <opaque_fragment>`
      );
  };
}

// Table de présentation en graphite. L’intersection avec le plan du socle
// garde le quadrillage aligné sur la maquette quand on tourne, zoome ou suit la voiture.
function workbench({X, Z, accent, baseDepth}, uniforms) {
  const mat = new T.ShaderMaterial({
    uniforms: {
      ...uniforms,
      depth: unit(baseDepth),
      extent: unit(new T.Vector2(X, Z)),
      trim: unit(new T.Color(accent).convertLinearToSRGB()),
    },
    depthWrite: false,
    extensions: {derivatives: true},
    vertexShader: `
      uniform float depth;
      varying vec2 desk;
      void main(){
        vec2 halfView=1./vec2(projectionMatrix[0][0],projectionMatrix[1][1]);
        vec3 start=cameraPosition+(vec4(position.xy*halfView,0.,0.)*viewMatrix).xyz;
        vec3 ray=(vec4(0.,0.,-1.,0.)*viewMatrix).xyz;
        desk=start.xz-ray.xz*((depth+start.y)/ray.y);
        gl_Position=vec4(position.xy,1.,1.);
      }`,
    fragmentShader: `
      uniform vec2 extent;
      uniform vec3 trim;
      uniform bool pwNight;
      uniform float pwRain,pwCloud;
      varying vec2 desk;
      float contour(vec2 q){
        vec2 d=abs(q)-extent*.968+9.68;
        return length(max(d,0.))+min(max(d.x,d.y),0.)-9.68;
      }
      void main(){
        float dist=contour(desk);
        float key=pwNight?0.:1.-pwCloud;
        float falloff=exp(-max(0.,dist)*.026);
        vec3 graphite=pwNight?vec3(.029,.039,.063):vec3(.068,.081,.11);
        vec3 col=graphite+vec3(.063,.092,.146)*falloff;
        col+=vec3(.081,.071,.056)*key*clamp(.65-dot(desk,vec2(.004,-.003)),0.,1.);
        col+=vec3(.01,.026,.057)*pwRain*falloff;
        // Traits fins et repères de mesure aux intersections principales.
        vec2 grad=max(fwidth(desk),vec2(.01));
        vec2 grid=abs(fract(desk/6.+.5)-.5)*6./grad;
        vec2 marks=abs(fract(desk/24.+.5)-.5)*24.;
        float line=1.-smoothstep(.0,1.04,min(grid.x,grid.y));
        float crosshair=(1.-smoothstep(.0,1.25,min(marks.x/grad.x,marks.y/grad.y)))*
          (1.-smoothstep(.46,.79,max(marks.x,marks.y)));
        float fade=1.-smoothstep(1.,3.,max(grad.x,grad.y));
        col+=vec3(.51,.68,.85)*(.084*line+.206*crosshair)*fade*(.37+.63*falloff);
        float penumbra=smoothstep(-3.,8.,contour(desk-vec2(4.,-3.)*key));
        col*=mix(.33,.99,penumbra)*mix(.15,1.,smoothstep(-.4,2.4,dist));
        col+=trim*(pwNight?.20:.09)*exp(-abs(dist-1.42)*.34);
        col+=trim*.29*(1.-smoothstep(.0,.105+min(grad.x,.25),abs(dist-1.95)));
        gl_FragColor=vec4(col,1.);
      }`,
  });
  const quad = new T.Mesh(new T.PlaneGeometry(2, 2), mat);
  quad.frustumCulled = false;
  quad.renderOrder = 10;
  return quad;
}

// Bancs translucides limités au volume de la maquette. La même nappe de bruit
// entraîne leur ombre au sol. Le centre reste dégagé pour la caméra de suivi.
function clouds({X, Z}, uniforms) {
  const mat = new T.ShaderMaterial({
    uniforms: {...uniforms, extent: unit(new T.Vector2(X, Z))},
    transparent: true,
    depthWrite: false,
    vertexShader: `
      varying vec2 ground;
      void main(){
        ground=position.xz;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:
      common +
      `
      uniform vec2 extent;
      varying vec2 ground;
      void main(){
        vec2 uv=ground*.009+pwDrift;
        vec2 mainLayer=texture2D(pwNoise,uv).rg;
        vec2 detail=texture2D(pwNoise,uv*2.35-pwDrift*.42).rg;
        float density=.76*mainLayer.r+.24*detail.r;
        float edge=.695-.325*pwCloud;
        float opacity=smoothstep(edge-.055,edge+.174,density);
        vec2 border=abs(ground)/extent;
        float d=max(border.x,border.y);
        float shape=(1.-smoothstep(.76,1.,d))*(.32+.68*smoothstep(.32,.83,d));
        float light=clamp(.17+.71*mainLayer.g+.47*detail.g+.49*(.49-density),0.,1.);
        vec3 shadow=pwNight?vec3(.11,.18,.33):vec3(.24,.31,.43);
        vec3 lit=pwNight?vec3(.55,.65,.87):vec3(.98,.99,1.);
        vec3 mist=mix(shadow,lit,light)*(1.-pwRain*.25);
        float strength=smoothstep(.14,.68,pwCloud)*(1.-pwRain*.52);
        gl_FragColor=vec4(mist,opacity*shape*strength*(pwFocusDepth>0.?.24:.58));
      }`,
  });
  const layer = new T.Mesh(new T.PlaneGeometry(X * 2, Z * 2).rotateX(-Math.PI / 2), mat);
  layer.position.y = 10.4;
  layer.renderOrder = 6;
  return layer;
}

// Toutes les nappes de lumière sont rendues ensemble, avec occultation par le relief et les bâtiments.
function floodlights(lamps, uniforms) {
  const pos = [],
    uv = [],
    centers = [],
    flares = [],
    axis = new T.Vector3(0, 1, 0);
  for (const light of lamps) {
    const from = V(light.head),
      to = V(light.target),
      direction = to.clone().sub(from).normalize();
    const a = direction.clone().cross(axis).normalize(),
      b = direction.clone().cross(a).normalize();
    const point = (i, t) => {
      const r = 0.59 + t * 2.35,
        angle = (i * Math.PI) / 6;
      const p = from
        .clone()
        .lerp(to, t)
        .addScaledVector(a, r * Math.cos(angle))
        .addScaledVector(b, r * Math.sin(angle));
      pos.push(...p.toArray());
      uv.push(i / 12, t);
    };
    for (let i = 0; i < 12; i++) {
      point(i, 0);
      point(i + 1, 0);
      point(i, 1);
      point(i + 1, 0);
      point(i + 1, 1);
      point(i, 1);
    }
    for (const [x, y] of [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, -1],
      [1, 1],
      [-1, 1],
    ]) {
      centers.push(...light.head);
      flares.push(x, y);
    }
  }
  function batch(p, q, vertexShader, fragmentShader) {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
    g.setAttribute('uv', new T.Float32BufferAttribute(q, 2));
    const mat = new T.ShaderMaterial({
      uniforms,
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
      side: T.DoubleSide,
      vertexShader: 'varying vec2 coord;\n' + vertexShader,
      fragmentShader: 'varying vec2 coord;uniform float pwRain;\n' + fragmentShader,
    });
    mat.forceSinglePass = true;
    const mesh = new T.Mesh(g, mat);
    mesh.frustumCulled = false;
    return mesh;
  }
  const shafts = batch(
    pos,
    uv,
    `void main(){
    coord=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
  }`,
    `void main(){
    float f=pow(1.-coord.y,1.64)*(.096+pwRain*.086);
    gl_FragColor=vec4(.71,.85,1.,f);
  }`
  );
  const halos = batch(
    centers,
    flares,
    `void main(){
    coord=uv;
    vec4 p=modelViewMatrix*vec4(position,1.);
    p.xy+=uv*3.93;p.z+=1.36;
    gl_Position=projectionMatrix*p;
  }`,
    `void main(){
    float r=length(coord);
    float glow=.39*exp(-r*r*5.7)+.77*exp(-r*r*34.);
    float streak=exp(-abs(coord.y)*68.-abs(coord.x)*3.1);
    gl_FragColor=vec4(.67,.84,1.,(glow*(1.+pwRain*.28)+streak*.56)*(1.-smoothstep(.72,1.,r)));
  }`
  );
  return [shafts, halos];
}

// Bandes de pluie à trois profondeurs. L'inclinaison suit le vent et la caméra.
function shower(uniforms, low) {
  const rnd = random(6003),
    g = new T.BufferGeometry(),
    positions = [],
    corners = [];
  const count = low ? 174 : 760;
  for (let i = 0; i < count; i++) {
    const x = rnd(),
      y = rnd(),
      z = rnd();
    for (const [a, b] of [
      [-1, 0],
      [1, 0],
      [1, 1],
      [-1, 0],
      [1, 1],
      [-1, 1],
    ]) {
      positions.push(x, y, z);
      corners.push(a, b);
    }
  }
  g.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
  g.setAttribute('uv', new T.Float32BufferAttribute(corners, 2));
  const mat = new T.ShaderMaterial({
    uniforms,
    transparent: true,
    depthTest: false,
    depthWrite: false,
    vertexShader: `
      uniform vec2 pwSize,pwFall;
      uniform float pwRain,pwSlant;
      varying vec3 v;
      void main(){
        float z=position.z;
        vec2 p=fract(position.xy+pwFall*(.52+z*.51))*(pwSize+55.)-27.;
        p+=vec2(uv.x*(.52+z*.45),0.);
        p+=vec2(pwSlant*uv.y,uv.y)*(6.+z*(7.+pwRain*13.));
        v=vec3(uv,z);
        gl_Position=vec4(p/pwSize*2.-1.,0.,1.);
      }
    `,
    fragmentShader: `uniform float pwRain;
      varying vec3 v;
      void main(){
        float alpha=(1.-abs(v.x))*(1.-v.y*.91)*(.31+v.z*.62)*(.57+.43*pwRain);
        gl_FragColor=vec4(.795,.902,1.,alpha);
      }`,
  });
  const mesh = new T.Mesh(g, mat);
  mesh.frustumCulled = false;
  mesh.renderOrder = 10;
  mesh.userData.count = count;
  return mesh;
}

// Un nuage de particules par sillage, regroupé dans une seule géométrie dynamique.
function spray(uniforms, low) {
  const per = low ? 8 : 24,
    capacity = 32 * per;
  const g = new T.BufferGeometry(),
    data = new T.BufferAttribute(new Float32Array(capacity * 3), 3).setUsage(T.DynamicDrawUsage);
  const weights = new T.BufferAttribute(new Float32Array(capacity), 1).setUsage(T.DynamicDrawUsage);
  g.setAttribute('position', data);
  g.setAttribute('weight', weights);
  const mat = new T.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    vertexShader: `attribute float weight;
      uniform float pwHeight;
      varying float w;
      void main(){
        w=weight;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        gl_PointSize=clamp(pwHeight*projectionMatrix[1][1]*(w<0.?.25:.52-.27*w),w<0.?2.4:1.,56.);
      }`,
    fragmentShader: `varying float w;uniform float pwWet;
      void main(){
        float d=length(gl_PointCoord-.5);
        if(w<0.)gl_FragColor=vec4(1.,.04,.015,1.-smoothstep(.13,.5,d));
        else gl_FragColor=vec4(.815,.898,1.,pwWet*w*.41*(1.-smoothstep(.06,.5,d)));
      }`,
  });
  const points = new T.Points(g, mat);
  points.frustumCulled = false;
  points.renderOrder = 5;
  points.userData.move = (cars, t) => {
    let i = 0;
    for (const m of cars) {
      if (!m.visible || !m.userData.running || i + per > capacity) continue;
      const c = cos(m.rotation.y),
        s = -sin(m.rotation.y),
        p = m.position,
        k = m.scale.x;
      for (let j = 0; j < per; j++) {
        const f = (j * 0.61803 + t * 1.94) % 1;
        const d = (j === 0 ? 1.19 : 1.04 + f * (2 + 3.1 * uniforms.pwWet.value)) * k;
        const w = j === 0 ? 0 : ((j % 2 ? 1 : -1) * 0.52 + sin(j * 3.671) * f * 0.774) * k;
        const h = j === 0 ? 0.424 : 0.13 + f * (1 + 0.68 * cos(j * 2.87));
        data.setXYZ(i, p.x - c * d - s * w, p.y + h * k - d * sin(m.rotation.z), p.z - s * d + c * w);
        weights.setX(i++, j === 0 ? -1 : 1 - f);
      }
    }
    g.setDrawRange(0, i);
    data.needsUpdate = weights.needsUpdate = true;
  };
  return points;
}

export function atmosphere(scene, model, {low, poster}) {
  const {night, lamps, mesh} = model;
  const u = {
    pwNight: unit(night),
    pwRain: unit(0),
    pwWet: unit(0),
    pwCloud: unit(0),
    pwTime: unit(0),
    pwFocusDepth: unit(0),
    pwRubber: unit(0),
    pwLights: unit(0),
    pwSize: unit(new T.Vector2()),
    pwDrift: unit(new T.Vector2()),
    pwFall: unit(new T.Vector2()),
    pwSlant: unit(0),
    pwHeight: unit(1),
    pwNoise: unit(cloudField()),
    pwLamps: unit(lightField(lamps)),
  };
  materialForTrack(mesh, u);
  if (night) scene.add(...floodlights(lamps, u));
  const rain = poster ? null : shower(u, low),
    trail = poster ? null : spray(u, low),
    veil = poster ? null : clouds(model, u);
  if (!poster) scene.add(workbench(model, u), rain, trail, veil);
  function update(weather, dt, angle, cars, width, height, dpr, focusDepth) {
    const {rain: amount = 0, wet = 0, cloud = 0, wind = 10, windA = 0} = weather;
    u.pwSize.value.set(width, height);
    u.pwHeight.value = height * dpr;
    u.pwFocusDepth.value = focusDepth;
    u.pwRubber.value = weather.rubber ?? 0;
    u.pwLights.value = weather.lights ?? 0;
    u.pwRain.value = amount;
    u.pwWet.value = wet;
    u.pwCloud.value = max(cloud, min(1, amount * 1.6));
    u.pwTime.value += dt;
    const v = wind * 0.00071;
    u.pwDrift.value.x -= cos(windA) * v * dt;
    u.pwDrift.value.y -= sin(windA) * v * dt;
    if (poster) return;
    veil.visible = u.pwCloud.value > 0.14;
    const slant = cos(windA + angle) * min(0.77, wind / 43);
    u.pwSlant.value = -slant;
    u.pwFall.value.x += (dt * slant * height) / width;
    u.pwFall.value.y -= dt;
    rain.visible = amount > 0.05;
    if (rain.visible) {
      const density = clamp((width * height) / 540000) * 0.74 + 0.26;
      rain.geometry.setDrawRange(0, 6 * Math.round(rain.userData.count * density * (0.118 + 0.882 * amount)));
    }
    trail.visible = wet > 0.09;
    if (trail.visible) trail.userData.move(cars, u.pwTime.value);
  }
  function illuminateCar(car) {
    if(!night){
      car.material.onBeforeCompile=shader=>{
        shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
          float sheen=pow(max(0.,dot(normal,normalize(vec3(-.32,.48,.83)))),18.);
          outgoingLight+=vec3(.21,.23,.26)*sheen;
          #include <opaque_fragment>`);
      };
      return;
    }
    // Lire la même carte que le bitume sous chaque monoplace, y compris dans les stands.
    car.material.onBeforeCompile = (shader) => {
      shader.uniforms.pwLamps = u.pwLamps;
      const vars = 'varying vec3 pwVehicle; varying vec2 pwFloor;\n';
      shader.vertexShader =
        vars +
        shader.vertexShader.replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
        pwVehicle=position;
        vec4 carPos=vec4(position,1.);
        #ifdef USE_INSTANCING
          carPos=instanceMatrix*carPos;
        #endif
        pwFloor=(modelMatrix*carPos).xz/128.+.5;`
        );
      shader.fragmentShader =
        vars +
        'uniform sampler2D pwLamps;\n' +
        shader.fragmentShader.replace(
          '#include <opaque_fragment>',
          `
        outgoingLight+=diffuseColor.rgb*(.43+.64*texture2D(pwLamps,pwFloor).r);
        if(pwVehicle.x < -1.02 && pwVehicle.y < .56 && abs(pwVehicle.z)<.13) outgoingLight=vec3(1.,.017,.008);
        #include <opaque_fragment>`
        );
    };
  }
  return {
    update,
    illuminateCar,
    dispose() {
      u.pwNoise.value.dispose();
      u.pwLamps.value.dispose();
    },
  };
}

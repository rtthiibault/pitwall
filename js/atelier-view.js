import * as T from 'three';
const {brush}=await import('./diorama.js'+new URL(import.meta.url).search);
const steel='#66788e',dark='#131b28',black='#070c14',white='#eafaff',metal='#324056';
const pi=Math.PI;
function lettering(scene,text,x,y,z,width,height,colour){
  const c=document.createElement('canvas');c.width=1024;c.height=160;
  const g=c.getContext('2d');g.textAlign='center';g.textBaseline='middle';
  g.font='italic 900 110px Archivo,Arial';g.fillStyle=colour;g.fillText(text,512,84,990);
  const texture=new T.CanvasTexture(c);texture.colorSpace=T.SRGBColorSpace;
  const panel=new T.Mesh(new T.PlaneGeometry(width,height),new T.MeshBasicMaterial({map:texture,transparent:true,depthWrite:false,toneMapped:false}));
  panel.position.set(x,y,z);scene.add(panel);
}
function room(b,colour,tunnel){
  const {box,bar}=b;
  box(0,-.074,0,50,.14,40,'#232e3c');
  box(0,2.1,-3.6,32,8,.35,black);
  for(let i=-12;i<=12;i++){
    box(i,1.97,-3.38,.98,3.98,.08,i%2?'#1a2736':'#182330');
    box(i,.002,0,.009,.006,15,metal);
    if(i%2===0){
      box(i,1.92,-3.2,.15,4,.27,metal);
      box(i,2,-3.05,.034,3.65,.018,colour);
      box(i,3.86,-2.12,.15,.15,2.1,steel);
    }
  }
  for(let i=-7;i<=7;i++)box(0,.002,i,32,.005,.009,metal);
  for(const z of [-3.11,-1.34,1.34,3.11]){
    box(0,.006,z,20,.009,.055,colour);
    box(0,.006,z+.067,20,.009,.013,white);
  }
  for(const y of [.15,3.1,3.55]){
    box(0,y,-3.01,30,.14,.12,black);
    box(0,y,-2.935,30,.035,.02,y===3.1?white:colour);
  }
  for(let i=-20;i<20;i++)bar(i*.5,3.1,-3,(i+1)*.5,3.55,-3,.039,steel);
  for(let i=-55;i<=55;i++)box(i*.1,.015,1.51,.012,.008,i%5?.068:.14,'#a1afc5');
  box(0,.008,0,6.7,.015,2.48,black);
  for(const x of [-2.97,2.97])for(const z of [-1,1])box(x,.017,z,.51,.008,.075,tunnel?colour:'#ffc343');
}
function chamber(scene,b,colour,low){
  const {box,local,ring,cyl,bar}=b,rotors=[];
  for(const side of [-1,1]){
    const x=4.64*side;
    local(x,1.27,-.86,side*.86,()=>{
      cyl(0,0,-.23,1.66,.47,dark,1,44,pi/2);
      cyl(0,0,.01,1.54,.06,black,1,44,pi/2);
      for(const [r,t,c] of [[1.63,.085,metal],[1.51,.036,white],[1.42,.022,colour],[.32,.031,steel]])ring(0,0,.14,r,t,c);
      cyl(0,0,.16,.245,.21,steel,.8,20,pi/2);
      for(let j=0;j<20;j++){
        const a=j*pi/10;
        bar(.25*Math.cos(a),.25*Math.sin(a),.2,1.45*Math.cos(a),1.45*Math.sin(a),.2,.018,steel);
      }
    });
    const spin=brush(low);
    for(let i=0;i<12;i++){
      const a=i*pi/6;
      spin.box(Math.cos(a)*.84,Math.sin(a)*.84,0,1.1,.29,.05,'#43586e',0,0,a+.16);
    }
    const rotor=spin.mesh();rotor.rotation.order='YXZ';rotor.rotation.y=-side*.86;
    rotor.position.set(x-side*.075,1.27,-.79);scene.add(rotor);rotors.push(rotor);
  }
  for(let i=-14;i<=14;i++){
    box(i*.227,1.56,-3.035,.004,2.72,.012,metal);
    if(i%3===0)box(0,1.56+i*.105,-3.04,6.56,.006,.012,steel);
  }
  for(const x of [-3.22,3.22])for(let i=0;i<12;i++)box(x,.34+i*.21,-2.86,.11,.08,.08,i%3===0?white:colour);
  return t=>rotors.forEach(m=>m.rotation.z=-t*2.35);
}
// Courbes pédagogiques, en repère châssis. Les cinq paramètres sont normalisés de 0 à 1.
function airflow(scene,values,index){
  const clock={value:0},layers=[];
  const bump=(x,w)=>Math.exp(-((x/w)**2));
  function line(j){
    const path=[];
    const [fw,rw,rh,su,co]=values;
    for(let n=0;n<=90;n++){
      const x=5.8-n*11.6/90,k=j%8;
      const side=j>=8;
      const y0=.075+k*.242;
      const front=fw*.36*bump(x-1.94,.64);
      const rear=rw*.85*bump(x+3.46,1.32);
      const canopy=1.19*bump(x+.42,1.58)+.59*bump(x+2.42,.76)+.36*bump(x-1.52,.83);
      const wake=(.11+.17*(1-su))*Math.sin(4*x+k)*bump(x+4,1.4);
      const y=k===0?.04+rh*.085+.17*rh*bump(x+3,1):y0+(front+rear+canopy)*(1-k*.098)*(side?.41:1)+wake;
      const z=side?1.06+co*.56*bump(x+.25,1.28)+.15*bump(x-1.5,.9):-.34;
      path.push(new T.Vector3(x,y,z));
    }
    return new T.TubeGeometry(new T.CatmullRomCurve3(path),96,j>=8?.007:.011,4,false);
  }
  for(let j=0;j<16;j++){
    const highlight=[[1,2,3],[3,4,5],[0,8],[9,10],[10,11,12]][index].includes(j);
    const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,
      uniforms:{clock,offset:{value:j*.113},tint:{value:new T.Color(highlight?'#ffbf45':'#76eeff')},weight:{value:highlight?1:j>=8?.37:.69}},
      vertexShader:'varying float u; void main(){u=uv.x;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:`varying float u; uniform float clock,offset,weight;uniform vec3 tint;
        void main(){float v=fract(u*4.-clock*1.36+offset);
          float pulse=smoothstep(.35,1.,v);
          gl_FragColor=vec4(tint+vec3(pulse*.46),weight*(.22+.78*pulse)*smoothstep(0.,.1,min(u,1.-u)));
          #include <colorspace_fragment>
        }`});
    const m=new T.Mesh(line(j),mat);scene.add(m);layers.push(m);
  }
  return {move:t=>clock.value=t,adjust:v=>{
    values[index]=v;
    layers.forEach((m,j)=>{m.geometry.dispose();m.geometry=line(j);});
  }};
}

function garage(scene,b,opt,low){
  const {colour,levels:L,crew}=opt;
  const {box,bar,ring,local,cyl,ball}=b;
  const heads=[];
  // Caissons, baies d'outillage et rails pneumatiques.
  for(const s of [-1,1]){
    for(let i=0;i<5;i++){
      const x=s*(.6+i*1.15);
      box(x,1.22,-2.62,1.13,2.4,.64,dark);
      box(x,1.82,-2.27,1.09,1.08,.06,metal);
      box(x,1.04,-2.09,1.14,.074,.97,steel);
      for(let j=0;j<4;j++){
        box(x,.19+j*.218,-2.21,1.07,.2,.17,j===3?colour:metal);
        box(x,.25+j*.218,-2.11,.8,.025,.02,steel);
      }
    }
    const p=s*3.13;
    box(p,2.82,-1.3,1.93,.085,.42,white);
    for(let i=0;i<4;i++){
      const x=p+i*.066;
      bar(x,3,-1.3,x+s*.16,2.38-i*.13,-1.32,.031,i%2?colour:black);
      bar(x+s*.16,2.38-i*.13,-1.32,x,1.68,-1.32,.031,i%2?colour:black);
    }
    if(L.guns){box(p,1.65,-1.32,.33,.13,.14,steel);box(p,1.54,-1.32,.08,.2,.08,black);}
    if(L.jacks){
      box(p,.06,0,.62,.07,.29,colour);bar(p,0,0,p+s*.49,.83,0,.053,steel);
      for(const z of [-.16,.16])cyl(p,.082,z,.085,.079,black,1,12,pi/2);
    }
    for(let k=0;k<2;k++){
      const x=s*(4.08+k*.74);
      box(x,.54,.59,.72,.86,.54,metal);
      for(let j=0;j<4;j++)box(x,.26+j*.19,.868,.64,.14,.06,j===3?colour:dark);
      for(const d of [-1,1])cyl(x+d*.29,.093,.78,.093,.08,black,1,10,pi/2);
      if(L.tyrerack||!k)for(let j=0;j<(L.tyrerack?4:1);j++){
        cyl(x,1.088+j*.222,.59,.341,.216,black,1,20);
        ring(x,1.16+j*.222,.59,.34,.012,L.blankets?colour:'#ffbf31',pi/2);
      }
    }
    if(L.gantry)for(let j=0;j<5;j++)ball(p+j*.118,2.68,-1.23,.046,'#41feba');
  }
  box(0,2.16,-2.15,4.42,1.39,.19,black);
  box(0,1.59,-2.04,4.42,.057,.05,colour);
  lettering(scene,F1.ref.TEAM_SHORT[opt.team]||opt.team,0,2.2,-2.04,4.19,.84,colour);
  F1.manager.GARAGE.forEach(({id},i)=>{
    const x=(i<10?-1:1)*(2.7+(i%5)*.57),y=1.48+Math.floor(i%10/5)*.57;
    box(x,y,-2.16,.53,.49,.11,black);
    for(let j=0;j<5;j++)box(x-.17+j*.085,y,-2.09,.054,.21,.03,L[id]>j?colour:metal);
  });
  // Répartir les renforts devant les caissons, sans cacher la voiture ni les roues.
  const spots=[[-3.4,.74],[3.38,.74],[-1.95,-1.34],[1.55,-1.34],[-2.69,-1.38],[2.28,-1.38],
    [-1.16,-1.38],[.78,-1.38],[-.44,-1.38],[.15,-1.38],[-4.08,1.58],[4.12,1.58]];
  spots.slice(0,crew).forEach(([x,z],i)=>{
    const yaw=Math.sign(x)*.68;
    local(x,0,z,yaw,()=>{
      for(const s of [-1,1]){
        box(s*.105,.078,.051,.172,.12,.27,black);
        cyl(s*.107,.379,0,.097,.55,dark);
        bar(.232*s,1.05,0,.298*s,.788,.08,.147,colour);
        bar(.298*s,.788,.08,.21*s,.844,.27,.12,black);
        ball(.21*s,.844,.27,.082,steel);
      }
      cyl(0,.852,0,.25,.58,colour,.82);
      cyl(0,.686,0,.239,.099,black);
      box(0,.959,.22,.21,.057,.04,white);
      if(i%3===0)box(0,.89,.34,.426,.26,.045,dark,-.5);
    });
    const h=brush(low);
    h.ball(0,0,0,.221,colour,.244,.22,1);
    h.ball(0,.025,.094,.216,black,.116,.166,1);
    h.box(0,.065,.247,.245,.023,.02,'#7ecbff');
    for(let s of [-1,1])h.cyl(s*.206,0,0,.09,.032,steel,1,12,0,0,pi/2);
    const head=h.mesh();head.position.set(x,1.327,z);scene.add(head);heads.push(head);
  });
  return t=>heads.forEach((head,i)=>{
    head.rotation.y=-Math.sign(head.position.x)*.69+Math.sin(t*1.47+i*3)*.33;
    head.rotation.x=.18+Math.sin(t*1.96+i)*.12;
  });
}
export function create(host,surface,low){
  const opt=JSON.parse(decodeURIComponent(host.dataset.atelier));
  const {aero,colour,team,livery}=opt;
  const renderer=new T.WebGLRenderer({antialias:!low,alpha:false});
  renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.14;
  renderer.shadowMap.enabled=true;renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true;
  const {scene,car}=F1.car3d.makeScene(renderer,team,{sponsor:livery});
  scene.background=new T.Color(dark);
  const light=scene.children.find(m=>m.isDirectionalLight&&m.castShadow);
  light.shadow.mapSize.setScalar(low?512:1024);
  const rim=new T.PointLight(colour,8,7);rim.position.set(0,2,-1.9);scene.add(rim);
  const camera=new T.OrthographicCamera(-1,1,1,-1,.1,80);
  const b=brush(low);
  room(b,colour,aero);
  const move=aero?chamber(scene,b,colour,low):garage(scene,b,opt,low);
  const rig=b.mesh();rig.castShadow=false;scene.add(rig);
  const flow=aero?airflow(scene,opt.values,opt.index):null;
  if(flow)flow.adjust(Number(host.closest('.atelier').querySelector('input').value)/100);
  const canvas=renderer.domElement;surface.append(canvas);
  const modes=aero?['Profil','Trois quarts','Pontons']:['Trois quarts','Profil','Pontons','Aileron'];
  let angle=0,time=0;
  function resize(){
    const w=surface.clientWidth,h=surface.clientHeight;
    if(!w||!h)return;
    const mode=modes[angle],wing=mode==='Aileron',close=mode==='Pontons'||wing;
    const three=mode==='Trois quarts';
    const width=Math.max(close?3.4:w<550?8.7:10.45,(close?1.52:3.85)*w/h);
    const x=wing?-2:close?-.48:0,y=close?.68:aero?1.04:1.12;
    camera.position.set(x+(three?4.4:0),y+(three?4.7:wing?2.45:1.45),16);
    camera.lookAt(x,y,0);
    Object.assign(camera,{left:-width/2,right:width/2,top:width*h/w/2,bottom:-width*h/w/2});
    camera.updateProjectionMatrix();renderer.setPixelRatio(Math.min(devicePixelRatio,low?1:1.7,2000/w));renderer.setSize(w,h,false);
    if(flow)scene.children.filter(m=>m.material?.isShaderMaterial&&m.geometry?.type==='TubeGeometry').forEach(m=>m.visible=!close);
  }
  return {canvas,resize,adjust:v=>flow?.adjust(v),
    next(){angle=(angle+1)%modes.length;resize();return modes[angle];},
    render(dt){time+=dt;move(time);flow?.move(time);renderer.render(scene,camera);},
    dispose(){
      car.removeFromParent();
      car.traverse(m=>{if(m.isMesh){if(m.userData.decal)m.material.map.dispose();m.material.dispose();}});
      scene.traverse(m=>{if(m.isMesh){m.geometry.dispose();m.material.map?.dispose();m.material.dispose();}});
      light.shadow.dispose();scene.environment.dispose();renderer.dispose();renderer.forceContextLoss();canvas.remove();
    }};
}

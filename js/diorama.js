/* Pitwall — miniatures 3D. Un seul maillage avec couleurs par sommet pour le décor fixe.
   Les coordonnées locales sont en unités de maquette. Y = altitude, Z = sud avant cadrage. */
import * as T from 'three';
const {sin, cos, PI, hypot, max, min, abs, atan2} = Math;
const TAU = 2 * PI, white = '#fff7de', navy = '#20314e', red = '#ff342d', gold = '#ffba28', cyan = '#53fcff';
const colorCache = new Map(), primitive = new Map();
export function brush(low=false) {
  const pos = [], colors = [], surfaces = [], indices = [], transforms = [];
  let mat = new T.Matrix4();
  const v = new T.Vector3(), quat = new T.Quaternion(), temp = new T.Matrix4();
  function color(col) {
    if (col.isColor) return col;
    if (!colorCache.has(col)) colorCache.set(col, new T.Color(col));
    return colorCache.get(col);
  }
  // Canaux du matériau commun. 0 décor, 1 bitume, 2 marquage, 3 fenêtre,
  // 4 projecteur, 5 monument, 6 eau, 7–11 feux de départ. Garder un seul appel de rendu pour le socle.
  let surface=0;
  function paint(value){surface=value;}
  function point(x,y,z,c) {
    v.set(x,y,z).applyMatrix4(mat);
    pos.push(v.x,v.y,v.z);
    colors.push(c.r,c.g,c.b);surfaces.push(surface);
  }
  function local(x,y,z,angle,fn,scale=1) {
    transforms.push(mat);
    mat = mat.clone().multiply(temp.makeRotationY(-angle).setPosition(x,y,z)).scale(v.setScalar(scale));
    fn();
    mat = transforms.pop();
  }
  function face(a,b,c,d,col,light=1) {
    const i=pos.length/3, ink=color(col).clone().multiplyScalar(light);
    point(...a,ink); point(...b,ink); point(...c,ink); indices.push(i,i+1,i+2);
    if(d) { point(...d,ink); indices.push(i,i+2,i+3); }
  }
  function stamp(key,create,x,y,z,w,h,d,col,rx=0,ry=0,rz=0) {
    if(!primitive.has(key)) primitive.set(key,create());
    const g=primitive.get(key), a=g.attributes.position.array, ink=color(col);
    const i0=pos.length/3;
    quat.setFromEuler(new T.Euler(rx,ry,rz,'YXZ'));
    temp.compose(v.set(x,y,z),quat,new T.Vector3(w,h,d)).premultiply(mat);
    for(let i=0;i<a.length;i+=3) {
      v.fromArray(a,i).applyMatrix4(temp);
      pos.push(v.x,v.y,v.z); colors.push(ink.r,ink.g,ink.b); surfaces.push(ink.channel??surface);
    }
    if(g.index) for(const j of g.index.array) indices.push(i0+j);
    else for(let j=0;j<a.length/3;j++) indices.push(i0+j);
  }
  const box=(x,y,z,w,h,d,c,...r)=>stamp('box',()=>new T.BoxGeometry(),x,y,z,w,h,d,c,...r);
  const cyl=(x,y,z,r,h,c,k=1,n=12,...rot)=>{
    if(low&&n>6)n=Math.max(6,Math.round(n*.67));
    stamp('cy'+k+'-'+n,()=>new T.CylinderGeometry(k,1,1,n),x,y,z,r,h,r,c,...rot);
  };
  const ball=(x,y,z,r,c,h=r,d=r,detail=0)=>stamp('ball'+detail,()=>new T.IcosahedronGeometry(1,detail),x,y,z,r,h,d,c);
  const ring=(x,y,z,r,t,c,rx=0,ry=0)=>stamp('ring'+t/r,()=>new T.TorusGeometry(1,t/r,5,40),x,y,z,r,r,r,c,rx,ry);
  function bar(x,y,z,X,Y,Z,t,c) {
    const dx=X-x,dy=Y-y,dz=Z-z;
    box((x+X)/2,(y+Y)/2,(z+Z)/2,hypot(dx,dy,dz),t,t,c,0,-atan2(dz,dx),atan2(dy,hypot(dx,dz)));
  }
  const tread=[];
  function mesh() {
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    g.setAttribute('color',new T.Float32BufferAttribute(colors,3)); g.setIndex(indices);
    g.setAttribute('pwSurface',new T.Uint8BufferAttribute(surfaces,1));
    if(tread.length){
      const road=new Uint8Array(pos.length/3*2);
      for(const [index,across,brake] of tread)road.set([across,brake],2*index);
      g.setAttribute('pwLine',new T.Uint8BufferAttribute(road,2,true));
    }
    g.computeVertexNormals();
    const m=new T.Mesh(g,new T.MeshLambertMaterial({vertexColors:true,flatShading:true,side:T.DoubleSide}));
    m.castShadow=m.receiveShadow=true;
    return m;
  }
  function bounds(start = 0) {
    const b = new T.Box3();
    for(let i=start;i<pos.length;i+=3) b.expandByPoint(v.fromArray(pos,i));
    return b;
  }
  return {tread,paint,box,cyl,ball,ring,bar,face,local,mesh,bounds,offset:()=>pos.length};
}

// Rotation rigide uniquement : les proportions du tracé et le sens des tours sont conservés.
function layout(id) {
  const {P,N,speed}=window.F1.racemap.makeTrack(id,{});
  let best=Infinity, points, X, Z;
  for(let i=-45;i<45;i++) {
    const a=PI*i/90, c=cos(a), s=sin(a);
    const p=P.map(([x,y])=>[x*c+y*s,x*s-y*c]);
    const xs=p.map(q=>q[0]),zs=p.map(q=>q[1]);
    const x0=min(...xs),z0=min(...zs),w=max(...xs)-x0,d=max(...zs)-z0;
    const score=(d+.12*w) + (w<d?1000:0);
    if(score>=best)continue;
    best=score;
    const k=94/w;
    X=55; Z=max(23,d*.5*k+10);
    points=p.map(([x,z])=>[(x-x0-w/2)*k,(z-z0-d/2)*k]);
  }
  const ctr=points.reduce((s,p)=>[s[0]+p[0]/N,s[1]+p[1]/N],[0,0]);
  const tangents=points.map((p,i)=>{
    const a=points[(i+N-2)%N],b=points[(i+2)%N];
    return atan2(b[1]-a[1],b[0]-a[0]);
  });
  const dir=Math.sign((ctr[1]-points[0][1])*cos(tangents[0])-(ctr[0]-points[0][0])*sin(tangents[0]))||1;
  let bridge=-100;
  if(id==='suzuka') {
    let minD=Infinity;
    for(let i=N/2;i<N;i++)for(let j=0;j<N/2-20;j++){
      const d=hypot(points[i][0]-points[j][0],points[i][1]-points[j][1]);
      if(d<minD&&i-j>100&&N-i+j>100){minD=d;bridge=i;}
    }
  }
  return {points,N,X,Z,tangents,speed,dir,bridge};
}

export function build(id,low=false) {
  const {tread,paint,box,cyl,ball,ring,bar,face,local,mesh,bounds,offset}=brush(low);
  const {points,N,X,Z,tangents,speed,dir,bridge}=layout(id);
  const [,,,zone,hue,accent]=window.F1.atlas.venues[id];
  let seed=[...id].reduce((a,c)=>Math.imul(a,31)+c.charCodeAt(0),47);
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const pick=a=>a[Math.floor(rand()*a.length)];
  const night=window.F1.racemap.isNight(id), lamps=[];
  const sand=zone==='dunes', urban=['city','bay','strip'].includes(zone);
  const forest=['woods','alpine'].includes(zone);
  const sea=['bay','river'].includes(zone);
  const grass=({dunes:'#eda669',alpine:'#8abe4a',park:'#9dc955',lake:'#65bf68',river:'#65b862',woods:'#79b445',med:'#dfb766',sakura:'#99cc61',lagoon:'#6cce98',strip:'#63518e',bay:night?'#416594':'#65c695',city:'#75b6a2'})[zone];
  const sandColor=sand?'#ffd790':zone==='med'?'#ffdeab':night?'#6881a9':'#e2cb99';
  const water=night?'#1562a6':'#12c5de';
  const neon=col=>Object.assign(new T.Color(col),{channel:3});
  const localLight=neon(accent), kerb=neon(white), beam=Object.assign(new T.Color('#f8fdff'),{channel:4});
  // Teintes des dégagements, fanions et tribunes propres au Grand Prix.
  const blue='#2775e7', green='#0dad75', orange='#ff892d';
  const bands=({
    spa:[navy,gold,red],bahrain:[red,white,red],jeddah:[green,white,green],
    albert_park:[gold,green,gold],suzuka:[white,red,white],shanghai:[red,gold,red],
    miami:['#ff619e',cyan,'#ffb866'],monaco:[red,white,red],villeneuve:[red,white,red],
    portimao:[green,red,gold],silverstone:[blue,red,white],red_bull_ring:[red,white,red],
    hungaroring:[red,white,green],monza:[green,white,red],madring:[red,gold,red],
    baku:[cyan,red,green],istanbul:[red,white,red],marina_bay:[red,white,red],
    americas:[blue,white,red],rodriguez:[green,white,red],interlagos:[green,gold,blue],
    vegas:['#ff4dad','#8044ef',cyan],losail:['#952054',white,'#952054'],
    yas_marina:[cyan,white,'#3e94ff'],zandvoort:[orange,white,blue],catalunya:[gold,red,gold],
    imola:[green,white,red],sepang:[blue,gold,red]
  })[id] || [accent,white,accent];
  const base=(x,z)=>hue*(sin(x*.073+.25)*.64+sin(z*.145-x*.025)*.52+cos(z*.1+x*.15)*.25);
  const height=(x,z)=>sea&&z>Z-8?base(x,z)*min(1,max(0,(Z-z-5)/3)):base(x,z);
  const raised=i=>abs(i-bridge)<38?3.3*(1+cos(PI*(i-bridge)/38))*.5:0;
  const mod=i=>(i%N+N)%N;
  function pt(i,o=0,y=0) {
    i=mod(i);
    const a=tangents[i],x=points[i][0]-o*sin(a),z=points[i][1]+o*cos(a);
    return [x,height(x,z)+.23+y+raised(i),z];
  }
  const lane=dir*2.85;
  function sample(u,offset=0) {
    const f=mod(u*N),i=Math.floor(f),k=f-i,a=pt(i,offset),b=pt(i+1,offset);
    return {x:a[0]+k*(b[0]-a[0]),y:a[1]+k*(b[1]-a[1]),z:a[2]+k*(b[2]-a[2]),angle:tangents[i],slope:atan2(b[1]-a[1],hypot(b[0]-a[0],b[2]-a[2])),speed:speed[i]};
  }
  // Platine biseautée, terre à facettes et liserés dans la tranche.
  const baseDepth=4.8+hue*1.5;
  const inside=(x,z,pad=0)=>hypot(max(0,abs(x)-X+10),max(0,abs(z)-Z+10))<10-pad;
  const edges=[],nx=54,nz=Math.round(Z);
  function node(i,j) {
    const z=(j/nz*2-1)*Z, x=(i/nx*2-1)*(X-10+Math.sqrt(100-max(0,abs(z)-Z+10)**2));
    return [x,height(x,z),z];
  }
  for(let j=0;j<nz;j++) for(let i=0;i<nx;i++) {
    const a=node(i,j),b=node(i,j+1),c=node(i+1,j+1),d=node(i+1,j);
    const wet=sea&&(j>=nz-3||zone==='river'&&j<3);
    const col=wet?water:grass;
    const lum=.86+rand()*.14+.1*sin(.5*j+.22*i)+.055*cos(.42*i);
    paint(wet?6:0);
    face(a,b,c,null,col,lum);face(c,d,a,null,col,lum+rand()*.05);
    if(!j)edges.push([a,d]);if(!i)edges.push([b,a]);if(i===nx-1)edges.push([d,c]);if(j===nz-1)edges.push([c,b]);
  }
  paint(0);
  for(const [a,b] of edges) {
    const section=(p,y,s=1)=>[p[0]*s,y,p[2]*s];
    let A=a,B=b;
    const c=sea&&a[2]>Z-6?water:grass;
    for(const [y,s,col] of [[-.52,1,c],[-.64,1,sand?'#aa5541':'#3b5972'],[-.74,1,'#24314a'],[-.8,1,accent],[-.95,.99,'#1c243c'],[-1,.968,'#0e1e33']]){
      const C=section(b,y*baseDepth,s),D=section(a,y*baseDepth,s);
      face(A,B,C,D,col,.9+rand()*.09); A=D;B=C;
    }
  }
  // Déplacement du point de corde et intensité du freinage le long des 900 échantillons.
  const line=tangents.map((a,i)=>{
    const bend=j=>sin(tangents[mod(j+6)]-tangents[mod(j-6)]);
    return [Math.round(128+Math.max(-46,Math.min(46,55*bend(i)-29*bend(i+22)-22*bend(i-21)))),
      Math.round(255*min(1,max(0,(speed[mod(i-5)]-speed[mod(i+5)])/55)))];
  });
  const pads=[],boards=[];
  // Bandes jointives et vibreurs alternés. Pont de Suzuka à deux niveaux.
  const ribbon=(i,l,r,y,col)=>face(pt(i,l,y),pt(i+1,l,y),pt(i+1,r,y),pt(i,r,y),col);
  for(let i=0;i<N;i++) {
    const turning=speed[i]<225;
    if(!raised(i)) {
      if(turning&&!urban)paint(12);
      ribbon(i,-2.16,2.16,-.16,turning?sandColor:urban?'#91a7bc':sand?'#ffc87a':'#76b458');
      paint(0);
      if(id==='americas'&&turning)for(const side of [-1,1]) {
        ribbon(i,1.58*side,2.1*side,-.13,white);ribbon(i,1.74*side,1.98*side,-.12,'#2755c3');
      }
    } else for(const s of [-1,1]) {
      face(pt(i,1.32*s),pt(i+1,1.32*s),pt(i+1,1.32*s,-.65),pt(i,1.32*s,-.65),navy);
      if(abs(i-bridge)===11) box(...pt(i,1.1*s,-1.45),.45,3,.45,'#8e98ab');
    }
    if(turning&&!raised(i)&&i>46&&i<N-46){
      const cross=sin(tangents[mod(i+4)]-tangents[mod(i-4)]);
      const s=cross>0?-1:1;
      for(let j=0;j<3;j++)ribbon(i,s*(1.46+j*.19),s*(1.65+j*.19),-.045,bands[j]);
    }
    ribbon(i,-1.36,1.36,-.055,night?'#0c1937':'#243045');
    paint(1);
    const first=offset()/3;
    for(let k=0;k<4;k++){
      const [apex,brake]=line[mod(i+(k===1||k===2?1:0))];
      tread.push([first+k,apex+(k<2?-76:76),brake]);
    }
    ribbon(i,-1.16,1.16,0,night?'#434e65':'#404962');
    paint(2);
    for(const s of [-1,1]){
      ribbon(i,1.08*s,1.17*s,.025,kerb);
      ribbon(i,1.17*s,1.46*s,.02,turning||i%120<26?(i%6<3?red:white):night?localLight:'#8b9aaa');
    }
    paint(0);
  }
  const pit=i=>{
    const f=i<0?min(1,(45+i)/11.88):1-i/45;
    return lane*f*f*(3-2*f);
  };
  for(let i=-45;i<45;i++){
    const a=pit(i),b=pit(i+1);
    paint(1);
    face(pt(i,a-.69,.036),pt(i+1,b-.69,.036),pt(i+1,b+.69,.036),pt(i,a+.69,.036),'#65738b');
    paint(2);
    if(i%3===0)face(pt(i,a-.05,.06),pt(i+1,b-.05,.06),pt(i+1,b+.05,.06),pt(i,a+.05,.06),white);
  }
  // Lignes blanches et jaunes de la voie des stands, grille décalée de 22 places.
  for(let i=-38;i<29;i++){
    const a=pit(i),b=pit(i+1);
    for(const s of [-1,1]){
      const l=.61*s,r=.685*s;
      face(pt(i,a+l,.061),pt(i+1,b+l,.061),pt(i+1,b+r,.061),pt(i,a+r,.061),s===dir?gold:white);
    }
  }
  for(let i=0;i<22;i++){
    const j=-4-2*i,o=(i%2?.54:-.54);
    local(...pt(j,o,.053),tangents[mod(j)],()=>{
      box(0,0,0,.07,.021,.72,white);
      for(const s of [-1,1])box(-.18,0,.34*s,.4,.022,.052,white);
      box(-.48,.002,0,.04,.021,.21,gold);
    });
  }
  for(let i=0;i<10;i++)for(let j=0;j<2;j++)ribbon(j,i*.21-1.05,i*.21-.84,.07,(i+j)%2?white:navy);
  paint(0);
  function trackside(i,off,cb,k=1) {local(...pt(i,off),tangents[mod(i)]+(off>0?PI:0),cb,k);}
  function pennant(x,y,z,c){
    cyl(x,y+.76,z,.043,1.62,white,1,6);
    face([x,y+1,z],[x,y+1.58,z],[x+.54,y+1.65,z+.13],[x+.54,y+1.07,z+.13],c);
    face([x+.54,y+1.07,z+.13],[x+.54,y+1.65,z+.13],[x+1.03,y+1.51,z],[x+1.03,y+.96,z],c,.77);
  }
  function stand(tint=accent,roof=true) {
    box(0,.35,0,9,1,3.8,navy);
    for(let j=0;j<4;j++) {
      box(0,.74+j*.38,1.3-j*.9,9,.65,.95,j%2?tint:white);
      for(let i=-8;i<=8;i++){
        const c=pick([navy,tint,gold,white,red]);
        if(i===0)continue;
        box(i*.51,1.12+j*.38,1.28-j*.9,.38,.43,.38,neon(i%3?c:bands[j%3]));
        box(i*.51,1.42+j*.38,1.28-j*.9,.23,.22,.24,[navy,white,'#e1a071'][(i+j+9)%3]);
      }
    }
    if(night)box(0,1.56,1.66,8.7,.078,.073,neon(white));
    for(const x of [-4.33,4.33])bar(x,1.56,1.7,x,2.96,-1.65,.083,white);
    box(0,1.03,1.87,9.24,.44,.2,tint);
    for(let i=0;i<3;i++)box(i*3-3,.93,2,3,.18,.13,neon(bands[i]));
    if(roof){
      for(const x of [-4,0,4]){
        box(x,1.85,-1.6,.19,4.2,.19,navy);
        bar(x,3,-1.6,x,4.02,1.47,.12,white);
        pennant(x-.45,4.04,-.36,neon(bands[1+x/4]));
      }
      box(0,4,-.23,9.7,.28,4,white,-.16);
      box(0,4.26,1.72,9.72,.47,.23,neon(tint));
      for(let i=-4;i<=4;i++)box(i,4.16,-.25,.06,.05,4,'#a4b9cf',-.16);
    }
  }
  function person(x,y,z,col) {
    box(x,y+.18,z,.19,.4,.18,navy);
    box(x,y+.44,z,.32,.32,.22,col);
    box(x,y+.67,z,.24,.23,.25,white);
    box(x,y+.68,z+.12,.23,.087,.07,navy);
  }
  const dist=(x,z)=>{let d=1e5; for(let i=0;i<N;i+=3) {
    const p=points[i];d=min(d,(p[0]-x)**2+(p[1]-z)**2);
  }return Math.sqrt(d);};
  // Vérifier aussi la branche de piste voisine, notamment dans les épingles.
  function clearance(off,w,d,startScale){
    const [x,,z]=pt(0,off),a=tangents[0];
    for(let k=startScale;k>.45;k-=.06){
      let safe=true;
      for(let j=-5;j<=5&&safe;j++)for(const r of [-1,0,1]){
        const u=k*w*j/5,v=k*d*r;
        if(dist(x+u*cos(a)-v*sin(a),z+u*sin(a)+v*cos(a))<1.46) safe=false;
      }
      if(safe)return k;
    }
    return 0;
  }
  const standSize=clearance(-dir*4.54,4.87,2.1,1);
  const garageSize=clearance(dir*5.45,6.45,1.97,.87);
  const pitCenter=pt(0,dir*2.85,1.3), pitAz=(dir>0?PI:0)-tangents[0];
  const garageColors=['#19f1cc',red,blue,orange,'#5794ef',green,white,'#f9a7ce','#626fd5',gold,'#54a5c9'];
  trackside(0,dir*5.45,()=>{
    box(0,.7,0,12,2.2,2.9,'#ddd7cc');box(0,2.3,0,12.4,1.5,3.1,navy);
    box(0,3.19,0,12.8,.29,3.55,white);box(0,2.8,1.59,12.5,.32,.2,red);
    for(let i=-5;i<=5;i++){
      const team=garageColors[i+5];
      box(i,.75,1.45,.84,1.4,.15,navy);box(i,1.52,1.5,.89,.24,.14,neon(team));
      box(i,2.26,1.59,.88,.72,.08,night?neon(gold):'#77c8ea');
      box(i,.85,1.55,.61,.037,.06,neon(white));
      box(i,.29,1.59,.68,.44,.12,team);
      box(i,1.62,1.84,.93,.079,.76,team,-.14);
      box(i,2.3,1.67,.054,.78,.08,navy);
      if(i%2===0){
        person(i-.17,.04,2.01,team);
        for(let j=0;j<3;j++)cyl(i+.25,.13+j*.16,1.94,.215,.146,j===1?'#434c58':navy,1,9);
      }
    }
    for(const s of [-1,1]){
      for(let j=0;j<3;j++)box(s*(3+j),3.49,-.47,.7,.33,1.2,'#869ba9');
      box(s*4,3.52,-.47,2.95,.06,.44,navy);
      cyl(s*5.76,4.46,0,.046,2.34,navy,1,6);
      cyl(s*5.76,5.67,0,.097,.14,neon(red),1,6);
      box(s*4,3.58,1.41,4.5,.42,.09,navy);
      box(s*4,3.59,1.47,4.45,.12,.038,neon(accent));
    }
    box(0,3.98,0,3.68,1.31,2.46,navy);
    box(0,4.06,0,3.79,.74,2.6,night?neon('#7fccff'):'#4181a2');
    for(let j=-1;j<=1;j++)box(j,4,1.32,.08,.91,.1,navy);
    box(0,4.77,0,4.25,.23,2.92,white);
    for(let i=0;i<3;i++)pennant(i*1.3-1.83,4.86,.51,neon(bands[i]));
    box(.08,1.69,1.8,12.3,.09,.13,neon(white));
    // Dalle technique sous les garages, lignes d’arrêt et bordures peintes.
    box(0,-.074,.96,12.34,.19,4.81,'#667180');
    for(let i=-5;i<6;i++)box(i+.47,.036,2.39,.054,.03,1.61,gold);
  },garageSize||.52);
  if(standSize)trackside(0,-dir*4.54,()=>stand(),standSize);
  // Portique tubulaire, panneaux de signalisation et cinq paires de feux synchronisées.
  trackside(4,0,()=>{
    for(const z of [-1.76,1.76]){
      box(0,1.05,z,.26,2.3,.24,navy);
      box(0,.38,z,.34,.82,.39,white);
    }
    for(const h of [2.26,2.89])box(0,h,0,.35,.1,3.78,white);
    for(let j=-4;j<4;j++)bar(0,2.24,j*.45,0,2.9,(j+1)*.45,.082,navy);
    for(let i=-2;i<=2;i++){
      box(0,2.31,i*.49,.48,.89,.45,'#090e1b');
      paint(i+9);
      for(const h of [2.14,2.49])cyl(0,h,i*.49,.15,.51,red,1,9,0,0,PI/2);
      paint(0);
    }
    box(0,3,0,.57,.23,3.9,neon(accent));
  });
  const taken=[];
  function block(x,z,r){taken.push([x,z,r]);}
  for(const offset of [dir*5.45,-dir*4.54]){const [x,,z]=pt(0,offset);block(x,z,5.9);}
  for(let i=-36;i<=36;i+=4){const [x,,z]=pt(i,pit(i));block(x,z,.92);}
  const free=(x,z,r)=>inside(x,z,min(8,r))&&(!sea||z+r<Z-6&&!(zone==='river'&&z-r<6-Z))&&taken.every(([u,v,k])=>hypot(x-u,z-v)>r+k)&&dist(x,z)>r+1.85;
  function spot(px,pz,r,fn,angle=-.15) {
    let best=Infinity,X0=0,Z0=0,k=1;
    for(;k>.35;k-=.12){
      for(let z=2-Z;z<Z;z+=1.35)for(let x=2-X;x<X;x+=1.35) {
        const d=(px*X-x)**2+(pz*Z-z)**2;
        if(d<best&&free(x,z,r*k)){best=d;X0=x;Z0=z;}
      }
      if(best<Infinity)break;
    }
    block(X0,Z0,r*k);
    const pos=[X0,height(X0,Z0),Z0];
    local(...pos,angle,fn,k);
    return pos;
  }
  // Architecture locale
  function highrise(w,h,d,col,light=night?gold:'#78bed5') {
    box(0,h*.5-.3,0,w,h+.6,d,col);
    for(let j=1.1;j<h-.3;j+=1.1) {
      box(0,j,0,w+.12,.52,d+.12,rand()>.34?neon(light):navy);
      if(j%2<1)box(0,j-.36,0,w+.25,.13,d+.25,white);
    }
    box(.25,h+.26,0,w*.5,.54,d*.7,col);
  }
  function yacht() {
    for(const z of [-.61,.61]){
      for(let j=-2;j<=2;j++)box(j*.47,.78,z,.063,.45,.11,white);
      for(let j=-1;j<=1;j++)cyl(j*.94,.58,z*1.13,.052,.45,white,1,5);
      box(0,.79,z*1.13,3.1,.07,.06,white);
    }
    box(.32,1.71,0,.41,.44,1.05,'#6497be');
    cyl(-.2,2.08,0,.1,.79,white,1,6);
    box(-.2,2.41,0,.69,.1,.11,white);
    box(0,.28,0,3.8,.6,1.42,white);box(.1,.77,0,2.7,.48,1.27,navy);
    box(-.23,1.17,0,2.3,.34,1.49,white);box(-.46,1.59,0,1.4,.58,1,white);
    box(-.89,2.05,0,.11,1.3,.1,navy);box(-1.22,2.48,0,.65,.4,.12,red);
    for(const s of [-1,1])bar(1.7,.51,.73*s,2.86,.51,0,.35,white);
  }
  function wheel() {
    for(const s of [-1,1]) {
      for(const t of [-1,1])bar(3*t,0,.93*s,0,6.6,.46*s,.35,red);
      ring(0,6.6,s*.48,4.82,.066,neon(white));
      ring(0,6.6,s*.48,5.3,.18,night?neon('#bdadff'):white);
    }
    for(let i=0;i<20;i++) {
      const a=i*TAU/20,x=5.32*cos(a),y=6.6+5.32*sin(a);
      bar(0,6.6,0,x,y,0,.12,white);box(x,y,0,.91,.98,1.22,neon([red,gold,cyan,'#ff57a8'][i%4]));
      box(x,y+.12,.62,.68,.44,.03,navy);
    }
    cyl(0,6.6,0,1.18,1.5,red,1,16,PI/2);cyl(0,6.6,.8,.67,.2,white,1,16,PI/2);
  }
  function mosque() {
    cyl(0,1.6,0,3.6,3.6,white,1,8);ball(0,3.8,0,2.82,neon('#1dbfc9'),2.62,2.82,1);
    cyl(0,6.8,0,.19,1.4,gold,0);
    for(const x of [-3.35,3.35])for(const z of [-2,2]){
      cyl(x,3.8,z,.41,8,white,.8);cyl(x,6.8,z,.66,.45,neon(gold));cyl(x,8.75,z,.55,2.2,navy,0);
    }
    for(let i=-2;i<=2;i++)box(i*1.1,1.5,3.31,.68,2,.15,navy);
  }
  function chalet() {
    box(0,1.7,0,6,4.2,4,white);
    for(const s of [-1,1]) {
      box(1.73*s,4.5,0,4.22,.47,5,'#c43b21',0,0,-s*.55);
      box(1.73*s,2,2,1.3,1.4,.19,navy);
      box(1.73*s,1.33,2.2,1.6,.35,.55,red);
    }
    for(let i=-1;i<=1;i++)box(0,3.01+.28*i,2,5.88,.17,.28,'#9b4625');
    for(let i=-4;i<=4;i++)box(i*.58,2.96,2.42,.09,.75,.1,'#80422c');
    box(0,2.6,2.28,5.46,.17,.78,'#ac5934');
    box(0,3.31,2.42,5.44,.13,.13,'#edbd79');
    box(0,1.1,2,.91,2.2,.2,'#95412f');box(2.2,4.56,-.8,.75,2.85,.8,'#88372a');
  }
  function lake(r=7) {
    cyl(0,.08,0,r,.28,'#a8f4eb',1,22);
    cyl(0,.27,0,r-.45,.2,water,1,22);
    for(let i=0;i<16;i++)box((rand()-.5)*r*1.28,.39,(rand()-.5)*r*1.28,1.1,.04,.17,cyan);
    local(0,.4,0,.3,yacht);
  }
  function stadium() {
    box(0,.1,0,13,.4,10,'#30ae71');
    for(let i=-4;i<=4;i++)box(i,.33,0,.08,.04,5,white);
    for(const s of [-1,1]){
      box(0,1.5,4.6*s,13,3.5,2.9,'#10949c');
      box(5.5*s,1.45,0,2.5,3.4,8,gold);
      box(0,3.64,s*4.4,14,.62,3.74,white);box(5.9*s,3.64,0,2.2,.6,6,white);
      for(const t of [-1,1]) {
        const x=s*5.8,z=t*4.5;
        box(x,3.95,z,.54,8.4,.54,white);
        bar(x,8,z,x*.41,3.8,z,.17,white);bar(x,8,z,x,3.8,0,.17,white);
      }
    }
  }
  function pinnacle() {
    for(const s of [-1,1])for(const t of [-1,1]) {
      bar(3*s,0,3*t,1*s,6,1*t,.9,neon(gold));bar(s,6,t,0,15,0,.62,neon(gold));
    }
    for(const [w,y] of [[5,4],[3.3,7],[1.7,13.2]])box(0,y,0,w,.71,w,neon(white));
    cyl(0,15.2,0,.15,3,white);
  }
  function skyline() {
    for(let i=-1;i<=1;i++) local(i*3.4,0,i===0?-1:1,0,()=>highrise(3,10+(i+1)%3*3,3.8,night?navy:white,i===0?accent:'#67d4ff'));
  }
  function monument(){
    switch(id){
      case 'catalunya':
        for(const x of [-3,-1,1,3]){
          const h=12-abs(x);
          cyl(x,h*.5,0,.96,h,'#d39045',.5,8);cyl(x,h+1.6,0,.64,3.8,white,0,8);
          ball(x,h+3.5,0,.46,gold);
        }
        box(0,2.1,0,8,4.31,4,'#eeb569');box(0,2,2,1.8,4,.2,navy);
        break;
      case 'zandvoort':
        for(let i=0;i<5;i++)cyl(0,i*2.2+1,0,2.6-i*.2,2.36,i%2?white:red,.91);
        cyl(0,11,0,2.4,.51,navy);cyl(0,12,0,1.36,2,gold);cyl(0,13.7,0,2.1,1.95,red,0);
        break;
      case 'sepang':
        for(const s of [-1,1]){
          for(let i=0;i<18;i++)cyl(s*2.81,i*.81,0,i<10?2.45:2.33-(i-10)*.22,.84,i%2?white:'#609fae',.98,8);
          cyl(s*2.81,15.92,0,.64,4,white,0);
        }
        box(0,8.15,0,5.6,1.33,1.6,navy);break;
      case 'imola':
        highrise(4,8,3,white);box(0,8.8,0,6.12,1.4,4.8,navy);box(0,9.78,0,6.5,.55,5,red);
        for(let i=0;i<5;i++)box(0,4,i*.6-1.2,4.27,8,.35,red);break;
      case 'suzuka':return wheel();
      case 'bahrain':
        cyl(0,7,0,1.9,14,'#923c3e');cyl(0,15.2,0,.2,4.6,white);
        box(1.39,16.75,0,2.77,1.6,.2,red);box(.55,16.75,0,.82,1.6,.22,white);
        for(let i=0;i<8;i++){
          const r=3+abs(i-3)*.26;
          cyl(0,1.35+i*1.67,0,r,.96,'#273454',.94,28);
          for(let j=0;j<28;j++){
            const a=(j+.5)*TAU/28;
            box((r-.024)*sin(a),1.32+i*1.67,(r-.024)*cos(a),.58,.65,.085,neon(i%2?gold:'#fc673d'),0,a);
          }
          cyl(0,1.91+i*1.67,0,r+.39,.46,white,1.09,28);
        }break;
      case 'istanbul':case 'jeddah':return mosque();
      case 'albert_park': {
        // Berges découpées, îlot et dériveurs d'Albert Park.
        const edge=(i,k,y)=>{
          const a=i*TAU/36;
          return [k*7.9*cos(a),y,k*(4.7*sin(a)+1.55*sin(a*2)+.55*cos(4*a))];
        };
        for(let i=0;i<36;i++){
          face(edge(i,1,.12),edge(i+1,1,.12),edge(i+1,.95,.32),edge(i,.95,.32),'#7bead2');
          face([0,.31,0],edge(i,.95,.32),edge(i+1,.95,.32),null,i%4?'#0eb4d4':'#14b8cf');
        }
        cyl(3,.35,1,1.43,.44,'#72b54b',.8,9);
        ball(3,1.3,1,1.02,'#1c9a64');
        for(const [x,z,c] of [[-3,1,white],[1,-1.7,'#ff4242'],[-.4,2.52,gold]]){
          box(x,.49,z,1.87,.32,.72,white);cyl(x,1.61,z,.06,2.44,navy);
          face([x,2.88,z],[x,1,z],[x+.95,1,z],null,c);
          face([x-.14,2.21,z],[x-.15,1,z],[x-.88,1,z],null,white);
        }
        break;
      }
      case 'monaco':
        box(0,.1,0,13,.63,9.7,'#eed5b3');
        box(0,.45,0,12.4,.15,9.1,'#08aeca');
        for(const x of [-4.25,0,4.35]){
          box(x+1.6,.68,-1,.49,.35,6.6,white);
          local(x,.56,-1,PI/2,yacht,1.01);
        }
        local(1,.56,3,-.08,yacht,1.25);
        local(-4,.56,3,.1,yacht,.73);
        break;
      case 'shanghai':
        for(const x of [-1,0,1])bar(x*2.7,0,0,x*.6,7,0,.6,white);
        cyl(0,10,0,.71,16,white);cyl(0,18,0,.24,7,red);
        for(const [h,r] of [[5,3],[14,2.3],[18,.94]]){
          ball(0,h,0,r,'#e84267',r,r,1);cyl(0,h,0,r,.65,navy,1,18);
        }break;
      case 'miami': return stadium();
      case 'villeneuve':
        cyl(0,1.3,0,2.9,2.66,'#52bfc3');
        for(let i=0;i<10;i++)ring(0,4.1,0,5,.105,white,0,i*PI/10);
        for(let i=-3;i<=4;i++)ring(0,4.1+i,0,Math.sqrt(25-i*i),.12,white,PI/2);
        for(let i=0;i<6;i++)ring(0,4.1,0,5,.083,white,PI/4,i*PI/3);
        break;
      case 'portimao':
        cyl(0,3,0,2.5,6.6,white,.71);cyl(0,7,0,2.39,2.9,'#b83828',0);
        for(let i=0;i<4;i++){
          const a=.48+i*PI*.5;
          bar(0,5.5,2.8,4*cos(a),5.5+4*sin(a),2.8,.29,navy);
          box(2.98*cos(a),5.5+2.98*sin(a),2.82,3,.86,.27,white,0,0,a);
        }break;
      case 'silverstone':
        highrise(14,3.5,5,white);
        for(let i=-1;i<=1;i++)box(i*4.6,4.8+i*.55,0,5.6,.62,6.9,'#bed2e9',.2,0,.28);
        box(0,3.36,2.6,14,.62,.22,red);break;
      case 'red_bull_ring':
        ring(0,5.7,0,5.63,.43,'#c7d0de',0,-.55);
        ball(0,5.31,0,3.9,'#835348',1.8,1.52,1);
        ball(2.81,5.34,0,1.75,'#603833',2.24,2,1);
        ball(4.49,4.86,0,1.6,'#582731',1.46,1.4);
        for(const s of [-1,1]){
          bar(4.6,5.4,s,5.86,6.85,s*1.55,.47,white);bar(2,5,s,4,2.79,s,.74,'#673b30');
          bar(-2.2,5,s,-4.41,3.46,s,.83,'#663529');bar(-4.4,3.46,s,-5.33,1.39,s,.64,'#663529');
        }break;
      case 'spa':chalet();local(-4,0,-2,.2,chalet,.71);break;
      case 'hungaroring':
        cyl(0,4,0,1.55,8.4,white,.65);cyl(0,9,0,1.14,2,red,2.6);
        cyl(0,10.48,0,3,1.23,white);cyl(0,11.3,0,3.35,.61,red);
        cyl(0,12,0,3,.85,white,0);cyl(0,13,0,.14,3,red);break;
      case 'monza':
        for(let i=0;i<48;i++){
          const a=i*TAU/48;
          box(6*cos(a),.89,3.85*sin(a),1.71,.31,1,'#a7a597',0,-atan2(3.85*cos(a),-6*sin(a)),.3);
        }
        cyl(0,5,0,.17,10,white);
        ['#00975b',white,red].forEach((col,i)=>box(1.04+2*i,8.5,0,2,3.6,.18,col));
        break;
      case 'madring':
        for(const s of [-1,1]){
          box(s*3.45,6,0,3.45,14,4,navy,0,0,s*.23);
          for(let i=0;i<6;i++)box(s*(4.68-i*.47),1+i*2,0,3.57,.32,4.22,cyan,0,0,s*.23);
          bar(s*3.16,0,2.1,s*3.69,12.6,2.1,.42,'#e9ad5e');
          box(s*2.03,12.6,0,3.84,.85,4.66,red,0,0,s*.23);
        }break;
      case 'baku':
        box(0,2.3,0,10,5.2,2,'#de9961');
        for(let i=-5;i<=5;i++)box(i,5,0,.72,.92,2,'#f3bf85');
        for(const x of [-4,4]){
          cyl(x,3.5,0,1.92,7.4,'#ffc980');cyl(x,6.9,0,2.19,.67,'#a95b39');
          for(let i=0;i<9;i++)box(x+1.66*cos(i*.698),7.58,1.66*sin(i*.698),.66,1,.66,'#f3bf85');
        }
        box(0,1.5,1.05,2.57,3,.2,navy);ball(0,3,1.06,1.29,navy,1.26,.15);
        break;
      case 'marina_bay':
        for(const x of [-5,0,5])local(x,0,0,0,()=>highrise(3.6,11.5,4,navy,cyan));
        ball(0,12.75,0,10,white,1.57,4,2);box(0,13.87,0,14,.4,4.38,neon('#5de1b0'));
        for(let i=-3;i<=3;i++)ball(i*1.85,14.4,0,.78,'#11b983');
        break;
      case 'americas':
        for(const s of [-1,1])for(let i=0;i<5;i++){
          const y=i*3;
          bar(-1.5,y,s,1,y+3,s,.24,white);bar(1,y,s,-1.5,y+3,s,.24,white);
        }
        box(0,14.4,0,5.29,1,4,navy);box(0,15,0,5.8,.48,4.41,white);
        for(let i=-3;i<=3;i++){
          bar(-1.93,0,i*.53,-1.93,15,i*.53,.42,red);
          bar(-1.93,15,i*.53,-.42,16.83,i*.53,.42,red);bar(-.42,16.83,i*.53,3.07,16.83,i*.53,.42,red);
        }break;
      case 'rodriguez':
        for(let i=0;i<6;i++)box(0,i+.34,0,11-1.6*i,1.08,11-1.6*i,'#ddb580');
        box(0,6.4,0,3,2,3,red);box(0,7.6,0,3.6,.42,3.6,white);box(0,3,3,2.1,.2,8,white,.84);break;
      case 'vegas':
        cyl(0,1,0,4,2,navy);
        ball(0,6.89,0,6.7,neon('#ff9f00'),6.7,6.7,3);
        for(const s of [-1,1])ball(2*s,9.3,5.67,1.02,'#231626',1.7,.77,1);
        for(let i=-8;i<=8;i++){
          const a=i*.14;
          ball(3.8*sin(a),7.6-3.8*cos(a),5.98,.49,'#231626');
        }break;
      case 'losail':
        for(let i=0;i<16;i++)for(const s of [-1,1]){
          const x=s*(2+3.4*sin(i*PI/15));
          box(x,i+.4,0,3,.95,3.4,navy);box(x,i+.94,0,3.16,.19,3.57,neon(i%2?gold:white));
        }break;
      case 'yas_marina':
        for(const s of [-1,1]){
          ball(s*5.7,2.63,0,3.8,neon('#7c3edf'),4.04,4,2);
          for(let i=0;i<12;i++)ring(s*5.7,2.61,0,4.13,.14,i%2?neon('#ff8feb'):white,0,i*.264);
        }
        box(0,4.5,0,6,1.68,3.2,cyan);box(0,5.46,0,6.5,.28,3.57,white);break;
      default:skyline();
    }
  }
  const start=offset();
  paint(5);
  if(id==='yas_marina'){
    // Hôtel à cheval sur le dernier secteur, avec assez de dégagement pour les deux ailes.
    let best=-1,at=0;
    for(let i=630;i<825;i++){
      const gap=min(...[-5.7,5.7].map(o=>{
        const [x,,z]=pt(i,o);
        return inside(x,z,3.8)&&z<Z-8?dist(x,z):0;
      }));
      if(gap>best){best=gap;at=i;}
    }
    local(...pt(at),tangents[at]+PI/2,monument);
    for(const o of [-5.7,5.7]){const [x,,z]=pt(at,o);block(x,z,4.3);}
  }else if(id==='albert_park')spot(-.35,.1,10.5,()=>local(0,0,0,0,monument,1.34),.07);
  else spot(0,-.52,(['miami','marina_bay','silverstone','monaco'].includes(id)?10:7.8),()=>local(0,0,0,0,monument,1.3),id==='vegas'?.14:-.12);
  paint(0);
  const main = bounds(start);
  if(['albert_park','jeddah','monaco','vegas','marina_bay','baku','miami'].includes(id))
    spot(-.56,-.68,6,id==='vegas'?pinnacle:id==='marina_bay'?wheel:id==='baku'?()=>{
      for(let j=-1;j<=1;j++)for(let i=0;i<14-j*2;i++)
        cyl(j*3.6+sin(i*.28),i+.4,0,1.65*(1.1-(i/17)**3),1.01,i%2?'#67c2ff':navy);
    }:skyline,.12);
  if(id==='interlagos'||id==='miami')spot(.39,.21,6,()=>lake(5.8));
  if(id==='portimao'||id==='hungaroring')spot(.67,-.4,4,chalet);
  if(id==='istanbul')spot(.49,-.7,7,()=>{
    box(0,2,0,15,.45,2,navy);
    for(const s of [-1,1]){
      box(4*s,3.66,0,.62,8,1,red);
      for(let i=-1;i<=1;i++)bar(4*s,7.5,0,4*s+i*3.3,2,0,.15,white);
    }
  });
  if(id==='shanghai')for(const i of [25,-25])trackside(i,0,()=>{
    for(const s of [-1,1])box(0,2.1,4.8*s,2.5,4.6,.63,white);
    box(0,4.5,0,3,1.44,11,navy);box(0,5.2,0,3.5,.4,11.7,red);
  });
  if(id==='silverstone')spot(-.54,-.54,6,()=>{
    box(0,.27,0,13,.4,3.3,'#778092');
    box(0,1.25,0,8,1.2,1.36,white);box(.5,1.5,0,2,.42,9,'#58a1cc');
    box(-3,2.2,0,1.77,2,.32,red);
  },.48);
  if(id==='losail')spot(.59,-.38,6,()=>{
    for(let i=-1;i<=1;i++)cyl(i*4,2,0,3.4,5,white,0,4);
  });
  if(sea)for(let i=-7;i<=7;i++){
    const x=i*6.37, z=Z-2.95+rand()-.5;
    local(x,.26,z,rand()*.65-.23,yacht,.7+rand()*.57);
    if(i%3===0) {
      box(x-2.8,.34,z-1.6,.79,.4,4.44,'#cf8853');
      for(const s of [-1,1])cyl(x-2.8,.59,z-1.6+s*1.72,.2,1.07,white);
    }
    box(x+2,.28,z+1,2.1,.06,.22,cyan);
  }
  if(sand) {
    // Mamelons de sable, petits campements et chemins d'accès.
    for(let i=0;i<42;i++){
      const x=97*rand()-48.5, z=2*(Z-5)*(rand()-.5);
      if(!free(x,z,3.8))continue;
      const y=height(x,z);
      if(i%3===0){
        for(let j=-1;j<=1;j++){
          box(x+j*2.7,y+.69,z,2.4,1.6,2.45,'#ad5245');
          cyl(x+j*2.7,y+2.18,z,2.07,1.6,white,0,4,0,PI/4);
          box(x+j*2.7,y+.78,z+1.24,1.5,1.12,.15,neon(gold));
        }
      }else{
        ball(x,y-.7,z,4.35,'#ffc177',2.45,3.63,1);
        ball(x+2.35,y-.4,z+1.8,2.8,'#fdb268',1.72,1.92);
      }
      block(x,z,4.26);
    }
  }
  if(zone==='alpine') for(let i=-4;i<=4;i++) {
    const x=i*10+rand()*2,z=-Z+4.4, h=5+rand()*9;
    if(!free(x,z,3.7))continue;
    local(x,height(x,z),z,0,()=>{
      cyl(0,h*.46,0,5.52,h,'#527d82',0,6);
      if(id==='red_bull_ring')cyl(0,h*.81,0,1.93,h*.35,white,0,6);
    });block(x,z,4.65);
  }
  // Tribunes en bord de piste, lampadaires et arbres répartis hors du ruban.
  for(let i=74;i<N-60;i+=77)for(const s of [1,-1]){
    const [x,,z]=pt(i,4.6*s);
    if(!free(x,z,2.42)||speed[i]<175)continue;
    const ang=tangents[i];
    if(![-4,4].every(n=>free(x+n*cos(ang),z+n*sin(ang),1.82))) continue;
    trackside(i,4.6*s,()=>stand(pick([accent,red,'#1273d9',gold]),id!=='rodriguez'&&rand()>.43),.85);block(x,z,4.56);
    if(id!=='rodriguez')break;
  }
  // Un portique éclaire la piste vers son axe, jamais l’extérieur du virage.
  // Chercher une place libre de chaque côté, y compris sur les tracés urbains.
  if(night) {
    for(let i=13;i<N;i+=21) {
      const side=lamps.length%2?1:-1;
      search: for(const shift of [0,4,-4,8,-8])for(const s of [side,-side]){
        const j=i+shift,o=2.77*s,[x,y,z]=pt(j,o);
        if(!free(x,z,.49)||lamps.some(p=>hypot(p.head[0]-x,p.head[2]-z)<3.15))continue;
        const h=5.28;
        trackside(j,o,()=>{
          cyl(0,.15,0,.29,.67,'#8797b0',.85,8);
          cyl(0,h/2,0,.143,h,'#c0d0e0',.54,8);
          bar(0,h-1,0,0,h-.23,.48,.088,white);
          box(0,h-.21,.18,1.76,.105,.17,'#7c93ad');
          box(0,h,.28,1.92,.98,.3,navy,.58);
          box(0,h+.15,.125,1.75,.074,.054,neon('#a6d9fc'),.58);
          for(let u=-1;u<=1;u++)for(const r of [-1,1]){
            box(u*.595,h-.111+r*.195,.46+r*.128,.524,.387,.096,beam,.58);
          }
          box(0,h+.421,.5,1.93,.074,.39,'#bbc7df',.58);
        });
        lamps.push({head:[x+s*.43*sin(tangents[mod(j)]),y+h-.1,z-s*.43*cos(tangents[mod(j)])],target:pt(j,0,.03)});
        block(x,z,.74);break search;
      }
    }
  }else for(let i=15;i<N;i+=69) {
    const [x,y,z]=pt(i,(rand()>.5?1:-1)*2.65);
    if(!free(x,z,.45))continue;
    cyl(x,y+1.72,z,.097,3.94,navy,1,6);box(x,y+3.79,z,1.15,.62,.32,navy);
    box(x,y+3.83,z+.15,1.01,.54,.08,'#fff2d6');block(x,z,.54);
  }
  // Rails en rubans, commissaires et caméras. On réserve un dégagement dans
  // les épingles et à l’entrée des stands avant de planter les arbres.
  const posts=[];
  for(let i=49;i<N-54;i+=6){
    for(const s of [-1,1]){
      const side=s*2.15,[x,,z]=pt(i,side),[u,,v]=pt(i+6,side);
      if(raised(i)||raised(i+6)||dist(x,z)<1.86||dist(u,v)<1.86||hypot(u-x,v-z)>4.4)continue;
      if(!urban&&speed[i]<175&&i%60<25)continue;
      const A=h=>pt(i,side,h),B=h=>pt(i+6,side,h);
      face(A(-.19),B(-.19),B(.45),A(.45),i%54<16?bands[Math.floor(i/54)%3]:'#c5d4dd');
      const f=side-s*.14;
      face(A(.45),B(.45),pt(i+6,f,.45),pt(i,f,.45),white);
      face(pt(i,f,.15),pt(i+6,f,.15),pt(i+6,f,.28),pt(i,f,.28),urban?accent:'#43536a');
      // Modules de protection amortissants à l'extérieur des virages.
      if(speed[i]<205&&s*sin(tangents[mod(i+5)]-tangents[mod(i-5)])<0){
        const d=hypot(u-x,v-z);
        if(d>.32)for(let k=0;k<3;k++){
          const q=(k+.5)/3,angle=atan2(v-z,u-x);
          pads.push({x:x+(u-x)*q,y:A(.25)[1]*(1-q)+B(.25)[1]*q,z:z+(v-z)*q,angle,width:d*.32,color:k===1?white:red});
        }
      }
      if(urban||speed[i]>250){
        if(!low){paint(13);face(A(.45),B(.45),B(1.26),A(1.26),'#7a8ea4');paint(0);}
        const p=A(.45);
        box(p[0],p[1]+.46,p[2],.062,.95,.062,'#718191');
        face(A(1.26),B(1.26),B(1.32),A(1.32),'#8f9daa');
      }
    }
  }
  for(let i=61;i<N-50;i+=48){
    for(const s of [1,-1]){
      const [x,,z]=pt(i,3.54*s);
      if(!free(x,z,1.15)||raised(i))continue;
      trackside(i,3.54*s,()=>{
        box(0,.29,0,2.1,1,1.33,'#f16220');
        box(0,.66,0,2.15,.22,1.36,white);
        for(const k of [-1,1]){
          box(.91*k,1.29,-.48,.11,1.3,.11,navy);
          person(.46*k,.79,0,orange);
        }
        box(0,1.99,0,2.38,.23,1.64,white,-.1);
        box(0,1.91,.73,2.31,.26,.13,neon(accent));
        if(posts.length%2) {
          cyl(0,2.47,0,.081,.87,navy,1,6);
          box(0,2.97,0,.48,.42,.71,navy);
          cyl(0,2.97,.41,.13,.35,'#698fab',1,8,PI/2);
        }else pennant(-.52,2.04,0,bands[posts.length%3]);
      },.74);
      block(x,z,1.29);posts.push(i);break;
    }
  }
  // Aire des spectateurs. Le milieu naturel du GP détermine les petites scènes.
  for(let i=0,placed=0;i<140&&placed<4;i++){
    const x=47*sin(i*7.6+Z),z=(Z-6)*sin(i*.67);
    if(!free(x,z,3.46))continue;
    local(x,height(x,z),z,cos(i)*.45,()=>{
      const c=bands[placed%3];
      if((forest||zone==='park'||zone==='woods')&&placed%2===0){
        // Camping-cars et tentes en lisière des forêts.
        box(0,.73,0,4.14,1.53,1.79,white);
        box(0,.54,0,4.17,.23,1.8,c);
        for(const s of [-1,1]){
          for(const j of [-1,1])cyl(j*1.41,.2,s*.84,.32,.26,navy,1,8,PI/2);
          box(.36,1.04,s*.9,1.45,.64,.06,navy);
          box(-1.59,1.04,s*.9,.77,.64,.06,navy);
        }
        box(0,1.58,0,.89,.23,1.1,'#a9bace');
        cyl(.46,.51,1.98,1.32,1.7,accent,0,4,0,PI/4);
      }else if(urban||sand){
        // Petit pavillon d’accueil et terrasse.
        for(let j=-1;j<=1;j++){
          box(j*1.81,.38,0,1.76,1.04,1.65,navy);
          box(j*1.81,.44,.87,1.57,.48,.08,neon(white));
          cyl(j*1.81,1.48,0,1.45,1.13,j?white:c,.09,4,0,PI/4);
        }
        for(const j of [-1,0,1])person(j,.02,1.26,bands[j+1]);
      }else{
        // Écran géant avec classement et silhouettes des tribunes.
        for(const j of [-1,1])box(j*1.63,.93,0,.29,2.4,.36,navy);
        box(0,2.89,0,5.75,3.34,.4,'#101929');
        for(const j of [-1,1]){
          box(0,4.22,j*.21,5.56,.36,.07,neon(accent));
          for(let k=0;k<4;k++){
            box(-2.2*j,3.56-.55*k,j*.245,.55,.31,.06,neon(garageColors[k]));
            box(-.4*j,3.56-.55*k,j*.245,2.14-.21*k,.17,.06,neon(white));
            box(1.94*j,3.56-.55*k,j*.245,.73,.17,.06,neon(gold));
          }
        }
      }
    },.89);block(x,z,3.25);placed++;
  }
  function palm(){
    cyl(0,1.85,0,.23,4,'#a7592f',.68,6);
    for(let i=0;i<7;i++)local(0,3.84,0,i*TAU/7,()=>{
      const k=i%2?'#0c8460':'#47c843';
      box(.74,.08,0,1.5,.21,.65,k,0,0,.36);box(1.85,-.03,0,1.22,.19,.56,k,0,0,-.64);
    });
  }
  if(urban||id==='interlagos'||id==='madring')for(let i=0;i<126;i++){
    const x=(rand()-.5)*104,z=(rand()-.69)*Z*1.38;
    if(!free(x,z,2.28))continue;
    const h=(3+rand()*9)*(z>0?.46:1);
    local(x,height(x,z),z,.05,()=>highrise(3.3,h,3.33,night?navy:pick([white,'#aed1d7','#f2bf88']),night?pick([accent,gold,cyan]):undefined));block(x,z,2.4);
  }
  for(let i=0;i<(forest?1940:sand?121:775);i++){
    const x=(rand()-.5)*X*2,z=(rand()-.5)*Z*2;
    const k=.48+rand()*.75;
    if(!free(x,z,k))continue;
    if((zone==='lake'||zone==='lagoon')&&(dist(x,z)<2.25+k*1.9||sin(.13*x-.057*z)>.68))continue;
    if(sand&&Math.sin(.19*x+z*.12)<-.35){
      ball(x,height(x,z),z,k*1.1,'#e28e51',k*.77,k*1.6);block(x,z,k);continue;
    }
    const ground=height(x,z);
    local(x,ground-.13,z,rand()*3,()=>{
      if(sand||zone==='bay'||zone==='lagoon'||zone==='lake'||zone==='strip')palm();
      else if(forest||zone==='park'&&rand()<.4){
        cyl(0,1.4,0,.25,2.9,'#85513a',1,5);
        cyl(0,1.84,0,1.38,2.8,'#156c4f',0,6);cyl(0,3,0,1.13,3,pick(['#0b835c','#329353','#62a946']),0,6);
      }else{
        cyl(0,1,0,.24,2.55,'#8e4e32',1,6);
        const c=zone==='sakura'?pick(['#f590ae','#ffbed5','#ffdfdf']):pick(['#128d51','#53a63f','#74bd45','#25784d']);
        ball(0,2.14,0,1.63,c,1.91);
        ball(.87,2,.37,1,c);
        if(zone==='sakura')ball(-.54,2.77,.5,.92,'#ffecf6');
      }
    },k);
    block(x,z,1.05*k);
  }
  // Repères de freinage et drapeaux à damier sur le muret des stands.
  // Les distances sont approximatives sur ces tracés simplifiés.
  const metres={bahrain:5412,jeddah:6174,albert_park:5278,suzuka:5807,shanghai:5451,miami:5412,villeneuve:4361,monaco:3337,portimao:4653,silverstone:5891,red_bull_ring:4318,spa:7004,hungaroring:4381,monza:5793,madring:5474,baku:6003,istanbul:5338,marina_bay:4940,americas:5513,rodriguez:4304,interlagos:4309,vegas:6201,losail:5419,yas_marina:5281,catalunya:4657,zandvoort:4259,sepang:5543,imola:4909};
  const turns=[];
  for(const i of speed.map((_,i)=>i).sort((a,b)=>speed[a]-speed[b])){
    if(i<52||i>N-55||speed[i]>185||turns.some(j=>abs(j-i)<76))continue;
    const side=sin(tangents[mod(i+6)]-tangents[mod(i-6)])>0?-1:1;
    const indices=[150,100,50,0].map(d=>i-Math.round(d*N/metres[id]));
    for(const s of [side,-side]){
      const group=indices.map(j=>pt(j,s*2.49));
      if(!group.every(([x,,z],k)=>!raised(indices[k])&&dist(x,z)>1.95&&indices[k]>45))continue;
      group.forEach(([x,y,z],k)=>{
        const angle=tangents[indices[k]];
        boards.push({x,y:y+1.6,z,angle,slot:k});
        box(x,y+.58,z,.08,1.65,.08,navy);
      });
      turns.push(i);break;
    }
    if(turns.length===5)break;
  }
  for(const s of [-1,1])trackside(s*14,-dir*3.1,()=>{
    cyl(0,2.23,0,.082,4.71,white);
    for(let i=0;i<5;i++)for(let j=0;j<3;j++)
      box(i*.38+.17,4.49-j*.39,0,.38,.39,.09,(i+j)%2?white:navy);
  });
  return {mesh:mesh(),boards,pads,night,lamps,pitCenter,pitAz,main,sample,lane,X,Z,accent,baseDepth};
}

export function car(col,low=false) {
  const {box,cyl,ball,bar,mesh,offset}=brush(low);
  // Plages de sommets pour les dommages, sans maillage supplémentaire par voiture.
  const parts={wing:[],wheel:[]};
  const mark=(key,start)=>parts[key].push([start,offset()]);
  // Aileron avant à deux plans, dérives, suspension, halo et bandes de livrée.
  for(const s of [-1,1]){
    const start=offset();
    box(1.1,.21,.587*s,.28,.21,.065,'#171c2a');
    box(1.03,.22,.38*s,.18,.063,.4,white,0,0,-.17);
    mark('wing',start);
    box(-.99,.69,.508*s,.28,.33,.057,navy);
    box(-.23,.47,.396*s,.93,.091,.052,white);
    bar(.38,.47,.17*s,.76,.26,.54*s,.055,navy);
    bar(-.33,.48,.2*s,-.69,.23,.5*s,.064,navy);
    bar(-.18,.71,.22*s,.32,.72,.19*s,.057,navy);
    bar(.32,.72,.19*s,.39,.69,0,.057,navy);
  }
  bar(.39,.69,0,.39,.43,0,.044,navy);
  box(-.45,.73,0,.28,.23,.21,navy);
  box(-.39,.864,0,.25,.044,.32,gold);
  box(0,.19,0,1.97,.2,.79,'#151826');
  box(.31,.33,0,1.95,.25,.32,col);
  box(-.23,.35,0,1.1,.33,.79,col);
  box(-.46,.57,0,.63,.24,.31,col);
  const wing=offset();
  box(1.12,.17,0,.23,.12,1.08,col);
  mark('wing',wing);
  box(-1.01,.49,0,.14,.56,.22,navy);box(-1,.74,0,.27,.12,1,col);
  box(-1.1,.46,0,.12,.17,.22,red);
  ball(.13,.56,0,.21,gold,.24,.21,low?0:1);box(.27,.59,0,.11,.08,.33,navy);
  for(const s of [-1,1])for(const x of [-.74,.79]){
    const start=offset();
    cyl(x,.251,s*.52,.255,.28,'#101425',1,12,PI/2);
    cyl(x,.251,s*.665,.14,.03,white,1,10,PI/2);
    if(s===1&&x>0)mark('wheel',start);
  }
  const m=mesh();m.userData.parts=parts;m.userData.paint=new T.Color(col); m.castShadow=false;return m;
}

/* Banc de comparaison. Un seul contexte WebGL, deux cadrages synchronisés.
   Le même moteur produit les planches hors ligne pour la configuration basse. */
import * as T from 'three';
const {component}=await import(new URL('components.js'+new URL(import.meta.url).search,import.meta.url));

// Panneaux diffus du banc photo, projetés sur les métaux et le vernis du carbone.
function softboxes(){
  const w=256,h=128,data=new Uint16Array(w*h*4);
  const panels=[
    [.24,.76,.105,.065,5.8,5.7,5.45],[.72,.63,.023,.20,4.4,5.1,6.2],
    [.86,.33,.10,.018,2.4,3.2,4.8],[.54,.59,.056,.16,2.6,2.75,3.15],
    [.13,.4,.022,.18,2.4,1.8,1.4],[.44,.22,.11,.015,2,2.45,3.15]
  ];
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const u=x/w,v=y/h,b=.08+.21*v;
    const c=[b*.88,b,b*1.16,1];
    for(const [sx,sy,rx,ry,r,g,blue] of panels) {
      const t=1/(1+Math.pow((u-sx)/rx,12)+Math.pow((v-sy)/ry,12));
      c[0]+=r*t;c[1]+=g*t;c[2]+=blue*t;
    }
    data.set(c.map(T.DataUtils.toHalfFloat),4*(x+y*w));
  }
  const env=new T.DataTexture(data,w,h,T.RGBAFormat,T.HalfFloatType);
  env.mapping=T.EquirectangularReflectionMapping;
  env.minFilter=env.magFilter=T.LinearFilter;
  env.needsUpdate=true;
  return env;
}

export function studio(poster=false) {
  const renderer=new T.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:poster,powerPreference:'low-power'});
  const canvas=renderer.domElement;
  const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,.1,80);
  camera.position.z=20;
  const light=(color,power,x,y,z)=>{
    const l=new T.DirectionalLight(color,power);
    l.position.set(x,y,z);
    scene.add(l);
  };
  scene.environment=softboxes();
  renderer.toneMapping=T.ACESFilmicToneMapping;
  renderer.toneMappingExposure=1.08;
  scene.add(new T.HemisphereLight(0xfffaf0,0x8293af,.62));
  light(0xfff6ec,2.55,3,7,5);
  light(0xbcdcff,3.1,-3,3,-4);
  light(0xffc7a6,1.35,6,-2,-4);
  light(0xd0e0ff,.92,-3,.5,3);
  const items=new Map();
  function show(id,levels) {
    for(const [k,obj] of items) if(!levels.includes(k)||obj.name!==id){
      obj.userData.dispose();
      items.delete(k);
    }
    for(const k of levels) if(!items.has(k)) {
      const obj=component(id,k);
      obj.name=id;
      items.set(k,obj);
      scene.add(obj);
    }
    return items.get(levels[0]).userData.feature;
  }
  function draw(width,height,levels,yaw=.48,pitch=.38,expand=0,zoom=1,stack=false) {
    const cols=stack?1:levels.length,rows=stack?levels.length:1;
    const w=Math.floor(width/cols), h=Math.floor(height/rows);
    if(w<1||h<1) return;
    if(canvas.width!==w*cols||canvas.height!==h*rows) renderer.setSize(w*cols,h*rows,false);
    // Mesure commune pour que le changement de dimensions reste perceptible.
    const bounds=new T.Box3();
    for(const obj of items.values()) {
      obj.rotation.set(pitch,yaw,0,'XYZ');
      obj.userData.expand(expand);
      bounds.expandByObject(obj,true);
    }
    const size=bounds.getSize(new T.Vector3()),center=bounds.getCenter(new T.Vector3());
    const half=Math.max(size.y,size.x*h/w)*.553/zoom;
    camera.top=half;camera.bottom=-half;camera.right=half*w/h;camera.left=-camera.right;
    camera.position.set(center.x,center.y,20);
    camera.updateProjectionMatrix();
    renderer.setScissorTest(true);
    levels.forEach((level,i)=>{
      for(const [k,obj] of items)obj.visible=k===level;
      const x=stack?0:i*w, y=stack?(rows-1-i)*h:0;
      renderer.setScissor(x,y,w,h);
      renderer.setViewport(x,y,w,h);
      renderer.render(scene,camera);
    });
  }
  function dispose() {
    showEmpty();
    scene.environment.dispose();
    renderer.dispose();
    renderer.forceContextLoss();
    canvas.remove();
  }
  function showEmpty() {
    for(const obj of items.values())obj.userData.dispose();
    items.clear();
  }
  return {canvas,show,draw,dispose};
}

export function mount(view,onFailure) {
  const {canvas,show,draw,dispose}=studio();
  const host=view.querySelector('.lab-space');
  canvas.setAttribute('aria-label','Pièce en 3D. Faites glisser ou utilisez les flèches pour la tourner.');
  canvas.tabIndex=0;
  let yaw=.48,pitch=.38,zoom=1,expand=0,target=0,levels=[],raf,drag,closed=false;
  const redraw=()=>{
    if(closed||!levels.length) return;
    expand+=(target-expand)*.2;
    if(Math.abs(target-expand)<.01||matchMedia('(prefers-reduced-motion: reduce)').matches)expand=target;
    const dpr=Math.min(devicePixelRatio,2);
    const stack=!!view.closest('dialog')&&matchMedia('(max-width:680px)').matches;
    draw(host.clientWidth*dpr,host.clientHeight*dpr,levels,yaw,pitch,expand,zoom,stack);
    raf=expand===target?0:requestAnimationFrame(redraw);
  };
  const invalidate=()=>{if(!raf)raf=requestAnimationFrame(redraw);};
  const turn=(dx,dy)=>{
    yaw+=dx;
    pitch=Math.max(-1.55,Math.min(1.55,pitch+dy));
    invalidate();
  };
  canvas.onpointerdown=e=>{
    canvas.setPointerCapture(e.pointerId);
    drag=[e.clientX,e.clientY];
  };
  canvas.onpointermove=e=>{
    if(!drag||!canvas.hasPointerCapture(e.pointerId))return;
    turn((e.clientX-drag[0])*.012,(e.clientY-drag[1])*.012);
    drag=[e.clientX,e.clientY];
  };
  canvas.onlostpointercapture=()=>{drag=null;};
  canvas.onkeydown=e=>{
    const d={ArrowLeft:[-.22,0],ArrowRight:[.22,0],ArrowUp:[0,-.22],ArrowDown:[0,.22]}[e.key];
    if(d){e.preventDefault();turn(...d);}
  };
  const observer=new ResizeObserver(invalidate);
  observer.observe(host);
  canvas.onwebglcontextlost=()=>{if(!closed)onFailure();};
  host.append(canvas);
  function update(id,values) {
    levels=values;
    const feature=show(id,levels);
    view.querySelector('.lab-change').textContent=feature;
    invalidate();
  }
  function control(action) {
    if(action==='explode')target=1-target;
    if(action==='reset'){yaw=.48;pitch=.38;zoom=1;target=0;}
    if(action==='plus'||action==='minus')zoom=Math.max(.65,Math.min(2.4,zoom+(action==='plus'?.2:-.2)));
    if(action==='top'){yaw=0;pitch=Math.PI/2;}
    if(action==='face'){yaw=0;pitch=0;}
    invalidate();
    return !!target;
  }
  return {update,control,dispose(){
    closed=true;
    cancelAnimationFrame(raf);
    observer.disconnect();
    dispose();
  }};
}

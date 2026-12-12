/* Banc de comparaison. Un seul contexte WebGL, deux cadrages synchronisés.
   Le même moteur produit les planches hors ligne pour la configuration basse. */
import * as T from 'three';
import {component} from './components.js';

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
  scene.add(new T.HemisphereLight(0xfff9f2,0xa0bcff,1.9));
  light(0xfff2d9,3.8,4,8,5);
  light(0x87d6ff,4.2,-4,3,-4);
  light(0xff8353,2.4,1,-2,-3);
  light(0xcadfff,1.72,-2,.6,3);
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
      bounds.expandByObject(obj);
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

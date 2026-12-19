import * as T from 'three';
const moduleUrl=name=>new URL(name+new URL(import.meta.url).search,import.meta.url).href;
const [{incidents,approach},{trackside},{build,car},{atmosphere}]=await Promise.all([import(moduleUrl('incidents.js')),import(moduleUrl('trackside.js')),import(moduleUrl('diorama.js')),import(moduleUrl('atmosphere.js'))]);

// Châssis commun, couleur par instance. Seules les pièces déformées nécessitent une copie.
function grid(scene,illuminate,low) {
  const base=car('#ff00ff',low);
  illuminate(base);
  const batch=new T.InstancedMesh(base.geometry,base.material,32);
  batch.instanceMatrix.setUsage(T.DynamicDrawUsage);
  batch.frustumCulled=false;batch.count=0;scene.add(batch);
  const lighting=base.material.onBeforeCompile;
  base.material.onBeforeCompile=shader=>{
    lighting(shader);
    // Le magenta identifie uniquement les surfaces peintes, sans teinter pneus et casque.
    shader.vertexShader=shader.vertexShader.replace('#include <color_vertex>',`
      vColor=vec3(1.);
      vColor.rgb=(color.r>.99 && color.b>.99 && color.g<.01)?instanceColor:color;`);
  };
  return {
    update(cars){
      batch.count=0;
      for(const m of cars){
        if(!m.visible)continue;
        if(m.userData.damage||batch.count>=32){m.layers.enable(0);continue;}
        m.layers.disable(0);
        m.updateMatrix();
        batch.setMatrixAt(batch.count,m.matrix);
        batch.setColorAt(batch.count++,m.userData.paint);
      }
      batch.visible=batch.count>0;
      if(batch.visible){batch.instanceMatrix.needsUpdate=true;batch.instanceColor.needsUpdate=true;}
    },
    dispose(){batch.dispose();}
  };
}

export function world(id, {low=false, poster=false}={}) {
  if (window.F1.car3d?.supported === false && !document.createElement('canvas').getContext('webgl')) throw Error('WebGL indisponible');
  const renderer=new T.WebGLRenderer({alpha:true,antialias:!low,preserveDrawingBuffer:poster,powerPreference:'low-power'});
  const model=build(id,low), {mesh,night,X,Z}=model;
  const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,.1,600);
  scene.add(mesh);
  const panels=trackside(scene,model);
  let fleet;
  const effects=atmosphere(scene,model,{low,poster});
  const sun=new T.DirectionalLight(night?0x759cff:0xffebc9,night?.31:3.42);
  sun.position.set(-63,50,43);
  sun.castShadow=!low&&!night;
  sun.shadow.mapSize.set(poster?2048:1024,poster?2048:1024);
  Object.assign(sun.shadow.camera,{left:-77,right:77,bottom:-75,top:75,near:.1,far:220});
  sun.shadow.normalBias=.09;sun.shadow.bias=-.00032;sun.shadow.radius=2;
  const ambient=new T.HemisphereLight(night?0x7196fc:0xf7fbff,night?0x6050b4:0xa0acd6,night?.26:1.28);
  scene.add(sun,ambient);
  const rim=new T.DirectionalLight(night?0xaa8dff:0x9fe5ff,night?.34:.65);
  rim.position.set(35,21,-40); scene.add(rim);
  renderer.shadowMap.enabled=sun.castShadow; renderer.shadowMap.type=T.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true;
  const distance=210;
  const initial={following:false,detail:false,az:.21,tilt:Math.min(.82,Math.max(.54,Math.asin(Math.min(.81,24/Z)))),zoom:1,x:0,y:0,z:0};
  const state={...initial};
  let w=1,h=1;
  function size(width,height,dpr=1) {
    w=width;h=height;
    renderer.setPixelRatio(dpr); renderer.setSize(w,h,false);
  }
  function draw(weather={},dt=0,cars=[]){
    const {az,tilt,zoom,x,y,z}=state;
    const c=Math.cos(az),s=Math.sin(az),ct=Math.cos(tilt),st=Math.sin(tilt);
    const depth=Z*Math.abs(c)+X*Math.abs(s),span=X*Math.abs(c)+Z*Math.abs(s);
    const extent=model.main.getSize(new T.Vector3());
    const half=state.detail ? 1.08*Math.max((extent.x+extent.z*.26)*h/w*.65,(ct*extent.y+st*extent.z)*.62+2,7)/zoom
      : Math.max((span+2)*h/w,depth*st+ct*8+2)/zoom;
    Object.assign(camera,{top:half,bottom:-half,left:-half*w/h,right:half*w/h});
    camera.position.set(x+s*ct*distance,y+st*distance,z+c*ct*distance);
    camera.lookAt(x,y,z);camera.updateProjectionMatrix();
    const cloud=Math.max(weather.cloud||0,Math.min(1,(weather.rain||0)*1.6));
    if(!night){
      sun.intensity=3.42*(1-cloud*.953);
      ambient.intensity=1.28+cloud*.64;
      rim.intensity=.65-cloud*.48;
    }
    if(cars.length>1&&!fleet)fleet=grid(scene,effects.illuminateCar,low);
    fleet?.update(cars);
    effects.update(weather,dt,az,cars,w,h,renderer.getPixelRatio(),state.following?distance:0);
    panels.update(weather.signal);
    renderer.render(scene,camera);
  }
  const screen=new T.Vector3();
  function project(p) {
    screen.copy(p).project(camera);
    return [(screen.x+1)*w/2,(1-screen.y)*h/2];
  }
  function dispose() {
    fleet?.dispose();panels.dispose();effects.dispose();
    scene.traverse(m=>{if(m.isMesh||m.isPoints){m.geometry.dispose();m.material.dispose();}});
    sun.shadow.dispose(); renderer.dispose();renderer.forceContextLoss();renderer.domElement.remove();
  }
  return {renderer,model,scene,state,initial,size,draw,project,illuminateCar:effects.illuminateCar,dispose};
}

const controls=[
  ['follow','Suivre la voiture','<circle cx="12" cy="12" r="7"/><path d="M12 2v5m0 10v5M2 12h5m10 0h5"/><circle cx="12" cy="12" r="1"/>'],
  ['garage','Voir les stands','<path d="M2 21V7l10-4 10 4v14M6 21V10h12v11M6 14h12M6 18h12"/>'],
  ['top','Vue du dessus','<path d="m2 12 10-9 10 9-10 9zM2 17l10 5 10-5"/>'],
  ['out','Éloigner','<path d="M5 12h14"/>'],['in','Rapprocher','<path d="M5 12h14M12 5v14"/>'],
  ['reset','Vue initiale','<path d="M3 11a9 9 0 1 1 2 7M3 4v7h7"/>']
];

export function mount(el,id,{race=false,low=false,fail}={}) {
  const view=world(id,{low}), {renderer,model,scene,state,initial,draw,project}=view;
  const canvas=renderer.domElement;
  canvas.className='pw-gl';canvas.setAttribute('aria-label','Maquette interactive du circuit de '+F1.atlas.venues[id][0]);
  canvas.tabIndex=0;
  const ui=document.createElement('div');ui.className='pw-camera';
  ui.innerHTML=controls.map(([k,label,d])=>`<button type="button" aria-label="${label}" title="${label}" data-view="${k}"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg></button>`).join('');
  el.append(canvas,ui);
  let alive=true, raf,prev=0,progress=.03,playing=false,follow=false,dirty=true;
  const reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
  const dnfs=race?incidents(el,canvas,scene,project,low,reduced):null;
  let weather={};
  const pool=new Map(), pointers=new Map();
  function move(key,color,u,o,scale=1) {
    if(!pool.has(key)){
      const m=car(color,low);view.illuminateCar(m);pool.set(key,m);scene.add(m);
    }
    const p=model.sample(u,o), m=pool.get(key);
    m.position.set(p.x,p.y+.077,p.z);m.rotation.set(0,-p.angle,p.slope,'YXZ');
    m.scale.setScalar(scale); m.visible=true;
    return m;
  }
  function aim(m){
    state.following=follow&&!!m;
    if(state.following)Object.assign(state,{x:m.position.x,y:m.position.y,z:m.position.z});
  }
  function resize(){
    const w=el.clientWidth,h=el.clientHeight;
    if(!w||!h)return;
    view.size(w,h,low?1:Math.min(2,window.devicePixelRatio||1,1750/Math.max(w,h)));update();
  }
  const ro=new ResizeObserver(resize);ro.observe(el);resize();
  function loop(now) {
    if(!alive||race)return;
    const animated=!reduced.matches && (weather.cloud>.06||weather.rain>.05);
    const dt=Math.min(.08,(now-prev)/1000);
    if(playing||dirty||(animated&&dt>=1/30)){
      const p=model.sample(progress);
      if(playing)progress=(progress+dt*p.speed/5100)%1;
      const vehicle=move(0,'#ff2922',progress,0);
      vehicle.userData.running=playing;
      aim(vehicle);
      draw(weather,reduced.matches?0:dt,pool.values());
      dirty=false;prev=now;
    }
    if(playing||animated)raf=requestAnimationFrame(loop);
  }
  function update() {
    dirty=true;
    if(!race){cancelAnimationFrame(raf);raf=requestAnimationFrame(loop);}
    ui.querySelector('[data-view=follow]').setAttribute('aria-pressed',String(follow));
  }
  function zoom(k){
    state.zoom=T.MathUtils.clamp(state.zoom*k,state.detail ? .35 : 1,state.detail?3:6);
    if(state.detail&&state.zoom<=.35)command('reset');
    update();
  }
  function command(k) {
    switch(k){
      case 'in':zoom(1.33);break;
      case 'out':zoom(.75);break;
      case 'follow':follow=!follow;Object.assign(state,initial);if(follow)state.zoom=3.6;break;
      case 'top':follow=false;Object.assign(state,initial,{tilt:1.569,az:0});break;
      case 'garage': {
        follow=false;
        const [x,y,z]=model.pitCenter;
        Object.assign(state,initial,{x,y,z,az:model.pitAz+.91,tilt:.72,zoom:Math.min(6,el.clientWidth/110+2.6)});
        break;
      }
      case 'landmark': {
        follow=false;
        const {x,y,z}=model.main.getCenter(new T.Vector3());
        Object.assign(state,initial,{x,y,z,detail:true,tilt:.52});
        break;
      }
      case 'reset':follow=false;Object.assign(state,initial);break;
    }
    update();
  }
  ui.onclick=e=>command(e.target.closest('button')?.dataset.view);
  const gap=()=>{const [a,b]=Array.from(pointers.values());return Math.hypot(a.x-b.x,a.y-b.y);};
  canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);pointers.set(e.pointerId,e);};
  canvas.onlostpointercapture=canvas.onpointerup=canvas.onpointercancel=e=>pointers.delete(e.pointerId);
  canvas.onpointermove=e=>{
    const last=pointers.get(e.pointerId); if(!last)return;
    const two=pointers.size===2,g=two?gap():0;
    pointers.set(e.pointerId,e);
    if(two){if(g)zoom(gap()/g);return;}
    const dx=e.x-last.x,dy=e.y-last.y;
    if(!follow&&(e.shiftKey||e.buttons===2||state.zoom>1.1 && e.pointerType==='touch')){
      const k=120/(canvas.clientWidth*state.zoom),c=Math.cos(state.az),s=Math.sin(state.az);
      state.x-=(dx*c+dy*s)*k;state.z-=(dy*c-dx*s)*k;
    }else{
      state.az-=dx*.009;state.tilt=T.MathUtils.clamp(state.tilt+dy*.008,.22,1.569);
    }
    update();
  };
  canvas.oncontextmenu=e=>e.preventDefault();
  canvas.onwheel=e=>{if(!race||e.ctrlKey){e.preventDefault();zoom(Math.exp(-e.deltaY*.0018));}};
  canvas.onkeydown=e=>{
    if(e.key==='ArrowRight')state.az+=.15;
    else if(e.key==='ArrowLeft')state.az-=.15;
    else if(e.key==='ArrowUp')state.tilt=Math.min(1.569,state.tilt+.1);
    else if(e.key==='ArrowDown')state.tilt=Math.max(.22,state.tilt-.1);
    else if(e.key==='+')zoom(1.2);else if(e.key==='-')zoom(.8);else return;
    e.preventDefault();update();
  };
  canvas.addEventListener('webglcontextlost',()=>{if(alive)fail?.();});
  let previousTime, labels=[];
  function frame(dots,first,sc,ctx,rawT,wx,windA,dt) {
    if (!dirty && rawT === previousTime) {
      // Même à l'arrêt, les étiquettes sont redessinées sur la surcouche 2D.
      labels2D(ctx,rawT);
      return;
    }
    const moving=previousTime!==rawT;
    previousTime=rawT;dirty=false;
    for(const m of pool.values())m.visible=false;
    labels=[];
    dnfs.begin(dt);
    let target;
    for(const d of dots) {
      const o=approach(model,d,model.lane*d.lane+((d.c.x.i*7)%5-2)*.23*(1-d.lane));
      const m=move(d.c,d.c.col,d.prog,o,.78*d.fade);
      dnfs.place(m,d,o);
      m.userData.running=d.state==='run'&&rawT>0;
      if(d.c.me||d===first&&!target)target=m;
      const text=d.state==='pit'?(d.box?'ARRÊT':'STANDS'):d.state!=='run'?'AB':d.c.me?'VOUS':d===first?'P1':'';
      const caution=text==='AB'&&rawT<d.c.x.out.lap+.25;
      labels.push([m,text,d.c.col,d.c.me,caution]);
    }
    if(sc!==null)labels.push([move('sc','#ff9e14',sc,0),'SC','#ffc034']);
    const lights=rawT<0?T.MathUtils.clamp(Math.floor((rawT+.5)*12),0,5):0;
    dnfs.finish();
    aim(target);draw({...wx,windA,lights},moving&&!reduced.matches?dt:0,Array.from(pool.values()));
    dnfs.popup();labels2D(ctx,rawT);
  }
  function labels2D(ctx,rawT){
    for(const [m,text,col,me,caution] of labels){
      const [x,y]=project(m.position);
      if(state.zoom<2.1||(me&&text!=='AB')) {
        ctx.beginPath();ctx.arc(x,y,me?6:3.4,0,Math.PI*2);ctx.strokeStyle=me?'#fff':'#101327';ctx.lineWidth=me?2:1;
        ctx.fillStyle=col;if(state.zoom<2.1)ctx.fill();ctx.stroke();
      }
      if(text){
        ctx.font='800 10px Archivo,sans-serif';ctx.textAlign='center';
        const w=ctx.measureText(text).width+11;
        const badgeY=text==='AB'&&state.zoom>=2.1?y+22:y-15;
        ctx.fillStyle='#0a0c19e8';ctx.fillRect(x-w/2,badgeY-11,w,15);
        if(caution){
          ctx.fillStyle='#ffcd34';ctx.fillRect(x-w/2-3,badgeY-11,4,15);
          ctx.beginPath();ctx.moveTo(x-w/2-3,badgeY-11);ctx.lineTo(x-w/2-14,badgeY-7);
          ctx.lineTo(x-w/2-3,badgeY-3);ctx.fill();
        }
        ctx.fillStyle=text==='AB'?'#ffcd54':me?'#fff':'#ffdd9c';ctx.fillText(text,x,badgeY);
      }
    }
    if(rawT<0)for(let i=0;i<5;i++){
      ctx.fillStyle=rawT>=-.5+(i+1)/12?'#ff2633':'#512231';ctx.beginPath();
      ctx.arc(el.clientWidth/2+17*(i-2),el.clientWidth<600?55:24,6,0,Math.PI*2);ctx.fill();
    }
  }
  update();
  return {frame,command,preview(wx){
    weather=wx;update();
  },play(on){playing=on;prev=performance.now();update();},
    dispose(){alive=false;cancelAnimationFrame(raf);ro.disconnect();dnfs?.dispose();ui.remove();view.dispose();}};
}

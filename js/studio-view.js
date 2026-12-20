import * as T from 'three';
const query=new URL(import.meta.url).search;
const [{world},{car,brush}]=await Promise.all([import('./trackview.js'+query),import('./diorama.js'+query)]);
const colors=['#fc232c','#ff8313','#1a45c4','#14ddc7','#f2f2ff','#00966e','#3978ff','#eb80ce','#ff4026','#b0bfd1','#173389'];
function home(id,host,low){
  const view=world(id,{low}),{model,renderer,state,initial}=view;
  const cars=Array.from({length:22},(_,i)=>{
    // world() regroupe le peloton dans un seul InstancedMesh.
    const m=new T.Object3D();
    m.userData.paint=new T.Color(colors[i%11]);
    m.scale.setScalar(.85);
    return m;
  });
  const canvas=renderer.domElement;host.append(canvas);
  // Temps de passage cumulés à partir du profil de vitesse pour freiner dans les épingles.
  const table=[0],n=900;
  for(let i=0;i<n;i++)table.push(table[i]+1/model.sample(i/n).speed);
  const position=t=>{
    const f=(t%1)*table[n];let l=0,h=n;
    while(h-l>1){const mid=(l+h)>>1;if(table[mid]<=f)l=mid;else h=mid;}
    return (l+(f-table[l])/(table[l+1]-table[l]))/n;
  };
  let elapsed=0,angle=0;
  function resize(){
    const w=host.clientWidth,h=host.clientHeight;
    if(w&&h)view.size(w,h,Math.min(devicePixelRatio,low?1:1.55,1680/w));
  }
  function render(dt){
    elapsed+=dt;
    const narrow=host.clientWidth<720;
    const focus=model.sample(.003),land=model.main.getCenter(new T.Vector3());
    for(const [i,m] of cars.entries()){
      const u=position((1+i/22+elapsed/26)%1);
      const p=model.sample(u,(i%2?1:-1)*.39);
      m.position.set(p.x,p.y+.079,p.z);m.rotation.set(0,-p.angle,p.slope,'YXZ');
    }
    const az=model.pitAz+.72;
    const subject=angle===0?focus:angle===1?land:cars[0].position;
    Object.assign(state,initial,{x:subject.x,y:subject.y+(angle===1?0:1.13),z:subject.z,
      az:angle===1?.36:angle===2?initial.az:az,tilt:angle===1?.63:angle===2?.79:.54,
      zoom:angle===0?(narrow?3.5:4.15):angle===1?2.36:4.96,following:angle===2});
    view.draw({rubber:.68},dt,cars);
  }
  return {canvas,resize,render,next(){angle=(angle+1)%3;return ['Tribunes',F1.atlas.venues[id][1],'Suivi'][angle];},dispose:view.dispose};
}
export function create(host,surface,low){
  return host.dataset.wall?pitwall(host,surface,low):home(host.dataset.homeTrack,surface,low);
}

// Tribune technique à l'échelle des personnages. Les écrans reprennent la dernière course.
function pitwall(host,surface,low){
  const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,.1,140);
  const renderer=new T.WebGLRenderer({antialias:!low,alpha:false});
  const canvas=renderer.domElement;surface.append(canvas);
  const night=F1.racemap.isNight(host.dataset.circuit);
  const crew=host.dataset.crew,role=F1.manager.STAFF_ROLES.findIndex(r=>r.id===host.dataset.wall);
  const tint=getComputedStyle(host).getPropertyValue('--team-paint').trim(),navy='#11192a',black='#070c18',steel='#5b6981',pale='#cedbe9';
  const skin=['#de935b','#9c5638','#ebae86','#b47652','#e4ab8d'];
  const {box,bar,cyl,ball,mesh,local}=brush(low);
  const anchors=[-8,-4,0,4,8];
  scene.background=new T.Color(night?'#132248':'#7695ad');
  const sun=new T.DirectionalLight(night?0xbbd8ff:0xffe6ca,night?1.8:2.55);
  sun.position.set(-5,9,3);
  const rim=new T.DirectionalLight(0x9eeaff,1.3);rim.position.set(1,4,-4);
  scene.add(sun,rim,new T.HemisphereLight(0xe4efff,0x9398b6,night?1.25:1.75));
  // Stands en vis-à-vis, public, vibreurs et grillage.
  box(0,-.2,0,80,.34,50,'#323b4e');
  box(0,.01,-7.42,72,.07,6.6,night?'#33435c':'#495467');
  for(const z of [-10.45,-4.42])box(0,.055,z,70,.024,.12,'#fcfbf2');
  for(let i=-16;i<=16;i++){
    box(i*1.5,.078,-10.97,1.49,.08,.72,i%2?'#ee3043':'#eceae6');
    box(i*1.5,.63,-11.78,1.48,1.26,.46,i%3?navy:tint);
    box(i*1.5,1.9,-11.8,.052,1.91,.068,steel);
    box(i*1.5,1.29,-11.8,1.5,.066,.5,pale);
    for(let k=0;k<4;k++){
      box(i*1.5,k*.6+1,-13-k*.94,1.5,.68,1.14,steel);
      for(let j=0;j<3;j++){
        const x=i*1.5+j*.48-.53,y=k*.6+1.6+Math.sin(i*3+j)*.104,z=-13-k*.94;
        box(x,y,z,.37,.62,.4,colors[Math.abs(i*11+k*5+j*7)%11]);
        ball(x,y+.43,z,.196,skin[Math.abs(i+k+j)%5]);
      }
    }
  }
  for(let i=0;i<5;i++)box(0,1.52+i*.31,-11.8,64,.026,.026,pale);
  for(const x of [-10.5,10.5]){
    cyl(x,2,-3.06,.105,4.4,steel);
    box(x,4.12,-3.05,.51,.23,1.87,black);
    box(x,4,-3.05,.43,.09,1.81,'#efffff');
  }
  for(let i=-8;i<=8;i++)box(i*2.7,.085,-7.34,1.33,.012,.06,'#96a6b0');
  // Dalle, caissons, console et liserés de l’écurie.
  box(0,.034,.39,23,.21,7.85,navy);
  for(let i=-15;i<=15;i++)box(i*.8,.153,0,.014,.01,8,steel);
  box(0,.61,-3,58,1.22,.55,pale);
  box(0,1.13,-2.936,58,.28,.59,tint);
  box(0,.89,-.68,20.55,1.55,1.4,navy);
  box(0,1.58,-.35,20.85,.19,2.52,'#39495f');
  box(0,1.55,.93,20.92,.17,.1,tint);
  box(0,1.32,-1.23,21,.11,.44,black);
  const heads=[],panels=[];
  const data=F1.store.mgr().races.find(r=>r.analysis?.data?.length)?.analysis?.data;
  function screen(x,i,side){
    const c=document.createElement('canvas');c.width=256;c.height=144;
    const g=c.getContext('2d'),texture=new T.CanvasTexture(c);
    texture.colorSpace=T.SRGBColorSpace;
    const m=new T.Mesh(new T.PlaneGeometry(1.71,1.058),new T.MeshBasicMaterial({map:texture}));
    m.position.set(x,2.52,-.508);scene.add(m);
    const fx=[0,5,1,6,3][i],colour=['#39e9c4','#9e83ff','#00c7ff','#f6bd35','#fd646c'][i];
    g.fillStyle='#061220';g.fillRect(0,0,256,144);
    g.strokeStyle='#21304b';
    for(let j=0;j<16;j++){g.strokeRect(j*16,0,16,144);g.strokeRect(0,16*j,256,16);}
    g.fillStyle=colour;g.fillRect(0,0,256,5);g.font='bold 18px monospace';
    g.fillText(side>0?['CLASSEMENT','MOTEUR','CHRONOS','PNEUS','ERS'][i]:['DIRECTION','TECHNIQUE','INGÉNIEUR','STRATÉGIE','GARAGE'][i],9,26);
    if(side>0&&data){
      const samples=data.map(row=>row[fx]),lo=Math.min(...samples),hi=Math.max(...samples);
      g.strokeStyle=colour;g.lineWidth=4;g.beginPath();
      samples.forEach((v,j)=>g.lineTo(9+j*233/Math.max(1,samples.length-1),119-65*(v-lo)/(hi-lo||1)));g.stroke();
    }else if(side>0){
      const {P}=F1.racemap.makeTrack(host.dataset.circuit,{}),xs=P.map(p=>p[0]),ys=P.map(p=>p[1]),a=Math.min(...xs),b=Math.max(...ys);
      const k=Math.min(220/(Math.max(...xs)-a),95/(b-Math.min(...ys)));
      g.strokeStyle=colour;g.lineWidth=4;g.beginPath();P.forEach(([u,v])=>g.lineTo(12+k*(u-a),36+k*(b-v)));g.closePath();g.stroke();
    }else{
      const names=F1.manager.STAFF_ROLES;
      names.forEach((r,j)=>{
        g.fillStyle=j===role?'#fcde86':'#edf5ff';g.fillText(r.id.toUpperCase(),9,48+j*21);
        for(let k=0;k<5;k++){g.fillStyle=k<+crew[j]?colour:'#334158';g.fillRect(52+k*39,36+j*21,34,11);}
      });
    }
    panels.push(texture);
  }
  anchors.forEach((x,i)=>{
    const colour=crew[i]==='0'?'#6c7d91':tint;
    local(x,0,0,0,()=>{
      box(0,2.47,-.74,3.98,1.55,.18,black);
      for(const s of [-1,1]){
        box(s*.946,2.52,-.65,1.84,1.21,.23,'#222c41');
        screen(x+s*.946,i,s);
        box(.94*s,1.85,-.59,.18,.52,.11,steel);
        box(1.858*s,2.48,-.56,.028,1.1,.04,steel);
      }
      box(0,3.22,-.72,3.91,.073,.3,i===role?'#fff39c':tint);
      box(0,1.722,.31,1.42,.091,.52,black);
      for(let j=0;j<11;j++)for(let k=0;k<4;k++)box(j*.118-.59,1.782,.14+k*.11,.09,.03,.075,j%3?steel:pale);
      for(let j=0;j<4;j++)cyl(1.27+.142*j,1.72,.09,.058,.099,j%2?tint:'#ff923c');
      cyl(-1.54,1.889,.25,.112,.44,pale);cyl(-1.54,2.11,.25,.127,.046,black);
      if(i%2===0){box(1.42,1.752,.61,.41,.122,.37,black);cyl(1.51,2.12,.66,.028,.75,black);}
      // Fauteuil baquet et opérateur équipé d'un casque radio.
      for(let j=0;j<5;j++){
        const a=j*1.257;
        bar(0,.43,1.99,.64*Math.cos(a),.28,1.99+.64*Math.sin(a),.095,steel);
        ball(.64*Math.cos(a),.229,1.99+.64*Math.sin(a),.11,black);
      }
      cyl(0,.68,2,.117,.59,steel);
      box(0,.99,1.92,1.31,.24,1.23,black);
      for(const s of [-1,1]){
        box(.34*s,1.1,1.36,.41,.38,1.32,navy);
        box(.34*s,.697,.83,.34,.82,.39,black);
        bar(s*.49,1.96,1.73,s*.8,1.52,1.38,.36,colour);
        bar(s*.8,1.52,1.38,s*.57,1.79,.58,.215,skin[i]);
        ball(s*.57,1.787,.57,.147,skin[i],.091,.23);
        box(.652*s,1.62,2.19,.137,1,.41,black,-.17);
      }
      ball(0,1.654,1.829,.656,colour,.79,.457);
      box(0,1.492,2.44,1.197,.84,.21,black,-.19);
      box(0,1.712,2.558,1.15,.079,.04,colour);
      box(0,2.085,1.828,1.198,.22,.59,colour);
      for(let j=0;j<3;j++)box(.125*j-.13,2.08,2.193,.087,.16,.09,pale,0,0,-.36);
      cyl(0,2.31,1.753,.22,.43,skin[i]);
      if(i===role)box(0,.178,2.97,2.1,.036,.13,'#fff39c');
    });
    const h=brush(low),hair=['#442b20','#251a19','#cd9b55','#1a1721','#716860'][i];
    h.ball(0,0,0,.423,skin[i],.495,.417,1);
    h.ball(0,.139,.058,.441,hair,.423,.425,1);
    if(i===1||i===3)h.ball(0,.194,.461,.226,hair,.214,.218);
    for(const s of [-1,1]){
      h.box(s*.443,.275,0,.072,.571,.096,black);
      h.cyl(s*.436,-.039,0,.249,.182,black,1,12,0,0,Math.PI/2);
      h.cyl(s*.54,-.039,0,.183,.062,colour,1,12,0,0,Math.PI/2);
      h.bar(.438*s,.498,0,.267*s,.606,0,.092,black);
    }
    h.box(0,.603,0,.566,.074,.138,black);h.bar(.491,-.13,0,.23,-.33,-.486,.045,black);
    const head=h.mesh();head.position.set(x,2.687,1.75);scene.add(head);heads.push(head);
  });
  const rig=mesh();scene.add(rig);
  // Même sélection depuis un écran, le casque de l’ingénieur ou les boutons accessibles.
  const stations=host.parentElement.querySelectorAll('.wbay');
  function station(e){
    const bounds=canvas.getBoundingClientRect();
    const x=(e.clientX-bounds.left)/bounds.width*2-1;
    const y=1-(e.clientY-bounds.top)/bounds.height*2;
    return anchors.findIndex(a=>{
      const center=new T.Vector3(a,2,1).project(camera);
      return Math.abs(x-center.x)<1.98/camera.right&&Math.abs(y-center.y)<2.06/camera.top;
    });
  }
  canvas.onpointermove=e=>{canvas.style.cursor=station(e)>=0?'pointer':'';};
  canvas.onclick=e=>stations[station(e)]?.click();
  const field=[tint,...colors.slice(0,5)].map((c,i)=>{
    const m=car(c,low);m.scale.setScalar(1.51);m.position.set(0,.09,i%2?-8.73:-5.99);scene.add(m);
    const shadow=new T.Mesh(new T.CircleGeometry(1,16),new T.MeshBasicMaterial({color:0x101524,opacity:.6,transparent:true}));
    shadow.rotation.x=-Math.PI/2;shadow.scale.set(2.07,1.01,1);shadow.position.set(0,.11,m.position.z);scene.add(shadow);
    return {m,shadow};
  });
  function resize(){
    const w=surface.clientWidth,h=surface.clientHeight;
    if(!w||!h)return;
    const span=Math.min(11.13,Math.max(5.36,w/h*5.15)),mid=span>=10.74?0:T.MathUtils.clamp(anchors[role],span-10.74,10.74-span);
    camera.position.set(mid+2.35,18.3,25.9);
    camera.lookAt(mid,1.41,-3.09);
    Object.assign(camera,{left:-span,right:span,top:span*h/w,bottom:-span*h/w});
    camera.updateProjectionMatrix();renderer.setPixelRatio(Math.min(1.6,devicePixelRatio,1900/w));renderer.setSize(w,h,false);
  }
  let elapsed=0;
  function render(dt){
    elapsed+=dt;
    field.forEach(({m,shadow},i)=>{m.position.x=shadow.position.x=((elapsed*13.8+24+i*12.2)%73)-30;});
    heads.forEach((m,i)=>{m.rotation.y=Math.sin(elapsed*1.5+i*2.44)*.37;m.rotation.x=.12+.085*Math.cos(elapsed*2+i);});
    renderer.render(scene,camera);
  }
  return {canvas,resize,render,dispose(){
    scene.traverse(m=>{if(m.isMesh){m.geometry.dispose();m.material.dispose();}});
    panels.forEach(t=>t.dispose());renderer.dispose();renderer.forceContextLoss();canvas.remove();
  }};
}

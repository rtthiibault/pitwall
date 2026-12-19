/* Présentation uniquement. Aucune écriture dans la course, aucun tirage du moteur. */
import * as T from 'three';

export function cause(reason){
  const key=String(reason).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
  if(/accident|collision|crash|accrochage/.test(key))return 'crash';
  if(/roue|crevaison|pneu|suspension|puncture|wheel/.test(key))return 'wheel';
  if(/frein|brake/.test(key))return 'brakes';
  if(/moteur|power unit|engine|^pu$/.test(key))return 'engine';
  if(/surchauff|overheat/.test(key))return 'brakes';
  return 'safety';
}

// Le changement de géométrie est réversible si un ordre du muret recalcule le tour.
function damage(m,type){
  const data=m.userData,part=type==='crash'?'wing':type==='wheel'?'wheel':null;
  if((data.damage||null)===part)return;
  const pos=m.geometry.attributes.position,a=pos.array;
  if(data.original)a.set(data.original);
  data.damage=part;
  if(part){
    data.original??=a.slice();
    for(const [start,end] of data.parts[part]){
      for(let j=start;j<end;j+=3){
        if(part==='wing'){a[j]=.85;a[j+1]=.29;a[j+2]=0;}
        else{
          const x=a[j]-.79,z=a[j+2]-.52;
          a[j]=.79+.77*x-.64*z;
          a[j+1]*=.56;
          a[j+2]=.61+.64*x+.77*z;
        }
      }
    }
  }
  pos.needsUpdate=true;m.geometry.computeVertexNormals();
}

const parking=new WeakMap();
export function approach(model,d,normal){
  if(!d.pull)return normal;
  const p=d.c.x.out.lap-1+d.c.k;
  const crash=cause(d.c.x.out.why)==='crash';
  // Test local à l'arrêt, puis mémorisation sur le marqueur de rendu.
  const c=d.c;
  let spot=parking.get(c);
  if(!spot||spot.crash!==crash){
    const bend=Math.sin(model.sample(p+.009).angle-model.sample(p-.009).angle);
    const side=Math.abs(bend)>.06?-Math.sign(bend):(c.x.i%2?1:-1);
    const margin=crash?1.32:1.49;
    const clear=s=>{
      const a=model.sample(p,s*margin),yaw=a.angle+s*(crash?.41:.1);
      return !model.pads.some(b=>{
        const dx=b.x-a.x,dz=b.z-a.z;
        if(dx*dx+dz*dz>6)return false;
        const u=Math.cos(yaw),v=Math.sin(yaw),pad=b.width/2+.1;
        return Math.abs(dx*u+dz*v)<.91+pad&&Math.abs(dz*u-dx*v)<.54+pad;
      });
    };
    const sign=clear(side)||!clear(-side)?side:-side;
    spot={crash,offset:sign*margin};parking.set(c,spot);
  }
  return T.MathUtils.lerp(normal,spot.offset,d.pull*d.pull*(3-2*d.pull));
}

export function incidents(el,canvas,scene,project,low,reduced){
  const points=[],hits=[],temp=new T.Object3D(),v=new T.Vector3(),colour=new T.Color();
  let selected,down,clock=0,metal,discs,smoke;
  const tip=document.createElement('div');
  tip.className='pw-incident';tip.hidden=true;tip.setAttribute('role','status');
  el.append(tip);
  function batch(geometry,count){
    const m=new T.InstancedMesh(geometry,new T.MeshBasicMaterial(),count);
    m.frustumCulled=false;m.count=0;scene.add(m);return m;
  }
  function stamp(group,parent,x,y,z,w,h,d,c,angle=0){
    temp.position.set(x,y,z);temp.scale.set(w,h,d);temp.rotation.set(group===discs?Math.PI/2:0,angle,0,'YXZ');
    temp.updateMatrix();temp.matrix.premultiply(parent.matrix);
    group.setMatrixAt(group.count,temp.matrix);group.setColorAt(group.count++,colour.set(c));
  }
  function puff(m,x,y,z,index,total){
    const t=(clock*.56+index/total)%1;
    v.set(x-.72*t+.24*t*Math.sin(7*index+clock),y+2.94*t,z+.58*t+.21*t*Math.cos(index*2)).applyMatrix4(m.matrix);
    points.push(v.x,v.y,v.z,t);
  }
  function plume(){
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.BufferAttribute(new Float32Array(32*16*3),3));
    geo.setAttribute('age',new T.BufferAttribute(new Float32Array(32*16),1));
    const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{height:{value:1}},
      vertexShader:`attribute float age;varying float t;uniform float height;
        void main(){t=age;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        gl_PointSize=clamp(height*projectionMatrix[1][1]*(.19+.68*t),2.,80.);}`,
      fragmentShader:`varying float t;void main(){
        float alpha=(1.-smoothstep(.06,.5,length(gl_PointCoord-.5)))*(.64-.62*t);
        gl_FragColor=vec4(vec3(.53,.56,.61)+.36*t,alpha);}`});
    const p=new T.Points(geo,mat);p.frustumCulled=false;scene.add(p);return p;
  }
  function begin(dt){
    if(!reduced.matches)clock+=dt;
    hits.length=points.length=0;
    for(const g of [metal,discs])if(g)g.count=0;
  }
  function place(m,d,offset){
    const x=d.c.x,out=x.out;
    if(!out||!['crash','mech'].includes(d.state)){damage(m,null);return;}
    const reason=out.why||out.dnfReason||x.dnfReason||'Abandon';
    const type=cause(reason),side=Math.sign(offset);
    m.rotation.y-=side*(type==='crash'?.41:type==='wheel'?.22:.07);
    if(type==='wheel')m.rotateX(.1);
    damage(m,type);m.updateMatrix();
    hits.push({m,x,reason,type});
    const n=low?8:16;
    if(type==='engine'){
      for(let j=0;j<n;j++)puff(m,-.55,.69,0,j,n);
      if(!/surchauff|overheat/i.test(reason))return;
    }
    if(type==='brakes'){
      discs??=batch(new T.CylinderGeometry(1,1,1,10),128);
      for(const s of [-1,1])for(const a of [-.74,.79]){
        stamp(discs,m,a,.25,s*.69,.144,.044,.144,0xff4815);
        for(let j=0;j<n/4;j++)puff(m,a,.36,s*.57,j,n/4);
      }
      return;
    }
    metal??=batch(new T.BoxGeometry(),256);
    if(type==='crash'){
      for(let j=0;j<7;j++)stamp(metal,m,1.08+Math.sin(j*4)*.68,.04,Math.cos(j*2.7)*.81,j===0?.73:.21,.08,.134,j%3?0x202437:d.c.col,j*2.24);
    }else if(type==='engine')stamp(metal,m,-.83,.56,0,.24,.14,.33,0xff8522);
    else if(reduced.matches||clock%1<.52)stamp(metal,m,-1.19,.47,0,.12,.19,.38,0xff2311);
  }
  function finish(){
    for(const g of [metal,discs])if(g){
      g.visible=g.count>0;g.instanceMatrix.needsUpdate=true;g.instanceColor.needsUpdate=true;
    }
    if(points.length){
      smoke??=plume();smoke.visible=true;
      const {position,age}=smoke.geometry.attributes;
      for(let i=0;i<points.length;i+=4){
        position.setXYZ(i/4,points[i],points[i+1],points[i+2]);age.setX(i/4,points[i+3]);
      }
      position.needsUpdate=age.needsUpdate=true;
      smoke.geometry.setDrawRange(0,points.length/4);smoke.material.uniforms.height.value=canvas.height;
    }else if(smoke)smoke.visible=false;
  }
  function popup(){
    const hit=hits.find(h=>h.m===selected);
    tip.hidden=!hit;
    if(!hit)return;
    const {x,reason,m}=hit,[u,v]=project(m.position);
    const team=x.c.chassisId||x.driver?.teamId;
    const message=[x.driver?.name||x.name,F1.manager?.TEAM_NAME?.[team]||F1.teamShort?.(team)||team,'Tour '+x.out.lap,reason].filter(Boolean).join(' · ');
    if(tip.textContent!==message)tip.textContent=message;
    tip.style.left=Math.max(4,Math.min(el.clientWidth-tip.offsetWidth-4,u-tip.offsetWidth/2))+'px';
    const above=v-tip.offsetHeight-98;
    tip.style.top=Math.max(4,Math.min(el.clientHeight-tip.offsetHeight-4,above>=0?above:v+38))+'px';
  }
  function pick(e){
    const rect=canvas.getBoundingClientRect();
    let radius=e.pointerType==='touch'?29:19;
    selected=null;
    for(const {m} of hits){
      const [x,y]=project(m.position),dx=e.clientX-rect.left-x,dy=e.clientY-rect.top-y;
      const distance=Math.min(Math.hypot(dx,dy),Math.hypot(dx,dy+18),Math.hypot(dx,dy-18));
      if(distance<radius){radius=distance;selected=m;}
    }
    popup();
  }
  const events=new AbortController();
  const on=(key,fn)=>canvas.addEventListener(key,fn,{signal:events.signal});
  on('pointerdown',e=>{down=e.isPrimary?e:null;});
  on('pointerup',e=>{if(down&&Math.hypot(e.x-down.x,e.y-down.y)<6)pick(e);down=null;});
  on('pointermove',e=>{if(!e.buttons&&e.pointerType==='mouse')pick(e);});
  on('pointerleave',e=>{if(e.pointerType==='mouse'){selected=null;popup();}});
  return {begin,place,finish,popup,dispose(){events.abort();tip.remove();metal?.dispose();discs?.dispose();}};
}

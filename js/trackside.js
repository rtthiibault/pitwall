import * as T from 'three';

// Une seule texture pour les repères de distance et le panneau de direction de course.
const flags={green:['VERT','#3cff95'],yellow:['JAUNE','#ffd423'],sc:['SC','#ffd423'],vsc:['VSC','#ffd423'],flag:['FIN','#fff']};
export function trackside(scene,{pads,boards,night}){
  const transform=new T.Object3D();
  const wall=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshLambertMaterial({emissive:night?0x19121d:0}),pads.length);
  pads.forEach(({x,y,z,angle,width,color},i)=>{
    transform.position.set(x,y,z);
    transform.rotation.set(0,-angle,0);transform.scale.set(width,.87,.31);
    transform.updateMatrix();wall.setMatrixAt(i,transform.matrix);wall.setColorAt(i,new T.Color(color));
  });
  const canvas=document.createElement('canvas');canvas.width=512;canvas.height=64;
  const ctx=canvas.getContext('2d'),texture=new T.CanvasTexture(canvas);
  texture.colorSpace=T.SRGBColorSpace;
  function paint(slot,label,colour){
    const x=slot*128;
    ctx.fillStyle='#101629';ctx.fillRect(x,0,128,64);
    ctx.fillStyle=colour;ctx.fillRect(x+5,5,118,54);
    ctx.fillStyle='#101629';ctx.textAlign='center';ctx.textBaseline='middle';
    ctx.font='900 '+(label.length>3?31:47)+'px sans-serif';ctx.fillText(label,x+64,34,112);
  }
  ['150','100','50'].forEach((t,i)=>paint(i,t,'#faf6e9'));
  const geo=new T.PlaneGeometry(1.37,.685);
  geo.setAttribute('slot',new T.InstancedBufferAttribute(new Float32Array(boards.map(b=>b.slot)),1));
  const mat=new T.MeshBasicMaterial({map:texture,side:T.DoubleSide});
  mat.onBeforeCompile=s=>{
    s.vertexShader='attribute float slot;\n'+s.vertexShader.replace('#include <uv_vertex>','#include <uv_vertex>\n vMapUv.x=(slot+vMapUv.x)*.25;');
    s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>',`
      if(!gl_FrontFacing){
        vec2 uvBack=vec2((floor(vMapUv.x*4.)+1.-fract(vMapUv.x*4.))*.25,vMapUv.y);
        diffuseColor*=texture2D(map,uvBack);
      }else{
        #include <map_fragment>
      }`);
  };
  const signs=new T.InstancedMesh(geo,mat,boards.length);
  transform.scale.setScalar(1);
  boards.forEach(({x,y,z,angle},i)=>{
    transform.position.set(x,y,z);transform.rotation.set(-.31,-angle-Math.PI/2,0,'YXZ');
    transform.updateMatrix();signs.setMatrixAt(i,transform.matrix);
  });
  scene.add(wall,signs);
  let shown;
  return {update(key){
    const flag=flags[key]||flags.green;
    if(shown===flag)return;
    shown=flag;paint(3,...flag);texture.needsUpdate=true;
  },dispose(){wall.dispose();signs.dispose();texture.dispose();}};
}

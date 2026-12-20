const {chromium}=require('playwright');
const fs=require('node:fs');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
 try{
  const p=await b.newPage();
  await p.route('**/studio.html',r=>r.fulfill({contentType:'text/html',body:'<script type="importmap">{"imports":{"three":"./assets/vendor/three.module.min.js"}}</script>'}));
  await p.goto(new URL('studio.html',process.env.PITWALL_URL||'http://localhost:3000/').href);
  const pictures=await p.evaluate(async()=>{
    const T=await import('three'),{drivers,bust}=await import('./scripts/driver-models.js');
    const renderer=new T.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true});
    renderer.setSize(480,480);
    const scene=new T.Scene(),camera=new T.OrthographicCamera(-2.01,2.01,2.06,-1.96,.1,30);
    camera.position.set(0,0,9);
    scene.add(new T.HemisphereLight(0xfffaff,0xffdcc4,1.55));
    for(const [x,y,z,c,i] of [[-5,6,6,0xffefd7,2.22],[4,2,2,0xaedaff,1.11],[0,3,-4,0xffeac4,4.2]]){
      const l=new T.DirectionalLight(c,i);l.position.set(x,y,z);scene.add(l);
    }
    const result={};
    for(const id of Object.keys(drivers)){
      const model=bust(id);scene.add(model);renderer.render(scene,camera);
      result[id]=renderer.domElement.toDataURL('image/webp',.94).split(',')[1];
      scene.remove(model);model.traverse(m=>{m.geometry?.dispose();m.material?.dispose();});
    }
    renderer.dispose();return result;
  });
  fs.mkdirSync('assets/grid',{recursive:true});
  for(const [id,data] of Object.entries(pictures))fs.writeFileSync('assets/grid/'+id+'.webp',Buffer.from(data,'base64'));
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});

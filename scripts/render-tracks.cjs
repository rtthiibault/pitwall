/* Depuis la racine du site servi en local, node scripts/render-tracks.cjs [id...].
   Même maillage et même caméra que dans l'explorateur interactif. */
const {chromium}=require('playwright');
const fs=require('node:fs');
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
  try {
    const page=await browser.newPage();
    await page.route('**/studio.html',r=>r.fulfill({contentType:'text/html',body:`<script type="importmap">{"imports":{"three":"./assets/vendor/three.module.min.js"}}</script>
      <script src="js/circuits.js"></script><script src="js/racemap.js"></script><script src="js/atlas.js"></script>`}));
    await page.goto(new URL('studio.html',process.env.PITWALL_URL||'http://localhost:3000/').href);
    const ids=process.argv.length>2?process.argv.slice(2):await page.evaluate(()=>Object.keys(F1.atlas.venues));
    fs.mkdirSync('assets/circuits',{recursive:true});
    for(const id of ids) {
      const [data,count]=await page.evaluate(async id=>{
        if(!F1.atlas.has(id))throw Error(id);
        const {world}=await import('./js/trackview.js');
        const view=world(id,{poster:true});
        view.size(1152,680);view.draw();
        const data=view.renderer.domElement.toDataURL('image/webp',.94).split(',')[1];
        const count=view.renderer.info.render.triangles;
        view.dispose();
        return [data,count];
      },id);
      console.log(id,count);
      fs.writeFileSync('assets/circuits/'+id+'.webp',Buffer.from(data,'base64'));
    }
  }finally{await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});

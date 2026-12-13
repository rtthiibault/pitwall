/* Vues fixes du QG pour les appareils sans WebGL. Même caméra et mêmes fichiers GLB qu’en jeu. */
const fs = require('node:fs');
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,
    args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
  try {
    const p = await b.newPage();
    p.on('pageerror',console.error);
    await p.route('**/studio.html', r=>r.fulfill({ contentType:'text/html',body:`<script type="importmap">{"imports":{"three":"./assets/vendor/three.module.min.js"}}</script>
      <script src="js/visuals.js"></script><script src="js/manager.js"></script><script type="module" src="js/car3d.js"></script>` }));
    await p.goto(new URL('studio.html',process.env.PITWALL_URL||'http://localhost:3000/').href);
    await p.evaluate(()=>F1.car3d.prepare());
    await p.waitForFunction(()=>F1.car3d.ready);
    fs.mkdirSync('assets/showroom',{recursive:true});
    const ids=process.argv.length>2 ? process.argv.slice(2) : await p.evaluate(()=>Array.from(new Set(F1.manager.GRID.map(g=>g[3]))));
    for (const id of ids) {
      const png=await p.evaluate(async team=>{
        await F1.car3d.ensure(team);
        const canvas=document.createElement('canvas'),img=new Image();
        canvas.width=1440;canvas.height=600;
        img.src=F1.car3d.snapshot(team,{view:'studio',w:canvas.width,h:canvas.height});
        await img.decode();canvas.getContext('2d').drawImage(img,0,0);
        return canvas.toDataURL('image/webp',.94).split(',')[1];
      },id);
      fs.writeFileSync('assets/showroom/'+id+'.webp',Buffer.from(png,'base64'));
      console.log(id,png.length);
    }
  } finally {await b.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});

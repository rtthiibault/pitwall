/* Lancer depuis la racine du site servi en local. node scripts/render-parts.cjs [id...]
   Chaque fichier contient la série d'origine à Mk V pour un seul composant. */
const {chromium}=require('playwright');
const fs=require('node:fs');
const assert=require('node:assert/strict');
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
  try {
    const page=await browser.newPage();
    await page.route('**/studio.html',r=>r.fulfill({contentType:'text/html',body:`<script type="importmap">{"imports":{"three":"./assets/vendor/three.module.min.js"}}</script>
      <script src="js/manager.js"></script>`}));
    await page.goto(new URL('studio.html',process.env.PITWALL_URL||'http://localhost:3000/').href);
    const ids=process.argv.length>2?process.argv.slice(2):await page.evaluate(()=>F1.manager.RD_PARTS.map(p=>p.id));
    fs.mkdirSync('assets/parts',{recursive:true});
    await page.evaluate(async()=>{window.view=(await import('./js/workshop.js')).studio(true);});
    for(const id of ids) {
      const [data,count]=await page.evaluate(id=>{
        const w=384,h=244;
        const sheet=document.createElement('canvas'), levels=F1.manager.MAX_LV+1;
        sheet.width=w*levels;sheet.height=h;
        const ctx=sheet.getContext('2d'), distinct=new Set();
        for(let l=0;l<levels;l++) {
          view.show(id,[l]);
          view.draw(w,h,[l]);
          ctx.drawImage(view.canvas,w*l,0);
          const pixels=ctx.getImageData(w*l,0,w,h).data;
          let visible=0;
          for(let i=3;i<pixels.length;i+=4)if(pixels[i]>127)visible++;
          if(visible<w*h*.008)throw Error('Rendu vide pour '+id+' / '+l);
          distinct.add(view.canvas.toDataURL());
        }
        return [sheet.toDataURL('image/webp',.94).split(',')[1],distinct.size];
      },id);
      console.log(id,count);
      assert.equal(count,6,'Six maquettes distinctes pour '+id);
      fs.writeFileSync('assets/parts/'+id+'.webp',Buffer.from(data,'base64'));
    }
    await page.evaluate(()=>view.dispose());
  }finally{await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});

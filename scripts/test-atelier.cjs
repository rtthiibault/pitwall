/* Profils locaux, sans requête vers le backend. */
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const root=new URL(process.env.PITWALL_URL||'http://localhost:3000/');
async function check(gl){
 const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:gl?
   ['--enable-unsafe-swiftshader','--use-angle=swiftshader']:['--disable-webgl']});
 try{
   const p=await b.newPage({viewport:{width:360,height:874},reducedMotion:'reduce'});
   const errors=[];
   p.setDefaultTimeout(90000);
   p.on('pageerror',e=>errors.push(e.message));
   p.on('response',r=>{if(r.status()>=400&&/assets\/(flags|f1)\//.test(r.url()))errors.push(r.url());});
   await p.route('**/*',r=>new URL(r.request().url()).origin===root.origin?r.continue():r.abort());
   await p.addInitScript(()=>localStorage.setItem('pitwall:low','1'));
   await p.goto(new URL('#/parametres',root).href,{waitUntil:'domcontentloaded'});
   await p.waitForFunction(()=>window.F1?.state?.f1);
   await p.waitForSelector('#lights',{state:'detached'});
   const count=await p.evaluate(()=>{
     const {manager,state,store,partners}=F1,mk=manager.market(state.f1);
     store.setName('Atelier');
     const [d,mate]=mk.drivers.sort((a,b)=>a.price-b.price);
     store.buyDriver(d);store.buyMate(mate,mate.price);
     const m=store.mgr();
     m.chassis={id:'mercedes',name:'Mercedez',price:100};
     m.garage={crew:5,guns:4,tyrerack:3};
     m.aeroEng={fw:{c:1,t:2}};
     m.sponsors={main:{id:'blockvault',done:0,hits:0},sub:{id:'dumas',done:0,hits:0}};
     const logos=new Set(manager.SPONSORS.flatMap(s=>[false,true].map(c=>partners.decal(s,c).toDataURL())));
     location.hash='#/manager/aero';return logos.size;
   });
   assert.equal(count,28);
   async function ready(tab){
     await p.waitForSelector('.fm[data-section="'+tab+'"] .atelier-view'+(gl?'.studio-ready':''));
     const cfg=JSON.parse(decodeURIComponent(await p.getAttribute('.atelier-view','data-atelier')));
     assert.equal(cfg.team,'mercedes');assert.equal(cfg.livery.main.id,'blockvault');
     assert.equal(await p.locator('.atelier canvas').count(),Number(gl));
     assert.equal(await p.locator('.atelier-wait image').count(),2);
     assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),tab);
     if(process.env.PITWALL_SHOTS)await p.locator('.atelier').screenshot({path:process.env.PITWALL_SHOTS+'/'+tab+gl+'.png'});
   }
   await ready('aero');
   const cid=await p.getAttribute('.flow-panel','data-course');
   await p.locator('.flow-adjust input').press('ArrowRight');
   assert.deepEqual(await p.evaluate(id=>F1.store.aeroVals(id),cid),[.51,.5,.5,.5,.5]);
   const center=Number(await p.getAttribute('[data-center]','data-center'));
   await p.click('[data-center]');
   assert.equal(await p.evaluate(id=>F1.store.aeroVals(id)[0],cid),center/100);
   if(gl){
     await p.click('.atelier [data-studio=pause]');
     await p.waitForTimeout(360);
     await p.click('.atelier [data-studio=pause]');
     await p.click('.atelier [data-studio=camera]');
     assert.match(await p.textContent('.atelier [data-studio=camera]'),/Trois quarts/);
   }else{
     for(const id of ['rw','rh','su','co']){
       await p.click('.aes[data-s="'+id+'"]');
       await p.locator('.flow-adjust input').press('ArrowLeft');
     }
     assert.deepEqual(await p.evaluate(id=>F1.store.aeroVals(id).slice(1),cid),[.49,.49,.49,.49]);
   }
   await p.evaluate(()=>location.hash='#/manager/garage');
   await ready('garage');
   await p.click('.arc-zones [data-z=eng]');
   await p.waitForSelector('.rd-tab.on[data-z=eng]');
   assert.deepEqual(errors,[]);
   console.log('Soufflerie, réglages, sponsors et garage validés, WebGL',gl);
 }finally{await b.close();}
}
check(false).then(()=>check(true)).catch(e=>{console.error(e);process.exitCode=1;});

/* Scènes de présentation et offres. Profil jetable, aucune requête hors origine. */
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const root=new URL(process.env.PITWALL_URL||'http://localhost:3000/');
(async()=>{
  const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,
    args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
  try{
    const p=await b.newPage({viewport:{width:1366,height:850},reducedMotion:'reduce'});
    p.setDefaultTimeout(75000);
    const errors=[];
    p.on('pageerror',e=>errors.push(e.message));
    await p.route('**/*',r=>new URL(r.request().url()).origin===root.origin?r.continue():r.abort());
    await p.addInitScript(()=>localStorage.setItem("pitwall:low","1"));
    await p.goto(root.href,{waitUntil:'domcontentloaded'});
    await p.waitForSelector('#lights',{state:'detached'});
    await p.waitForSelector('.studio-home.studio-ready');
    assert.match(await p.getAttribute('[data-studio=pause]','aria-label'),/Animer/);
    console.log('Accueil 3D prêt');
    const views=new Set();
    for(let i=0;i<3;i++){
      await p.click('[data-studio=camera]');
      views.add(await p.textContent('[data-studio=camera]'));
    }
    assert.equal(views.size,3);
    await p.click('[data-studio=pause]');
    assert.match(await p.getAttribute('[data-studio=pause]','aria-label'),/Suspendre/);
    await p.evaluate(()=>{
      const {manager,store,state}=F1,mk=manager.market(state.f1);
      store.setName('Studio');
      const car=mk.chassis.filter(c=>manager.teamLeagueReq(c.id)<=0).sort((a,b)=>a.price-b.price)[0];
      const [d,mate]=mk.drivers.sort((a,b)=>a.price-b.price);
      store.buyChassis(car);store.buyDriver(d);store.buyMate(mate,mate.price);
      location.hash='#/manager/muret';
    });
    await p.waitForSelector('.studio-stage.studio-ready');
    assert.equal(await p.locator('.studio-bays .wbay').count(),5);
    console.log('Muret prêt');
    const seat=p.locator('.studio-bays .wbay').last(),role=await seat.getAttribute('data-r');
    const stage=p.locator('.studio-stage canvas');
    const box=await stage.boundingBox();
    await stage.click({position:{x:box.width*.86,y:box.height*.66}});
    await p.waitForSelector('.studio-ready[data-wall="'+role+'"]');
    assert.equal(await seat.getAttribute('aria-pressed'),'true');
    await p.locator('.studio-bays .wbay').first().click();
    await p.waitForSelector('.studio-stage.studio-ready');
    await p.evaluate(()=>location.hash='#/manager/sponsors');
    await p.waitForSelector('.sp-grid .brand-sign');
    const brands=await p.locator('.sp-grid .brand-sign svg').evaluateAll(nodes=>nodes.map(n=>n.innerHTML));
    assert.equal(new Set(brands).size,14);
    console.log('Sponsors prêts');
    for(const width of [1440,390,320]){
      await p.setViewportSize({width,height:860});
      assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'Largeur '+width);
    }
    await p.click('[data-offer=sub]');
    await p.click('[data-offer=available]');
    assert.equal(await p.locator('.sp-card.locked:visible').count(),0);
    assert.equal(await p.locator('.sp-card [data-slot=main]:visible').count(),0);
    await p.locator('.sp-card [data-slot=sub]:visible').first().click();
    await p.waitForSelector('.sp-slot .brand-sign.compact');
    assert.deepEqual(errors,[]);
    console.log('Caméras, pause, postes, 14 identités et signature secondaire validés.');
  }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});

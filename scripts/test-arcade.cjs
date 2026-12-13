/* Playwright, avec un serveur local à la racine du dépôt. Profil éphémère, réseau externe coupé. */
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const root=new URL(process.env.PITWALL_URL||'http://localhost:3000/');
async function check(gl) {
  const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:gl?
    ['--enable-unsafe-swiftshader','--use-angle=swiftshader']:['--disable-webgl']});
  try {
    const p=await b.newPage({viewport:{width:1366,height:900},locale:'fr-FR'});
    p.setDefaultTimeout(60000);
    const errors=[];
    p.on('pageerror',e=>{errors.push(e.message);console.log(e.message);});
    p.on('response',r=>{if(r.status()>=400&&/\/(parts|photos|portraits)\//.test(r.url()))errors.push(r.url());});
    await p.route('**/*',r=>{
      const u=new URL(r.request().url());
      if(u.pathname.includes('/assets/arcade/'))errors.push(r.request().url());
      if(u.origin!==root.origin||u.pathname.endsWith('.glb'))return r.abort();
      return r.continue();
    });
    const shot=async n=>{if(process.env.PITWALL_SHOTS)await p.screenshot({path:process.env.PITWALL_SHOTS+'/'+n+'.jpg',quality:92});};
    const wait=async()=>{
      await p.waitForSelector('.pit-hero');
      await p.waitForSelector('#lights',{state:'detached'});
    };
    const screen=async width=>{
      await p.setViewportSize({width,height:900});
      await p.waitForTimeout(140);
      assert.ok(await p.evaluate(()=>document.body.scrollWidth<=innerWidth),'Débordement sur '+p.url());
    };
    const lab=async()=>{
      await p.waitForSelector(gl?'.lab.interactive canvas':'.lab-stills');
      if(!gl)await p.waitForFunction(()=>document.querySelector('.lab-change')?.textContent.includes('Vues fixes'));
      await p.locator('#rdLab').evaluate(el=>el.scrollIntoView({block:'start'}));
    };
    // Un ancien choix de décor ne doit jamais masquer les photos.
    await p.addInitScript(()=>{
      localStorage.setItem('pitwall:arcade:active','true');
      localStorage.setItem('pitwall:arcade:hero','"nuit"');
    });
    await p.goto(root.href,{waitUntil:'domcontentloaded'});
    await wait();
    const checkPhoto=async(key,author)=>{
      assert.equal(await p.getAttribute('.pit-scene','src'),'assets/photos/'+key+'.jpg');
      await p.locator('.pit-scene').evaluate(img=>img.decode());
      assert.ok((await p.textContent('.pit-credit')).includes(author));
    };
    await checkPhoto('spielberg','Lukas Raich');
    await shot('photo-home');
    for(const [key,author] of [['singapour','Liauzh'],['zandvoort','Steffen Prößdorf'],['monza','Gzzz'],['spielberg','Lukas Raich'],['singapour','Liauzh']]){
      await p.click('[data-pit=photo-next]');
      await checkPhoto(key,author);
    }
    await p.click('.pit-flash .arc-open');
    for(let i=0;i<5;i++){
      await p.click('[data-arc=group][data-group="'+i+'"]');
      const thumbs=await p.locator('.arc-tile img').evaluateAll(imgs=>Promise.all(imgs.map(async img=>{
        img.loading='eager';await img.decode();
        return img.getAttribute('src');
      })));
      assert.ok(thumbs.length&&thumbs.every(src=>/^assets\/photos\/[a-z]+\.jpg$/.test(src)));
    }
    await p.click('[data-arc=group][data-group="2"]');
    await p.click('[data-path="manager/rd"]');
    await p.waitForTimeout(250);await shot('arc-launcher');
    await p.keyboard.press('Escape');
    await p.reload({waitUntil:'domcontentloaded'});await wait();
    await checkPhoto('singapour','Liauzh');
    await p.click('.arc-pins a[href="#/manager/rd"]');
    await lab();
    assert.equal(await p.locator('[data-action=rd-buy]').count(),0);
    const piece=id=>p.locator('[data-piece="'+id+'"]');
    const on=id=>p.waitForSelector('.lab[data-item="'+id+'"]');
    const search=p.locator('.lab input[type=search]');
    const filter=p.locator('.lab select');
    assert.equal(await p.locator('.lab-part:visible').count(),15);
    assert.equal(await p.locator('.lab-levels button:visible').count(),6);
    await filter.selectOption('all');
    assert.equal(await p.locator('.lab-part:visible').count(),65);
    await search.fill('ecopes');
    assert.equal(await p.locator('.lab-part:visible').count(),1);
    await search.press('Enter');
    await on('brake_ducts');
    assert.equal(await p.locator('[data-action=rd-buy]').count(),0);
    await search.fill('absente');
    await p.click('[data-lab=clear]');
    assert.equal(await p.locator('.lab-part:visible').count(),65);
    await search.fill('turbo');
    await piece('turbo').click();
    await on('turbo');
    await p.waitForSelector('#rdTabs .on[data-c=pu]');
    await search.fill('');
    await p.click('[data-lab=prev]');
    await on('ice');
    await p.click('[data-lab=next]');
    await on('turbo');
    await lab();
    await p.click('[data-level="5"]');
    await p.waitForSelector('.lab[data-target="5"]');
    await screen(390);
    await p.click('[data-lab=expand]');
    await p.waitForSelector('.lab-zoom[open]');
    await p.waitForTimeout(600);
    await shot('arc-big-'+gl);
    await p.click('[data-lab=browse]');
    assert.equal(await p.locator('.lab-part:visible').count(),65);
    await search.fill('beam wing');
    await piece('beam_wing').click();
    await on('beam_wing');
    assert.equal(await p.locator('.lab-zoom[open] .lab-view:visible').count(),1);
    await p.click('[data-lab=browse]');
    await p.keyboard.press('Escape');
    await p.waitForSelector('.lab-zoom[open] .lab-view');
    await p.keyboard.press('Escape');
    await p.waitForSelector('.lab-zoom',{state:'detached'});
    await screen(1366);
    await p.click('[data-lab=compare]');
    assert.equal(await p.locator('.lab-data:visible').count(),1);
    await p.click('[data-lab=compare]');
    if(gl){
      const onScreen=()=>p.locator('.lab-space canvas').screenshot();
      const base=await onScreen();
      await p.click('[data-lab=explode]');
      await p.waitForTimeout(800);
      assert.notDeepEqual(await onScreen(),base);
      await p.click('[data-lab=reset]');
      await p.focus('.lab canvas');
      await p.keyboard.press('ArrowLeft');
      await p.waitForTimeout(650);
      assert.notDeepEqual(await onScreen(),base);
    }
    await p.evaluate(()=>{
      const {manager,state,store}=window.F1, mk=manager.market(state.f1);
      const [d,mate]=mk.drivers.sort((a,b)=>a.price-b.price);
      const ch=mk.chassis.filter(c=>manager.teamLeagueReq(c.id)<=0).sort((a,b)=>a.price-b.price)[0];
      store.setName('Test Pitwall');
      for(const mode of ['career','base']){
        store.setMode(mode);store.buyDriver(d);store.buyMate(mate,mate.price);store.buyChassis(ch);
      }
      location.hash='#/carriere/rd';
    });
    await p.waitForSelector('.crx-nav');
    await lab();
    await p.click('[data-c=aero]');
    await p.waitForSelector('.lab[data-item=fw_main]');
    await lab();
    await shot('arc-wing');
    const before=await p.evaluate(()=>F1.store.mgr().pc);
    await p.click('[data-level="5"]');
    assert.equal(await p.evaluate(()=>F1.store.mgr().pc),before);
    await p.click('[data-action=rd-buy][data-mode=safe]');
    await p.waitForSelector('.lab[data-lv="1"][data-target="2"]');
    assert.ok(await p.evaluate(()=>F1.store.mgr().pc)<before);
    if(!gl){
      // Seul le profil local du test est modifié. On avance le compte à rebours
      // pour contrôler le montant restant et le passage de la pièce à Mk II.
      await p.click('[data-action=rd-buy][data-mode=safe]');
      await p.waitForSelector('.tj.run');
      assert.match(await p.locator('.lab-report').innerText(),/Déjà en fabrication/);
      await p.click('[data-level="5"]');
      assert.match(await p.locator('.lab-report').innerText(),/Après installation/);
      await p.evaluate(()=>{
        const end=Date.now()-1;
        F1.store.tunnel().jobs[0].end=end;
        document.querySelector('.tj.run').dataset.end=end;
      });
      await p.click('[data-action=rd-install]');
      await p.waitForSelector('.lab[data-lv="2"]');
    }
    const saved=()=>p.evaluate(()=>JSON.stringify([F1.store.mgr().pc,F1.store.mgr().parts,F1.store.tunnel()]));
    const snapshot=await saved();
    await p.click('.rd-card.locked[data-p=beam_wing]');
    await on('beam_wing');
    await lab();
    assert.equal(await p.locator('[data-action=rd-buy]').count(),0);
    await p.click('[data-level="5"]');
    await p.click('[data-lab=expand]');
    await p.waitForSelector('.lab-zoom[open]');
    if(gl){
      await p.click('[data-lab=explode]');
      await p.evaluate(()=>{window.labCanvas=document.querySelector('.lab canvas');});
    }
    await p.setViewportSize({width:1440,height:536});
    // Le redimensionnement de la vue WebGL et le recentrage de la liste sont asynchrones.
    await p.waitForFunction(()=>{
      const el=document.querySelector('.lab-list');
      const list=el.getBoundingClientRect(),selected=el.querySelector('[aria-current=true]').getBoundingClientRect();
      return el.clientHeight>180&&selected.top>=list.top-1&&selected.bottom<=list.bottom+1;
    },null,{timeout:10000});
    await shot('lab-compact-'+gl);
    await p.click('[data-lab=prior]');
    await on('nose');
    await p.waitForSelector('.lab-zoom[open]');
    await filter.selectOption('available');
    assert.equal(await piece('beam_wing').isVisible(),false);
    await filter.selectOption('chassis');
    await piece('susp_f').click();
    await on('susp_f');
    if(gl){
      assert.ok(await p.evaluate(()=>document.querySelector('.lab canvas')===window.labCanvas));
      assert.equal(await p.getAttribute('[data-lab=explode]','aria-pressed'),'true');
    }
    assert.equal(await saved(),snapshot);
    await p.keyboard.press('Escape');
    await p.waitForSelector('.lab-zoom',{state:'detached'});
    await screen(1366);
    await p.click('[data-c=aero]');
    await on('fw_main');
    await lab();
    await p.evaluate(()=>{location.hash='#/manager/rd';});
    await p.waitForSelector('.hq-rail');
    await p.waitForSelector('.lab[data-lv="0"]');
    await lab();
    await p.evaluate(()=>window.scrollTo(0,0));
    await p.waitForSelector('.toasts>*',{state:'detached'});await shot('arc-team');
    await p.click('.arc-summary');
    await p.waitForSelector('.hq-hud');
    await p.click('.arc-summary');
    for(const width of [390,320,768,1024,1366]) {
      await screen(width);
      if(width===390)await shot('arc-fold');
    }
    await p.click('[data-action="rd-view"][data-v="car"]');
    await p.waitForSelector('.rd-stage .car3d');
    await p.click('[data-action="rd-view"][data-v="parts"]');
    await lab();
    await p.evaluate(()=>{location.hash='#/manager/garage';});
    await p.waitForSelector('.arc-zones');
    await p.locator('.garage-scene').scrollIntoViewIfNeeded();
    await shot('arc-box');
    await p.click('.arc-zones [data-z=eng]');
    await p.waitForSelector('.rd-tab.on[data-z=eng]');
    assert.equal(await p.locator('.lab canvas').count(),0);
    await p.keyboard.press('Alt+KeyK');
    await p.waitForSelector('#arc-menu[open]');
    await screen(390);
    await shot('arc-menu-phone');
    await p.keyboard.press('Escape');
    await p.evaluate(()=>{location.hash='#/';});
    await p.waitForSelector('.pit-hero');
    await p.click('[data-pit=photo-prev]');
    await checkPhoto('spielberg','Lukas Raich');
    await p.waitForTimeout(350);
    await shot('arc-phone');
    for (const selector of ['.pw-model','.pw-poster img']) {
      const count=await p.locator('.pit-home '+selector).evaluateAll(async elements=>{
        const imgs=elements.filter(el=>el.tagName==='IMG');
        for(const img of imgs){img.loading='eager';await img.decode();}
        return imgs.length;
      });
      assert.ok(count>=3);
    }
    assert.deepEqual(errors,[]);
    console.log('Photos, raccourcis, garage et comparateur validés',gl?'sous WebGL':'sans WebGL');
  } finally {await b.close();}
}
(async()=>{await check(false);await check(true);})().catch(err=>{console.error(err);process.exitCode=1;});

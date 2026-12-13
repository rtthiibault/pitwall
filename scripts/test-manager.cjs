/* Avec Playwright et un serveur local à la racine du dépôt. Profil éphémère, sans requête externe. */
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const root=new URL(process.env.PITWALL_URL||'http://localhost:3000/');
async function check() {
  const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--disable-webgl']});
  try {
    const p=await b.newPage({viewport:{width:1440,height:960},locale:'fr-FR',reducedMotion:'reduce'});
    p.setDefaultTimeout(15000);
    const errors=[];
    p.on('pageerror',e=>{errors.push(e.message);console.error(e.message);});
    await p.route('**/*',r=>new URL(r.request().url()).origin===root.origin?r.continue():r.abort());
    await p.goto(new URL('#/manager',root).href,{waitUntil:'domcontentloaded'});
    await p.waitForSelector('.fm-setup');
    await p.waitForSelector('#lights',{state:'detached'});
    const $=s=>p.locator(s);
    const shot=async n=>{if(process.env.PITWALL_SHOTS)await p.screenshot({path:process.env.PITWALL_SHOTS+'/manager-'+n+'.jpg',quality:90});};
    const size=async width=>{
      await p.setViewportSize({width,height:width<600?844:960});
      await p.waitForTimeout(100);
      assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),locationLabel(width));
    };
    const locationLabel=w=>p.url()+' @ '+w;
    const go=async tab=>{
      if(await $('.fm-all').isVisible())await p.click('.fm-all');
      await p.click('#fmNav a[href="#/manager/'+tab+'"]');
      await p.waitForSelector('.fm[data-section="'+tab+'"]');
      assert.equal(await $('#fmNav [aria-current=page]').count(),1);
    };
    const count=await p.evaluate(()=>F1.manager.market(F1.state.f1).chassis.length);
    const teams=new Set();
    for(let i=0;i<count;i++){
      teams.add(await $('.fm-studio').getAttribute('data-show'));
      await $('.fm-still').evaluate(img=>img.decode());
      assert.equal(await $('.fm-launch').getAttribute('href'),'#/manager/pilotes');
      await p.click('[data-fm-cycle="1"]');
    }
    assert.equal(teams.size,count);
    assert.equal(await $('.fm-studio').getAttribute('data-show'),[...teams][0]);
    assert.equal(await $('.fm-launch[data-action]').count(),0);
    await p.click('.fm-price');
    await p.waitForSelector('.fm-tools');
    assert.equal(await $('[data-fm-name]:visible').count(),1);
    assert.equal(await $('[data-fm-name]:visible').getAttribute('data-fm-id'),[...teams][0]);
    await go('ecurie');
    await p.click('.fm-launch');
    await p.waitForSelector('.fm-tools');
    await p.evaluate(()=>F1.store.setName('Test Pitwall'));
    // Recrutement via le jeu pour vérifier la transition vers le QG complet.
    await $('.fm-tools select').selectOption('low');
    await $('.fm-tools [aria-pressed]').click();
    await $('[data-action=m-buy-d]:enabled').first().click();
    await p.waitForSelector('.mcard.own');
    await go('ecurie');
    assert.equal(await $('.fm-launch').getAttribute('href'),'#/manager/chassis');
    await p.evaluate(()=>{
      const {manager,state,store}=F1,mk=manager.market(state.f1);
      const car=mk.chassis.filter(c=>manager.teamLeagueReq(c.id)<=0).sort((a,b)=>a.price-b.price)[0];
      store.buyChassis(car);
    });
    await go('chassis');
    await go('ecurie');
    await p.waitForSelector('.fm-tune');
    assert.equal(await $('.fm-views').isVisible(),false);
    assert.equal(await $('.fm-goal').count(),await p.evaluate(()=>F1.store.objectives().length));
    assert.equal(await $('.fm-seat').count(),2);
    await p.click('.fm-venue [data-atlas]');
    await p.waitForSelector('.pw-atlas[open]');
    await p.click('.pw-atlas [data-close]');
    await p.click('.fm-tune');
    assert.ok(await $('.p-week').evaluate(e=>e===document.activeElement));
    await p.waitForTimeout(220);
    await p.click('.fm-stops [data-pit]');
    const lap=Number(await $('.fm-stops [data-pit]').first().getAttribute('data-pit'));
    const slider=$('.fm-timebar input');
    assert.equal(Number(await slider.inputValue()),lap);
    await slider.press('ArrowRight');
    assert.equal(Number(await slider.inputValue()),lap+1);
    assert.ok((await $('.fm-timeline output').innerText()).includes('Tour '+(lap+1)+' ·'));
    await shot('strategie');
    const t=await $('.p-week [data-action=tyre-pick]:not(.on)').first().getAttribute('data-t');
    await p.click('.p-week [data-action=tyre-pick][data-t="'+t+'"]');
    assert.equal(await p.evaluate(()=>F1.store.mgr().next.tyre),t);
    assert.equal(Number(await slider.inputValue()),lap+1);
    await p.click('.fm-lineup summary');
    assert.ok(await $('.fm-scores').isVisible());
    await p.click('.fm-lineup summary');
    const balance=()=>p.evaluate(()=>F1.store.mgr().pc);
    const pc=await balance();
    for (const tab of ['chassis','pilotes','transferts']) {
      await go(tab);
      const rows=$('[data-fm-name]:visible'), total=await rows.count();
      assert.ok(total>5);
      const search=$('.fm-tools input');
      await search.fill('introuvable');
      assert.equal(await rows.count(),0);
      await p.click('.fm-empty button');
      assert.equal(await rows.count(),total);
      for(const key of ['low','high','score']) {
        await $('.fm-tools select').selectOption(key);
        const vals=await rows.evaluateAll((items,key)=>items.map(row=>Number(key==='score'?row.dataset.fmScore:row.dataset.fmPrice)),key);
        assert.deepEqual(vals,vals.slice().sort((a,b)=>key==='low'?a-b:b-a));
      }
      await p.click('.fm-tools [aria-pressed]');
      assert.ok(await rows.evaluateAll(items=>items.every(row=>row.querySelector('button[data-action]:enabled'))));
      await p.click('.fm-tools [aria-pressed]');
      await p.evaluate(()=>window.scrollTo(0,0));
      await shot(tab);
      await p.click('[data-compare]');
      await p.waitForSelector('.fm-compare[open]');
      const left=$('.fm-compare select').first(),right=$('.fm-compare select').last();
      const a=await left.inputValue(),b=await right.inputValue();
      assert.notEqual(a,b);
      await right.selectOption(a);
      assert.equal(await left.inputValue(),b);
      assert.equal(await $('.fm-vstat').count(),5);
      await shot(tab+'-compare');
      await size(320);
      await shot(tab+'-compare-mobile');
      await p.click('.fm-compare [data-see="1"]');
      assert.equal(await rows.count(),1);
      assert.equal(await rows.first().getAttribute('data-fm-id'),a);
      await search.fill('');
      await size(1440);
    }
    assert.equal(await balance(),pc);
    for(const tab of ['muret','rd','aero','garage','sponsors','hebdo','ligues','chassis','pilotes','transferts','ecurie']){
      await go(tab);
      for(const w of [320,390,768,1024,1440]) {
        await size(w);
        if(tab==='ecurie'){
          const widths=await $('.fm-panels .pnl').evaluateAll(nodes=>nodes.map(n=>n.getBoundingClientRect().width/n.parentElement.clientWidth));
          assert.ok(widths.every(k=>k>.44&&k<=1.01),locationLabel(w)+' '+widths);
        }
      }
      if(tab==='aero'){
        await size(320);
        await p.click('.fm-inner .arc-summary');
        await p.waitForSelector('.fm-inner .hq-hud');
        await p.click('.fm-inner .arc-summary');
        assert.equal(await $('.fm-inner .hq-hud').isVisible(),false);
      }
    }
    await size(390);
    await p.click('.fm-all');
    assert.equal(await $('#fmNav a:visible').count(),11);
    await p.keyboard.press('Escape');
    assert.equal(await $('.fm-all').getAttribute('aria-expanded'),'false');
    assert.deepEqual(errors,[]);
    console.log('QG, contrats, marché, comparaisons, préparation et 11 rubriques validés de 320 à 1 440 px.');
  }finally{await b.close();}
}
check().catch(err=>{console.error(err);process.exitCode=1;});

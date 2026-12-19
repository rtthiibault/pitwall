/* Playwright, avec un serveur à la racine du dépôt. Profil éphémère, sans requête externe. */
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
    await p.goto(new URL('#/carriere',root).href,{waitUntil:'domcontentloaded'});
    await p.waitForSelector('.journey');
    await p.waitForSelector('#lights',{state:'detached'});
    const $=s=>p.locator(s);
    const shot=async n=>{if(process.env.PITWALL_SHOTS)await p.screenshot({path:process.env.PITWALL_SHOTS+'/career-'+n+'.jpg',quality:90});};
    const size=async width=>{
      await p.setViewportSize({width,height:width<600?844:960});
      await p.waitForTimeout(100);
      assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),p.url()+' @ '+width);
    };
    const go=async tab=>{
      if(await $('.fm-all').isVisible())await p.click('.fm-all');
      await p.click('#fmNav a[href="#/carriere/'+tab+'"]');
      await p.waitForSelector('.journey[data-section="'+tab+'"]');
      assert.equal(await $('#fmNav [aria-current=page]').count(),1);
    };
    const classic=()=>p.evaluate(()=>{
      const {driver,chassis,pc,mate}=F1.store.get().manager;
      return {driver,chassis,pc,mate};
    });
    const base=await classic();
    await p.evaluate(()=>F1.store.setName('Test Pitwall'));
    assert.equal(await $('#fmNav [aria-disabled=true]').count(),9);
    const balance=()=>p.evaluate(()=>F1.store.career().pc);
    let pc=await balance();
    for(const [key,action] of [['chassis','m-buy-c'],['pilotes','m-buy-d'],['transferts','mate-buy']]){
      await p.waitForSelector('.journey[data-market="'+key+'"] .fm-tools');
      await size(390);
      await shot(key+'-mobile');
      await size(1440);
      const cards=$('.jc-offer:visible'),count=await cards.count();
      assert.ok(count>=4);
      await $('.fm-tools input').fill('introuvable');
      assert.equal(await cards.count(),0);
      await p.click('.fm-empty button');
      assert.equal(await cards.count(),count);
      await $('.fm-tools select').selectOption('low');
      await p.click('.fm-tools [aria-pressed]');
      const prices=await cards.evaluateAll(rows=>rows.map(row=>Number(row.dataset.fmPrice)));
      assert.deepEqual(prices,prices.slice().sort((a,b)=>a-b));
      await shot(key);
      await p.click('[data-compare]');
      await p.waitForSelector('.fm-compare[open]');
      assert.equal(await $('.fm-vstat').count(),5);
      await p.click('.fm-compare [data-see="0"]');
      assert.equal(await balance(),pc);
      await $('[data-action="'+action+'"]:enabled').first().click();
      if(key==='chassis'){
        await p.waitForSelector('#npIn');
        await $('[data-action=np-pick]').first().click();
        await p.click('#npSave');
      }
      pc-=prices[0];
      assert.equal(await balance(),pc);
    }
    await p.waitForSelector('.jc-steps');
    assert.equal(await $('#fmNav [aria-disabled=true]').count(),0);
    assert.equal(await $('.jc-run').count(),3);
    assert.equal(await $('.jc-lineup .jc-seat').count(),2);
    assert.equal(await $('.fm-views').isVisible(),false);
    assert.equal(await $('[data-fm-balance]').innerText(),String(pc));
    await p.click('.fm-tune');
    assert.ok(await $('.p-week').evaluate(e=>e===document.activeElement));
    await $('.fm-timebar input').press('ArrowRight');
    const lap=await $('.fm-timebar input').inputValue();
    const tyre=await $('.p-week [data-action=tyre-pick]:not(.on)').first().getAttribute('data-t');
    await p.click('.p-week [data-action=tyre-pick][data-t="'+tyre+'"]');
    assert.equal(await p.evaluate(()=>F1.store.career().next.tyre),tyre);
    assert.equal(await $('.fm-timebar input').inputValue(),lap);
    await p.click('[data-action=cr-media]');
    for(let i=0;i<3;i++)await p.click('[data-crm="0"]');
    await p.waitForSelector('.crm-end');
    await p.keyboard.press('Escape');
    await p.click('[data-action=cr-quali]');
    await p.click('[data-crq=safe]');
    await p.click('#crQuali [data-action=m-close]');
    await p.waitForSelector('.fm-launch[data-action=m-race]');
    assert.equal(await p.evaluate(()=>F1.store.careerQualiFor().mode),'safe');
    assert.equal(await $('.jc-steps .passed').count(),2);
    await p.evaluate(()=>window.scrollTo(0,0));
    await shot('weekend');
    await go('presse');
    await p.click('[data-group=news] [data-filter=qualif]');
    assert.ok(await $('details[data-news=qualif][open]').isVisible());
    assert.equal(await $('details[data-news=presse]:visible').count(),0);
    await go('championnat');
    await p.click('[data-group=calendar] [data-filter=now]');
    assert.equal(await $('.jc-track:visible').count(),1);
    await p.click('.jc-track:visible');
    await p.waitForSelector('.pw-atlas[open]');
    await p.click('.pw-atlas [data-close]');
    await go('weekend');
    await p.click('.fm-launch[data-action=m-race]');
    await p.click('[data-action=ae-go]');
    await p.click('[data-fl-go]');
    await p.waitForFunction(()=>F1.state.raceMap?.tele()?.u>0);
    await p.click('#xEngineer');
    await p.waitForSelector('.pwX-modal[open]');
    await p.click('[data-pwx=close]');
    await p.click('[data-action=m-skip]');
    await p.click('.debrief [data-pwx=report]');
    await p.selectOption('[data-pwx=Courbe]','6');
    await p.locator('#pwX-graph input').press('End');
    assert.match(await $('#pwX-graph output').innerText(),/Usure/);
    await p.click('[data-pwx=close]');
    await p.click('.debrief [data-action=m-qg]');
    await p.waitForSelector('.fm-launch[data-action=cr-quali]');
    assert.equal(await $('.jc-run.active b').innerText(),'Course 2');
    assert.equal(await p.evaluate(()=>F1.store.career().cal.gps[0].res.length),1);
    pc=await balance();
    // La sauvegarde en cours comporte un GP terminé et une course disputée sur le suivant.
    await p.evaluate(()=>{
      const m=F1.store.career(),c=m.cal;
      const res=[{pos:8,q:12,mate:11,pts:4},{pos:10,q:8,mate:7,pts:1},{pos:12,q:12,mate:14,pts:0}];
      Object.assign(c,{gp:1,run:1,mediaGp:1,quali:null,pts:{me:9,[m.mate.id]:6},
        names:{[m.mate.id]:{n:m.mate.name,t:m.chassis.id}},duel:{q:[2,2],r:[3,1]},
        gps:[{season:1,gp:0,res},{season:1,gp:1,res:res.slice(0,1)}]});
      F1.store.save();
    });
    await go('contrats');
    assert.equal(await $('.jc-offer').count(),0);
    await p.click('.jc-edit');
    await p.waitForSelector('#npIn');
    await p.keyboard.press('Escape');
    await go('duel');
    await p.click('[data-group=history] [data-filter=me]');
    assert.equal(await $('[data-history]:visible').count(),3);
    await p.click('[data-group=history] [data-filter=mate]');
    assert.equal(await $('[data-history]:visible').count(),1);
    await go('weekend');
    assert.equal(await $('.jc-run.active b').innerText(),'Course 2');
    assert.ok(await $('[data-action=cr-quali]').isVisible());
    for(const tab of ['championnat','duel','presse','contrats','rd','garage','muret','aero','sponsors','weekend']){
      await go(tab);
      for(const width of [1440,1024,768,390,320])await size(width);
    }
    await p.evaluate(()=>{
      const c=F1.store.career().cal;
      Object.assign(c,{gp:F1.state.f1.races.length,run:0,over:{myPos:1,top:F1.store.careerStandings(),season:1,pts:9}});
    });
    await go('championnat');
    await p.click('.jc-finish [data-action=cr-new]');
    assert.equal(await p.evaluate(()=>F1.store.career().cal.season),2);
    assert.equal(await balance(),pc);
    await go('contrats');
    assert.equal(await $('.jc-slots .filled').count(),3);
    assert.equal(await $('.jc-offer').count(),6);
    assert.deepEqual(await classic(),base);
    assert.deepEqual(errors,[]);
    console.log('Carrière validée, des trois signatures à la saison suivante. Dix rubriques de 320 à 1440 px.');
  }finally{await b.close();}
}
check().catch(e=>{console.error(e);process.exitCode=1;});

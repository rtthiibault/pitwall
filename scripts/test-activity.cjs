/* Parcours locaux, aucun envoi à Supabase. */
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const root=new URL(process.env.PITWALL_URL||'http://localhost:3000/');
async function check(){
  const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--disable-webgl']});
  try{
    const p=await b.newPage({viewport:{width:1280,height:910},reducedMotion:'reduce'});
    p.setDefaultTimeout(15000);
    const errors=[];
    p.on('pageerror',e=>{errors.push(e.message);console.error(e.stack);});
    await p.route('**/*',r=>new URL(r.request().url()).origin===root.origin?r.continue():r.abort());
    await p.goto(root.href,{waitUntil:'domcontentloaded'});
    await p.waitForSelector('.pit-home .pwX');
    await p.waitForSelector('#lights',{state:'detached'});
    const $=s=>p.locator(s),click=k=>$('[data-pwx="'+k+'"]').first().click();
    const go=async path=>{
      await p.evaluate(path=>location.hash='#/'+path,path);
      await p.waitForFunction(path=>F1.activity.api.parts.join('/')===path,path);
    };
    const shot=async label=>{if(process.env.PITWALL_SHOTS)await p.screenshot({path:process.env.PITWALL_SHOTS+'/x-'+label+'.jpg',quality:90});};
    const mobile=async label=>{
      await p.setViewportSize({width:360,height:800});
      await p.waitForTimeout(100);
      assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),label);
      await shot(label);
    };
    await p.evaluate(()=>F1.store.setName('Test Pitwall'));
    await p.click('.pit-home .pwX summary');await click('directory');await click('follow');await click('close');
    await go('paddock');await click('only');await mobile('wire');
    await go('succes');await click('pin');await mobile('pins');
    await go('mes-paris');await p.click('.pwX summary');await mobile('stats');
    await go('classements');await mobile('standings');
    await go('communaute');await click('runDuel');
    await p.waitForSelector('.pwX-challenge output .pwX-btn');
    const challenge=await $('.pwX-challenge output .pwX-btn').getAttribute('data-x');
    await go(challenge);await click('runDuel');
    assert.match(await $('.pwX-challenge output').innerText(),/Égalité|Double abandon/);
    await mobile('challenge');
    await go('quiz');
    for(let i=0;i<5;i++){
      await $('[data-pit=answer]').first().click();await p.click('[data-pit=advance]');
    }
    const url=await $('.pit-quiz [data-pwx=invite]').getAttribute('data-x');
    assert.match(url,/^quiz.*[0-3]{5}$/);
    await go(url);
    assert.match(await $('.pit-quiz').innerText(),/Toi \/ adversaire/);
    const ranks=await p.evaluate(()=>{
      const races=[1,2].map(round=>({round,results:[{}]}));
      const rows=['A','B'].map((username,i)=>({p:{username},per:races.map((race,j)=>({race,pts:i===j?5+j:0,hits:i===j?1:0}))}));
      const X=F1.activity;
      X.show('Test',X.league({id:'club'},rows,{races}));
      return document.querySelector('#pwX-ranks').textContent;
    });
    assert.match(ranks,/P1 · B/);
    await p.selectOption('[data-pwx=Barème]','wins');
    assert.match(await $('#pwX-ranks').innerText(),/P1 · A/);
    await click('close');
    await go('notifications');
    if(await $('[data-pwx=read]').count()){
      await click('read');await p.selectOption('[data-pwx=Notifications]','new');
      assert.equal(await $('.ntf-i.pwX-read:visible').count(),0);
    }
    await p.evaluate(()=>{
      const {manager,store,state}=F1,mk=manager.market(state.f1);
      const car=mk.chassis.filter(c=>manager.teamLeagueReq(c.id)<=0).sort((a,b)=>a.price-b.price)[0];
      const [d,mate]=mk.drivers.sort((a,b)=>a.price-b.price);
      for(const mode of ['base','career']){
        store.setMode(mode);store.buyChassis(car);store.buyDriver(d);store.buyMate(mate,mate.price);
      }
    });
    await go('manager/rd');
    const pc=await p.evaluate(()=>F1.store.mgr().pc);
    await click('planner');
    await $('.pwX-modal select').selectOption({index:1});
    await p.waitForSelector('[data-pwx=piece]');
    await shot('planner');
    await $('.pwX-modal [data-pwx=bench]').click();
    await click('trial');await p.waitForFunction(()=>document.querySelector('#pwX-trial')?.textContent.includes('moyen'));
    await shot('bench');await click('saveSetup');await click('loadSetup');await click('close');
    assert.equal(await p.evaluate(()=>F1.store.mgr().pc),pc);
    for(const [tab,k] of [['pilotes','prices'],['transferts','scout'],['transferts','moves'],['muret','staff'],['garage','garage'],['sponsors','sponsor'],['aero','budget']]){
      await go('manager/'+tab);await click(k);
      await p.waitForSelector('.pwX-modal[open]');assert.doesNotMatch(await $('.pwX-modal').innerText(),/NaN|undefined/);await mobile(k);await click('close');
    }
    await go('carriere/contrats');
    p.on('dialog',d=>d.accept());
    await click('deal');await go('carriere/presse');await click('promise');
    await go('carriere/weekend');await mobile('career');await p.click('.fm-header + details summary');await click('dossier');await click('close');
    assert.ok(await p.evaluate(()=>F1.store.career().cal.promise&&F1.store.career().cal.deal));
    assert.equal(await p.evaluate(()=>F1.store.career().pipeline),undefined);
    const outcome=await p.evaluate(()=>{
      const m=F1.store.career(),c=m.cal,before=m.pc;
      for(let i=0;i<4;i++){c.run=i;F1.activity.careerResult(m,{pos:1,gp:'GP test',mate:{pos:3}});}
      return [m.pc-before,c.deal.hits,c.promise===undefined,F1.store.get().manager.pc];
    });
    assert.deepEqual(outcome,[12,3,true,pc]);
    assert.deepEqual(errors,[]);
    console.log('Suivi, paris, défis, essais, R&D, contrats et sauvegardes validés');
  }finally{await b.close();}
}
check().catch(e=>{console.error(e);process.exitCode=1;});

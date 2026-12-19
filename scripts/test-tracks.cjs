/* Vérification locale, sans écriture sur le service de jeu. */
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const root=new URL(process.env.PITWALL_URL||'http://localhost:3000/');
async function check(gl,day=false) {
  const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:gl?
    ['--enable-unsafe-swiftshader','--use-angle=swiftshader']:['--disable-webgl']});
  try {
    const p=await b.newPage({viewport:{width:1366,height:840},locale:'fr-FR'});
    p.setDefaultTimeout(90000);
    const errors=[];
    p.on('pageerror',e=>{errors.push(e.message);console.log(e.message);});
    p.on('console',m=>{
      if(m.type()==='error'&&!m.text().includes('ERR_FAILED'))console.log(m.text().slice(0,200));
      if(/Shader Error|VALIDATE_STATUS|contains NaN/i.test(m.text()))errors.push(m.text().slice(0,400));
    });
    await p.route('**/*',r=>{
      const u=new URL(r.request().url());
      if(u.origin!==root.origin||u.pathname.endsWith('.glb'))return r.abort();
      return r.continue();
    });
    const shot=async n=>{if(process.env.PITWALL_SHOTS)await p.screenshot({path:process.env.PITWALL_SHOTS+'/'+(day?'day-':'')+n+'.jpg',quality:90});};
    await p.goto(new URL('#/circuits',root).href,{waitUntil:'domcontentloaded'});
    await p.waitForSelector('.pw-stop');
    assert.equal(await p.locator('.pw-stop').count(),24);
    assert.deepEqual(await p.locator('.pw-stop [data-atlas]').evaluateAll(nodes=>nodes.map(el=>el.dataset.atlas)),
      await p.evaluate(()=>F1.state.f1.races.map(r=>r.circuitId)));
    await p.waitForSelector('#lights',{state:'detached'});
    if(!day){
      await p.evaluate(async()=>{
        await Promise.all([...document.querySelectorAll('.pw-stop img.pw-model')].map(img=>{img.loading='eager';return img.decode();}));
      });
      if(gl){
        const audit=await p.evaluate(async()=>{
          // Un épisode produit par le jeu, sans forcer les valeurs des tours.
          const laps=57, weather=F1.manager.weatherTimeline(()=>.4,1,25,laps);
          const peak=weather.reduce((i,x,n)=>x.rain>weather[i].rain?n:i,0);
          const conditions=t=>F1.racemap.weatherAt({LAPS:laps,weather},t);
          if(conditions(0).wet!==0 || conditions(peak).rain<.6 ||
              conditions(peak).wet<=0 || conditions(laps).wet>=conditions(peak).wet ||
              conditions(peak).track>=conditions(0).track)throw Error('Épisode de pluie');
          const {build}=await import('./js/diorama.js');
          const nights=[];
          for(const id of Object.keys(F1.atlas.venues)){
            const {mesh,lamps,night,boards,pads}=build(id);
            if(!pads.length||boards.length<4||boards.length%4||boards.some((b,i)=>b.slot!==i%4))throw Error('Signalisation '+id);
            for(const [name,attr] of Object.entries(mesh.geometry.attributes)){
              if(!attr.array.every(Number.isFinite))throw Error(id+' / '+name);
            }
            if(night)nights.push(id);
            if((night?lamps.length<24:lamps.length!==0)||lamps.some(({head,target})=>
              !head.concat(target).every(Number.isFinite)||head[1]<=target[1]))throw Error('Éclairage '+id);
            mesh.geometry.dispose();mesh.material.dispose();
          }
          const res={LAPS:1,weather:[{rain:0,wind:0},{rain:.8,wind:22}]};
          const samples=[-.5,.5,1,2].map(t=>F1.racemap.weatherAt(res,t));
          return {nights,samples:samples.map(w=>[w.rain,w.wind])};
        });
        assert.deepEqual(audit.nights,['bahrain','jeddah','marina_bay','vegas','losail','yas_marina']);
        assert.deepEqual(audit.samples,[[0,0],[.4,11],[.8,22],[.8,22]]);
        console.log('Tracés, projecteurs et interpolation validés');
      }
      await p.click('[data-atlas=suzuka]');
      if(gl){
        await p.waitForSelector('.pw-gl');
        await p.waitForTimeout(500);
        await shot('suzuka');
        const selectSky=async key=>{
          await p.click('[data-sky="'+key+'"]');
          assert.equal(await p.getAttribute('[data-sky][aria-pressed=true]','data-sky'),key);
          await p.waitForTimeout(300);
        };
        await selectSky('cloud');await shot('cloud');
        await selectSky('rain');await shot('rain');
        await selectSky('clear');
        await p.click('[data-view=garage]');
        await p.waitForTimeout(500);await shot('pitlane');
        await p.click('.pw-pin');
        await p.waitForTimeout(400);await shot('wheel');
        await p.click('.pw-play');
        await p.waitForTimeout(400);await shot('follow');
        await p.click('.pw-play');await p.click('[data-view=top]');
        await p.click('[data-next="1"]');
        await p.waitForSelector('.pw-gl');
        assert.equal(await p.textContent('#pw-place'),'Shanghai');
        await p.setViewportSize({width:375,height:790});
        await selectSky('rain');await shot('atlasMobile');
        const [tools,sky]=await Promise.all(['.pw-camera','.pw-conditions'].map(s=>p.locator(s).boundingBox()));
        assert.ok(tools.y+tools.height<=sky.y,'Commandes séparées sur mobile');
        assert.equal(await p.locator('.pw-atlas').evaluate(el=>el.clientWidth>=el.scrollWidth),true);
        await p.setViewportSize({width:1366,height:840});
      }else{
        await p.getByText('Aperçu fixe',{exact:false}).waitFor();
        assert.equal(await p.isVisible('.pw-conditions'),false);
      }
      await p.keyboard.press('Escape');
      await p.waitForSelector('.pw-atlas',{state:'detached'});
      assert.equal(await p.locator('.pw-gl').count(),0);
      console.log('Atlas validé',gl);
    }
    await p.evaluate(id=>{
      // Fixer les conditions avant que le jeu prépare la grille, la radio et les pneus.
      const {manager,state,store}=window.F1;
      const createRace=manager.createRace;
      manager.createRace=options=>{
        const res=createRace({...options,seed:2027,wxSeed:2027,rainProb:0});
        window.testRace=res;
        window.testSky=wx=>res.weather.forEach(w=>Object.assign(w,wx));
        window.testSky({rain:0,cloud:0,wet:0});
        return res;
      };
      state.f1.next=state.f1.races.find(r=>r.circuitId===id);
      const mk=manager.market(state.f1);
      const cheapest=xs=>xs.sort((a,b)=>a.price-b.price)[0];
      store.setName('Test Pitwall');
      store.buyDriver(cheapest(mk.drivers));
      store.buyChassis(cheapest(mk.chassis.filter(c=>manager.teamLeagueReq(c.id)<=0)));
      location.hash='#/manager';
    },day?'spa':'bahrain');
    await p.waitForSelector('[data-action=m-race]');
    await shot('garage');
    await p.click('[data-action=m-race]');
    await p.click('.ae [data-atlas]');
    await p.waitForSelector('.pw-atlas');
    await p.keyboard.press('Escape');
    await p.click('[data-action=ae-go]');
    await p.waitForSelector('[data-fl-go]');
    if(gl)await p.waitForSelector('#raceMap .pw-gl');
    await p.click('[data-fl-go]');
    await p.waitForTimeout(2100);
    await p.waitForSelector(day?'#wxNow .pi-sun':'#wxNow .pi-moon');
    await shot(gl?'race':'fallback');
    const before=await p.evaluate(()=>F1.state.raceMap.tele().u);
    await p.waitForFunction(u=>F1.state.raceMap.tele().u!==u,before);
    if(gl){
      await p.evaluate(()=>testSky({rain:0,cloud:.74,wet:0}));
      await p.waitForSelector('#wxNow .pi-cloud');
      assert.equal(await p.textContent('#wxNow b'),'Couvert');
      await shot('raceCloud');
      await p.evaluate(()=>testSky({rain:.8,cloud:1,wet:.7}));
      await p.locator('#wxNow b').getByText('Forte pluie').waitFor();
      assert.equal(await p.textContent('.rf-hum'),'Humidité 70 %');
      assert.equal(await p.textContent('.rf-next'),'Pluie persistante');
      await p.waitForSelector('[data-pw=tyre][data-v=W].advised');
      assert.match(await p.textContent('.mw-advice'),/pluie/i);
      await shot('raceRain');
      await p.click('#raceMap [data-view=garage]');
      await p.waitForTimeout(500);await shot('rainPitlane');
      await p.click('#raceMap [data-view=follow]');
      await p.waitForTimeout(400);await shot('racezoom');
      await p.click('[data-action=map-style][data-v=flat]');
      await p.waitForSelector('.pw-gl',{state:'detached'});
      await p.click('[data-action=map-style][data-v="3d"]');
      await p.waitForSelector('#raceMap .pw-gl');
      await p.setViewportSize({width:390,height:844});await p.waitForTimeout(550);await shot('raceMobile');
      const [map,stage]=await Promise.all(['#raceMap','.race-stage'].map(s=>p.locator(s).boundingBox()));
      assert.ok(Math.abs(map.height-stage.height)<4,'Carte 3D à la hauteur du muret');
      const camera=await p.locator('#raceMap .pw-camera').boundingBox(), weather=await p.locator('#mapWx').boundingBox();
      assert.ok(camera.y >= weather.y+weather.height,'Les commandes ne recouvrent pas la météo');
      await p.locator('#raceMap [data-view=top]').click();
      await p.evaluate(()=>testSky({rain:0,cloud:.35,wet:.22}));
      await p.waitForSelector(day?'#wxNow .pi-suncloud':'#wxNow .pi-mooncloud');
      assert.equal(await p.textContent('#wxNow b'),'Piste humide');
      await p.waitForSelector('[data-pw=tyre][data-v=I].advised');
      await shot('raceDrying');
    }else {
      assert.equal(await p.locator('.pw-gl').count(),0);
      assert.equal(await p.getAttribute('[data-action=map-style][data-v=anim]', 'aria-pressed'),'true');
    }
    if(!gl){
      const dash=p.locator('.strategy-console');
      const ctl=()=>p.evaluate(()=>window.testRace.ctl);
      const screen=async name=>{
        if(process.env.PITWALL_SHOTS)await dash.screenshot({path:process.env.PITWALL_SHOTS+'/'+name+'.png'});
      };
      for(const width of [1440,1200,1024,900,768,390,320]){
        await p.setViewportSize({width,height:width>900?768:844});
        await screen('console'+width);
        const overflow=await dash.evaluate(el=>[el,...el.querySelectorAll('button,.mw-value,.mw-heading,.mw-fitted')].filter(n=>n.scrollWidth>n.clientWidth+1).map(n=>n.className+' / '+n.textContent.slice(0,35)));
        assert.deepEqual(overflow,[],'Débordement à '+width+'px '+overflow);
      }
      await p.setViewportSize({width:390,height:844});
      await p.click('#raceRadar');
      await p.waitForSelector('#wxDetail');
      assert.equal(await p.locator('#wxDetail>div>div').count(),parseInt(await p.textContent('[data-range]')));
      await screen('radar');
      await p.keyboard.press('Escape');
      assert.equal(await p.isVisible('#wxDetail'),false);
      await p.waitForFunction(()=>F1.state.raceMap.tele().v>1);
      await p.evaluate(()=>testSky({rain:.9,wet:.82,cloud:1}));
      await p.waitForSelector('.mw-compounds .advised[data-v=W]');
      assert.ok(await p.locator('#wxStrip i.heavy').count()>0);
      await screen('wet');
      await p.evaluate(()=>testSky({rain:0,wet:0,cloud:0}));
      await p.waitForSelector('.mw-compounds .advised',{state:'detached'});
      const select=async(sel)=>p.locator(sel).click({timeout:8000});
      for (const [k,selector] of Object.entries({mix:'[data-tl=mix] [data-v=eco]',ers:'[data-tl=ers] [data-v=rech]',tyre:'[data-pw=mode][data-v=save]',cool:'[data-act=cool]'})){
        await select(selector);
        assert.equal((await ctl()).auto[k],false,k);
        assert.equal(await p.getAttribute(selector,'aria-pressed'),'true',selector);
        await select('[data-engineer='+k+']');
        assert.equal((await ctl()).auto[k],true,k);
      }
      // Garder assez de temps avant l'entrée des stands pour vérifier l'annulation.
      await p.waitForFunction(()=>F1.state.raceMap.tele().u<.55);
      await select('[data-pw=tyre][data-v=H]');
      await select('[data-pw=box]');
      await p.waitForSelector('.mw-choice.on [data-tc=H].preferred');
      await shot('box');
      await p.keyboard.press('Escape');
      await p.waitForSelector('.mw-choice.on',{state:'detached'});
      await select('[data-pw=box]');
      await select('[data-tc=H]');
      assert.equal((await ctl()).auto.pits,false);
      await select('[data-tl=mix] [data-v=std]');
      assert.equal(await p.getAttribute('[data-pw=box]','aria-pressed'),'true');
      await screen('pending');
      await select('[data-pw=box]');
      assert.equal(await p.getAttribute('[data-pw=box]','aria-pressed'),'false');
      await select('[data-engineer=pits]');
      assert.equal((await ctl()).auto.pits,true);
      await p.click('[data-action=m-skip]');
      await p.waitForSelector('.debrief');
      await p.click('.debrief h2,.debrief header',{timeout:6000});
      console.log('Commandes, radar, arrêts et fin de course validés');
    }
    assert.deepEqual(errors,[]);
    console.log('Course validée',day?'Spa':'Sakhir',gl);
  }finally{await b.close();}
}
(async()=>{
  if (!process.env.PITWALL_CONTROLS_ONLY) { await check(true); await check(true,true); }
  await check(false);
})().catch(err=>{console.error(err);process.exitCode=1;});

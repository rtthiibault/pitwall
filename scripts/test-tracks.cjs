/* Vérification locale, sans écriture sur le service de jeu. */
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const root=new URL(process.env.PITWALL_URL||'http://localhost:3000/');
async function check(gl) {
  const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:gl?
    ['--enable-unsafe-swiftshader','--use-angle=swiftshader']:['--disable-webgl']});
  try {
    const p=await b.newPage({viewport:{width:1366,height:840},locale:'fr-FR'});
    p.setDefaultTimeout(90000);
    const errors=[];
    p.on('pageerror',e=>{errors.push(e.message);console.log(e.message);});
    p.on('console',m=>{if(m.type()==='error'&&!m.text().includes('ERR_FAILED'))console.log(m.text().slice(0,200));});
    await p.route('**/*',r=>{
      const u=new URL(r.request().url());
      if(u.origin!==root.origin||u.pathname.endsWith('.glb'))return r.abort();
      return r.continue();
    });
    const shot=async n=>{if(process.env.PITWALL_SHOTS)await p.screenshot({path:process.env.PITWALL_SHOTS+'/'+n+'.jpg',quality:90});};
    await p.goto(new URL('#/circuits',root).href,{waitUntil:'domcontentloaded'});
    await p.waitForSelector('.pw-stop');
    assert.equal(await p.locator('.pw-stop').count(),24);
    assert.deepEqual(await p.locator('.pw-stop [data-atlas]').evaluateAll(nodes=>nodes.map(el=>el.dataset.atlas)),
      await p.evaluate(()=>F1.state.f1.races.map(r=>r.circuitId)));
    await p.waitForSelector('#lights',{state:'detached'});
    await p.evaluate(async()=>{
      await Promise.all([...document.querySelectorAll('.pw-stop img.pw-model')].map(img=>{img.loading='eager';return img.decode();}));
    });
    await p.click('[data-atlas=suzuka]');
    if(gl){
      await p.waitForSelector('.pw-gl');
      await p.waitForTimeout(500);
      await shot('suzuka');
      await p.click('.pw-pin');
      await p.waitForTimeout(400);await shot('wheel');
      await p.click('.pw-play');
      await p.waitForTimeout(400);await shot('follow');
      await p.click('.pw-play');await p.click('[data-view=top]');
      await p.click('[data-next="1"]');
      await p.waitForSelector('.pw-gl');
      assert.equal(await p.textContent('#pw-place'),'Shanghai');
      await p.setViewportSize({width:375,height:790});
      await p.waitForTimeout(450);await shot('atlasMobile');
      assert.equal(await p.locator('.pw-atlas').evaluate(el=>el.clientWidth>=el.scrollWidth),true);
      await p.setViewportSize({width:1366,height:840});
    }else{
      await p.getByText('Aperçu fixe',{exact:false}).waitFor();
    }
    await p.keyboard.press('Escape');
    await p.waitForSelector('.pw-atlas',{state:'detached'});
    assert.equal(await p.locator('.pw-gl').count(),0);
    console.log('Atlas validé',gl);
    await p.evaluate(()=>{
      const {manager,state,store}=window.F1;
      const mk=manager.market(state.f1);
      const cheapest=xs=>xs.sort((a,b)=>a.price-b.price)[0];
      store.setName('Test Pitwall');
      store.buyDriver(cheapest(mk.drivers));
      store.buyChassis(cheapest(mk.chassis.filter(c=>manager.teamLeagueReq(c.id)<=0)));
      location.hash='#/manager';
    });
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
    await shot(gl?'race':'fallback');
    const before=await p.evaluate(()=>F1.state.raceMap.tele().u);
    await p.waitForFunction(u=>F1.state.raceMap.tele().u!==u,before);
    if(gl){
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
    }else {
      assert.equal(await p.locator('.pw-gl').count(),0);
      assert.equal(await p.getAttribute('[data-action=map-style][data-v=anim]', 'aria-pressed'),'true');
    }
    assert.deepEqual(errors,[]);
    console.log('Course validée',gl);
  }finally{await b.close();}
}
(async()=>{await check(true);await check(false);})().catch(err=>{console.error(err);process.exitCode=1;});

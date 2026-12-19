/* Exécution locale, sans écriture sur un profil. */
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
  try{
    const p=await browser.newPage({viewport:{width:960,height:680},hasTouch:true});
    const errors=[];
    p.on('pageerror',e=>{errors.push(e.message);console.error(e.message);});
    p.on('console',m=>{if(/Shader Error|VALIDATE_STATUS|contains NaN/.test(m.text()))errors.push(m.text().slice(-600));});
    await p.goto(new URL('scripts/incidents.html'+(process.env.PITWALL_LOW?'?low':''),process.env.PITWALL_URL||'http://localhost:3000/').href);
    const shot=async n=>{if(process.env.PITWALL_SHOTS)await p.screenshot({path:process.env.PITWALL_SHOTS+'/dnf-'+n+'.jpg',quality:92});};
    const types=['engine','engine','brakes','crash','wheel','wheel','safety','safety','safety'];
    const reasons=await p.locator('#reason option').allTextContents();
    assert.deepEqual(await p.evaluate(async names=>names.map((await import('../js/incidents.js')).cause),reasons),types);
    for(let i=0;i<types.length;i++){
      if(i===3)await p.selectOption('#track','spa');
      if(i===5)await p.check('#wet');
      if(i===6)await p.selectOption('#signal','vsc');
      if(i===7)await p.selectOption('#signal','sc');
      await p.selectOption('#reason',reasons[i]);
      await p.waitForFunction(()=>viewer.tele().out&&document.querySelector('.pw-gl'));
      const rect=await p.locator('.pw-gl').boundingBox(),x=rect.x+rect.width/2,y=rect.y+rect.height/2;
      if(i%2)await p.touchscreen.tap(x,y);
      else{await p.mouse.move(1,1);await p.mouse.move(x,y);}
      await p.waitForSelector('.pw-incident:visible',{timeout:8000});
      assert.equal(await p.locator('.pw-incident').innerText(),'Essai 01 · Pitwall Racing · Tour 1 · '+reasons[i]);
      await shot(i);
      console.log(reasons[i]);
    }
    await p.click('#replay');
    await p.waitForFunction(()=>!viewer.tele().out&&viewer.tele().u>0);
    await p.waitForFunction(()=>viewer.tele().out);
    await p.evaluate(()=>viewer.dispose());
    assert.equal(await p.locator('.pw-gl,.pw-incident,.pw-camera').count(),0);
    assert.deepEqual(errors,[]);
  }finally{await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});

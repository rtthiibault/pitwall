/* Lire les pixels WebGL des 28 maquettes. Le contrôle porte sur l'image produite,
   y compris l'extinction des feux, pas seulement sur les indicateurs du muret. */
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const idsNight=['bahrain','jeddah','marina_bay','vegas','losail','yas_marina'];
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,
    args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
  try {
    const page=await browser.newPage(),errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,320));});
    await page.route('**/studio.html',r=>r.fulfill({contentType:'text/html',body:`<script type="importmap">{"imports":{"three":"./assets/vendor/three.module.min.js"}}</script>
      <script src="js/circuits.js"></script><script src="js/racemap.js"></script><script src="js/atlas.js"></script>`}));
    await page.goto(new URL('studio.html',process.env.PITWALL_URL||'http://localhost:3000/').href);
    const ids=await page.evaluate(()=>Object.keys(F1.atlas.venues));
    assert.equal(ids.length,28);
    const levels=[[],[]];
    for(const id of ids) {
      const row=await page.evaluate(async id=>{
        const {world}=await F1.atlas.loadView();
        const view=world(id,{low:true});
        try {
          const w=384,h=216,gl=view.renderer.getContext(),model=view.model;
          view.size(w,h);
          const sample=weather=>{
            view.draw(weather,0);
            const rgb=new Uint8Array(w*h*4);
            gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,rgb);
            if(gl.getError()!==gl.NO_ERROR)throw new Error('WebGL '+id);
            return rgb;
          };
          const difference=(a,b)=>{
            let changed=0;
            for(let i=0;i<a.length;i+=4)
              if(Math.abs(a[i]-b[i])+Math.abs(a[i+1]-b[i+1])+Math.abs(a[i+2]-b[i+2])>12)changed++;
            return changed;
          };
          const dry=sample({}),cloud=sample({cloud:.8}),wet=sample({cloud:.8,wet:.9}),rain=sample({rain:.86,wet:.9,cloud:1});
          const reset=sample({});
          let sum=0,white=0;
          for(let i=0;i<dry.length;i+=4) {
            sum+=.2126*dry[i]+.7152*dry[i+1]+.0722*dry[i+2];
            if(Math.min(dry[i],dry[i+1],dry[i+2])>210)white++;
          }
          const [x,y,z]=model.pitCenter;
          Object.assign(view.state,{x,y,z,az:model.pitAz+.91,tilt:.72,zoom:7});
          const lights=[0,1,2,3,4,5].map(lights=>sample({lights}));
          return {night:model.night,mean:Math.round(sum/(w*h)),white,cloud:difference(dry,cloud),
            wet:difference(cloud,wet),rain:difference(wet,rain),reset:difference(dry,reset),
            lights:lights.slice(1).map((shot,i)=>difference(shot,lights[i]))};
        } finally {view.dispose();}
      },id);
      console.log(id,JSON.stringify(row));
      assert.equal(row.night,idsNight.includes(id));
      levels[Number(row.night)].push(row.mean);
      assert.ok(row.cloud>500 && row.wet>80 && row.rain>500,id+' météo');
      assert.equal(row.reset,0,id+' retour au sec');
      if(row.night)assert.ok(row.white>10,id+' points lumineux');
      assert.ok(row.lights.every(n=>n>0),id+' cinq paires de feux');
    }
    assert.ok(Math.max(...levels[1])<Math.min(...levels[0]),'Les vues de nuit sont plus sombres');
    assert.deepEqual(errors,[]);
    console.log('Rendu vérifié sur',levels[0].length,'sites de jour et',levels[1].length,'de nuit.');
  }finally{await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});

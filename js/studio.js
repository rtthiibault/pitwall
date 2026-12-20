/* Points d'entrée des scènes de présentation. Aucun accès en écriture à une partie. */
(function(F){
  const search=new URL(document.currentScript.src).search;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let stop,epoch=0;
  function hero(id){
    if(!F.atlas.has(id))return '';
    return `<div class="pit-photo studio-home" data-home-track="${id}">
      <img class="pit-scene" fetchpriority="high" src="assets/circuits/${id}.webp" alt="Circuit de ${F.atlas.venues[id][0]}">
      <div class="studio-surface"></div>
      <div class="studio-controls" hidden>
        <button data-studio="camera" aria-label="Changer de caméra"><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M2 6h5l2-3h6l2 3h5v14H2Z"/><circle cx="12" cy="13" r="4"/></svg><span>Tribunes</span></button>
        <button data-studio="pause"></button>
      </div>
    </div>`;
  }
  function wall(ctx,role,col,bays){
    const roles=F.manager.STAFF_ROLES,occupied=roles.map(r=>F.manager.staffOf(ctx.m,r.id));
    const count=occupied.filter(Boolean).length;
    return `<section class="studio-wall" style="--team-paint:${col}">
      <header><b>${F.icon('headset')} Muret des stands</b><span>${count} / 5 postes occupés</span></header>
      <div class="studio-stage" data-wall="${role}" data-crew="${occupied.map(x=>x?.tier||0).join('')}" data-circuit="${ctx.race.circuitId}">
        <img class="studio-backup" src="assets/wall.webp" alt="">
        <div class="studio-surface"></div><div class="studio-controls" hidden><button data-studio="pause"></button></div>
      </div>
      <div class="studio-bays">${bays}</div>
    </section>`;
  }
  async function mount(app,low){
    const token=++epoch;
    stop?.();stop=null;
    const host=app.querySelector('[data-home-track],[data-wall],[data-atelier]');
    if(!host||F.car3d?.supported===false)return;
    try{
      const factory=host.dataset.atelier;
      const {create}=await import((factory?'./atelier-view.js':'./studio-view.js')+search);
      if(factory){
        const {team,livery}=JSON.parse(decodeURIComponent(factory));
        if(!F.car3d)await import('./car3d.js'+search);
        if(!F.car3d?.supported)return;
        if((livery?.skin||!F.car3d.dedicated(team))&&!F.car3d.ready)await new Promise((ok,fail)=>{
          const done=()=>{clearTimeout(timer);ok();};
          const timer=setTimeout(()=>{window.removeEventListener('car3d-ready',done);fail(Error('Chargement du châssis'));},30000);
          window.addEventListener('car3d-ready',done,{once:true});F.car3d.prepare();
        });
        await F.car3d.ensure(team);
      }
      if(token!==epoch||!host.isConnected)return;
      const surface=host.querySelector('.studio-surface'),controls=host.querySelector('.studio-controls');
      const view=create(host,surface,low);
      let frame,last=0,visible=true,paused=reduced.matches,closed=false;
      const pause=controls.querySelector('[data-studio=pause]');
      function label(){
        pause.innerHTML=`<svg viewBox="0 0 16 16" aria-hidden="true" fill="currentColor"><path d="${paused?'M4 2L14 8 4 14Z':'M3 2h3v12H3zM10 2h3v12h-3z'}"/></svg>`;
        pause.setAttribute('aria-label',paused?'Animer la scène':'Suspendre l’animation');
      }
      function paint(dt){
        view.render(dt);
        host.classList.add('studio-ready');controls.hidden=false;
      }
      function tick(now){
        if(closed||paused||!visible||document.hidden||!host.isConnected)return;
        frame=requestAnimationFrame(tick);
        if(document.querySelector('dialog[open],#modal .modal')||now-last<1000/(low?16:26))return;
        paint(Math.min(.12,(now-last)/1000));last=now;
      }
      function resume(){cancelAnimationFrame(frame);last=performance.now();frame=requestAnimationFrame(tick);}
      const io=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;resume();});
      const ro=new ResizeObserver(()=>{if(!closed&&surface.clientWidth){view.resize();paint(0);}});
      const motion=()=>{paused=reduced.matches;label();resume();};
      function close(){
        closed=true;cancelAnimationFrame(frame);io.disconnect();ro.disconnect();
        document.removeEventListener('visibilitychange',resume);reduced.removeEventListener('change',motion);
        view.dispose();host.classList.remove('studio-ready');controls.hidden=true;
      }
      controls.onclick=e=>{
        const cmd=e.target.closest('button')?.dataset.studio;
        if(cmd==='camera'){controls.querySelector('span').textContent=view.next();paint(0);}
        if(cmd==='pause'){paused=!paused;label();resume();}
      };
      if(factory)host.addEventListener('flow',e=>{if(!closed){view.adjust(e.detail);paint(0);}});
      stop=close;
      view.canvas.addEventListener('webglcontextlost',()=>{if(!closed)close();});
      document.addEventListener('visibilitychange',resume);reduced.addEventListener('change',motion);
      label();ro.observe(surface);io.observe(host);
    }catch(error){if(token===epoch)console.warn('Vue fixe du paddock',error.message);}
  }
  F.studio={mount,hero,wall};
})(window.F1);

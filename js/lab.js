/* Atelier de R&D partagé. Les simulations n'écrivent jamais dans la sauvegarde. */
(function(F1) {
  'use strict';
  const mg=F1.manager;
  const name=l=>l?mg.LV_NAME[l]:'Série';
  const numbers=Array.from({length:mg.MAX_LV+1},(_,i)=>i);
  const sprite=(id,l)=>`<i aria-hidden="true" class="lab-sprite" style="background-image:url(assets/parts/${id}.webp);background-position:${l*100/mg.MAX_LV}% 50%"></i>`;
  let live, node, comparison=true;
  const script=new URL(document.currentScript.src);
  const moduleUrl=new URL('workshop.js'+script.search,script);
  function markup(p,ctx,ui) {
    const {esc,fxVal,labels,durTxt}=ui, {m,tb,ch}=ctx, owned=m.parts||{};
    const lv=mg.partLevel(owned,p.id);
    const target=lv===mg.MAX_LV?0:lv+1;
    const visible=mg.RD_PARTS.filter(x=>x.cat===p.cat&&mg.partState(x,owned)!=='unknown');
    const index=visible.indexOf(p);
    const adjacent=offset=>visible[(index+offset+visible.length)%visible.length].id;
    const spec=l=>Object.entries(p.fx).map(([k,v])=>`<span>${labels[k]} <b>${l?fxVal(k,v*mg.lvCum(l)):'—'}</b></span>`).join('');
    const job=ch&&F1.store.jobOf(p.id);
    const state=job?(job.end<=Date.now()?'ready':'running'):'idle';
    const price=l=>Math.round(mg.levelCost(p,l)*(1-tb.rd));
    const estimate=l=>{
      if(l<=lv)return l===lv?'Niveau équipé':'Version antérieure';
      const steps=numbers.slice(lv+1,l+1).filter(k=>k!==job?.lv);
      if(!steps.length)return state==='ready'?'Prête à installer':'Déjà en fabrication';
      const total=steps.reduce((a,b)=>a+price(b),0);
      const time=steps.reduce((a,b)=>a+mg.rdBuildMs(b,p.id),0);
      const prefix=job?'Après installation · ':'';
      return `${prefix}${total.toLocaleString('fr-FR')} PC · ${durTxt(time)} · ${steps.length} niveau${steps.length>1?'x':''}`;
    };
    const label=(before)=>`<div class="lab-data"><div class="lab-tag">${before?ch?'Équipée':'Référence':'Aperçu'}</div>
      ${numbers.map(l=>`<div class="lab-values" data-spec="${l}" ${l===(before?lv:target)?'':'hidden'}><strong>${name(l)}</strong>${spec(l)}</div>`).join('')}</div>`;
    return `<section class="lab" data-render="${p.id}-${lv}-${visible.length}-${state}" data-item="${p.id}" data-lv="${lv}" data-target="${target}" aria-label="Comparateur de pièces">
      <div class="lab-header">
        <button data-action="rd-sel" data-p="${adjacent(-1)}" aria-label="Pièce précédente">‹</button>
        <div><small>${esc(p.br)} · ${index+1} / ${visible.length}</small>
          <b class="lab-title" aria-hidden="true">${esc(p.name)}</b>
          <select aria-label="Choisir une pièce">${visible.map(x=>`<option value="${x.id}" ${x===p?'selected':''}>${esc(x.name)}</option>`).join('')}</select>
        </div>
        <button data-action="rd-sel" data-p="${adjacent(1)}" aria-label="Pièce suivante">›</button>
      </div>
      <div class="lab-board">
        <div class="lab-legend" aria-live="polite">${label(true)}${label(false)}</div>
        <div class="lab-space"><div class="lab-stills">${sprite(p.id,lv)}${sprite(p.id,target)}</div></div>
        <div class="lab-controls">
          <button data-lab="compare" aria-pressed="true">Comparer</button>
          <button data-lab="explode" aria-pressed="false">Vue éclatée</button>
          <button data-lab="expand" aria-haspopup="dialog">Agrandir</button>
          <button data-lab="face">Face</button><button data-lab="top">Dessus</button>
          <button data-lab="minus" aria-label="Dézoomer">−</button><button data-lab="plus" aria-label="Zoomer">+</button>
          <button data-lab="reset" title="Recentrer" aria-label="Recentrer">⟲</button>
        </div>
      </div>
      <div class="lab-foot">
        <div><small>Version à prévisualiser</small>
          <div class="lab-levels">${numbers.map(l=>`<button data-lab="level" data-level="${l}" aria-pressed="${l===target}" title="${estimate(l)}" ${l===lv?'disabled':''}>${name(l)}</button>`).join('')}</div>
        </div>
        <div class="lab-report" aria-live="polite"><b class="lab-change">Chargement de la vue 3D…</b>
          <small>${numbers.map(l=>`<span data-spec="${l}" ${l===target?'':'hidden'}>${estimate(l)}</span>`).join('')} · Hors bonus de branche</small>
        </div>
      </div>
    </section>`;
  }
  function dispose() {
    live?.dispose();
    live=node=null;
  }
  async function bind({economy,onPart}) {
    const el=document.querySelector('.lab[data-item]');
    if(el===node)return;
    dispose();
    if(!el)return;
    node=el;
    const {item}=el.dataset,lv=+el.dataset.lv;
    let target=+el.dataset.target;
    const find=s=>el.querySelector(s);
    function fallback(){
      if(el!==node)return;
      live?.dispose();
      live=null;
      el.classList.remove('interactive');
      find('.lab-change').textContent=economy?'Vues fixes · Mode économie':'Vues fixes · 3D indisponible';
    }
    function sync(){
      el.classList.toggle('solo',!comparison);
      find('[data-lab=compare]').setAttribute('aria-pressed',comparison);
      el.querySelectorAll('[data-level]').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.level===target));
      el.querySelectorAll('.lab-data:last-child [data-spec],.lab-report [data-spec]').forEach(v=>{v.hidden=+v.dataset.spec!==target;});
      find('.lab-stills .lab-sprite:last-child').style.backgroundPosition=target*100/mg.MAX_LV+'% 50%';
      el.dataset.target=target;
      live?.update(item,comparison?[lv,target]:[target]);
    }
    // Le dialogue conserve le canevas et le point de vue. Sur téléphone,
    // les deux pièces sont superposées pour utiliser toute la largeur.
    function enlarge(){
      const dialog=document.createElement('dialog');
      dialog.className='lab-zoom';
      dialog.setAttribute('aria-label',mg.RD_BY_ID.get(item).name);
      const button=find('[data-lab=expand]');
      el.before(dialog);
      dialog.append(el);
      button.textContent='Fermer';
      dialog.onclose=()=>{
        if(dialog.isConnected){
          dialog.replaceWith(el);
          button.textContent='Agrandir';
          button.focus({preventScroll:true});
        }
      };
      dialog.showModal();
      button.focus({preventScroll:true});
    }
    find('select').onchange=e=>onPart(e.target.value);
    el.onclick=e=>{
      const b=e.target.closest('[data-lab]');
      if(!b)return;
      const action=b.dataset.lab;
      if(action==='expand'){
        const dialog=el.closest('dialog');
        if(dialog)dialog.close();else enlarge();
        return;
      }
      if(action==='level')target=+b.dataset.level;
      else if(action==='compare')comparison=!comparison;
      else if(live) {
        find('[data-lab=explode]').setAttribute('aria-pressed',live.control(action));
        return;
      }
      sync();
    };
    sync();
    if(economy){fallback();return;}
    try {
      const workshop=await import(moduleUrl.href);
      if(el!==node||!el.isConnected)return;
      live=workshop.mount(el,fallback);
      sync();
      el.classList.add('interactive');
    }catch(error){fallback();}
  }
  F1.lab={markup,bind,dispose,sprite};
})(globalThis.F1);

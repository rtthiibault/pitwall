/* Atelier commun aux deux modes. Seul le bouton de développement engage des PitCoins. */
(function(F1) {
  'use strict';
  const mg=F1.manager;
  const name=l=>l?mg.LV_NAME[l]:'Série';
  const numbers=Array.from({length:mg.MAX_LV+1},(_,i)=>i);
  const sprite=(id,l)=>`<i aria-hidden="true" class="lab-sprite" style="background-image:url(assets/parts/${id}.webp${script.search});background-position:${l*100/mg.MAX_LV}% 50%"></i>`;
  const fold=s=>s.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
  const branches=mg.RD_CATS.flatMap(cat=>mg.rdBranches(cat.id).map(br=>({
    cat,br,parts:mg.RD_PARTS.filter(p=>p.cat===cat.id&&p.br===br)
  })));
  const terms=new Map(mg.RD_PARTS.map(p=>[p.id,fold([p.name,p.br,mg.RD_CATS.find(c=>c.id===p.cat).name,p.id].join(' '))]));
  const count=mg.RD_PARTS.length;
  const script=new URL(document.currentScript.src);
  const moduleUrl=new URL('workshop.js'+script.search,script);
  let live,node,refreshView,resize,comparison=true;

  function catalog(p,ctx,esc) {
    const owned=ctx.m.parts||{};
    const card=x=>{
      const level=mg.partLevel(owned,x.id),max=level===mg.MAX_LV;
      const state=mg.partState(x,owned),locked=state==='locked'||state==='unknown';
      const job=ctx.ch&&F1.store.jobOf(x.id);
      const price=!max&&Math.round(mg.levelCost(x,level+1)*(1-ctx.tb.rd));
      const status=job?(job.end<=Date.now()?'À installer':'En fabrication'):max?'Maximum':locked?'Verrouillée':name(level+1)+' · '+price+' PC';
      return `<button type="button" class="lab-part" data-piece="${x.id}" data-owned="${level}" data-available="${!locked&&!max&&!job}" aria-current="${x===p}">
        ${sprite(x.id,Math.min(mg.MAX_LV,level+1))}
        <span>${esc(x.name)}<small class="${locked?'locked':job?'job':''}">${level?name(level)+(max||job?' · ':' → '):''}${status}</small></span>
      </button>`;
    };
    return `<aside class="lab-catalog" aria-label="Catalogue des améliorations">
      <div class="lab-tools">
        <div><strong>Améliorations</strong><output aria-live="polite"></output><button type="button" data-lab="back">Retour</button></div>
        <label class="lab-search"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/></svg>
          <input type="search" autocomplete="off" placeholder="Chercher parmi ${count} pièces" aria-label="Rechercher dans les ${count} pièces">
        </label>
        <select aria-label="Filtrer les améliorations">
          <option value="all">Toutes les pièces (${count})</option>
          <option value="available">À développer</option>
          ${ctx.ch?'<option value="owned">Équipées</option>':''}
          <optgroup label="Catégories">${mg.RD_CATS.map(c=>`<option value="${c.id}" ${c.id===p.cat?'selected':''}>${esc(c.name)} (${mg.RD_PARTS.filter(x=>x.cat===c.id).length})</option>`).join('')}</optgroup>
        </select>
      </div>
      <div class="lab-list">
        ${branches.map(({br,cat,parts})=>`<div role="group" aria-label="${esc(br)}" data-branch="${cat.id}"><div class="lab-branch">${esc(br)}</div>${parts.map(card).join('')}</div>`).join('')}
        <div class="lab-empty" hidden>Aucune pièce trouvée.<button type="button" data-lab="clear">Voir toutes les pièces</button></div>
      </div>
    </aside>`;
  }

  function markup(p,ctx,ui) {
    const {esc,fxVal,labels,durTxt}=ui,{m,tb,ch}=ctx,owned=m.parts||{};
    const lv=mg.partLevel(owned,p.id),target=lv===mg.MAX_LV?0:lv+1;
    const branch=branches.find(b=>b.parts.includes(p));
    const prior=branch.parts.slice(0,branch.parts.indexOf(p)).find(x=>!mg.partLevel(owned,x.id));
    const locked=prior&&['unknown','locked'].includes(mg.partState(p,owned));
    const job=ch&&F1.store.jobOf(p.id);
    const price=l=>Math.round(mg.levelCost(p,l)*(1-tb.rd));
    const estimate=l=>{
      if(l<=lv)return l===lv?'Niveau équipé':'Version antérieure';
      const steps=numbers.slice(lv+1,l+1).filter(k=>k!==job?.lv);
      if(!steps.length)return job?.end<=Date.now()?'Prête à installer':'Déjà en fabrication';
      const total=steps.reduce((a,b)=>a+price(b),0);
      const time=steps.reduce((a,b)=>a+mg.rdBuildMs(b,p.id),0);
      const prefix=job?'Après installation · ':'';
      return `${prefix}${total.toLocaleString('fr-FR')} PC · ${durTxt(time)} · ${steps.length} niveau${steps.length>1?'x':''}`;
    };
    const spec=l=>Object.entries(p.fx).map(([k,v])=>`<span>${labels[k]} <b>${l?fxVal(k,v*mg.lvCum(l)):'—'}</b></span>`).join('');
    const label=before=>`<div class="lab-data"><div class="lab-tag">${before?ch?'Équipée':'Référence':'Aperçu'}</div>
      ${numbers.map(l=>`<div class="lab-values" data-spec="${l}" ${l===(before?lv:target)?'':'hidden'}><strong>${name(l)}</strong>${spec(l)}</div>`).join('')}</div>`;
    const arrow=(action,text,symbol)=>`<button type="button" data-lab="${action}" aria-label="${text}"><b>${symbol}</b><span></span></button>`;
    return `<section class="lab" data-item="${p.id}" data-lv="${lv}" data-target="${target}" aria-label="Comparateur de pièces">
      ${catalog(p,ctx,esc)}
      <div class="lab-view">
        <div class="lab-nav">
          ${arrow('prev','Pièce précédente','‹')}
          <button type="button" data-lab="browse" aria-expanded="false">Voir les ${count} pièces</button>
          ${arrow('next','Pièce suivante','›')}
        </div>
        <div class="lab-header">
          <div class="lab-heading" aria-live="polite"><small>${esc(p.br)}</small><b class="lab-title">${esc(p.name)}</b></div>
          <button type="button" data-lab="expand" aria-haspopup="dialog">Agrandir</button>
        </div>
        <div class="lab-levels" role="group" aria-label="Choisir le niveau à comparer">
          ${numbers.map(l=>`<button type="button" data-lab="level" data-level="${l}" aria-pressed="${l===target}" title="${estimate(l)}" ${l===lv?'disabled':''}>${sprite(p.id,l)}${name(l)}</button>`).join('')}
        </div>
        <div class="lab-board">
          <div class="lab-legend" aria-live="polite">${label(true)}${label(false)}</div>
          <div class="lab-space"><div class="lab-stills">${sprite(p.id,lv)}${sprite(p.id,target)}</div></div>
          <div class="lab-controls">
            <button data-lab="compare" aria-pressed="true">Comparer</button>
            <button data-lab="explode" aria-pressed="false">Vue éclatée</button>
            <button data-lab="face">Face</button><button data-lab="top">Dessus</button>
            <button data-lab="minus" aria-label="Dézoomer">−</button><button data-lab="plus" aria-label="Zoomer">+</button>
            <button data-lab="reset" title="Recentrer" aria-label="Recentrer">⟲</button>
          </div>
        </div>
        <div class="lab-foot">
          <div class="lab-report" aria-live="polite">
            <b class="lab-change">Chargement de la vue 3D…</b>
            <small>${numbers.map(l=>`<span data-spec="${l}" ${l===target?'':'hidden'}>${estimate(l)}</span>`).join('')} · Hors bonus de branche</small>
          </div>
          <div class="lab-access">${locked?`<span>Verrouillée · À développer en premier</span><button type="button" data-lab="prior" data-prior="${prior.id}">${esc(prior.name)} →</button>`:ch?`<button type="button" data-lab="detail">${job?'Voir la soufflerie':lv===mg.MAX_LV?'Fiche technique':'Développement'} ↓</button>`:''}</div>
        </div>
      </div>
    </section>`;
  }


  function dispose() {
    live?.dispose();
    resize?.disconnect();
    live=node=refreshView=resize=null;
  }
  async function bind({economy,onPart}) {
    const el=document.querySelector('.lab[data-item]');
    if(el===node)return;
    dispose();
    if(!el)return;
    node=el;
    const find=s=>el.querySelector(s);
    const list=find('.lab-list'),query=find('input'),filter=find('select');
    let item=el.dataset.item,lv=+el.dataset.lv,target=+el.dataset.target;
    let results=[],failure='',lastFilter=filter.value;
    const part=()=>mg.RD_BY_ID.get(item);
    const focus=b=>b?.focus({preventScroll:true});
    const expand=find('[data-lab=expand]'),browse=find('[data-lab=browse]');

    function fallback(){
      if(el!==node)return;
      live?.dispose();
      live=null;
      el.classList.remove('interactive');
      failure=economy?'Vues fixes · Mode économie':'Vues fixes · 3D indisponible';
      find('.lab-change').textContent=failure;
    }
    function sync(){
      el.classList.toggle('solo',!comparison);
      find('[data-lab=compare]').setAttribute('aria-pressed',comparison);
      el.querySelectorAll('[data-level]').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.level===target));
      el.querySelectorAll('.lab-data:last-child [data-spec],.lab-report [data-spec]').forEach(v=>{v.hidden=+v.dataset.spec!==target;});
      find('.lab-stills .lab-sprite:last-child').style.backgroundPosition=target*100/mg.MAX_LV+'% 50%';
      el.dataset.target=target;
      if(failure)find('.lab-change').textContent=failure;
      live?.update(item,comparison?[lv,target]:[target]);
    }
    function reveal(){
      const row=find('.lab-part[aria-current=true]');
      if(!row||row.hidden||!list.clientHeight)return;
      const rect=row.getBoundingClientRect(),box=list.getBoundingClientRect();
      if(rect.top<box.top||rect.bottom>box.bottom)list.scrollTop+=rect.top-box.top-(box.height-rect.height)/2;
    }
    function neighbor(step){
      const ids=results.length>1?results:mg.RD_PARTS.filter(x=>x.cat===part().cat).map(x=>x.id);
      const index=ids.indexOf(item);
      return ids[index<0?(step>0?0:ids.length-1):(index+step+ids.length)%ids.length];
    }
    function applyFilter(){
      const words=fold(query.value).split(' '),key=filter.value;
      results=[];
      for(const group of list.querySelectorAll('[data-branch]')){
        const before=results.length;
        for(const row of group.querySelectorAll('[data-piece]')){
          const {piece,owned,available}=row.dataset;
          const include=key==='all'||group.dataset.branch===key||(key==='available'&&available==='true')||(key==='owned'&&+owned>0);
          row.hidden=!include||!words.every(w=>terms.get(piece).includes(w));
          if(!row.hidden)results.push(piece);
        }
        group.hidden=before===results.length;
      }
      find('.lab-empty').hidden=!!results.length;
      find('output').textContent=results.length+' / '+count;
      for(const [action,step] of [['prev',-1],['next',1]]){
        const button=find('[data-lab='+action+']'),id=neighbor(step),x=mg.RD_BY_ID.get(id);
        const row=find('[data-piece="'+id+'"]');
        button.disabled=id===item;
        button.title=x.name;
        button.querySelector('span').innerHTML=row.querySelector('i').outerHTML;
        button.querySelector('span').append(document.createTextNode(x.name));
      }
    }
    query.oninput=()=>{
      // Une recherche porte sur les cinq catégories, y compris depuis une branche.
      filter.value=fold(query.value)?'all':lastFilter;
      applyFilter();
      list.scrollTop=0;
    };
    query.onkeydown=e=>{
      if(e.key==='Enter'&&!e.isComposing&&results.length){e.preventDefault();choose(results[0]);}
      if(e.key==='Escape'&&query.value){
        e.stopPropagation();e.preventDefault();
        query.value='';query.oninput();
      }
    };
    filter.onchange=()=>{
      lastFilter=filter.value;
      applyFilter();
      list.scrollTop=0;
    };
    function catalogOpen(open){
      el.classList.toggle('catalog-open',open);
      browse.setAttribute('aria-expanded',open);
      if(open){
        // Sur petit écran, le catalogue s’ouvre sur toutes les branches.
        query.value='';
        lastFilter=filter.value='all';
        applyFilter();
        const {top,bottom}=el.getBoundingClientRect();
        if(!el.closest('dialog')&&(top<65||bottom>innerHeight-65))el.scrollIntoView({block:'start'});
        reveal();
        focus(find('[data-lab=back]'));
      }else{
        query.value='';
        lastFilter=filter.value=part().cat;
        applyFilter();
        focus(browse);
      }
    }
    function choose(id,reset=false){
      const mobile=el.classList.contains('catalog-open');
      const outside=!results.includes(id);
      onPart(id,reset||outside||mobile);
      if(mobile){
        catalogOpen(false);
        if(!el.closest('dialog')&&el.getBoundingClientRect().top<60)el.scrollIntoView({block:'start'});
      }
    }
    // Une sélection remplace les données, jamais la caméra ni le dialogue ouvert.
    refreshView=(next,reset)=>{
      const active=document.activeElement?.dataset.piece;
      const scroll=list.scrollTop,previous=item,level=lv;
      item=next.dataset.item;
      lv=+next.dataset.lv;
      if(item!==previous||lv!==level)target=+next.dataset.target;
      el.dataset.item=item;
      el.dataset.lv=lv;
      for(const selector of ['.lab-heading','.lab-levels','.lab-legend','.lab-stills','.lab-foot']){
        find(selector).replaceWith(next.querySelector(selector));
      }
      list.replaceChildren(...next.querySelector('.lab-list').childNodes);
      if(reset){
        query.value='';
        lastFilter=filter.value=part().cat;
      }else if(query.value&&item!==previous)lastFilter=part().cat;
      applyFilter();
      list.scrollTop=reset?0:scroll;
      if(active)focus(find('[data-piece="'+active+'"]:not([hidden])'));
      const dialog=el.closest('.lab-zoom');
      if(dialog)dialog.setAttribute('aria-label',part().name);
      if(reset||item!==previous)reveal();
      sync();
    };
    function enlarge(){
      const dialog=document.createElement('dialog');
      dialog.className='lab-zoom';
      dialog.setAttribute('aria-label',part().name);
      el.before(dialog);
      dialog.append(el);
      expand.textContent='Fermer';
      dialog.onclose=()=>{
        if(dialog.isConnected){
          dialog.replaceWith(el);
          expand.textContent='Agrandir';
          reveal();
          focus(expand);
        }
      };
      dialog.showModal();
      focus(expand);
      reveal();
    }
    el.onkeydown=e=>{
      if(e.key==='Escape'&&el.classList.contains('catalog-open')){
        e.preventDefault();catalogOpen(false);
      }
    };
    el.onclick=e=>{
      const b=e.target.closest('button');
      if(!b)return;
      if(b.dataset.piece){choose(b.dataset.piece);return;}
      const action=b.dataset.lab;
      if(action==='prev'||action==='next'){
        choose(neighbor(action==='prev'?-1:1),results.length<2);
        return;
      }
      if(action==='prior'){choose(b.dataset.prior,true);return;}
      if(action==='browse'||action==='back'){catalogOpen(action==='browse');return;}
      if(action==='clear'){
        query.value='';filter.value='all';filter.onchange();focus(query);return;
      }
      const dialog=el.closest('.lab-zoom');
      if(action==='expand'){
        if(dialog)dialog.close();else enlarge();
        return;
      }
      if(action==='detail'){
        const jump=()=>{
          const id=F1.store.jobOf(item)?'rdJobs':'rdDetail';
          document.getElementById(id)?.scrollIntoView({block:'start'});
        };
        if(dialog){dialog.addEventListener('close',jump,{once:true});dialog.close();}else jump();
        return;
      }
      if(action==='level')target=+b.dataset.level;
      else if(action==='compare')comparison=!comparison;
      else if(live){
        find('[data-lab=explode]').setAttribute('aria-pressed',live.control(action));
        return;
      }
      sync();
    };
    // L’agrandissement et la rotation d’écran modifient le nombre de lignes visibles.
    if(window.ResizeObserver){
      resize=new ResizeObserver(reveal);
      resize.observe(list);
    }
    applyFilter();reveal();sync();
    if(economy){fallback();return;}
    try {
      const workshop=await import(moduleUrl.href);
      if(el!==node||!el.isConnected)return;
      live=workshop.mount(el,fallback);
      sync();
      el.classList.add('interactive');
    }catch(error){fallback();}
  }
  F1.lab={markup,bind,dispose,sprite,refresh:(next,reset)=>refreshView?.(next,reset)};
})(globalThis.F1);

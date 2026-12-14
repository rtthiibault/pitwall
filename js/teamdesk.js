/* Écran de gestion du championnat classique. Les décisions restent dans app.js et store.js. */
(function (F1) {
  const tabs = [
    ['ecurie','QG','flag','Direction'], ['chassis','Équipe','car'], ['pilotes','Pilotes','helmet'],
    ['transferts','Transferts','shuffle'], ['muret','Muret','headset','Technique'],
    ['rd','R&D','lab'], ['aero','Bureau aéro','aero'], ['garage','Garage','toolbox'],
    ['sponsors','Sponsors','brief','Compétition'], ['hebdo','GP Hebdo','globe'], ['ligues','Ligues','trophy']
  ];
  const titles = {ecurie:'Quartier général',chassis:'Équipe',pilotes:'Pilotes',transferts:'Transferts',muret:'Muret des stands',
    rd:'Recherche & développement',aero:'Bureau aéro',garage:'Garage',sponsors:'Sponsors',hebdo:'Grand Prix hebdo',ligues:'Ligues'};
  const svg = path => `<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="${path}"/></svg>`;
  const chevron = svg('m9 6 6 6-6 6'), arrow = svg('M4 12h16m-7-7 7 7-7 7');
  const more = svg('M6 18 18 6M6 6h12v12');
  const grid = svg('M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z');
  const spin = svg('M4 8c-5 5 0 9 8 9s13-4 8-9M9 14l3 3-3 3M6 6h12M15 3l3 3-3 3');
  const coinIcon = () => F1.icon('pitcoin');
  const normal = v => v.toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu,'');
  const safe = n => Math.max(0, Math.min(100, n));
  const surfaces = ['monza','sakhir','piastri','silverstone','zandvoort','antonelli','verstappen','monza','singapour','spielberg','silverstone'];
  const source = new URL(document.currentScript.src);
  const photoBase = new URL('../assets/photos/',source).href;
  const modelImg = id => `assets/showroom/${id}.webp${source.search}`;
  F1.createTeamDesk = ({esc,fmt,fmtPC,flag,railPing,weatherIcon,raceButton,livery,tLock,driverTip,xpBlock,inkOn}) => {
    const mg=F1.manager;
    let showcase = '', lastMarket = '', lastContract = '';
    const marketState = {query:'',sort:'default',available:false};
    const nav = tab => `<aside class="fm-side">
      <a class="fm-mark" href="#/manager"><img src="assets/brand/f1-manager.svg" alt="">F1 Manager</a>
      <nav class="hq-rail" id="fmNav" aria-label="Sections du F1 Manager">
        ${tabs.map(([id,label,icon,group])=>`${group ? `<small>${group}</small>` : ''}
          <a href="#/manager/${id}" ${tab===id?'class="on" aria-current="page"':''}>${F1.icon(icon)}<em>${label}</em>${railPing(id)}</a>`).join('')}
      </nav><button class="fm-all" type="button" aria-expanded="false" aria-label="Afficher toutes les rubriques" aria-controls="fmNav">${grid}</button>
    </aside>`;
    function header(ctx,tab) {
      const {m,league,ch,car,drvM,mate}=ctx, left=F1.store.racesLeft(), count=F1.store.racesPerDay();
      const home=tab==='ecurie';
      const index=tabs.findIndex(([id])=>id===tab);
      const quota=Array.from({length:count},(_,i)=>`<i class="${left>i?'lit':''}"></i>`).join('');
      return `<header class="fm-header ${home?'':'fm-inner'}">
        <div class="fm-title">
          <h1>${titles[tab]}</h1>
          <div class="fm-funds">
            <a href="#/manager/sponsors" title="Finances et sponsors">${coinIcon()}<div><small>PitCoins</small><strong data-fm-balance class="${m.pc<0?'negative':''}">${fmt(Math.round(m.pc))}</strong></div></a>
            <a href="#/manager/ligues" style="--reward:${league.color}">${F1.icon('trophy')}<div><small>${esc(league.name)}</small><strong>${fmt(m.lp)} LP</strong></div></a>
            <div title="Courses gratuites restantes"><span class="fm-lights">${quota}</span><div><small>Courses</small><strong>${left} / ${count}</strong></div></div>
          </div>
        </div>
        ${home?'':`<div class="fm-subtitle" style="--fm-photo:url('${photoBase}${surfaces[index]}.jpg')">
          <a href="#/manager">${F1.icon('car')} <span>${ch?esc(ch.name):'Mon écurie'}</span> ${chevron}</a>
          ${['aero','muret'].includes(tab)?F1.atlas.ribbon(ctx.race.circuitId):''}
        </div>
        <div class="hq-hud">
          <div><small>Pilote</small><b>${drvM?esc(drvM.family):'À recruter'}</b></div>
          <div><small>Coéquipier</small><b>${mate?esc(mate.family):'À recruter'}</b></div>
          <div><small>Note voiture</small><b data-fm-rating>${car?mg.carRating(car):'—'}</b></div>
          <div><small>Prochain circuit</small><b>${esc(F1.atlas.venues[ctx.race.circuitId]?.[0]||ctx.race.nameFr)}</b></div>
        </div>`}
      </header>`;
    }
    function layout(ctx,tab,body) {
      if(!titles[tab])tab='ecurie';
      const tc=ctx.ch ? F1.teamColor(ctx.ch.id) : '#fc384e';
      return `<div class="hq fm" data-section="${tab}" style="--tc:${tc};--tc-ink:${inkOn(tc)}">
        ${nav(tab)}<div class="hq-main">${header(ctx,tab)}${body}</div></div>`;
    }
    const heroNumber=(num,team)=>num?`<div class="fm-watermark" aria-hidden="true">${F1.num.html(num,team,{color:'currentColor'})}</div>`:'';
    function studio(ctx,career='') {
      const {m,ch,drvM,mk,car}=ctx;
      const preview=!ch;
      const shown=ch || mk.byChassis.get(showcase) || mk.chassis.find(c=>!tLock(ctx,c.id)&&c.price<=m.pc) || mk.chassis[0];
      const id=shown.id, name=shown.name, col=F1.teamColor(id);
      const num=m.number || drvM?.number;
      const rated=car||shown, price=shown.price;
      const available=preview&&!tLock(ctx,id)&&price<=m.pc;
      const stats=mg.STATS.map(({short,k},i)=>{
        const value=Math.round(rated[k]);
        return `<div>${F1.icon(['bolt','aero','wrench'][i])}<span>${short}</span><b>${value}</b><i><u style="width:${safe(value)}%"></u></i></div>`;
      }).join('');
      const controls=preview?`<div class="fm-cycle"><button data-fm-cycle="-1" aria-label="Équipe précédente">${chevron}</button>
        <span>${mk.chassis.indexOf(shown)+1} / ${mk.chassis.length}</span><button data-fm-cycle="1" aria-label="Équipe suivante">${chevron}</button></div>`:
        `<div class="fm-views" aria-label="Vues de la monoplace" role="group">
          ${[['studio','3/4'],['profil','Profil'],['plan','Dessus'],['spin',spin]].map(([key,l])=>`<button type="button" data-camera="${key}" aria-label="${key==='spin'?'Rotation automatique':key==='studio'?'Trois quarts':l}" aria-pressed="${key==='studio'}">${l}</button>`).join('')}
        </div>`;
      return `<section class="fm-studio" data-show="${id}" style="--paint:${col}">
        <div class="fm-stage">
          <div class="fm-wall"></div><div class="fm-floor"></div>${heroNumber(num,id)}
          <div class="fm-model">
            <img class="fm-still" src="${modelImg(id)}" alt="Monoplace ${esc(name)}">
            ${preview?'':F1.visuals.car(id,{live:true,view:'studio',number:num,numTeam:id,sponsor:livery(m)})}
          </div>
          <div class="fm-ident">
            <span class="fm-kicker">${preview?'Aperçu des équipes':'Mon écurie'}</span>
            <h2>${esc(name)}</h2>
          </div>
          <div class="fm-rating"><b>${mg.carRating(rated)}</b><span>Note</span></div>
          <div class="fm-base">
            ${preview?`<a class="fm-price" href="#/manager/chassis/${id}" aria-label="Voir la fiche de ${esc(name)}">
              <strong>${fmtPC(price)}</strong><small>${available?'Voir la fiche':tLock(ctx,id)?'Ligue '+esc(tLock(ctx,id).name):'Hors budget'}</small> ${more}</a>`:
             career==='contrats'?`<button type="button" class="jc-edit" data-action="np-open">Mon numéro ${more}</button>`:
             `<a href="${career?'#/carriere/contrats':'#/manager/chassis'}">${F1.icon('gear')} ${career?'Mes contrats':'Gérer l’équipe'} ${more}</a>`}
            ${controls}
          </div>
        </div>
        <div class="fm-stats">${stats}</div>
      </section>`;
    }
    function gp(ctx,ready,week={}) {
      const {race,fc}=ctx, id=race.circuitId;
      const local=F1.atlas.venues[id]?.[0] || race.circuitName || '';
      const night=F1.racemap.isNight(id);
      const start=F1.store.racesLeft()>0?`<button class="fm-launch" data-action="m-race">Lancer la course ${arrow}</button>`:raceButton('fm-launch');
      return `<section class="fm-event ${night?'fm-night':''}">
        <div class="fm-event-top"><span class="fm-kicker">${week.title||'Prochaine course'}</span>
          <span>${weatherIcon(fc.icon,race)}${fmt(Math.round(fc.temp))} °C</span></div>
        <h2>${flag(race.iso,'lg')}<span>${esc(race.nameFr)}</span></h2>
        <div class="fm-location">${esc(local)} <i></i> ${mg.lapsOf(race)} tours <i></i> ${night?'Nuit':'Jour'}</div>
        <div class="fm-venue">${F1.atlas.button(id)}</div>
        ${week.steps||''}
        <div class="fm-launches">
          ${ready?`<button class="fm-tune" data-fm-jump=".p-week" title="Préparation et stratégie" aria-label="Préparation et stratégie">${svg('M3 7h3m5 0h10M3 17h10m5 0h3M6 4h5v6H6zM13 14h5v6h-5z')}</button>
            <div>${week.action||start}</div>`:
          `<a class="fm-launch" href="#/manager/${ctx.drvM?'chassis':'pilotes'}">${ctx.drvM?'Choisir mon équipe':'Recruter mon pilote'} ${arrow}</a>`}
        </div>
      </section>`;
    }
    function board(ctx) {
      const ready=!!ctx.ch&&!!ctx.drvM;
      return `<div class="fm-lead ${ready?'':'mintro'}">${studio(ctx)}${gp(ctx,ready)}</div>`;
    }
    function welcome(ctx){
      return board(ctx)+`<section class="fm-card fm-setup">
        <header><h2>Créez votre écurie</h2><span>${Number(!!ctx.ch)+Number(!!ctx.drvM)} / 2 contrats signés</span></header>
        <div>${[['pilotes','helmet','Pilote titulaire',ctx.drvM,'Trouver un pilote'],['chassis','car','Monoplace',ctx.ch,'Comparer les équipes']].map(([key,icon,title,item,cta])=>
          `<a href="#/manager/${key}">${F1.icon(item?'ok':icon)}<div><small>${title}</small><strong>${item?esc(item.name):cta}</strong></div>${arrow}</a>`).join('')}
          <div>${F1.icon('pitcoin')}<div><small>Budget disponible</small><strong>${fmt(Math.round(ctx.m.pc))} PitCoins</strong></div></div>
        </div>
        <p>Prévoyez le prix du pilote et celui de la voiture. Chaque course rapporte des PitCoins, quelle que soit votre position.</p>
      </section>`;
    }
    function lineup(ctx) {
      const {m,drvM,mate,ch}=ctx;
      const item=(d,role,href,num)=>{
        if(!d)return `<a class="fm-seat vacant" href="${href}">${F1.icon('userplus')}<span><small>${role}</small><b>Recruter un coéquipier</b></span>${arrow}</a>`;
        const photo=F1.visuals.portrait(d.id);
        const pic=photo?`<img src="${esc(photo.img)}" alt="" onerror="this.remove()">`:'';
        return `<a class="fm-seat" href="${href}">
          <div class="fm-headshot"><b>${esc(d.code)}</b>${pic}</div>
          <span><small>${role}</small><b>${esc(d.name)}</b></span>
          <div class="fm-figure">${F1.num.html(num,ch.id,{color:'currentColor'})}</div>
          <strong>${d.rating}</strong>${chevron}</a>`;
      };
      return `<section class="fm-card fm-lineup"><header><h2>Mes pilotes</h2><a href="#/manager/transferts">Transferts ${more}</a></header>
        ${item(drvM,'Titulaire','#/manager/pilotes',m.number||drvM.number)}
        ${item(mate,'Coéquipier','#/manager/transferts',mate?.number)}
        <details><summary>Progression du titulaire ${chevron}</summary>
          ${xpBlock(drvM.exp)}<div class="fm-scores">${[['Rythme','pace'],['Combativité','craft'],['Régularité','cons']].map(([l,k])=>`<span>${l}<b>${drvM[k]}</b></span>`).join('')}</div>
          ${driverTip(ctx)}
        </details></section>`;
    }
    function goals(ctx) {
      const obs=F1.store.objectives(), mult=mg.objMult(ctx.league);
      return `<section class="fm-card fm-goals">
        <header><h2>Objectifs du jour</h2><span>${obs.filter(o=>o.done).length} / ${obs.length}</span></header>
        ${obs.map(o=>`<div class="fm-goal ${o.done?'complete':''}">
          <div><strong>${esc(o.txt)}</strong>${o.claimed?`<em>${F1.icon('ok')} Reçu</em>`:o.done?
            `<button data-action="obj-claim" data-id="${o.id}">Récupérer ${fmtPC(o.pc*mult)}</button>`:
            `<b>${fmtPC(o.pc*mult)}</b>`}</div>
          <div><i><u style="width:${safe(o.val/o.goal*100)}%"></u></i><small>${o.val} / ${o.goal}</small></div>
        </div>`).join('')}</section>`;
    }
    function dashboard(ctx) {
      return board(ctx)+`<div class="fm-duo">${lineup(ctx)}${goals(ctx)}</div>`;
    }
    function compare(root,ctx,tab,rows,show) {
      const cars=tab==='chassis', transfers=tab==='transferts';
      const labels=cars?mg.STATS.map(s=>s.short):['Rythme','Combativité','Régularité'];
      const news=cars&&!ctx.m.cal&&F1.news?F1.news.teamMods():{};
      const options=rows.map(row=>{
        const {fmId:id,fmPrice,fmScore}=row.dataset;
        const item=cars?ctx.mk.byChassis.get(id):mg.withExperience(ctx.mk.byDriver.get(id),transfers?{}:ctx.m.drvXp);
        const metrics=cars?mg.STATS.map(s=>item[s.k]+(news[id]?.[s.k]||0)):[item.pace,item.craft,item.cons];
        const src=cars?modelImg(id):F1.visuals.portrait(id)?.img;
        return {id,row,name:item.name,score:Number(fmScore),price:Number(fmPrice),metrics,
          color:F1.teamColor(cars?id:item.teamId),src,own:row.classList.contains('own')};
      });
      const visible=options.filter(o=>!o.row.hidden);
      const left=options.find(o=>o.own)||visible[0]||options[0];
      const right=visible.find(o=>o!==left)||options.find(o=>o!==left);
      const dlg=document.createElement('dialog');
      dlg.className='fm-compare';
      dlg.setAttribute('aria-labelledby','fm-versus');
      const choices=options.map(o=>`<option value="${o.id}">${esc(o.name)}</option>`).join('');
      dlg.innerHTML=`<header><h2 id="fm-versus">${cars?'Comparer les équipes':'Comparer les pilotes'}</h2>
        <button data-close autofocus aria-label="Fermer">×</button></header>
        <div class="fm-pair"><select aria-label="Choix de gauche">${choices}</select>
          <select aria-label="Choix de droite">${choices}</select></div>
        <div class="fm-matchup" aria-live="polite"></div>`;
      root.append(dlg);
      const fields=[...dlg.querySelectorAll('select')], results=dlg.querySelector('.fm-matchup');
      const pair=[left,right];
      function refresh() {
        fields.forEach((f,i)=>f.value=pair[i].id);
        const [a,b]=pair;
        const stat=(l,r,label,money=false)=>{
          const cell=(n,j)=>`<div class="${(money?n<j:n>j)?'better':''}"><b>${money?fmtPC(n):fmt(n,n%1?1:0)}</b>
            ${money?'':`<i><u style="width:${safe(n)}%"></u></i>`}</div>`;
          return `<div class="fm-vstat">${cell(l,r)}<span>${label}</span>${cell(r,l)}</div>`;
        };
        results.style.setProperty('--first',a.color);
        results.style.setProperty('--second',b.color);
        results.innerHTML=`<div class="fm-pair">${pair.map(o=>`<figure class="${cars?'stock':'driver'}" style="--paint:${o.color}">
          ${o.src?`<img src="${esc(o.src)}" alt="">`:''}<figcaption>${esc(o.name)}${o.own?'<small>Sous contrat</small>':''}</figcaption></figure>`).join('')}</div>
          ${stat(a.score,b.score,transfers&&!ctx.m.cal?'Cote':cars?'Note de base':'Note')}
          ${labels.map((label,i)=>stat(a.metrics[i],b.metrics[i],label)).join('')}
          ${stat(a.price,b.price,'Prix',true)}
          <div class="fm-pair">${pair.map((o,i)=>`<button data-see="${i}" aria-label="Voir la fiche de ${esc(o.name)}">Voir la fiche ${arrow}</button>`).join('')}</div>`;
      }
      fields.forEach((f,i)=>f.onchange=()=>{
        const next=options.find(o=>o.id===f.value);
        if(next===pair[1-i])pair[1-i]=pair[i];
        pair[i]=next;
        refresh();
      });
      dlg.onclick=e=>{
        const choice=e.target.closest('[data-see]');
        if(choice){dlg.close();show(pair[Number(choice.dataset.see)]);}
        else if(e.target.closest('[data-close]'))dlg.close();
      };
      dlg.onclose=()=>dlg.remove();
      refresh();
      dlg.showModal();
    }
    function market(root,tab,context,featured) {
      const marketKey=(root.dataset.market?'career/':'manager/')+tab;
      if(lastMarket!==marketKey) Object.assign(marketState,{query:'',sort:'default',available:false});
      lastMarket=marketKey;
      const list=root.querySelector('.mgrid:has([data-fm-name]),.tr-list:has([data-fm-name])');
      if(!list)return;
      const cars=tab==='chassis';
      const rows=Array.from(list.children);
      const focusTeam=cars&&featured&&rows.find(row=>row.dataset.fmId===featured);
      if(focusTeam) Object.assign(marketState,{query:focusTeam.dataset.fmName,available:false});
      const contract=list.querySelector('.own')?.dataset.fmId||'';
      // Après la signature, conserver le tri et montrer le contrat qui vient d’être conclu.
      if(contract!==lastContract)marketState.available=false;
      lastContract=contract;
      list.insertAdjacentHTML('beforebegin',`<div class="fm-tools">
        <label>${F1.icon('search')}<input type="search" aria-label="Recherche" placeholder="${root.dataset.market?(cars?'Écurie':'Pilote'):cars?'Rechercher une équipe':'Pilote ou écurie'}"></label>
        <select aria-label="Trier le marché">
          <option value="default">Ordre du marché</option><option value="low">Prix croissant</option>
          <option value="high">Prix décroissant</option><option value="score">${tab==='transferts'&&!root.dataset.market?'Cote':'Note'} décroissante</option>
        </select>
        <button aria-pressed="false" title="Dans votre budget et accessible à votre niveau">${coinIcon()} Accessibles</button>
        <button data-compare aria-haspopup="dialog">${svg('M3 5h6v14H3zM15 5h6v14h-6z')} Comparer</button>
        <output aria-live="polite"></output>
      </div>`);
      list.insertAdjacentHTML('afterend','<div class="fm-empty" hidden>Aucun résultat pour cette sélection. <button>Effacer les filtres</button></div>');
      const tools=list.previousElementSibling, empty=list.nextElementSibling;
      const query=tools.querySelector('input'),sort=tools.querySelector('select'),available=tools.querySelector('button');
      function draw(reorder) {
        const {sort:key,available:filter}=marketState, token=normal(marketState.query.trim());
        const compare={low:(a,b)=>a.fmPrice-b.fmPrice,high:(a,b)=>b.fmPrice-a.fmPrice,score:(a,b)=>b.fmScore-a.fmScore};
        available.setAttribute('aria-pressed',String(filter));
        if(reorder)list.append(...rows.slice().sort((a,b)=>compare[key]?.(a.dataset,b.dataset)||0));
        let n=0;
        for(const row of rows) {
          row.hidden=!normal(row.dataset.fmName+' '+row.dataset.fmId.replaceAll('_',' ')).includes(token)||(filter&&!row.querySelector('button[data-action]:enabled'));
          if(!row.hidden)n++;
        }
        tools.querySelector('output').textContent=`${n} / ${rows.length}`;
        empty.hidden=n>0;
      }
      query.value=marketState.query;
      sort.value=marketState.sort;
      query.oninput=()=>{marketState.query=query.value;draw(false);};
      sort.onchange=()=>{marketState.sort=sort.value;draw(true);};
      available.onclick=()=>{marketState.available=!marketState.available;draw(false);};
      empty.querySelector('button').onclick=()=>{
        query.value=marketState.query='';marketState.available=false;
        sort.value=marketState.sort='default';draw(true);query.focus();
      };
      tools.querySelector('[data-compare]').onclick=()=>compare(root,context(),tab,Array.from(list.children),o=>{
        marketState.available=false;
        query.value=marketState.query=o.name;
        draw(false);
        o.row.tabIndex=-1;
        o.row.focus({preventScroll:true});
        tools.scrollIntoView({block:'start'});
      });
      draw(true);
    }
    function bind(context,featured) {
      const root=document.querySelector('.fm.hq');
      if(!root)return;
      market(root,root.dataset.market||root.dataset.section,context,featured);
      const circuit=root.querySelector('.fm-subtitle [data-atlas]');
      if(circuit)circuit.setAttribute('aria-label','Explorer le circuit en 3D');
      const full=root.querySelector('.fm-all');
      function expand(open) {
        root.querySelector('.fm-side').classList.toggle('open',open);
        full.setAttribute('aria-expanded',String(open));
        full.setAttribute('aria-label',open?'Réduire le menu':'Afficher toutes les rubriques');
      }
      full.onclick=()=>expand(full.getAttribute('aria-expanded')!=='true');
      root.addEventListener('keydown',e=>{if(e.key==='Escape'&&full.getAttribute('aria-expanded')==='true'){expand(false);full.focus();}});
      const views=()=>root.querySelectorAll('[data-camera]');
      root.addEventListener('car-drag',()=>views().forEach(b=>b.setAttribute('aria-pressed','false')));
      root.addEventListener('click',e=>{
        if(!e.target.closest('.fm-side'))expand(false);
        const camera=e.target.closest('[data-camera]');
        if(camera) {
          const key=camera.dataset.camera;
          const spin=key==='spin'&&camera.getAttribute('aria-pressed')!=='true';
          root.querySelector('.fm-model .car3d')?.__car3d?.camera(key,spin);
          views().forEach(b=>b.setAttribute('aria-pressed',String(b===camera&&(key!=='spin'||spin))));
        }
        const jump=e.target.closest('[data-fm-jump]');
        if(jump) {
          const part=root.querySelector(jump.dataset.fmJump);
          part.tabIndex=-1;part.focus({preventScroll:true});
          part.scrollIntoView({block:'start',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
        }
        const cycle=e.target.closest('[data-fm-cycle]');
        if(cycle) {
          const ctx=context(), old=root.querySelector('.fm-studio');
          const cars=ctx.mk.chassis, i=cars.findIndex(c=>c.id===old.dataset.show),delta=Number(cycle.dataset.fmCycle);
          showcase=cars[(i+cars.length+delta)%cars.length].id;
          old.outerHTML=studio(ctx);
          root.querySelector(`[data-fm-cycle="${delta}"]`).focus({preventScroll:true});
        }
      });
    }
    function timeline(laps,seq,stops) {
      const lengths=stops.map(s=>s.lap).concat(laps.length);
      const stints=seq.map((id,i)=>{
        const tyre=mg.TYRES[id],start=1+(lengths[i-1]||0);
        return `<span data-tyre="${id}" data-end="${lengths[i]}" style="--compound:${tyre.color};flex:${lengths[i]-start+1}" title="${esc(tyre.name)} · tours ${start} à ${lengths[i]}">${id}</span>`;
      });
      return `<div class="fm-timeline">
        <output></output>
        <div class="fm-timebar">
          <div class="fc-strip">${laps.map(x=>`<i class="${x.kind}" data-rain="${x.p}"></i>`).join('')}</div>
          <div class="fm-stints">${stints.join('')}</div>
          <input type="range" min="1" max="${laps.length}" value="1" aria-label="Tour prévu">
        </div><div class="fm-stops"><span>T1</span>${stops.map(s=>`<button type="button" data-pit="${s.lap}">Arrêt T${s.lap}</button>`).join('')}<span>T${laps.length}</span></div>
      </div>`;
    }
    function bindTimeline(lap) {
      const line=document.querySelector('.fm-timeline');
      if(!line)return;
      const slider=line.querySelector('input'),label=line.querySelector('output');
      const rain=line.querySelectorAll('[data-rain]'),stints=Array.from(line.querySelectorAll('[data-tyre]'));
      function preview() {
        const n=Number(slider.value),stint=stints.find(s=>Number(s.dataset.end)>=n);
        const description=`Tour ${n} · Pluie ${rain[n-1].dataset.rain} % · ${mg.TYRES[stint.dataset.tyre].short}`;
        slider.setAttribute('aria-valuetext',description);
        label.textContent=description;
        line.querySelectorAll('[data-pit]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.pit===slider.value)));
      }
      slider.oninput=preview;
      line.querySelectorAll('[data-pit]').forEach(b=>b.onclick=()=>{slider.value=b.dataset.pit;preview();});
      slider.value=lap||1;
      preview();
    }
    function updateBalance(v) {
      const label=document.querySelector('[data-fm-balance]');
      if(!label)return;
      label.textContent=fmt(Math.round(v));
      label.classList.toggle('negative',v<0);
    }
    return { layout, welcome, dashboard, bind, updateBalance, modelImg, timeline, bindTimeline, studio, gp, grid, arrow, more, chevron };
  };
})(globalThis.F1);

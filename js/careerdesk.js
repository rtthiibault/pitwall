/* Carrière. La saison, les contrats et la course restent gérés par store.js et app.js. */
(function(F1) {
  const tabs=[
    ['weekend','Week-end','flag','Saison'],['championnat','Championnat','trophy'],
    ['duel','Duel','swords'],['presse','Presse','news'],['contrats','Contrats','contract','Écurie'],
    ['rd',"Bureau d’études",'lab'],['garage','Garage','toolbox'],['muret','Muret','headset'],
    ['aero','Bureau aéro','aero'],['sponsors','Sponsors','brief']
  ];
  const roles=[
    ['ecurie','Écurie','car','ch','chassis'],['pilote','Titulaire','helmet','drvM','pilotes'],
    ['coequipier','Coéquipier','driver','mate','transferts']
  ];
  const pictures={rd:'sakhir',garage:'monza',muret:'zandvoort',aero:'verstappen',sponsors:'singapour'};
  const photoBase=new URL('../assets/photos/',document.currentScript.src).href;
  const route=key=>'#/carriere/'+key;
  const num=n=>String(n).padStart(2,'0');
  const signed=n=>n>0?'+'+n:String(n);
  const position=(n,dnf)=>dnf||n==='AB'?'Abandon':n?'P'+n:'—';
  const formName=n=>n>=2?'En feu':n===1?'Confiant':n<=-2?'Sous pression':n===-1?'Tendu':'Neutre';
  const categories={presse:'Presse',qualif:'Qualifications',course:'Course',rumeur:'Rumeurs'};
  F1.createCareerDesk=({desk,esc,fmt,fmtPC,flag,inkOn,railPing,crAllowed,resaleC,resaleM,resaleD,
    lockOf,myNumberBar,weekendBody,technical,crNum,howto,pwAgo})=>{
    const mg=F1.manager, store=F1.store, icon=key=>F1.icon(key);
    const {arrow,chevron,grid,more}=desk;
    const head=(title,url,label)=>`<header><h2>${title}</h2>${url?`<a href="${route(url)}">${label} ${more}</a>`:''}</header>`;
    const number=(no,team)=>no?F1.num.html(no,team,{color:'currentColor'}):'';
    const portrait=d=>{
      const src=F1.visuals.portrait(d.id)?.img;
      return `<span class="jc-face">${esc(d.code||'')}${src?`<img src="${esc(src)}" alt="" onerror="this.remove()">`:''}</span>`;
    };
    const nextRole=ctx=>roles.find(r=>!ctx[r[3]]);
    function nav(tab,c,ready) {
      const unread=c.news.filter(x=>x.t>c.newsSeen).length;
      return `<aside class="fm-side">
        <a class="fm-mark" href="#/carriere">${icon('trophy')} Carrière</a>
        <nav class="hq-rail crx-nav" id="fmNav" aria-label="Sections de la Carrière">
          ${tabs.map(([key,label,ic,group])=>{
            const locked=!ready&&key!=='contrats';
            const badge=key==='presse'&&unread?`<i class="rail-badge" title="Dépêches non lues">${unread>9?'9+':unread}</i>`:railPing(key);
            return `${group?`<small>${group}</small>`:''}
              <a ${locked?'aria-disabled="true" title="Signez vos trois contrats pour accéder à cette rubrique"':`href="${route(key)}"`} ${tab===key?'class="on" aria-current="page"':''}>
                ${icon(ic)}<em>${label}</em>${locked?icon('lock'):badge}</a>`;
          }).join('')}
        </nav><button type="button" class="fm-all" aria-controls="fmNav" aria-label="Afficher toutes les rubriques" aria-expanded="false">${grid}</button>
      </aside>`;
    }
    function header(ctx,tab,calendar,ready) {
      const {m,ch,drvM,mate,car}=ctx,c=m.cal;
      const title=tabs.find(([id])=>id===tab)[1];
      const rank=store.careerStandings().findIndex(x=>x.id==='me')+1;
      const left=store.racesLeft(),quota=store.racesPerDay();
      const jumps=(key,content)=>ready?`<a href="${route(key)}">${content}</a>`:`<div>${content}</div>`;
      const picture=pictures[tab];
      const label=tab==='weekend'?'Week-end de course':tab==='contrats'&&!ready?'Nouvelle carrière':title;
      return `<header class="fm-header ${picture?'fm-inner':''}">
        <div class="fm-title">
          <div class="jc-title"><h1>${label}</h1><span>${icon('trophy')} Saison ${c.season}</span></div>
          <div class="fm-funds">
            ${jumps('sponsors',`${icon('pitcoin')}<div><small>PitCoins</small><strong data-fm-balance class="${m.pc<0?'negative':''}">${fmt(Math.round(m.pc))}</strong></div>`)}
            ${jumps('championnat',`${icon('trophy')}<div><small>${rank?'Pilote P'+rank:'Classement'}</small><strong>${fmt(c.pts.me||0)} pts</strong></div>`)}
            <div title="Courses gratuites restantes"><span class="fm-lights">${Array.from({length:quota},(_,i)=>`<i class="${i<left?'lit':''}"></i>`).join('')}</span>
              <div><small>Courses</small><strong>${left} / ${quota}</strong></div></div>
          </div>
        </div>
        ${picture?`<div class="fm-subtitle" style="--fm-photo:url('${photoBase}${picture}.jpg')">
          <a href="#/carriere">${icon('car')}<span>${esc(ch.name)}</span> ${chevron}</a>
          ${['aero','muret'].includes(tab)?F1.atlas.ribbon(ctx.race.circuitId):''}
        </div><div class="hq-hud">
          <div><small>Titulaire</small><b>${esc(drvM.family)}</b></div>
          <div><small>Coéquipier</small><b>${esc(mate.family)}</b></div>
          <div><small>Note voiture</small><b data-fm-rating>${mg.carRating(car)}</b></div>
          <div><small>Calendrier</small><b>${c.over?'Fin de saison':`GP ${c.gp+1} / ${calendar.length}`}</b></div>
        </div>`:''}
      </header>`;
    }
    function pilot(ctx,d,mine,pos) {
      const n=mine?ctx.m.number||d.number:d.number;
      return `<div class="jc-seat">${portrait(d)}
        <div><small>${mine?'Titulaire':'Coéquipier'}</small><b>${esc(d.name)}</b></div>
        <span class="jc-num">${number(n,ctx.ch.id)}</span>
        <div><small>${pos?'Grille':'Note'}</small><strong>${pos?'P'+pos:d.rating}</strong></div></div>`;
    }
    function lineup(ctx,q) {
      const c=ctx.m.cal;
      return `<section class="fm-card jc-lineup">${head('Mes pilotes','duel','Duel')}
        ${pilot(ctx,ctx.drvM,true,q?.myPos)}${pilot(ctx,ctx.mate,false,q?.matePos)}
        <div class="jc-morale">
          <span>${icon('bolt')} Forme <b>${formName(c.form)} ${c.form?`(${signed(c.form)})`:''}</b></span>
          <a href="#/carriere/presse">${icon('news')} Popularité <b>${c.pop}/100</b> ${chevron}</a>
        </div>
      </section>`;
    }
    function finale(c) {
      return `<section class="fm-card jc-finish"><span class="fm-kicker">Saison ${c.season} terminée</span>
        <h2>${c.over.myPos===1?'Champion du monde !':'Classement final · P'+c.over.myPos}</h2>
        <ol>${c.over.top.map((x,i)=>`<li><strong>${i+1}</strong> ${x.id==='me'?'Vous':esc(x.n||x.id)}<b>${x.pts} pts</b></li>`).join('')}</ol>
        <small>Votre écurie et ses développements sont conservés.</small>
        <button class="jc-cta" data-action="cr-new">Lancer la saison ${c.season+1} ${arrow}</button></section>`;
    }
    function runs(ctx,q) {
      const c=ctx.m.cal, finished=c.over;
      const last=finished?c.gp-1:c.gp;
      const races=c.gps.find(g=>g.season===c.season&&g.gp===last)?.res||[];
      return `<section class="fm-card jc-runs">${head('Résultats du GP','championnat','Saison')}
        ${Array.from({length:store.RUNS_PER_GP},(_,i)=>{
          const r=races[i],now=i===c.run&&!finished;
          return `<div class="jc-run ${now?'active':''}"><i>${num(i+1)}</i><div><b>Course ${i+1}</b>
            <small>${r?(r.q?'Départ P'+r.q:'Terminée'):now?(q?'Départ P'+q.myPos:c.mediaGp===c.gp?'Qualifications':'Point presse'):'À venir'}</small></div>
            <strong>${r?position(r.pos,r.dnf):now?'En cours':'—'}</strong>${r?`<span>+${r.pts} pts</span>`:''}</div>`;
        }).join('')}</section>`;
    }
    function weekend(ctx,calendar) {
      const c=ctx.m.cal,q=store.careerQualiFor(),stage=c.mediaGp!==c.gp?0:q?2:1;
      const steps=`<ol class="jc-steps">${[0,1,2].map(n=>`<li class="${stage>n?'passed':stage===n?'current':''}" ${stage===n?'aria-current="step"':''}>
          ${stage>n?icon('ok'):`<i>${n+1}</i>`}${n===0?'Presse':n===1?'Qualifs':'Course '+(c.run+1)}</li>`).join('')}</ol>`;
      const action=stage===2?'':`<button class="fm-launch" data-action="${stage?'cr-quali':'cr-media'}">${stage?'Lancer les qualifs':'Répondre aux médias'} ${arrow}</button>`;
      const right=c.over?finale(c):desk.gp(ctx,true,{steps,action,title:`Grand Prix ${num(c.gp+1)} / ${calendar.length}`});
      return `<div class="fm-lead">${desk.studio(ctx,'weekend')}${right}</div>
        <div class="fm-duo">${lineup(ctx,q)}${runs(ctx,q)}</div>
        ${c.over?'':`<div class="fm-panels"><section class="pnl p-week">
          <header class="pnl-h"><h2>Préparation du week-end</h2><a class="pnl-l" href="#/carriere/aero">Bureau aéro</a></header>
          <div class="pnl-b">${weekendBody(ctx)}</div></section></div>`}
        <div class="fm-duo">${scores(ctx)}${latest(c)}</div>`;
    }

    // Les trois marchés affichent les prix du jeu et déduisent la revente du contrat actuel.
    function contracts(ctx,role,ready) {
      const {ch,m,drvM,mate}=ctx,c=m.cal,open=store.careerOpen();
      const stage={ecurie:'Choisissez votre écurie',pilote:'Choisissez votre pilote',coequipier:'Choisissez un coéquipier'}[role[0]];
      const slots=roles.map(([id,label,ic,key])=>{
        const item=ctx[key];
        const description=`<span>${icon(item?'ok':ic)}</span><div><small>${label}</small><b>${item?esc(item.name):'À signer'}</b></div>`;
        return `<a href="${route('contrats/'+id)}" class="${item?'filled':''}" ${id===role[0]?'aria-current="true"':''}>${description} ${chevron}</a>`;
      }).join('');
      const status=`<section class="jc-market">
        <div class="jc-banner"><div><span class="fm-kicker">Mercato ${open?'ouvert':'fermé'}</span>
          <h2>${ready?esc(ch.name):stage}</h2>
          <p>${open?'Vous pouvez changer de contrat jusqu’à la première course.':'Les trois contrats sont engagés jusqu’à la fin de la saison.'}</p></div>
          ${ready?`<a class="jc-cta" href="#/carriere/weekend">${c.over?'Bilan de saison':'Rejoindre le week-end'} ${arrow}</a>`:
            `<strong>${roles.filter(r=>ctx[r[3]]).length}<small> / 3 contrats</small></strong>`}
        </div>${open?`<nav class="jc-slots" aria-label="Contrats de la saison">${slots}</nav>`:''}</section>`;
      if(!open&&!ready)return `<section class="fm-card"><h2>Contrat indisponible</h2><p>Un membre de votre écurie ne figure plus dans le plateau actuel. Votre sauvegarde est conservée.</p></section>`;
      if(!open)return status+`<div class="fm-duo">${desk.studio(ctx,'contrats')}${lineup(ctx,store.careerQualiFor())}</div>`+myNumberBar(ctx);
      const {teams,drivers}=crAllowed(ctx);
      const cars=role[3]==='ch',second=role[3]==='mate',current=ctx[role[3]];
      const back=cars?resaleC(ctx):second?resaleM(ctx):resaleD(ctx);
      const list=cars?teams:drivers,action=cars?'m-buy-c':second?'mate-buy':'m-buy-d';
      const cards=list.map(item=>{
        const {id,name}=item,own=current?.id===id,taken=!cars&&(second?drvM:mate)?.id===id;
        const x=cars?mg.carStats(item,{},{}):mg.withExperience(item,second?{}:m.drvXp);
        const price=cars?item.price:second?mg.mateValue(item):mg.driverPrice(x);
        const net=price-back,after=m.pc-net,score=cars?mg.carRating(x):x.rating;
        const team=cars?id:item.teamId,tc=F1.teamColor(team);
        const fields=cars?mg.STATS.map(s=>[s.short,s.k]):[['Rythme','pace'],['Combativité','craft'],['Régularité','cons']];
        const lock=!cars&&lockOf(ctx,id);
        const content=cars?`<header class="fm-stock-title"><b class="tm-name">${esc(name)}</b><b>${score}</b></header>
          <div class="fm-stock"><img alt="${esc(name)}" src="${desk.modelImg(id)}" loading="lazy"></div>`:
          `<div class="jc-seat">${portrait(item)}<div><small>${x.exp.age} ans · ${esc(x.exp.label)}</small><b>${esc(name)}</b></div>
            <span class="jc-num">${number(item.number,team)}</span><div><small>Note</small><strong>${score}</strong></div></div>`;
        const buy=own?'<span class="jc-owned">Sous contrat</span>':taken?'<span>Déjà engagé</span>':lock?`<span>Ligue ${esc(lock.name)}</span>`:
          `<button type="button" class="jc-cta" data-action="${action}" data-id="${esc(id)}" ${after< -1e-9?'disabled':''}>${after< -1e-9?'Hors budget':current?'Remplacer':'Signer'} ${arrow}</button>`;
        return `<article class="mcard jc-offer ${own?'own':''}" data-fm-id="${esc(id)}" data-fm-price="${price}" data-fm-score="${score}" data-fm-name="${esc(cars?name:name+' '+item.code+' '+(item.team||''))}" style="--tc:${tc}">
          ${content}<div class="jc-specs">${fields.map(([l,k])=>`<div><small>${l}</small><b>${Math.round(x[k])}</b><i><u style="width:${Math.min(100,x[k])}%"></u></i></div>`).join('')}</div>
          <footer><div><b>${fmtPC(price)}</b><small>${own?'Revente · '+fmtPC(back):taken||lock?'':after<0?'Il manque '+fmtPC(-after):'Reste '+fmtPC(after)}</small></div>${buy}</footer>
        </article>`;
      }).join('');
      return status+`<div class="jc-offers-head"><h2>${cars?'Écuries':second?'Coéquipiers':'Titulaires'}</h2>
        <small>${current?'Revente incluse · '+fmtPC(back):`${list.length} ${cars?'écuries':'pilotes'} en saison ${c.season}`}</small></div>
        <div class="mgrid">${cards}</div>${ch?myNumberBar(ctx):''}`;
    }
    function scores(ctx,details=false) {
      const c=ctx.m.cal;
      const stats=[['Qualifications',c.duel.q],['Courses',c.duel.r],['Points',[c.pts.me||0,c.pts[ctx.mate.id]||0]]];
      return `<section class="fm-card jc-score">${head('Duel interne',details?'':'duel','Détails')}
        <div class="jc-pair"><b>${esc(ctx.drvM.family)}</b><b>${esc(ctx.mate.family)}</b></div>
        ${stats.map(([label,[a,b]])=>`<div class="jc-total">
          <b class="${a>b?'win':''}">${a}</b><div><small>${label}</small><i><u style="width:${a+b?100*a/(a+b):50}%"></u></i></div><b class="${b>a?'win':''}">${b}</b>
        </div>`).join('')}</section>`;
    }
    function filters(id,choices) {
      return `<div class="jc-filters" role="group" aria-label="Filtrer les résultats" data-group="${id}">
        ${choices.map(([key,label],i)=>`<button data-filter="${key}" aria-pressed="${!i}">${label}</button>`).join('')}</div>`;
    }
    function duel(ctx,calendar) {
      const c=ctx.m.cal;
      const card=(d,mine)=>{
        const stats=[['Rythme',d.pace],['Combativité',d.craft],['Régularité',d.cons]];
        return `<section class="fm-card jc-rival">${pilot(ctx,d,mine,null)}
          <div class="jc-specs">${stats.map(([l,v])=>`<div><small>${l}</small><b>${Math.round(v)}</b><i><u style="width:${Math.min(v,100)}%"></u></i></div>`).join('')}</div></section>`;
      };
      const history=c.gps.filter(g=>g.season===c.season).flatMap(g=>g.res.map((r,i)=>{
        const track=calendar[g.gp],a=r.dnf?99:r.pos,b=r.mate==='AB'?99:r.mate;
        const winner=!b||a===b?'tie':a<b?'me':'mate';
        return `<div data-history="${winner}">
          <span>${track?flag(track.iso,'sm'):''} ${esc(track?.nameFr?.replace('Grand Prix','GP')||g.name||'GP')} <small>· C${i+1}</small></span>
          <b class="${winner==='me'?'win':''}">${position(r.pos,r.dnf)}</b><b class="${winner==='mate'?'win':''}">${position(r.mate)}</b>
        </div>`;
      })).reverse().join('');
      return `<div class="jc-duel"><div>${card(ctx.drvM,true)}${card(ctx.mate,false)}</div>${scores(ctx,true)}</div>
        <section class="fm-card jc-hist">${head('Course par course')}
          ${history?`${filters('history',[['all','Toutes'],['me','Devant'],['mate','Derrière']])}
          <div class="jc-hist-row"><small>Grand Prix</small><small>${esc(ctx.drvM.family)}</small><small>${esc(ctx.mate.family)}</small></div>
          ${history}<p data-empty="history" hidden>Aucun résultat pour ce filtre.</p>`:
          '<p>La première course départagera les deux pilotes.</p><a class="jc-link" href="#/carriere/weekend">Retour au week-end →</a>'}
        </section>`;
    }
    function latest(c) {
      return `<section class="fm-card jc-news">${head('Revue de presse','presse','Tout lire')}
        ${c.news.length?c.news.slice(0,3).map(x=>`<a href="#/carriere/presse"><small>${categories[x.cat]||'Presse'} · ${esc(pwAgo(x.t))}</small><b>${esc(x.title)}</b></a>`).join(''):
        '<p>Les premières dépêches paraîtront après vos réponses aux médias.</p>'}
      </section>`;
    }
    function press(ctx) {
      const c=ctx.m.cal,from=c.newsSeen;
      if(c.news.some(x=>x.t>from)){c.newsSeen=Date.now();store.save();}
      const latest=c.news[0],cats=Object.entries(categories).filter(([id])=>c.news.some(x=>x.cat===id));
      const items=c.news.map((x,i)=>`<details data-news="${esc(x.cat)}" ${i===0?'open':''}>
        <summary><small>${x.hot?'<span>À la une</span> ':''}${categories[x.cat]||'Presse'} · ${esc(x.src)} · <time datetime="${new Date(x.t).toJSON()||''}" title="${new Date(x.t).toLocaleString('fr-FR')}">${esc(pwAgo(x.t))}</time>${x.t>from?' · Nouveau':''}</small>
          <b>${esc(x.title)}</b>${chevron}</summary>
        <p>${esc(x.body||'')}</p>${x.tag?`<small>${esc(x.tag)}</small>`:''}${x.quote?`<blockquote>« ${esc(x.quote)} »</blockquote>`:''}</details>`).join('');
      return `<section class="jc-press"><div class="jc-banner">
          <div><span class="fm-kicker">Paddock Wire · Carrière</span>
            <h2>${latest?esc(latest.title):'Votre première conférence'}</h2>
            <p>${latest?esc(latest.src)+' · '+esc(pwAgo(latest.t)):'Répondez à trois questions en une minute avant les qualifications.'}</p>
          </div>${latest?'':`<a class="jc-cta" href="#/carriere/weekend">Week-end ${arrow}</a>`}
        </div>
        <div class="fm-duo"><section class="fm-card jc-articles">${head('Fil des dépêches')}
          ${items?`${filters('news',[['all','Tout'],...cats])}${items}`:'<p>Aucune dépêche pour le moment.</p>'}
          <small>Ces articles fictifs suivent vos déclarations et vos résultats en Carrière.</small>
        </section><section class="fm-card jc-rep">${head('Cote médiatique')}
          ${pilot(ctx,ctx.drvM,true,null)}
          <div class="jc-pair">Popularité <b>${c.pop} / 100</b></div><progress max="100" value="${c.pop}" aria-label="Popularité"></progress>
          <div class="jc-pair">Forme <b>${formName(c.form)} · ${signed(c.form)}</b></div>
          <p>La popularité augmente les primes de course. La forme influence votre pilote pendant le Grand Prix.</p>
          ${c.news.filter(x=>x.quote).slice(0,5).map(x=>`<blockquote>« ${esc(x.quote)} »</blockquote>`).join('')}
        </section></div></section>`;
    }

    function championship(ctx,calendar) {
      const c=ctx.m.cal,st=store.careerStandings(),count=store.RUNS_PER_GP;
      const rows=st.map((x,i)=>{
        const mine=x.id==='me',team=mine?ctx.ch.id:x.t;
        return `<tr class="${mine?'me-row':''}">
          <td>${i+1}</td><td><span class="jc-id" style="--team:${F1.teamColor(team)}">${crNum(x.id,team)}<b>${esc(mine?ctx.drvM.name:x.n||x.id)}</b></span></td>
          <td>${x.pts}</td><td>${i?'−'+(st[0].pts-x.pts):'—'}</td></tr>`;
      }).join('');
      const events=calendar.map((r,i)=>{
        const results=c.gps.find(g=>g.season===c.season&&g.gp===i)?.res||[];
        const state=results.length>=count?'done':i===c.gp&&!c.over?'now':'next';
        const id=r.circuitId,model=F1.atlas.has(id);
        const explore=model?`data-atlas="${id}" title="Explorer le circuit de ${esc(r.circuit||r.circuitName||r.nameFr)} en 3D"`:'disabled';
        return `<button type="button" class="jc-track" data-calendar="${state}" ${explore}>
          <small>${num(i+1)}</small>${model?F1.atlas.poster(id):'<span></span>'}
          <div><b>${flag(r.iso,'sm')} ${esc(r.nameFr.replace('Grand Prix','GP'))}</b>
            <small>${state==='now'?'En cours · ':''}${results.length?results.map(x=>position(x.pos,x.dnf)).join(' · '):`${mg.lapsOf(r)} tours · ${F1.racemap.isNight(id)?'Nuit':'Jour'}`}</small></div>
          <strong>${results.length?results.reduce((n,x)=>n+x.pts,0)+' pts':model?icon('box'):''}</strong></button>`;
      }).join('');
      const played=c.gp*count+c.run,n=calendar.length;
      return `${c.over?finale(c):`<section class="jc-banner jc-progress">
        <div><span class="fm-kicker">Saison ${c.season} · ${played} / ${count*n} courses</span>
        <h2>${esc(ctx.race.nameFr)}</h2><progress max="${count*n}" value="${played}" aria-label="Progression de la saison"></progress></div>
        <a class="jc-cta" href="#/carriere/weekend">Week-end ${arrow}</a></section>`}
        ${howto('Barème et déroulement du championnat',`Chaque Grand Prix comprend ${count} courses. Les dix premiers de chaque course marquent respectivement ${mg.F1_POINTS.slice(0,10).join(', ')} points. Votre écurie et vos PitCoins de Carrière sont séparés de ceux du F1 Manager classique.`)}
        <div class="jc-season">
          <section class="fm-card jc-table">${head('Classement des pilotes')}
            ${rows?`<table><thead><tr><th>Pos.</th><th>Pilote</th><th>Pts</th><th>Écart</th></tr></thead><tbody>${rows}</tbody></table>`:
              `<p>Le classement sera disponible après la première course.</p>${lineup(ctx,store.careerQualiFor())}`}
            ${c.champs.length?`<h3>Palmarès</h3>${c.champs.map(x=>`<p>Saison ${x.season} · ${position(x.myPos)} · ${x.pts} pts</p>`).join('')}`:''}
          </section>
          <section class="fm-card jc-calendar">${head('Calendrier 3D')}
            ${filters('calendar',[['all','Tous'],['done','Terminés'],['now','En cours'],['next','À venir']])}
            ${events}<p data-empty="calendar" hidden>Aucun Grand Prix pour ce filtre.</p>
          </section>
        </div><button class="btn ghost sm jc-reset" data-action="cr-reset">Recommencer la Carrière à zéro</button>`;
    }
    function page(ctx,calendar,tab,choice) {
      const c=ctx.m.cal,pending=nextRole(ctx),ready=!pending;
      if(!ready)tab='contrats';
      if(!tabs.some(([key])=>key===tab))tab='weekend';
      const role=roles.find(r=>r[0]===choice)||pending||roles[0];
      const market=tab==='contrats'&&store.careerOpen()?role[4]:'';
      const tc=ctx.ch?F1.teamColor(ctx.ch.id):'#fec95c';
      const render={weekend,championnat:championship,presse:press,duel,
        contrats:()=>contracts(ctx,role,ready),...technical};
      const body=render[tab](ctx,calendar);
      return `<div class="hq fm journey" data-section="${tab}" data-market="${market}" style="--tc:${tc};--tc-ink:${inkOn(tc)}">
        ${nav(tab,c,ready)}<div class="hq-main">${header(ctx,tab,calendar,ready)}${body}</div></div>`
        .replace(/href="#\/manager/g,'href="#/carriere');
    }
    function bind() {
      const root=document.querySelector('.journey');
      if(!root)return;
      root.querySelectorAll('[data-group]').forEach(group=>{
        const key=group.dataset.group;
        group.onclick=e=>{
          const selected=e.target.closest('[data-filter]');
          if(!selected)return;
          const filter=selected.dataset.filter;
          group.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b===selected)));
          const items=[...root.querySelectorAll('[data-'+key+']')];
          for(const row of items)row.hidden=filter!=='all'&&row.dataset[key]!==filter;
          const empty=root.querySelector('[data-empty="'+key+'"]');
          if(empty)empty.hidden=items.some(row=>!row.hidden);
          if(key==='news') {
            const first=items.find(row=>!row.hidden);
            if(first)first.open=true;
          }
        };
      });
    }
    return {page,bind,nextRole};
  };
})(globalThis.F1);

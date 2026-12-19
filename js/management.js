/* Planification, essais reproductibles et journal de gestion. */
(function(F){
  const X=F.activity,{mg,store,$,row,btn,esc,fmt,date,show,commands,select,panel,link}=X;
  const ctx=()=>X.api.ctx();
  const pc=n=>fmt(n)+' PC';
  const labels={speed:'Vitesse',df:'Appui',rel:'Fiabilité',pc:'Primes',rd:'Réduction R&D',tunnel:'Soufflerie',drv:'Pilotage',wx:'Radar',pit:'Arrêts',sc:'Neutralisations',tyre:'Usure',launch:'Départ',push:'Attaque',races:'Courses'};
  const delta=(a,b)=>Object.keys(labels).filter(k=>Math.abs((b[k]||0)-(a[k]||0))>.00001).map(k=>labels[k]+' '+(b[k]>a[k]?'+':'')+fmt((b[k]||0)-(a[k]||0))).join(' · ')||'Aucune variation';
  const changes=(a,b)=>delta({...a,...a.mech},{...b,...b.mech});
  function plan(m){
    const owned={...m.parts},orders=[],discount=1-mg.teamBonus(m).rd;
    for(const item of m.pipeline||[]){
      const p=mg.RD_BY_ID.get(item.id);
      if(!p||mg.partLevel(owned,p.id)>=item.lv)continue;
      const lv=mg.partLevel(owned,p.id)+1;
      const job=store.jobOf(p.id);
      const blocked=lv===1&&mg.partState(p,owned)!=='available';
      orders.push({p,lv,blocked,job,cost:job?0:Math.round(mg.levelCost(p,lv)*discount),ms:job?Math.max(0,job.end-Date.now()):mg.rdBuildMs(lv,p.id)});
      if(!blocked)owned[p.id]=lv;
    }
    return {owned,orders,cost:orders.reduce((a,x)=>a+x.cost,0),ms:orders.reduce((a,x)=>a+x.ms,0)};
  }
  function planner(){
    const {m,ch,car,tb}=ctx(),q=plan(m),after=mg.carStats(ch,m.ups,q.owned,tb);
    const available=mg.RD_PARTS.filter(p=>!q.orders.some(x=>x.p===p)&&mg.partLevel(q.owned,p.id)<mg.MAX_LV&&['available','done'].includes(mg.partState(p,q.owned)));
    show('Plan de développement',select('Ajouter une pièce',[['','Ajouter le prochain niveau…'],...available.map(p=>[p.id,p.name])])+
      (q.orders.map(({p,lv,job,cost,blocked})=>row(esc(p.name)+' · Mk '+lv+'<small>'+(blocked?'Prérequis manquant':job?'En fabrication':pc(cost))+'</small>',btn('piece','Ouvrir',p.id)+btn('unplan','Retirer',p.id))).join('')||'<p>Sélectionne des pièces disponibles. Les prérequis sont recalculés à chaque ajout.</p>')+
      row('Budget prévu · fabrication en série',pc(q.cost)+' · '+Math.ceil(q.ms/60000)+' min')+row('Solde projeté',pc(m.pc-q.cost))+
      row('Note '+mg.carRating(car)+' → '+mg.carRating(after),changes(car,after))+
      '<small>Tarifs sûrs, fabrication sans interruption. Projection hors pièces bloquées, sous réserve de réussite des travaux déjà engagés. Aucun achat automatique.</small>'+
      (ctx().drvM?btn('bench','Essayer cette configuration'):''));
  }
  commands.planner=planner;
  commands['Ajouter une pièce']=id=>{
    const m=store.mgr(),p=mg.RD_BY_ID.get(id);if(!p)return;
    (m.pipeline??=[]).push({id,lv:mg.partLevel(m.parts,id)+1});store.save();planner();
  };
  commands.unplan=id=>{const m=store.mgr();m.pipeline=m.pipeline.filter(a=>a.id!==id);store.save();planner();};
  commands.piece=id=>{X.close();X.api.rdSelect(id);};
  function budget(){
    const m=store.mgr(),q=plan(m),log=m.log||[];
    const net=log.reduce((a,x)=>a+x.n,0);
    show('Finances · '+(m.cal?'Carrière':'Manager'),row('Solde actuel',pc(m.pc))+row('Après R&D planifiée',pc(m.pc-q.cost))+
      row('Flux net · '+log.length+' dernières écritures',pc(net))+
      select('Écritures',[['','Toutes les opérations'],['+','Recettes'],['-','Dépenses'],['sponsor','Sponsors'],['r&d','R&D'],['garage','Garage']])+
      '<output id="pwX-money"></output>');commands.Écritures('');
  }
  commands.budget=budget;
  commands.Écritures=q=>{
    const rows=store.mgr().log.filter(x=>q==='+'?x.n>0:q==='-'?x.n<0:x.reason.toLowerCase().includes(q));
    $('#pwX-money').innerHTML=row('Total de la sélection',pc(rows.reduce((a,x)=>a+x.n,0)))+rows.map(x=>row(date(x.t)+' · '+esc(x.reason),pc(x.n))).join('');
  };
  commands.moves=()=>{
    const m=store.mgr(),lines=m.transfers||[];
    show('Registre des contrats',row('Coût net enregistré',pc(lines.reduce((a,x)=>a+x.cost,0)))+
      (lines.map(x=>row(date(x.t)+' · '+esc(x.role)+'<small>'+esc(x.from||'Libre')+' → '+esc(x.to||'Libre')+'</small>',pc(x.cost))).join('')||'<p>La prochaine signature ou revente ouvrira le registre.</p>')+btn('budget','Toutes les opérations'));
  };
  commands.reports=()=>{
    const rows=store.mgr().races;
    show('Archives de course',rows.map((r,i)=>row(esc(r.gp)+' · '+(r.dnf?'Abandon':'P'+r.pos)+'<small>'+date(r.t)+' · '+esc(r.driver)+' · '+esc(r.chassis)+'</small>',r.analysis?btn('report','Analyser',i):'Résumé seul')).join('')||'<p>Le premier rapport sera disponible après une course.</p>');
  };
  let draft;
  const races=()=>X.api.S.f1.races;
  function bench(){
    const {m,race}=ctx();
    draft={race,values:store.aeroVals(race.circuitId),parts:true};
    drawBench();
  }
  commands.bench=bench;
  function drawBench(){
    const {m}=ctx(),d=draft,cid=d.race.circuitId;
    show('Essais libres · A/B',select('Circuit d’essai',races().map((r,i)=>[i,r.nameFr]),races().indexOf(d.race))+
      row('B · pièces planifiées',btn('planned',d.parts?'Incluses':'Exclues','',d.parts))+
      mg.AERO_SLOTS.map((s,i)=>`<label class="pwX-range">${esc(s.name)}<input data-aero-x="${i}" type="range" min="0" max="100" value="${Math.round(d.values[i]*100)}"><b>${Math.round(d.values[i]*100)} %</b></label>`).join('')+
      '<small>A utilise la voiture équipée et ses réglages enregistrés. B utilise tes curseurs. Trois simulations par configuration avec mêmes graines, météo, concurrents et stratégie automatique. Les essais ne consomment aucune course.</small>'+
      `<div class="pwX-tools">${btn('trial','Lancer les essais')}${btn('saveSetup','Sauvegarder B')}${btn('useSetup','Appliquer les réglages')}</div><output id="pwX-trial"></output>`+
      (m.setups?.[cid]||[]).map((a,i)=>row(date(a.t)+' · '+a.values.map(v=>Math.round(100*v)).join(' / '),btn('loadSetup','Charger',i)+btn('forgetSetup','Retirer',i))).join(''));
    X.dialog.querySelectorAll('[data-aero-x]').forEach(input=>input.oninput=()=>{
      draft.values[input.dataset.aeroX]=input.value/100;input.nextElementSibling.textContent=input.value+' %';$('#pwX-trial').replaceChildren();
    });
  }
  commands['Circuit d’essai']=i=>{draft.race=races()[i];draft.values=store.aeroVals(draft.race.circuitId);drawBench();};
  commands.planned=()=>{draft.parts=!draft.parts;drawBench();};
  const setups=()=>((store.mgr().setups??={})[draft.race.circuitId]??=[]);
  commands.saveSetup=()=>{const a=setups();a.unshift({values:draft.values.slice(),t:Date.now()});a.length=Math.min(8,a.length);store.save();drawBench();};
  commands.loadSetup=i=>{draft.values=setups()[i].values.slice();drawBench();};
  commands.forgetSetup=i=>{setups().splice(i,1);store.save();drawBench();};
  commands.useSetup=()=>{store.setAero(draft.race.circuitId,draft.values);X.close();X.api.refresh();X.api.notify('Réglages appliqués · '+draft.race.nameFr);};
  commands.trial=(_,button)=>{
    const {m,ch,car,tb,drvM,bots}=ctx(),d=draft,race=d.race,cid=race.circuitId,out=$('#pwX-trial');
    const cars=[mg.aeroCar(car,race,store.aeroVals(cid)),mg.aeroCar(d.parts?mg.carStats(ch,m.ups,plan(m).owned,tb):car,race,d.values)];
    button.disabled=true;
    X.dialog.querySelectorAll('[data-aero-x]').forEach(el=>el.disabled=true);
    out.textContent='Essais en cours…';
    const rows=[];
    function run(i){
      if(!out.isConnected)return;
      const seed=mg.hash('essai'+cid+i);
      const times=cars.map(c=>{
        const R=mg.simulate({player:{name:'Essai',driver:drvM,car:c,chassisId:ch.id,setup:0},bots,race,seed,wxSeed:m.next.seed,startTyre:m.next.tyre,plan:m.next.plan});
        return R.me.out?null:R.me.time;
      });
      rows.push(times);
      if(i<2)return setTimeout(()=>run(i+1),10);
      const ok=rows.filter(a=>a.every(Number.isFinite));
      out.innerHTML=row('Variation B / A',changes(cars[0],cars[1]))+rows.map((a,i)=>row('Essai '+(i+1)+' · A / B',a.map(t=>t?fmt(t)+' s':'Abandon').join(' / '))).join('')+
        row('Écart moyen B − A',ok.length?fmt(ok.reduce((s,[a,b])=>s+b-a,0)/ok.length)+' s':'Aucune paire complète');
      button.disabled=false;
      X.dialog.querySelectorAll('[data-aero-x]').forEach(el=>el.disabled=false);
    }
    setTimeout(()=>run(0),25);
  };
  commands.staff=()=>{
    const {m}=ctx(),current=mg.teamBonus(m);
    show('Développement du personnel',mg.STAFF_ROLES.map(r=>{
      const x=mg.staffOf(m,r.id),n=x&&m.training?.[x.id]||0;
      return panel(r.name,(x?row(esc(x.name)+' · '+n+' / 5 séances',btn('train','Former · 25 PC',r.id)):'')+
        mg.STAFF[r.id].map(y=>row(esc(y.name),delta(current,mg.teamBonus({...m,staff:{...m.staff,[r.id]:y.id}})))).join(''),x?.name||'Poste libre');
    }).join('')+'<small>Chaque séance ajoute 10 % du bonus d’une étoile du poste. La formation reste attachée à la personne. Les plafonds du jeu restent actifs.</small>');
  };
  commands.train=id=>{
    const m=store.mgr(),x=mg.staffOf(m,id);
    if(!x||m.pc<25||(m.training?.[x.id]||0)>=5)return X.api.notify('Formation complète ou solde insuffisant');
    if(!confirm('Former '+x.name+' pour 25 PitCoins ?'))return;
    store.addPC(-25,'Formation · '+x.name);m.training??={};m.training[x.id]=(m.training[x.id]||0)+1;store.save();X.close();X.api.refresh();X.api.notify('Formation terminée');
  };
  commands.sponsor=()=>compareSponsors('main');
  commands.Emplacement=slot=>compareSponsors(slot);
  function compareSponsors(slot){
    const m=store.mgr();
    show('Comparaison des sponsors',select('Emplacement',[['main','Principal'],['sub','Secondaire']],slot)+ '<p>Résultats des dernières courses sur la durée du contrat. Comparaison indicative, sans engagement.</p>'+mg.SPONSORS.map(s=>{
      const terms=mg.sponsorTerms(s,slot),g=s.goal,recent=m.races.slice(0,g.races),hits=recent.filter(r=>!r.dnf&&r.pos<=g.top).length;
      return row(esc(s.name)+' · '+esc(mg.goalText(g))+'<small>Signature '+pc(terms.sign)+' · prime '+pc(terms.reward)+' · risque '+pc(-terms.penalty)+'</small>',recent.length?hits+' / '+recent.length+' dans le top '+g.top:'Aucun résultat');
    }).join(''));
  };
  commands.garage=()=>{
    const {m}=ctx(),stops=m.races.flatMap(r=>(r.analysis?.data||[]).flatMap((d,i)=>d[12]?[row(esc(r.gp)+' · T'+(i+1)+' → '+d[8],fmt(d[12])+' s')]:[]));
    show('Garage · investissements et arrêts',panel('Temps perdus, voie des stands comprise',stops.join('')||'Aucun passage enregistré',stops.length+' arrêts')+
      mg.GARAGE.map(g=>{
        const l=mg.garageLevel(m,g.id);
        return row(esc(g.name)+' · niv. '+l,l>=mg.G_GAIN.length?'Max.':pc(mg.garageCost(g,l+1))+'<small>'+delta({},Object.fromEntries(Object.entries(g.fx).map(([k,v])=>[k,v*mg.G_GAIN[l]])))+'</small>');
      }).join(''));
  };
  commands.scout=()=>{
    const team=ctx(),{m}=team,main=$('.fm').dataset.section==='pilotes';
    const resale=main?X.api.resaleD(team):X.api.resaleM(team);
    const current=main?m.driver:m.mate;
    const pool=[...document.querySelectorAll('[data-fm-price]')].map(e=>({
      id:e.dataset.fmId,score:Number(e.dataset.fmScore),price:Number(e.dataset.fmPrice),name:team.mk.byDriver.get(e.dataset.fmId)?.name
    })).filter(x=>x.name);
    const base=pool.find(x=>x.id===current?.id)?.score;
    const budget=m.pc-plan(m).cost;
    const candidates=pool.filter(x=>x.id!==m.driver?.id&&x.id!==m.mate?.id)
      .map(x=>({...x,net:x.price-resale}))
      .sort((a,b)=>b.score-a.score||a.net-b.net);
    const rows=items=>items.map(x=>row(esc(x.name)+' · '+fmt(x.score)+(base!=null?' ('+(x.score>=base?'+':'')+fmt(x.score-base)+')':''),
      pc(x.net)+'<small>Solde projeté '+pc(budget-x.net)+'</small>')).join('')||'Aucun candidat dans cette tranche.';
    show('Recrutement · '+(main?'titulaire':'coéquipier'),row('Après R&D',pc(budget))+row('Revente de '+esc(current?.name||'personne'),pc(resale))+
      '<p>Note et écart avec le pilote actuel, puis coût net. Les restrictions de contrat et de ligue restent applicables sur le marché.</p>'+
      panel('Dans le budget',rows(candidates.filter(x=>x.net<=budget)),'Par note',true)+
      panel('Hors budget',rows(candidates.filter(x=>x.net>budget))));
  };
  commands.prices=()=>{
    const m=store.mgr();
    show('Valeurs observées',Object.entries(($('.fm').dataset.section==='pilotes'?m.driverQuotes:m.mateQuotes)||{}).map(([id,a])=>row(esc(ctx().mk.byDriver.get(id)?.name||id),a.map(x=>date(x.t)+' · '+pc(x.price)).join(' → '))).join('')||'Consulte le marché pour relever les prix.');
  };
  X.modules.push((page,tab,c,add,api)=>{
    if(!['carriere','manager'].includes(page))return;
    if(!$('.fm'))return;
    const {m,drvM,ch,car,w}=ctx(),section=$('.fm').dataset.section;
    const actions=[btn('budget','Finances'),btn('reports','Débriefings')];
    if(['transferts','pilotes','chassis','contrats'].includes(section)){
      actions.push(btn('moves','Transferts'));
      if(['pilotes','transferts'].includes(section)){
        const key=section==='pilotes'?'driverQuotes':'mateQuotes';
        const quotes=m[key]??={};
        let dirty=false;
        document.querySelectorAll('[data-fm-price]').forEach(el=>{
          const price=Number(el.dataset.fmPrice),id=el.dataset.fmId,a=quotes[id]??=[];
          if(a[0]?.price!==price){a.unshift({price,t:Date.now()});if(a.length>6)a.pop();dirty=true;}
        });
        if(dirty)store.save();
        actions.push(btn('scout','Simuler un recrutement'),btn('prices','Historique des prix'));
      }
    }
    if(ch&&section==='rd')actions.unshift(btn('planner','Planifier la R&D'));
    if(ch&&drvM&&['aero','weekend','ecurie','rd'].includes(section))actions.unshift(btn('bench','Essais A/B'));
    if(section==='muret')actions.unshift(btn('staff','Former et comparer'));
    if(section==='garage')actions.unshift(btn('garage','Gains et arrêts'));
    if(section==='sponsors')actions.unshift(btn('sponsor','Comparer les offres'));
    if(page==='carriere')actions.push(btn('dossier','Ma carrière'));
    let detail='';
    if(car&&['weekend','ecurie'].includes(section)){
      const keys=mg.STATS.filter(s=>w[s.k]>0).sort((a,b)=>w[b.k]*(100-car[b.k])-w[a.k]*(100-car[a.k]));
      if(keys.length)detail=row('Priorité sur ce tracé · écart à 100 pondéré par le circuit',link(page+'/rd',esc(keys[0].short)+' · '+fmt(car[keys[0].k])));
      const q=plan(m);if(q.orders.length)detail+=row('Atelier · '+q.orders.length+' pièces prévues',link(page+'/rd',pc(q.cost)));
    }
    if(drvM&&section==='pilotes')detail+=row(esc(drvM.name),drvM.exp.maxed?'Potentiel atteint':fmt(drvM.exp.next)+' XP avant le niveau suivant');
    add(panel('Bureau de l’écurie','<div class="pwX-tools">'+actions.join('')+'</div>'+detail,section==='rd'?'Planification et essais':actions.length+' outils',!['weekend','ecurie'].includes(section)));
  });
})(globalThis.F1);

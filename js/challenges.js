/* Défis amicaux. Le message transporte les décisions, les chronos sont recalculés. */
(function(F){
  const X=F.activity,{mg,store,esc,btn,link,row,fmt,show,panel,select,commands,$,list,save}=X;
  const root=()=>location.origin+location.pathname+'#/';
  const invite=path=>btn('invite','Partager le défi',path);
  let draft='';
  commands.invite=path=>{
    draft=root()+path;
    const friends=F.social.state.friends||[];
    show('Partager',`<input aria-label="Lien de partage" readonly value="${esc(draft)}">${btn('copy','Copier le lien')}<p>${friends.length?'Préparer un message privé':'Ajoute un ami pour partager directement dans Pitwall.'}</p>`+
      friends.map(f=>btn('compose',esc(f.p.username),f.p.id)).join('')+link('amis','Mes amis'));
  };
  commands.copy=async(_,b)=>{
    try{await navigator.clipboard.writeText(draft);b.textContent='Copié';}catch{$('input',X.dialog).select();b.textContent='Lien sélectionné';}
  };
  let recipient;
  function compose(){
    if(recipient&&$('.msg')?.dataset.sel===recipient&&$('#msgIn')){
      const input=$('#msgIn');input.value=(input.value+' '+draft).trim();input.focus();recipient=null;
    }
  }
  commands.compose=id=>{recipient=id;X.close();if($('.msg')?.dataset.sel===id)compose();else location.hash='#/messagerie/'+id;};
  X.message=text=>{
    const url=String(text).split(/\s+/).find(u=>u.startsWith(root()));
    const path=url?.slice(root().length);
    if(!path||!/^((communaute\/defi|quiz|ligues\/l|pilote|ecurie|gp|duel)\/[a-zA-Z0-9_/-]{1,180})$/.test(path))return esc(text);
    return esc(text).replace(esc(url),link(path,path.startsWith('communaute')?'Relever le défi':path.startsWith('quiz')?'Jouer au quiz':'Ouvrir dans Pitwall'));
  };
  const races=()=>X.api.S.f1.races;
  const valid=s=>/^[SMH](30|45|60)[SMH]$/.test(s)&&s[0]!==s[3];
  function run(race,code){
    const seed=mg.hash('club-v1/'+race.circuitId);
    const driver={id:'max_verstappen',name:'Pilote',code:'PIT',pace:85,craft:85,cons:85,rating:85};
    const R=mg.createRace({race,seed,wxSeed:seed,manual:true,player:{name:'Pitwall',driver,car:{speed:76,df:76,rel:90,mech:{}},setup:0,chassisId:'red_bull'},
      bots:mg.weeklyBots(seed,driver.id,null,'red_bull'),startTyre:code[0],plan:{of:100,stops:[{lap:+code.slice(1,3),tyre:code[3]}]}});
    while(R.lap<R.LAPS)mg.stepLap(R);
    return {out:!!R.me.out,time:R.me.time,pos:R.final.find(x=>x.i===R.me.i).pos,pits:R.me.pits};
  }
  X.duelRun=run;
  const path=(race,code)=>'communaute/defi/'+race.circuitId+'/'+code;
  const desc=c=>c[0]+' → '+c[3]+' à '+c.slice(1,3)+' %';
  const score=r=>r.out?'Abandon':'P'+r.pos+' · '+fmt(r.time)+' s · '+r.pits+' arrêt(s)';
  function raceForm(cid,other){
    const race=races().find(r=>r.circuitId===cid)||races()[0];
    const tires=[['S','Tendres'],['M','Mediums'],['H','Durs']];
    return `<div class="pwX-challenge">${other?'<h3>'+esc(race.nameFr)+' · défi reçu</h3>':select('Tracé',races().map(r=>[r.circuitId,r.nameFr]),race.circuitId)}
      <p>Choisis les deux gommes et le tour d’arrêt. Même monoplace, même grille et même météo pour les deux pilotes. Défi amical sans enjeu de classement officiel.</p>
      <div class="pwX-tools"><label>Départ<br>${select('Départ',tires,'M')}</label><label>Arrêt<br>${select('Relais', [30,45,60].map(v=>[v,'Tour '+Math.round(mg.lapsOf(race)*v/100)]),45)}</label><label>Arrivée<br>${select('Arrivée',tires,'H')}</label>${btn('runDuel',other?'Comparer les courses':'Simuler ma course',race.circuitId+'/'+(other||''))}</div><output></output></div>`;
  }
  commands.Tracé=(cid,el)=>{el.closest('.pwX-challenge').outerHTML=raceForm(cid);};
  commands.runDuel=(value,el)=>{
    const [cid,other]=value.split('/'),race=races().find(r=>r.circuitId===cid),box=el.closest('.pwX-challenge'),out=$('output',box);
    const code=[...box.querySelectorAll('select')].slice(-3).map(e=>e.value).join('');
    if(!valid(code)){out.textContent='Choisis deux composés différents.';return;}
    const me=run(race,code),rival=valid(other)?run(race,other):null;
    const result=rival?me.out&&rival.out?'Double abandon':me.out?'Défaite':rival.out?'Victoire':me.time===rival.time?'Égalité':me.time<rival.time?'Victoire':'Défaite':'Ton essai';
    out.innerHTML=row(result+' · '+desc(code),score(me))+(rival?row('Rival · '+desc(other),score(rival)):'')+invite(path(race,code));
    const a=list('duels');a.unshift({race:race.nameFr,code,result,score:score(me),path:path(race,code)});a.length=Math.min(12,a.length);save();
  };
  const quizHistory=()=>list('quizzes').map(q=>row(link('quiz/'+q.key,esc(q.key.split('/')[1])),q.score+' / 5')).join('');
  X.quiz=game=>{
    const listQ=list('quizzes'),key=game.key;
    if(!listQ.some(q=>q.key===key)){listQ.unshift({key,score:game.score});listQ.length=Math.min(60,listQ.length);save();}
    const other=location.hash.split('/')[4];
    const digits=game.answers.map((id,i)=>game.questions[i].choices.indexOf(id)).join('');
    const comparison=/^[0-3]{5}$/.test(other)?row('Toi / adversaire',game.score+' – '+game.questions.filter((q,i)=>q.choices[other[i]]===q.answer).length):'';
    return comparison+invite('quiz/'+key+'/'+digits)+panel('Historique du quiz',quizHistory());
  };
  let board;
  X.league=(sel,rows,f1)=>{
    board={sel,rows,f1};
    const rounds=f1.races.filter(r=>r.results?.length);
    if(!rounds.length)return panel('Championnat parallèle','Premier classement après la première course.', 'En attente');
    const [, , , ,start,end,rule]=location.hash.split('/');
    const from=rounds.find(r=>r.round===+start)?.round||rounds[0].round,to=rounds.find(r=>r.round===+end)?.round||rounds.at(-1).round;
    return panel('Championnat parallèle',select('Première manche',rounds.map(r=>[r.round,'Du GP '+r.round]),from)+
      select('Dernière manche',rounds.map(r=>[r.round,'Au GP '+r.round]),to)+select('Barème',[['pts','Points de grille'],['hits','Bonnes réponses'],['wins','Victoires de manche']],rule)+
      '<div id="pwX-ranks">'+ranks(from,to,rule)+'</div>','Période et barème',!!start);
  };
  function ranks(from,to,rule){
    if(from>to)return 'La première manche doit précéder la dernière.';
    const {sel,rows,f1}=board;
    const mode=['hits','wins'].includes(rule)?rule:'pts';
    const rounds=f1.races.filter(r=>r.results?.length&&r.round>=from&&r.round<=to);
    const result=rows.map(x=>({name:x.p.username,total:0,prev:0}));
    rounds.forEach((g,j)=>{
      const scores=rows.map(x=>x.per.find(v=>v.race===g));
      const best=Math.max(0,...scores.map(s=>s?.pts||0));
      scores.forEach((s,i)=>{
        const v=mode==='wins'?Number(best>0&&s?.pts===best):s?.[mode]||0;
        result[i].total+=v;if(j<rounds.length-1)result[i].prev+=v;
      });
    });
    const rank=(k,v)=>result.filter(x=>x[k]>v).length+1;
    if(!result.length)return 'Aucun membre dans ce classement.';
    return result.sort((a,b)=>b.total-a.total).slice(0,100).map(x=>row('P'+rank('total',x.total)+' · '+esc(x.name),x.total+' · avant P'+rank('prev',x.prev))).join('')+
      '<small>Ex æquo inclus. Calcul sur les grilles disponibles, sans modifier la ligue officielle.</small>'+(!sel.official?invite('ligues/l/'+sel.id+'/'+from+'/'+to+'/'+mode):'');
  }
  commands['Première manche']=commands['Dernière manche']=commands.Barème=(_,e)=>{
    const [a,b,c]=e.closest('.pwX-body').querySelectorAll('select');
    $('#pwX-ranks').innerHTML=ranks(+a.value,+b.value,c.value);
  };
  X.modules.push((page,tab,c,add,api)=>{
    if(page==='messagerie')compose();
    if(['pilote','ecurie','gp','duel'].includes(page))add('<div class="pwX-tools">'+btn('invite','Partager avec un ami',api.parts.join('/'))+'</div>');
    if(!['communaute','amis','messagerie'].includes(page))return;
    const other=tab==='defi'&&valid(api.parts[3])&&races().some(r=>r.circuitId===c)?api.parts[3]:null;
    const history=list('duels').map(x=>row(esc(x.race)+' · '+esc(x.result),esc(x.score)+invite(x.path))).join('');
    add(panel('Duel de stratégie',raceForm(c,other)+panel('Derniers défis',history||'Lance un essai pour le retrouver ici.')+
      link('quiz','Défier au quiz')+panel('Scores du quiz',quizHistory()||link('quiz','Jouer')),'Entre amis',page==='communaute'));
    if(page==='messagerie'&&$('#msgIn')){
      const m=store.get().manager,plan=mg.planFor(m.next?.plan,mg.lapsOf(api.ctx().race));
      $('#msgIn').insertAdjacentHTML('beforebegin',btn('strategy','Plan'));
      commands.strategy=()=>{
        const input=$('#msgIn');input.value=(input.value.trim()?input.value.trim()+' ':'')+'Mon plan · '+api.ctx().race.nameFr+' · départ '+(m.next.tyre||'auto')+' · '+(plan.stops.map(x=>'T'+x.lap+' → '+x.tyre).join(', ')||'arrêts automatiques');input.focus();
      };
    }
  });
})(globalThis.F1);

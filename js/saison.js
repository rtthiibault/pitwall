/* Intersaison (championnat d'hiver, présentations, essais) et pronostics de saison.
   Le championnat d'hiver change le circuit du F1 Manager chaque lundi ; un Pass dure deux semaines. */
(function(F){
  const X=F.activity,{mg,store,esc,fmt,row,btn,link,panel,commands,$}=X;
  const DAY=864e5,WEEK=7*DAY,BEST=10,WEEKS=10;
  const S=()=>X.api.S;
  const so=()=>F.social.state;
  const online=()=>so().ready&&so().me;
  const jour=(d,o={weekday:'long',day:'numeric',month:'long'})=>new Date(d).toLocaleDateString('fr-FR',{timeZone:'Europe/Paris',...o});
  const flag=r=>`<img class="fid-flag" src="${F.flagUrl(r.iso)}" alt="" loading="lazy">`;
  const store1=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))||d;}catch{return d;}};
  const keep=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v));}catch{/* stockage indisponible */}};
  // une fonction en ligne absente signifie que supabase/migration-fidelite.sql n'a pas encore été exécuté
  X.missing=e=>/PGRST20[0-9]|42P01|42883|42703|schema cache|does not exist/i.test((e?.message||'')+(e?.code||''));
  X.db=async q=>{const r=await q;if(r.error){const e=new Error(r.error.message);e.code=r.error.code;throw e;}return r.data;};
  X.dbAll=async make=>{let out=[];for(let i=0;i<20000;i+=1000){const r=await X.db(make().range(i,i+999));out=out.concat(r);if(r.length<1000)break;}return out;};   // le serveur rend 1 000 lignes au plus
  X.offline=e=>!so().ready?'Connexion au classement en cours ou indisponible.':X.missing(e)?'Le classement en ligne ouvre bientôt. Ta progression est déjà enregistrée sur cet appareil.':'Classement indisponible pour le moment.';

  /* ---------- Calendrier de l'hiver : dix semaines, terminées une semaine avant celle du premier Grand Prix ---------- */
  function monday(t){ // lundi 0 h à Paris (heure d'hiver : UTC+1)
    const d=new Date(t+36e5);d.setUTCHours(0,0,0,0);d.setUTCDate(d.getUTCDate()-(d.getUTCDay()+6)%7);return d.getTime()-36e5;
  }
  const weekId=t=>new Date(t+36e5).toISOString().slice(0,10);
  let plan;
  function calendar(s){
    if(plan?.s===s)return plan;
    const first=s.races[0],end=monday(first.date.getTime())-WEEK,seed=n=>mg.hash('hiver-'+s.year+'-'+n);
    const order=s.races.slice(1).sort((a,b)=>seed(a.circuitId)-seed(b.circuitId));
    const weeks=Array.from({length:WEEKS},(_,i)=>{const start=end-(WEEKS-i)*WEEK;return {n:i+1,start,end:start+WEEK,id:weekId(start),race:order[i%order.length]};});
    return plan={s,first,end,weeks};
  }
  function winter(s=X.api?.S.f1){
    if(!s?.races?.length||s.doneCount)return null;
    const c=calendar(s),now=Date.now(),week=c.weeks.find(w=>now>=w.start&&now<w.end);
    if(!week)return null;
    const stage=Math.ceil(week.n/2),last=c.weeks[stage*2-1],lead=c.weeks[stage*2-2];
    return {...c,week,stage,pass:{id:`H${s.year}-${stage}`,replaces:`${s.year}-${s.races[0].round}`,name:`Pass d’hiver · étape ${stage}/5`,circuitId:lead.race.circuitId,end:last.end,race:lead.race,winter:true}};
  }
  F.saison={winter,
    race:s=>winter(s)?.week.race||null,
    pass(s){const w=winter(s);if(!w)return null;const k=F.visuals.gpSkin?.(w.pass.circuitId);return {...w.pass,skins:k?[k.id,k.alt]:[]};}};

  /* ---------- Points : barème F1, les dix meilleures courses de la semaine ---------- */
  const scores=()=>{const m=store.get().manager;return m.winter??={};};
  const total=id=>(scores()[id]||[]).reduce((a,b)=>a+b,0);
  const GIFTS=[[40,'pc',80,'80 PC'],[110,'pc',150,'150 PC'],[180,'jt',200,'200 jetons']];
  const record=store.recordRace;
  store.recordRace=r=>{
    const w=store.getMode()==='base'?winter():null,out=record(r);
    if(w&&r.gp===w.week.race.nameFr.replace('Grand Prix','GP')){
      const pts=r.dnf?0:mg.F1_POINTS[r.pos-1]||0,all=scores(),before=total(w.week.id);
      all[w.week.id]=[...(all[w.week.id]||[]),pts].sort((a,b)=>b-a).slice(0,BEST);
      store.save();
      const after=total(w.week.id);
      GIFTS.forEach(([need,cur,n,label])=>{if(before<need&&after>=need&&store.grantOnce('hiver-'+w.week.id+'-'+need,cur,n,'Championnat d’hiver : '+need+' points'))setTimeout(()=>X.api.notify('Championnat d’hiver : '+need+' points, +'+label),1200);});
      if(after>before)push();
    }
    return out;
  };
  async function push(){
    const w=winter();if(!w||!online()||!total(w.week.id))return;
    try{await X.db(so().client.rpc('submit_winter',{p_week:w.week.id,p_points:total(w.week.id)}));cache=null;}catch(e){if(!X.missing(e))console.warn('[Pitwall] hiver :',e.message);}
  }
  let cache;
  X.winterRows=()=>cache??=(async()=>{
    const w=calendar(S().f1),rows=await X.dbAll(()=>so().client.from('winter_scores').select('user_id,week,points').gte('week',w.weeks[0].id).lt('week',weekId(w.end)).order('week').order('user_id'));
    const profs=await F.social.profilesByIds([...new Set(rows.map(r=>r.user_id))]);
    return {rows,profs:new Map(profs.map(p=>[p.id,p]))};
  })().catch(e=>{cache=null;throw e;});
  const sum=(rows,week)=>{const by=new Map();rows.forEach(r=>{if(!week||r.week===week)by.set(r.user_id,(by.get(r.user_id)||0)+r.points);});return [...by].map(([id,pts])=>({id,pts})).sort((a,b)=>b.pts-a.pts);};
  X.rankHtml=(list,name,unit='pts')=>{
    const me=so().me?.id,mine=list.findIndex(x=>x.id===me),show=list.slice(0,20);
    const line=(x,i)=>`<li class="${x.id===me?'me':''}"><b>${list.findIndex(y=>y.pts===x.pts)+1}</b><span>${name(x)}</span><strong>${fmt(x.pts)} ${unit}</strong></li>`;
    return list.length?`<ol class="fid-rank">${show.map(line).join('')}${mine>=20?line(list[mine]):''}</ol>`:'<p class="fid-empty">Personne n’a encore marqué. La première place est à prendre.</p>';
  };
  async function board(){
    const box=$('#fidWinter');if(!box)return;
    const w=winter()||{week:{id:null}};
    try{
      if(!online())throw new Error('hors ligne');
      const {rows,profs}=await X.winterRows(),name=x=>esc(profs.get(x.id)?.username||'Joueur');
      if(!$('#fidWinter'))return;
      $('#fidWinter').innerHTML=(w.week.id?`<section><h3>Cette semaine</h3>${X.rankHtml(sum(rows,w.week.id),name)}</section>`:'')+`<section><h3>Classement de l’hiver</h3>${X.rankHtml(sum(rows),name)}</section>`;
    }catch(e){box.innerHTML=`<p class="fid-empty">${so().ready&&!so().me?'Crée ton profil joueur pour entrer au classement. '+link('ligues','Créer mon profil'):X.offline(e)}</p>`;}
  }

  /* ---------- Présentations et essais : dates officielles connues, complétées par data/hiver.json ---------- */
  let news={launches:[{team:'williams',day:'2027-02-08',place:'Londres'},{team:'ferrari',day:'2027-02-17',place:'Maranello'},{team:'alpine',day:'2027-02-17',place:''}],show:{day:'2027-02-18',place:'Unipol Dome, Milan'},tests:['2027-02-24','2027-02-25','2027-02-26','2027-02-27'].map(day=>({day,driver:null}))};
  let loaded;
  const load=()=>loaded??=fetch('data/hiver.json?t='+Math.floor(Date.now()/6e5)).then(r=>r.ok?r.json():null).then(j=>{if(j?.launches)news=j;}).catch(()=>{});
  const at=day=>Date.parse(day+'T00:00:00+01:00');
  const shown=id=>{const l=news.launches.find(x=>x.team===id);return Date.now()>=at(l?l.day:news.show.day);};
  const votes=()=>store1('pitwall:livery-vote:v1',{});
  function launches(){
    const s=S().f1,mine=votes()[s.year],teams=[...s.teams.values()];
    const cards=teams.map(t=>({t,l:news.launches.find(x=>x.team===t.id)})).sort((a,b)=>(a.l?.day||news.show.day).localeCompare(b.l?.day||news.show.day)).map(({t,l})=>{
      const open=shown(t.id);
      return `<article class="fid-launch ${mine===t.id?'on':''}" style="--tc:${F.teamColor(t.id)}"><small>${jour(at(l?.day||news.show.day),{day:'numeric',month:'long'})}</small><h3>${esc(t.short||t.name)}</h3><p>${esc(l?l.place||'Présentation de l’écurie':'Au plus tard au spectacle de Milan')}</p>${open?btn('livery',mine===t.id?'Mon vote':'Voter',t.id,mine===t.id):'<span class="fid-soon">Vote le jour de la présentation</span>'}<output data-votes="${t.id}"></output></article>`;
    }).join('');
    return `<section class="fid-block" id="presentations"><header><h2>Présentations ${s.year}</h2><p>Vote pour la plus belle livrée dès qu’elle est dévoilée. Les onze écuries se retrouvent le ${jour(at(news.show.day))} (${esc(news.show.place)}).</p></header><div class="fid-grid">${cards}</div></section>`;
  }
  async function liveryBoard(){
    if(!online()||!$('[data-votes]'))return;
    try{const rows=await X.db(so().client.rpc('livery_board',{s:S().f1.year})),all=rows.reduce((a,r)=>a+Number(r.votes),0);
      rows.forEach(r=>{const o=$(`[data-votes="${r.team}"]`);if(o)o.textContent=Math.round(r.votes/all*100)+' % des '+fmt(all)+' votes';});}catch{/* votes en ligne indisponibles */}
  }
  commands.livery=async id=>{
    if(!shown(id))return;
    const y=S().f1.year;keep('pitwall:livery-vote:v1',{...votes(),[y]:id});
    document.querySelectorAll('[data-pwx=livery]').forEach(b=>{const on=b.dataset.x===id;b.textContent=on?'Mon vote':'Voter';b.setAttribute('aria-pressed',on);b.closest('.fid-launch').classList.toggle('on',on);});
    if(online())try{await X.db(so().client.from('livery_votes').upsert({user_id:so().me.id,season:y,team:id}));liveryBoard();}catch(e){X.api.notify(X.missing(e)?'Vote gardé sur cet appareil':'Vote non envoyé : '+e.message);}
  };
  const picks=()=>store1('pitwall:test-picks:v1',{});
  const testLock=day=>Date.parse(day+'T07:00:00Z');
  const names=()=>[...S().f1.drivers.values()].sort((a,b)=>a.family.localeCompare(b.family,'fr'));
  const drv=id=>{const d=S().f1.drivers.get(id);return d?d.given+' '+d.family:X.api.name(id);};
  const option=(list,val,none='Choisir…')=>`<option value="">${none}</option>`+list.map(([v,l])=>`<option value="${esc(v)}" ${v===val?'selected':''}>${esc(l)}</option>`).join('');
  function tests(){
    const p=picks();
    news.tests.forEach(t=>{if(t.driver&&p[t.day]===t.driver&&store.grantOnce('essai-'+t.day,'jt',100,'Essais hivernaux'))X.api.notify('Essais : bon pronostic, +100 jetons');});
    return `<section class="fid-block" id="essais"><header><h2>Essais de Bahreïn</h2><p>Qui signera le meilleur tour de chaque journée ? 100 jetons par bonne réponse. Le choix se ferme à 8 h, heure de Paris.</p></header><div class="fid-grid four">${news.tests.map((t,i)=>{
      const locked=Date.now()>=testLock(t.day),ok=t.driver&&p[t.day]===t.driver;
      return `<article class="fid-test"><small>Jour ${i+1} · ${jour(at(t.day),{weekday:'short',day:'numeric',month:'long'})}</small><select data-pwx="testPick" data-day="${t.day}" aria-label="Le plus rapide du jour ${i+1}" ${locked?'disabled':''}>${option(names().map(d=>[d.id,d.given+' '+d.family]),p[t.day])}</select><p>${t.driver?`${ok?'Gagné':'Meilleur tour'} : <b>${esc(drv(t.driver))}</b>`:locked?'Résultat en attente':'Ouvert'}</p></article>`;}).join('')}</div></section>`;
  }
  commands.testPick=async (_,el)=>{
    const day=el.dataset.day;if(Date.now()>=testLock(day))return;
    const p=picks();if(el.value)p[day]=el.value;else delete p[day];keep('pitwall:test-picks:v1',p);X.api.notify('Pronostic enregistré');
    if(online()&&el.value)X.db(so().client.from('test_picks').upsert({user_id:so().me.id,day,driver:el.value})).catch(()=>{});
  };

  X.pages.intersaison=()=>{
    const s=S().f1,w=winter(s);
    if(!w)return `<header class="pit-heading"><div><h1>Intersaison</h1></div></header><p class="pit-empty">${s.doneCount?'La saison est lancée. Le championnat d’hiver reviendra après le dernier Grand Prix.':'Le championnat d’hiver est terminé. Place au Grand Prix d’ouverture.'} ${link('pronos-saison','Mes pronostics de saison')}</p>${s.doneCount?'':launches()+tests()}`;
    const pts=total(w.week.id),mine=scores()[w.week.id]||[],race=w.week.race;
    return `<section class="fid-hero"><div><small>Championnat d’hiver · semaine ${w.week.n} sur ${WEEKS}</small><h1>${flag(race)} ${esc(race.nameFr)}</h1>
        <p>Cette semaine, le F1 Manager se joue sur ce circuit. Tes ${BEST} meilleures courses comptent, au barème officiel : 25 points pour une victoire.</p>
        <div class="fid-actions"><a class="pit-btn" href="#/manager">Courir maintenant</a><a class="pit-btn alt" href="#/pass">Pass d’hiver</a></div></div>
        <div class="fid-score"><b>${fmt(pts)}</b><span>points cette semaine<br>${mine.length} / ${BEST} courses comptées</span><div class="fid-steps">${GIFTS.map(g=>`<span class="${pts>=g[0]?'on':''}"><b>${g[0]} pts</b>${g[3]}</span>`).join('')}</div></div></section>
      <ol class="fid-weeks">${w.weeks.map(x=>`<li class="${x===w.week?'now':x.end<=Date.now()?'done':''}"><small>${jour(x.start,{day:'numeric',month:'short'})}</small>${flag(x.race)}<b>${esc(x.race.nameFr.replace(/Grand Prix (de |d’|d'|du |des )?/,''))}</b><span>${total(x.id)?fmt(total(x.id))+' pts':x===w.week?'En cours':'—'}</span></li>`).join('')}</ol>
      <section class="fid-block"><header><h2>Classement</h2><p>Nouveau circuit chaque lundi. Les points des dix semaines s’additionnent.</p></header><div id="fidWinter" class="fid-cols"><p class="fid-empty">Chargement du classement…</p></div></section>
      <a class="pit-challenge" href="#/pronos-saison"><div><div><h3>Tes pronostics ${s.year}</h3><span>Champion, révélation, premier absent : huit choix à faire avant l’ouverture.</span></div></div><span class="pit-btn">Pronostiquer</span></a>${launches()}${tests()}`;
  };

  /* ---------- Pronostics de saison ---------- */
  const PKEY='pitwall:season-picks:v1';
  const mineOf=y=>store1(PKEY,{})[y]||{};
  const T=(s,id)=>{const t=s.teams.get(id);return t?.short||t?.name||X.api.name(id);};
  const prevPos=s=>new Map([...(s.prev?.drivers?.values()||[])].filter(d=>d.pos||d.points!=null).sort((a,b)=>b.points-a.points).map((d,i)=>[d.id,i+1]));
  const QS=s=>{
    const d=names().map(x=>[x.id,x.given+' '+x.family]),t=[...s.teams.values()].map(x=>[x.id,x.short||x.name]),old=prevPos(s);
    return [
      {k:'champ',q:'Champion du monde',pts:20,o:d},{k:'vice',q:'Vice-champion',pts:15,o:d},{k:'team',q:'Écurie championne',pts:12,o:t},{k:'last',q:'Dernière écurie du championnat',pts:10,o:t},
      {k:'grid',q:'Le plus de départs en première place',pts:10,o:d},{k:'winners',q:'Nombre de vainqueurs différents',pts:8,o:[['1-3','1 à 3'],['4-5','4 ou 5'],['6-7','6 ou 7'],['8+','8 ou plus']]},
      {k:'rise',q:'Révélation : la plus forte progression au classement',pts:15,o:d.filter(([id])=>old.has(id))},{k:'absent',q:'Premier titulaire à manquer une course',pts:15,o:[...d,['none','Aucun']]}];
  };
  // réponses au vu des courses disputées : provisoires tant que la saison n'est pas finie
  function truth(s){
    const done=s.races.filter(r=>r.results?.length);if(!done.length)return {};
    const D=[...s.drivers.values()].sort((a,b)=>b.points-a.points),C=[...s.teams.values()].sort((a,b)=>b.points-a.points),old=prevPos(s);
    const count=f=>{const m=new Map();done.forEach(r=>r.results.filter(f).forEach(x=>m.set(x.driverId,(m.get(x.driverId)||0)+1)));return [...m].sort((a,b)=>b[1]-a[1]);};
    const w=count(x=>x.pos===1).length,starters=done[0].results.map(x=>x.driverId);
    const missed=done.slice(1).map(r=>starters.filter(id=>!r.results.some(x=>x.driverId===id))).find(l=>l.length);
    const rise=D.map((d,i)=>({id:d.id,n:(old.get(d.id)||0)-(i+1)})).filter(x=>old.has(x.id)).sort((a,b)=>b.n-a.n)[0];
    return {champ:[D[0]?.id],vice:[D[1]?.id],team:[C[0]?.id],last:[C.at(-1)?.id],grid:count(x=>x.grid===1).filter((x,i,a)=>x[1]===a[0][1]).map(x=>x[0]),winners:[w<=3?'1-3':w<=5?'4-5':w<=7?'6-7':'8+'],rise:[rise?.id],absent:missed||['none']};
  }
  const score=(qs,a,t)=>qs.reduce((n,q)=>n+(a?.[q.k]&&t[q.k]?.includes(a[q.k])?q.pts:0),0);
  X.pages['pronos-saison']=()=>{
    const s=S().f1,a=mineOf(s.year),qs=QS(s),lock=s.races[0].date.getTime(),open=Date.now()<lock,t=truth(s),n=qs.filter(q=>a[q.k]).length,label=(q,v)=>q.o.find(x=>x[0]===v)?.[1]||X.api.name(v);
    return `<header class="pit-heading"><div><div class="pit-over">Saison ${s.year}</div><h1>Pronostics de saison</h1></div></header>
      <p class="fid-lead">${open?`Huit choix, modifiables jusqu’au départ du ${esc(s.races[0].nameFr)} (${jour(lock)}). Ils rapportent jusqu’à 105 points et sont comptés à la fin de la saison.`:`Pronostics verrouillés. ${s.finished?'Résultat final':'Score provisoire'} : ${score(qs,a,t)} points sur 105.`}</p>
      <div class="fid-grid two">${qs.map(q=>`<article class="fid-q"><small>${q.pts} points</small><h3>${q.q}</h3>${open?`<select data-pwx="seasonPick" data-q="${q.k}" aria-label="${q.q}">${option(q.o,a[q.k])}</select>`:`<b class="${t[q.k]?.includes(a[q.k])?'ok':''}">${a[q.k]?esc(label(q,a[q.k])):'Pas de réponse'}</b>`}${t[q.k]?.[0]?`<p>${s.finished?'Résultat':'Actuellement'} : ${t[q.k].map(v=>esc(label(q,v))).join(', ')}</p>`:''}</article>`).join('')}</div>
      <div class="fid-actions"><span id="fidPicks" class="fid-count">${n} / ${qs.length} réponses</span>${btn('sharePicks','Partager mes pronostics')}</div>
      ${open?'':'<section class="fid-block"><header><h2>Classement</h2></header><div id="fidSeason"><p class="fid-empty">Chargement…</p></div></section>'}`;
  };
  let sendT;
  commands.seasonPick=(_,el)=>{
    const s=S().f1;if(Date.now()>=s.races[0].date.getTime())return;
    const all=store1(PKEY,{}),a=all[s.year]??={};if(el.value)a[el.dataset.q]=el.value;else delete a[el.dataset.q];a.t=Date.now();keep(PKEY,all);
    $('#fidPicks').textContent=QS(s).filter(q=>a[q.k]).length+' / 8 réponses';
    clearTimeout(sendT);sendT=setTimeout(()=>sendPicks(true),800);
  };
  async function sendPicks(say){
    const y=S().f1.year,a=mineOf(y);if(!online()||!a.t)return say&&X.api.notify('Réponse gardée sur cet appareil');
    try{await X.db(so().client.from('season_picks').upsert({user_id:so().me.id,season:y,answers:a,updated_at:new Date().toISOString()}));if(say)X.api.notify('Pronostic de saison enregistré');}
    catch(e){if(say)X.api.notify(X.missing(e)?'Réponse gardée sur cet appareil':'Envoi impossible : '+e.message);}
  }
  commands.sharePicks=()=>{
    const s=S().f1,a=mineOf(s.year),qs=QS(s).filter(q=>a[q.k]);if(!qs.length)return X.api.notify('Réponds d’abord à une question');
    X.card({over:'Pronostics '+s.year,title:'Ma saison',rows:qs.map(q=>[q.q.split(' :')[0],q.o.find(o=>o[0]===a[q.k])?.[1]||'']),color:F.teamColor(a.team||''),name:'pronostics-'+s.year});
  };
  async function seasonBoard(){
    const box=$('#fidSeason');if(!box)return;const s=S().f1,qs=QS(s),t=truth(s);
    try{if(!online())throw new Error('hors ligne');
      const rows=await X.dbAll(()=>so().client.from('season_picks').select('user_id,answers').eq('season',s.year).order('user_id')),P=new Map((await F.social.profilesByIds(rows.map(r=>r.user_id))).map(p=>[p.id,p]));
      if($('#fidSeason'))$('#fidSeason').innerHTML=X.rankHtml(rows.map(r=>({id:r.user_id,pts:score(qs,r.answers,t)})).sort((a,b)=>b.pts-a.pts),x=>esc(P.get(x.id)?.username||'Joueur'));
    }catch(e){box.innerHTML=`<p class="fid-empty">${X.offline(e)}</p>`;}
  }

  // nouvelle connexion : on renvoie ce qui n'a été enregistré que sur l'appareil
  let sent;
  F.social.onChange(s=>{if(s.ready&&s.me&&!sent&&X.api){sent=true;push();sendPicks();board();seasonBoard();}});
  X.modules.push((page,tab,c,add)=>{
    const w=winter();
    if(!page&&w){const r=w.week.race,pts=total(w.week.id);
      add(`<a class="fid-band" href="#/intersaison"><div><small>Championnat d’hiver · semaine ${w.week.n} / ${WEEKS}</small><b>${flag(r)} ${esc(r.nameFr)}</b></div><span>${pts?fmt(pts)+' points marqués':'Nouveau circuit chaque lundi'}</span><i>Participer</i></a>`,'.pit-home','afterbegin');}
    if(page==='intersaison'){board();liveryBoard();if(!X.hiverSeen){X.hiverSeen=true;load().then(()=>{if(location.hash.startsWith('#/intersaison'))X.api.refresh();});}}
    if(page==='pronos-saison')seasonBoard();
  });
})(globalThis.F1);

/* Images à partager, bilans, clubs d'écurie, duel de la semaine, direct et simulateur « Et si ? ». */
(function(F){
  const X=F.activity,{mg,store,esc,fmt,row,btn,link,commands,show,$}=X;
  const S=()=>X.api.S,so=()=>F.social.state,online=()=>so().ready&&so().me;
  const flag=r=>`<img class="fid-flag" src="${F.flagUrl(r.iso)}" alt="" loading="lazy">`;
  const gpName=r=>r.nameFr.replace('Grand Prix','GP');
  const GR=()=>X.api.gr;
  const head=(over,title)=>`<header class="pit-heading"><div><div class="pit-over">${over}</div><h1>${title}</h1></div></header>`;

  /* ---------- Image à partager (1080 × 1350), dessinée dans le navigateur ---------- */
  let blob,blobName,cardUrl;
  const logo=new Image();logo.src='assets/brand/pitwall-blanc.svg';
  X.card=async({over,title,big,unit,rows=[],color,name='pitwall'})=>{
    await Promise.all([document.fonts.load('italic 900 90px Archivo'),document.fonts.load('700 40px Archivo'),logo.decode().catch(()=>{})]);
    const c=document.createElement('canvas');c.width=1080;c.height=1350;
    const g=c.getContext('2d'),col=/^#[0-9a-f]{6}$/i.test(color)?color:'#ff3347';
    const fit=(t,font,size,max)=>{do{g.font=font.replace('$',size);size-=3;}while(size>22&&g.measureText(t).width>max);};
    g.fillStyle='#0c0d11';g.fillRect(0,0,1080,1350);
    g.fillStyle=col;g.beginPath();g.moveTo(0,0);g.lineTo(1080,0);g.lineTo(1080,300);g.lineTo(0,430);g.fill();
    g.fillStyle='rgba(12,13,17,.72)';g.fillRect(0,0,1080,430);g.fillStyle=col;g.beginPath();g.moveTo(0,422);g.lineTo(1080,292);g.lineTo(1080,304);g.lineTo(0,434);g.fill();
    if(logo.naturalWidth)g.drawImage(logo,72,70,300,300*logo.naturalHeight/logo.naturalWidth);
    g.fillStyle='#c6cbd6';fit(over,'700 $px Archivo',36,936);g.fillText(over,72,190);
    g.fillStyle='#fff';fit(title,'italic 900 $px Archivo',92,936);g.fillText(title,72,285);
    let y=530;
    if(big!=null){g.font='italic 900 210px Archivo';g.fillText(String(big),66,660);const w=g.measureText(String(big)).width;g.fillStyle='#c6cbd6';fit(unit||'','700 $px Archivo',44,940-w);g.fillText(unit||'',96+w,655);y=770;}
    const step=Math.min(100,(1210-y)/Math.max(1,rows.length));
    rows.slice(0,8).forEach(([l,v])=>{
      g.strokeStyle='rgba(255,255,255,.14)';g.beginPath();g.moveTo(72,y+28);g.lineTo(1008,y+28);g.stroke();
      g.fillStyle='#fff';fit(String(v),'800 $px Archivo',40,460);const w=g.measureText(String(v)).width;g.fillText(String(v),1008-w,y);
      g.fillStyle='#aab2c2';fit(String(l),'600 $px Archivo',34,900-w);g.fillText(String(l),72,y);y+=step;});
    g.fillStyle='#8d96a8';g.font='600 30px Archivo';g.fillText('Joue avec moi sur '+location.host+location.pathname.replace(/\/$/,''),72,1290);
    blob=await new Promise(r=>c.toBlob(r,'image/png'));blobName=name+'.png';
    if(cardUrl)URL.revokeObjectURL(cardUrl);cardUrl=URL.createObjectURL(blob);
    show('Image à partager',`<img class="fid-card" src="${cardUrl}" alt="${esc(over+' : '+title+(big!=null?', '+big+' '+(unit||''):''))}"><div class="pwX-tools">${btn('sendCard','Partager')}${btn('saveCard','Télécharger')}</div>`);
  };
  commands.saveCard=()=>{const a=document.createElement('a');a.href=cardUrl;a.download=blobName;a.click();};
  commands.sendCard=async()=>{
    const file=new File([blob],blobName,{type:'image/png'});
    if(!navigator.canShare?.({files:[file]}))return commands.saveCard();
    try{await navigator.share({files:[file],text:location.origin+location.pathname});}catch(e){if(e.name!=='AbortError')commands.saveCard();}
  };

  /* ---------- Bilans : dernier Grand Prix et saison ---------- */
  const past=()=>[S().f1,S().f1.prev].filter(s=>s?.doneCount);
  function wrap(s){
    const st=GR().stats(s,GR().mine(s,null)),m=store.get().manager,c=store.get().career,bets=store.get().bets.filter(b=>b.legs.some(l=>String(l.season)===String(s.year))&&b.status!=='open');
    const fav=new Map();st.per.forEach(x=>x.det.forEach(d=>{if(d.ans&&['drv','duel'].includes(d.q.type))fav.set(d.ans,(fav.get(d.ans)||0)+1);}));
    const top=[...fav].sort((a,b)=>b[1]-a[1])[0],rows=[];
    if(st.gps)rows.push(['Bonnes réponses',st.hits+' / '+st.n],['Meilleur week-end',gpName(st.best.race)+' · '+st.best.pts+' pts']);
    if(top)rows.push(['Pilote le plus joué',X.api.name(top[0])]);
    if(bets.length)rows.push(['Paris gagnés',bets.filter(b=>b.payout>0).length+' / '+bets.length]);
    if(m.stats?.races)rows.push(['Courses de manager',fmt(m.stats.races)],['Victoires de manager',fmt(m.stats.wins||0)]);
    if(c?.cal&&c.stats?.races)rows.push(['Courses en Carrière',fmt(c.stats.races)]);
    if(X.streak?.().best)rows.push(['Record au quiz',X.streak().best+' jours de suite']);
    rows.push(['Succès débloqués',Object.keys(store.get().ach||{}).length+' / '+store.ACH.length]);
    return {over:'Bilan de saison '+s.year,title:so().me?.username||store.get().name||'Ma saison',big:st.gps?fmt(st.total):null,unit:'points de pronostics',rows,color:F.teamColor(so().me?.team||''),name:'bilan-'+s.year,st};
  }
  function lastGp(){
    for(const s of past()){const st=GR().stats(s,GR().mine(s,null));if(!st.last)continue;
      return {over:'Grille de pronostics · '+s.year,title:st.last.race.nameFr,big:st.last.pts,unit:'points marqués',color:F.teamColor(so().me?.team||''),name:'pronos-gp-'+st.last.race.round,
        rows:st.last.det.filter(d=>d.ans!=null).map(d=>[GR().short[d.q.k]||d.q.t,GR().text(d.q,d.ans)+(d.pts?' · +'+d.pts:' · raté')])};}
    return null;
  }
  const summary=(c,cmd,arg='')=>`<section class="fid-block fid-recap"><header><h2>${esc(c.title)}</h2><p>${esc(c.over)}</p></header>${c.big!=null?`<p class="fid-big"><b>${c.big}</b> ${esc(c.unit)}</p>`:''}${c.rows.map(([l,v])=>row(esc(l),esc(v))).join('')}<div class="fid-actions">${btn(cmd,'Créer l’image à partager',arg)}</div></section>`;
  X.pages.bilan=()=>{
    const gp=lastGp(),w=F.saison.winter(),pts=w?(store.get().manager.winter?.[w.week.id]||[]).reduce((a,b)=>a+b,0):0;
    return head('Mon espace','Mes bilans')+`<div class="fid-cols">${gp?summary(gp,'cardGp'):`<section class="fid-block"><header><h2>Ton prochain Grand Prix</h2><p>Remplis ta grille : ton image de résultat apparaîtra ici après la course.</p></header>${link('ligues','Ma grille')}</section>`}
      ${pts?summary(winterCard(w,pts),'cardWinter'):''}${past().map(s=>summary(wrap(s),'cardYear',s.year)).join('')}</div>`;
  };
  const winterCard=(w,pts)=>({over:'Championnat d’hiver · semaine '+w.week.n,title:w.week.race.nameFr,big:fmt(pts),unit:'points',rows:[['Courses comptées',(store.get().manager.winter[w.week.id]||[]).length+' / 10'],['Écurie',store.get().manager.chassis?.name||'—'],['Pilote',store.get().manager.driver?.name||'—']],color:F.teamColor(store.get().manager.chassis?.id||''),name:'hiver-semaine-'+w.week.n});
  commands.cardGp=()=>X.card(lastGp());
  commands.cardYear=y=>X.card(wrap(past().find(s=>String(s.year)===y)));
  commands.cardWinter=()=>{const w=F.saison.winter();if(w)X.card(winterCard(w,store.get().manager.winter[w.week.id].reduce((a,b)=>a+b,0)));};

  /* ---------- Clubs : somme des cinq meilleurs supporters de chaque écurie ---------- */
  const CLUB=5;
  async function clubRows(){ // points de grille pendant la saison, points d'hiver avant l'ouverture
    if(S().f1.doneCount){const {rows}=await GR().board({official:true});return rows.map(r=>({p:r.p,pts:r.total}));}
    const {rows,profs}=await X.winterRows(),by=new Map();rows.forEach(r=>by.set(r.user_id,(by.get(r.user_id)||0)+r.points));
    return [...by].filter(([id])=>profs.has(id)).map(([id,pts])=>({p:profs.get(id),pts}));
  }
  async function mountClubs(){
    const box=$('#fidClubs');if(!box)return;
    try{if(!online())throw new Error('hors ligne');
      const rows=await clubRows(),mine=so().me.team,list=[...S().f1.teams.values()].map(t=>{const m=rows.filter(r=>r.p.team===t.id).sort((a,b)=>b.pts-a.pts);return {t,n:m.length,pts:m.slice(0,CLUB).reduce((a,r)=>a+r.pts,0),best:m[0]};}).sort((a,b)=>b.pts-a.pts||b.n-a.n),max=Math.max(1,list[0].pts);
      if(!$('#fidClubs'))return;
      box.innerHTML=(mine?'':`<p class="fid-empty">Choisis ton écurie pour rapporter des points à ton club. ${link('amis','Choisir mon écurie')}</p>`)+`<ol class="fid-clubs">${list.map((x,i)=>`<li class="${x.t.id===mine?'me':''}" style="--tc:${F.teamColor(x.t.id)};--w:${x.pts/max*100}%"><b>${i+1}</b><div><strong>${esc(x.t.short||x.t.name)}</strong><small>${x.n?`${x.n} supporter${x.n>1?'s':''} classé${x.n>1?'s':''} · meilleur : ${esc(x.best.p.username)}`:'Personne pour l’instant'}</small><i></i></div><span>${fmt(x.pts)} pts</span></li>`).join('')}</ol>`;
    }catch(e){box.innerHTML=`<p class="fid-empty">${so().ready&&!so().me?'Crée ton profil joueur et choisis ton écurie. '+link('ligues','Créer mon profil'):X.offline(e)}</p>`;}
  }

  /* ---------- Duel de la semaine : adversaire tiré au sort dans chaque ligue (tournoi toutes rondes) ---------- */
  X.rival=(ids,me,round,key)=>{
    const l=[...ids].sort((a,b)=>mg.hash(key+a)-mg.hash(key+b)||(a<b?-1:1));if(l.length<2||!l.includes(me))return null;
    if(l.length%2)l.push(null);const n=l.length,k=((round%(n-1))+n-1)%(n-1),rest=l.slice(1),rot=rest.map((_,i)=>rest[(i+k)%(n-1)]),order=[l[0],...rot],i=order.indexOf(me);
    return order[n-1-i];
  };
  async function mountDuels(){
    const box=$('#fidDuels');if(!box)return;
    try{if(!online())throw new Error('hors ligne');
      const leagues=await F.social.myLeagues(),me=so().me.id,f1=S().f1,w=F.saison.winter();
      if(!leagues.length){box.innerHTML=`<p class="fid-empty">Rejoins une ligue entre amis : un adversaire sera tiré au sort chaque semaine. ${link('ligues','Mes ligues')}</p>`;return;}
      const winterRows=w?(await X.winterRows()).rows:[];
      const out=await Promise.all(leagues.slice(0,6).map(async l=>{
        const {rows}=await GR().board(l),P=new Map(rows.map(r=>[r.p.id,r.p])),ids=[...P.keys()];
        const val=w?(id,k)=>winterRows.find(r=>r.user_id===id&&r.week===w.weeks[k-1].id)?.points||0:(id,k)=>rows.find(r=>r.p.id===id)?.per.find(x=>x.race.round===k)?.pts||0;
        const next=f1.next?.round,cur=w?w.week.n:next||f1.races.length,done=w?cur-1:f1.races.filter(r=>r.results?.length).length;
        const riv=k=>X.rival(ids,me,k,'duel-'+l.id+'-'+f1.year);
        let win=0,loss=0;for(let k=1;k<=done;k++){const r=riv(k);if(!r)continue;const a=val(me,k),b=val(r,k);if(a>b)win++;else if(a<b)loss++;}
        const r=riv(cur),a=val(me,cur),b=r&&val(r,cur);
        return `<article class="fid-duel"><small>${esc(l.name)} · ${w?'semaine '+cur:esc(gpName(f1.races.find(x=>x.round===cur)||f1.races.at(-1)))}</small>${ids.length<2?'<p>Il faut au moins deux joueurs. Invite un ami.</p>':r?`<div><b>Toi<span>${fmt(a)}</span></b><em>contre</em><b>${esc(P.get(r)?.username||'Joueur')}<span>${fmt(b)}</span></b></div><p>${a===b?'Égalité pour l’instant':a>b?'Tu mènes le duel':'Tu es derrière'} · bilan : ${win} victoire${win>1?'s':''}, ${loss} défaite${loss>1?'s':''}</p>`:'<p>Exempté cette semaine : nombre impair de joueurs.</p>'}</article>`;
      }));
      if($('#fidDuels'))$('#fidDuels').innerHTML=out.join('');
    }catch(e){box.innerHTML=`<p class="fid-empty">${so().ready&&!so().me?'Crée ton profil joueur pour recevoir un adversaire. '+link('ligues','Créer mon profil'):X.offline(e)}</p>`;}
  }
  X.pages.clubs=()=>head('Communauté','Clubs et duels')+`<section class="fid-block"><header><h2>Ton duel de la semaine</h2><p>Un adversaire différent à chaque ${F.saison.winter()?'semaine d’hiver':'Grand Prix'}. Le plus de points l’emporte.</p></header><div id="fidDuels" class="fid-grid two"><p class="fid-empty">Tirage en cours…</p></div></section>
    <section class="fid-block"><header><h2>Championnat des clubs</h2><p>Les points des ${CLUB} meilleurs supporters de chaque écurie, ${S().f1.doneCount?'sur les grilles de la saison':'sur le championnat d’hiver'}.</p></header><div id="fidClubs"><p class="fid-empty">Chargement…</p></div></section>`;

  /* ---------- Direct : grille en temps réel et réactions ---------- */
  const KINDS=[['bravo','Bravo'],['fou','Quel tour !'],['aie','Aïe'],['rage','Non !'],['rire','Mort de rire'],['pit','Box, box']];
  const liveRace=()=>S().f1.races.find(r=>F.live.phase('race',r.date)==='live'&&!r.results?.length);
  let timer,reactT;
  X.liveFake=(race,s,pos,best)=>{ // classement provisoire au format des résultats officiels
    const num=new Map([...s.drivers.values()].map(d=>[String(d.number),d])),fl=[...best].sort((a,b)=>a[1]-b[1])[0]?.[0];
    const results=pos.map(p=>({p,d:num.get(String(p.num))})).filter(x=>x.d).map(({p,d})=>({driverId:d.id,teamId:d.teamId,pos:p.pos,classified:true,fastestRank:String(p.num)===String(fl)?1:null}));
    return {...race,results};
  };
  async function liveTick(){
    const box=$('#fidLive'),race=liveRace();if(!box||!race)return stopLive();
    const s=S().f1;let html;
    try{
      const {pos,best,lap}=await F.live.positions(race);
      if(!pos.length)throw new Error('vide');
      const fake=X.liveFake(race,s,pos,best),mine=GR().mine(s,null)[race.round]||{answers:{},pv:{}},sc=GR().scoreLive(s,fake,mine);
      const list=fake.results.slice(0,22).map(r=>`<li style="--tc:${F.teamColor(r.teamId)}"><b>${r.pos}</b><span>${esc(X.api.name(r.driverId))}</span></li>`).join('');
      html=`<div class="fid-cols"><section><h3>Ordre en piste${lap?' · tour '+lap:''}</h3><ol class="fid-order">${list}</ol></section><section><h3>Ta grille : ${sc.pts} points provisoires</h3>${sc.det.filter(d=>d.ans!=null&&d.q.k!=='dnf').map(d=>row(esc(GR().short[d.q.k]||d.q.t),esc(GR().text(d.q,d.ans))+' · '+(d.pts?'<span class="ok">+'+d.pts+'</span>':'pour l’instant perdu'))).join('')||'<p class="fid-empty">Tu n’avais pas rempli de grille pour ce Grand Prix.</p>'}<small>Les abandons sont comptés à l’arrivée.</small><div id="fidLiveRank"></div></section></div>`;
      box.innerHTML=html;
      if(online()){const {rows}=await GR().board({official:true}),l=rows.map(r=>({id:r.p.id,n:r.p.username,pts:r.g[race.round]?GR().scoreLive(s,fake,r.g[race.round]).pts:0})).filter(x=>x.pts).sort((a,b)=>b.pts-a.pts);if($('#fidLiveRank'))$('#fidLiveRank').innerHTML='<h3>Classement provisoire</h3>'+X.rankHtml(l,x=>esc(x.n));}
    }catch(e){if(!box.querySelector('.fid-order'))box.innerHTML=`<p class="fid-empty">${e.status===401||e.status===403?'Le direct du fournisseur de chronos est réservé à ses abonnés pendant la course. Ta grille sera comptée dès la publication des résultats.':'Les positions en direct ne répondent pas. Nouvel essai dans 20 secondes.'}</p>`;}
  }
  async function reactions(){
    const box=$('#fidReact');if(!box||!online())return;const race=liveRace();if(!race)return;
    try{const rows=await X.db(so().client.from('live_reactions').select('kind,user_id,created_at').eq('gp',S().f1.year+'-'+race.round).order('created_at',{ascending:false}).limit(200));
      const recent=rows.filter(r=>Date.now()-Date.parse(r.created_at)<12e4),names=new Map(so().friends.map(f=>[f.p.id,f.p.username]));
      KINDS.forEach(([k])=>{const o=$(`[data-react="${k}"]`);if(o)o.textContent=recent.filter(r=>r.kind===k).length||'';});
      box.innerHTML=rows.filter(r=>names.has(r.user_id)).slice(0,6).map(r=>`<span>${esc(names.get(r.user_id))} : ${KINDS.find(k=>k[0]===r.kind)[1]}</span>`).join('');
    }catch(e){if(X.missing(e))box.textContent='Les réactions ouvrent bientôt.';}
  }
  commands.react=async k=>{const race=liveRace();if(!race||!online())return X.api.notify('Crée ton profil joueur pour réagir');
    try{await X.db(so().client.from('live_reactions').insert({user_id:so().me.id,gp:S().f1.year+'-'+race.round,kind:k}));reactions();}catch(e){X.api.notify(X.missing(e)?'Les réactions ouvrent bientôt':e.message);}};
  function stopLive(){clearInterval(timer);clearInterval(reactT);timer=reactT=null;}
  X.pages.direct=()=>{
    const r=liveRace(),n=S().f1.next;
    if(!r)return head('Course','Direct')+`<section class="fid-block"><header><h2>${n?esc(n.nameFr):'Saison terminée'}</h2><p>Pendant la course, cette page affiche l’ordre en piste, les points provisoires de ta grille, ton rang et les réactions de tes amis.</p></header>${n?`<div class="countdown" data-cd="${n.date.getTime()}">${['Jours','Heures','Min','Sec'].map((u,i)=>`<div class="cd-box"><b data-u="${i}">--</b><small>${u}</small></div>`).join('')}</div>`:''}<div class="fid-actions">${link('ligues','Remplir ma grille')}${link('parametres','Activer un rappel')}</div></section>`;
    return head('En direct',flag(r)+' '+esc(r.nameFr))+`<div class="fid-react">${KINDS.map(([k,l])=>btn('react',`${l} <span data-react="${k}"></span>`,k)).join('')}</div><div id="fidReact" class="fid-said" aria-live="polite"></div><div id="fidLive"><p class="fid-empty">Connexion au direct…</p></div>`;
  };

  /* ---------- Et si ? : un vrai Grand Prix rejoué avec une autre stratégie ---------- */
  const RUNS=60;let what={};
  const seasons=()=>past().filter(s=>s.races.some(r=>r.results?.length));
  const tyres=[['S','Tendres'],['M','Mediums'],['H','Durs']];
  function whatRace(){const all=seasons(),s=all.find(x=>String(x.year)===String(what.y))||all[0],list=s?.races.filter(r=>r.results?.length)||[];return {s,list,r:list.find(r=>r.round===+what.r)||list.at(-1)};}
  const grid=r=>r.results.filter(x=>x.driverId).sort((a,b)=>(a.grid||99)-(b.grid||99));
  X.pages['et-si']=()=>{
    const {s,list,r}=whatRace();if(!r)return head('Simulateur','Et si ?')+'<p class="pit-empty">Disponible dès le premier Grand Prix disputé.</p>';
    const L=mg.lapsOf(r),d=grid(r),id=d.some(x=>x.driverId===what.d)?what.d:r.results.find(x=>x.pos===2)?.driverId||d[0].driverId;
    what={a:'M',l1:Math.round(L*.45),b:'H',l2:0,c:'M',...what,y:s.year,r:r.round,d:id};
    if(what.l1>=L)what.l1=Math.round(L*.45);if(what.l2>=L)what.l2=0;
    const sel=(k,items)=>`<select data-pwx="what" data-k="${k}">${items.map(([v,l])=>`<option value="${v}" ${String(what[k])===String(v)?'selected':''}>${esc(l)}</option>`).join('')}</select>`;
    const laps=(from,to)=>Array.from({length:Math.max(0,Math.floor((to-from)/2)+1)},(_,i)=>from+i*2);
    const l1=[...new Set([...laps(4,L-4),what.l1])].sort((a,b)=>a-b),l2=[...new Set([...laps(what.l1+4,L-3),...(what.l2?[what.l2]:[])])].sort((a,b)=>a-b);
    return head('Simulateur','Et si ?')+`<p class="fid-lead">Reprends la vraie grille de départ, change la stratégie d’un pilote et compare avec le résultat officiel. La course est rejouée ${RUNS} fois dans le moteur du F1 Manager.</p>
      <section class="fid-block fid-form"><div class="fid-grid four"><label>Saison ${sel('y',seasons().map(x=>[x.year,x.year]))}</label><label>Grand Prix ${sel('r',list.map(x=>[x.round,gpName(x)]))}</label><label>Pilote ${sel('d',d.map(x=>[x.driverId,name(s,x.driverId)]))}</label><label>Départ ${sel('a',tyres)}</label>
        <label>Premier arrêt ${sel('l1',l1.map(n=>[n,'Tour '+n]))}</label><label>Pneus ${sel('b',tyres)}</label><label>Second arrêt ${sel('l2',[[0,'Aucun'],...l2.map(n=>[n,'Tour '+n])])}</label>${+what.l2?`<label>Pneus ${sel('c',tyres)}</label>`:''}</div><div class="fid-actions">${btn('whatRun','Rejouer la course')}</div></section><output id="fidWhat" aria-live="polite"></output>`;
  };
  const name=(s,id)=>{const d=s.drivers.get(id);return d?d.given+' '+d.family:X.api.name(id);};
  commands.what=(_,el)=>{what[el.dataset.k]=['l1','l2'].includes(el.dataset.k)?+el.value:el.value;if(['y','r'].includes(el.dataset.k)){delete what.l1;delete what.l2;if(el.dataset.k==='y')delete what.r;}if(what.l2&&what.l2<=what.l1)what.l2=0;X.api.refresh();};
  X.replay=(s,r,w,runs,step)=>{ // renvoie les places à l'arrivée du pilote choisi (null : abandon)
    const mk=mg.market(s),order=grid(r).map(x=>x.driverId),lap=mg.lapsOf(r);
    const entry=x=>{
      const base=mk.byDriver.get(x.driverId),c=mk.byChassis.get(x.teamId)||mk.chassis.at(-1),d=base||{id:x.driverId,name:name(s,x.driverId),short:s.drivers.get(x.driverId)?.family,family:s.drivers.get(x.driverId)?.family,code:s.drivers.get(x.driverId)?.code||'',pace:78,craft:78,cons:78,rating:78,teamId:x.teamId};
      const car=mg.carStats(c,{speed:0,df:0,rel:0},{},mg.teamBonus(null));return {name:d.short||d.family,driver:d,chassisId:c.id,team:c.name,setup:0,car:{...car,mech:{tyre:.6,pit:.6,sc:.6,wx:1}}};};
    const me=r.results.find(x=>x.driverId===w.d),bots=r.results.filter(x=>x.driverId!==w.d&&x.driverId).map(x=>({...entry(x),bot:true}));
    const stops=[{lap:+w.l1,tyre:w.b},...(+w.l2?[{lap:+w.l2,tyre:w.c}]:[])],places=[];
    const one=i=>{const seed=mg.hash('et-si-'+s.year+'-'+r.round+'-'+i),R=mg.createRace({race:r,seed,wxSeed:seed,rainProb:0,player:entry(me),bots,manual:true,startTyre:w.a,plan:{of:lap,stops},qualiOrder:order.map(id=>id===w.d?'me':id)});
      while(R.lap<R.LAPS)mg.stepLap(R);const f=R.final.find(x=>x.i===R.me.i);places.push(f.out?null:f.pos);};
    return new Promise(res=>{let i=0;const go=()=>{const t=performance.now();while(i<runs&&performance.now()-t<30)one(i++);step?.(i/runs);if(i<runs)setTimeout(go);else res(places);};go();});
  };
  commands.whatRun=async(_,b)=>{
    const {s,r}=whatRace(),w={...what},out=$('#fidWhat');
    if(new Set([w.a,w.b,...(w.l2?[w.c]:[])]).size<2){out.innerHTML='<p class="fid-empty">Le règlement impose deux types de pneus différents.</p>';return;}
    b.disabled=true;
    try{
      const res=await X.replay(s,r,w,RUNS,p=>{out.innerHTML=`<div class="fid-bar"><i style="width:${p*100}%"></i></div>`;}),real=r.results.find(x=>x.driverId===w.d),ok=res.filter(x=>x),avg=ok.reduce((a,x)=>a+x,0)/ok.length,pc=f=>Math.round(res.filter(f).length/res.length*100)+' %';
      const count=Array.from({length:Math.max(...ok,1)},(_,i)=>res.filter(x=>x===i+1).length),top=Math.max(...count);
      out.innerHTML=`<section class="fid-block"><header><h2>${esc(name(s,w.d))}</h2><p>${esc(r.nameFr)} ${s.year} · départ P${real.grid||'—'} · résultat officiel : <b>${real.classified?'P'+real.pos:'abandon'}</b></p></header><div class="fid-kpis"><div><b>P${fmt(Math.round(avg*10)/10)}</b>place moyenne</div><div><b>${pc(x=>x===1)}</b>victoire</div><div><b>${pc(x=>x&&x<=3)}</b>podium</div><div><b>${pc(x=>!x)}</b>abandon</div></div>
        <div class="fid-dist" role="img" aria-label="Répartition des places à l’arrivée">${count.map((n,i)=>`<span class="${real.classified&&real.pos===i+1?'real':''}"><i style="height:${n/top*100}%"></i><small>${i+1}</small></span>`).join('')}</div><small>Estimation du jeu, sur piste sèche : elle ne tient pas compte des incidents réels de la course.</small><div class="fid-actions">${btn('whatCard','Partager ce scénario')}</div></section>`;
      commands.whatCard=()=>X.card({over:'Et si ? · '+r.nameFr+' '+s.year,title:name(s,w.d),big:'P'+Math.round(avg),unit:'en moyenne sur '+RUNS+' courses',rows:[['Résultat officiel',real.classified?'P'+real.pos:'Abandon'],['Départ',tyres.find(t=>t[0]===w.a)[1]],['Arrêt tour '+w.l1,tyres.find(t=>t[0]===w.b)[1]],...(w.l2?[['Arrêt tour '+w.l2,tyres.find(t=>t[0]===w.c)[1]]]:[]),['Chances de podium',pc(x=>x&&x<=3)]],color:F.teamColor(real.teamId),name:'et-si'});
    }finally{b.disabled=false;}
  };

  let seen;
  F.social.onChange(s=>{if((s.ready||s.error)&&!seen){seen=true;mountClubs();mountDuels();}});
  X.modules.push((page,tab,c,add)=>{
    stopLive();
    if(page==='clubs'&&(so().ready||so().error||!so().enabled)){mountClubs();mountDuels();}
    if(page==='direct'&&liveRace()){liveTick();reactions();timer=setInterval(()=>!document.hidden&&liveTick(),20000);reactT=setInterval(()=>!document.hidden&&reactions(),6000);}
    if(!page&&liveRace())add(`<a class="fid-band live" href="#/direct"><div><small>En direct</small><b>${flag(liveRace())} ${esc(liveRace().nameFr)}</b></div><span>Suis ta grille en temps réel</span><i>Suivre</i></a>`,'.pit-home','afterbegin');
    if(page==='gp'){const s=X.api.season(+c),r=s?.races.find(x=>x.round===+tab);if(r?.results?.length)add(`<div class="pwX-tools">${btn('whatGo','Et si ? Rejouer avec une autre stratégie',s.year+'/'+r.round)}</div>`);}
  });
  commands.whatGo=v=>{const [y,r]=v.split('/');what={y,r:+r};location.hash='#/et-si';};
})(globalThis.F1);

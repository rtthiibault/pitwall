/* Application installable, rappels, série de jours au quiz, sauvegarde en ligne, premiers pas, audience anonyme. */
(function(F){
  const X=F.activity,{store,esc,fmt,row,btn,link,commands,show,list,save,prefs,$}=X;
  const so=()=>F.social.state,online=()=>so().ready&&so().me,rpc=(f,a)=>X.db(so().client.rpc(f,a));
  const standalone=()=>matchMedia('(display-mode: standalone)').matches||navigator.standalone;
  const ios=/iP(hone|ad|od)/.test(navigator.userAgent)||navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1;
  const get=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d;}catch{return d;}},put=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v));return true;}catch{return false;}};
  const today=()=>new Date().toISOString().slice(0,10),plus=(d,n)=>new Date(Date.parse(d+'T12:00:00Z')+n*864e5).toISOString().slice(0,10);

  /* ---------- Série du quiz : un joker par tranche de sept jours ---------- */
  X.streakOf=(days,now)=>{
    const has=new Set(days);
    const run=(end,since)=>{let d=end,n=0,first=end,gap=null;
      for(;;d=plus(d,-1)){if(has.has(d)){n++;since++;first=d;}else if(n&&since>=7&&has.has(plus(d,-1))){since=0;gap??=d;}else return {n,first,gap};}};
    const start=[now,plus(now,-1),plus(now,-2)].find(d=>has.has(d)),late=start===plus(now,-2);
    const cur=start?run(start,late?0:7):{n:0,first:now,gap:null},gap=late?plus(now,-1):cur.gap;
    return {n:cur.n,first:cur.first,done:has.has(now),joker:!gap||gap<plus(now,-6),best:days.reduce((m,d)=>Math.max(m,run(d,7).n),0)};
  };
  X.streak=()=>X.streakOf(list('quizDays'),today());
  const GIFT=[[3,50],[7,100],[14,150],[30,400],[60,600],[100,1000]];
  const quiz=X.quiz;
  X.quiz=game=>{
    const day=game.key.split('/')[1],fresh=day===today()&&!list('quizDays').includes(day);
    if(fresh){list('quizDays').unshift(day);prefs.quizDays.length=Math.min(400,prefs.quizDays.length);save();}
    const s=X.streak();
    if(fresh){const g=GIFT.find(x=>x[0]===s.n);if(g&&store.grantOnce('quiz-'+g[0]+'-'+s.first,'jt',g[1],'Série du quiz'))X.api.notify(`Série de ${g[0]} jours : +${g[1]} jetons`);
      if(online())so().client.from('profiles').update({quiz_streak:s.n,quiz_day:day}).eq('id',so().me.id).then(()=>{},()=>{});}
    const next=GIFT.find(x=>x[0]>s.n);
    return (day===today()?`<div class="fid-streak"><b>${s.n}</b><div><strong>jour${s.n>1?'s':''} de suite</strong><span>${next?`${next[1]} jetons à ${next[0]} jours`:'Toutes les récompenses sont gagnées'} · joker ${s.joker?'disponible':'utilisé'}</span></div></div>`:'')+quiz(game);
  };

  /* ---------- Application et rappels ---------- */
  let installEvent,reg;
  addEventListener('beforeinstallprompt',e=>{e.preventDefault();installEvent=e;refreshCards();});
  addEventListener('appinstalled',()=>{installEvent=null;refreshCards();});
  if('serviceWorker' in navigator&&isSecureContext)reg=navigator.serviceWorker.register('sw.js').catch(e=>{console.warn('[Pitwall] application :',e.message);return null;});
  commands.install=async()=>{
    if(installEvent){installEvent.prompt();await installEvent.userChoice;installEvent=null;return refreshCards();}
    show('Installer Pitwall',ios?'<p>Dans Safari, touche le bouton Partager, puis « Sur l’écran d’accueil ». Ouvre ensuite Pitwall depuis son icône pour activer les rappels.</p>':'<p>Ouvre le menu de ton navigateur, puis choisis « Installer l’application » ou « Ajouter à l’écran d’accueil ».</p>');
  };
  const KINDS=[['grille','Grille qui ferme','Moins de 3 h avant le départ, si elle est incomplète'],['hiver','Nouveau circuit d’hiver','Chaque lundi pendant l’intersaison'],['amis','Un ami te dépasse','Classement manager, une fois par jour au maximum'],['quiz','Série du quiz en danger','Le soir, si tu n’as pas encore joué']];
  const canPush='PushManager' in window&&'Notification' in window&&!!window.PITWALL_CONFIG?.pushKey;
  const pushPrefs=()=>prefs.push??={grille:true,hiver:true,amis:true,quiz:true};
  let sub;
  const current=async()=>sub??=(await reg)&&canPush?await (await navigator.serviceWorker.ready).pushManager.getSubscription():null;
  async function sendSub(){const s=(await current())?.toJSON();if(!s||!online())return;
    await X.db(so().client.from('push_subs').upsert({endpoint:s.endpoint,user_id:so().me.id,p256dh:s.keys.p256dh,auth:s.keys.auth,prefs:pushPrefs(),updated_at:new Date().toISOString()}));}
  commands.pushOn=async()=>{
    if(!online())return X.api.notify('Crée d’abord ton profil joueur');
    try{
      if(await Notification.requestPermission()!=='granted')return X.api.notify('Notifications refusées par le navigateur');
      const key=Uint8Array.from(atob(window.PITWALL_CONFIG.pushKey.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0));
      if(!await reg)throw new Error('application indisponible');
      sub=await (await navigator.serviceWorker.ready).pushManager.subscribe({userVisibleOnly:true,applicationServerKey:key});
      await sendSub();X.api.notify('Rappels activés sur cet appareil');
    }catch(e){if(sub){await sub.unsubscribe().catch(()=>{});sub=null;}X.api.notify(X.missing(e)?'Les rappels ouvrent bientôt':'Activation impossible : '+e.message);}
    refreshCards();
  };
  commands.pushOff=async()=>{const s=await current();if(s){if(online())await so().client.from('push_subs').delete().eq('endpoint',s.endpoint);await s.unsubscribe();sub=null;}X.api.notify('Rappels désactivés');refreshCards();};
  commands.pushKind=(k,b)=>{const p=pushPrefs();p[k]=!p[k];save();b.setAttribute('aria-pressed',p[k]);sendSub().catch(()=>X.api.notify('Réglage non envoyé'));};
  function appCard(on){
    const p=pushPrefs();
    return `<h3>Application et rappels</h3>${standalone()?'<p>Pitwall est installé sur cet appareil.</p>':`<p>Ajoute Pitwall à ton écran d’accueil pour l’ouvrir comme une application.</p>${btn('install','Installer Pitwall')}`}
      ${canPush?(on?`<p>Rappels activés sur cet appareil :</p>${KINDS.map(([k,l,t])=>`<div class="fid-kind">${btn('pushKind',l,k,!!p[k])}<small>${t}</small></div>`).join('')}${btn('pushOff','Tout désactiver')}`:`<p>Reçois un rappel avant la fermeture de ta grille.</p>${btn('pushOn','Activer les rappels')}`):ios&&!standalone()?'<p>Sur iPhone, installe d’abord Pitwall pour pouvoir activer les rappels.</p>':'<p>Ce navigateur ne permet pas les rappels.</p>'}`;
  }

  /* ---------- Sauvegarde en ligne, protégée par un code secret ---------- */
  const CK='pitwall:cloud:v1',KEYS=['profile:v1','grille','podium','activity:v1','quiz:v1','season-picks:v1','livery-vote:v1','test-picks:v1','reading:v1','numav'];
  const cloud=()=>get(CK,null);
  const pack=()=>JSON.stringify({v:1,keys:Object.fromEntries(KEYS.map(k=>['pitwall:'+k,localStorage.getItem('pitwall:'+k)]).filter(x=>x[1]!=null))});
  const pretty=c=>c.match(/.{1,5}/g).join('-'),clean=c=>c.toUpperCase().replace(/[^A-Z0-9]/g,'');
  let busy,later,dirty=false,paused=false;
  async function upload(force=false){
    const c=cloud();if(!c||busy||paused||!so().ready||!force&&!dirty)return;busy=true;
    try{const r=await rpc('save_put',{p_code:c.code,p_data:pack(),p_base:c.base||null,p_force:force});
      if(r.conflict){paused=true;conflict(r.updated_at);}else{dirty=false;put(CK,{...c,base:r.updated_at,at:Date.now()});}
      c.error=null;
    }catch(e){const now=cloud();if(now)put(CK,{...now,error:X.missing(e)?'La sauvegarde en ligne ouvre bientôt.':e.message});if(force)throw e;}
    finally{busy=false;}
  }
  store.onChange(()=>{if(!cloud())return;dirty=true;clearTimeout(later);later=setTimeout(()=>upload(),45000);});
  document.addEventListener('visibilitychange',()=>{if(document.hidden)upload();});
  function restore(data){
    const o=JSON.parse(data),p=JSON.parse(o.keys?.['pitwall:profile:v1']||'null');
    if(o.v!==1||p?.v!==1||!Array.isArray(p.bets))throw new Error('Sauvegarde illisible');
    paused=true;KEYS.forEach(k=>localStorage.removeItem('pitwall:'+k));
    Object.entries(o.keys).forEach(([k,v])=>{if(KEYS.includes(k.replace('pitwall:','')))localStorage.setItem(k,v);});
    location.reload();
  }
  const when=t=>new Date(t).toLocaleString('fr-FR',{day:'numeric',month:'long',hour:'2-digit',minute:'2-digit'});
  function conflict(at){show('Deux progressions différentes',`<p>Une sauvegarde plus récente, faite sur un autre appareil, existe en ligne (${when(at)}). Laquelle veux-tu garder ?</p><div class="pwX-tools">${btn('cloudTake','Reprendre celle en ligne')}${btn('cloudForce','Garder celle de cet appareil')}</div><small>L’autre version sera remplacée.</small>`);}
  commands.cloudForce=async()=>{paused=false;try{await upload(true);X.close();X.api.notify('Progression de cet appareil enregistrée');}catch(e){X.api.notify(e.message);}};
  commands.cloudTake=async()=>{try{const c=cloud(),r=await rpc('save_get',{p_code:c.code});put(CK,{...c,base:r.updated_at,at:Date.now()});restore(r.data);}catch(e){X.api.notify(e.message);}};
  commands.cloudOn=async()=>{
    if(!so().ready)return X.api.notify('Connexion au service en ligne indisponible');
    const a='ABCDEFGHJKLMNPQRSTUVWXYZ23456789',code=[...crypto.getRandomValues(new Uint8Array(20))].map(b=>a[b%32]).join('');
    put(CK,{code});
    try{await upload(true);commands.cloudShow();}catch(e){localStorage.removeItem(CK);X.api.notify(X.missing(e)?'La sauvegarde en ligne ouvre bientôt':e.message);}
    refreshCards();
  };
  commands.cloudShow=()=>show('Ton code de sauvegarde',`<p>Note ce code et garde-le pour toi. Il permet de retrouver ta partie sur un autre appareil.</p><input readonly class="fid-code" aria-label="Code de sauvegarde" value="${pretty(cloud().code)}"><div class="pwX-tools">${btn('cloudCopy','Copier le code')}</div><p>Toute personne qui possède ce code peut reprendre ta partie et ton profil.</p>`);
  commands.cloudCopy=async(_,b)=>{const i=$('.fid-code');try{await navigator.clipboard.writeText(i.value);b.textContent='Copié';}catch{i.select();}};
  commands.cloudAsk=()=>show('Retrouver ma partie',`<p>Entre le code affiché sur ton ancien appareil. La partie de cet appareil sera remplacée.</p><input id="fidCode" class="fid-code" aria-label="Code de sauvegarde" placeholder="ABCDE-FGHJK-LMNPQ-RSTUV" autocomplete="off" autocapitalize="characters"><div class="pwX-tools">${btn('cloudGet','Retrouver ma partie')}</div><p id="fidCodeMsg" role="status"></p>`);
  let found;
  commands.cloudGet=async()=>{
    const code=clean($('#fidCode').value),msg=$('#fidCodeMsg');if(code.length!==20)return msg.textContent='Le code contient 20 caractères.';
    try{found={code,...await rpc('save_get',{p_code:code})};
      if(found.username&&!found.mine)show('Partie trouvée',`<p>Sauvegarde de <b>${esc(found.username)}</b>, ${when(found.updated_at)}.</p><p>Le profil en ligne (pseudo, amis, ligues) peut suivre sur cet appareil. Il ne sera alors plus actif sur l’ancien.${so().me?` Le profil <b>${esc(so().me.username)}</b> de cet appareil sera supprimé.`:''}</p><div class="pwX-tools">${btn('cloudMove','Reprendre partie et profil','1')}${btn('cloudMove','Reprendre la partie seule','')}</div>`);
      else commands.cloudMove('');
    }catch(e){msg.textContent=X.missing(e)?'La sauvegarde en ligne ouvre bientôt.':e.message;}
  };
  commands.cloudMove=async withProfile=>{
    try{
      if(withProfile)await rpc('save_move_profile',{p_code:found.code,p_replace:!!so().me});
      put(CK,{code:found.code,base:found.updated_at,at:Date.now()});restore(found.data);
    }catch(e){X.api.notify('Reprise impossible : '+e.message);}
  };
  commands.cloudOff=()=>{localStorage.removeItem(CK);X.api.notify('Sauvegarde automatique arrêtée sur cet appareil');refreshCards();};
  const cloudCard=()=>{const c=cloud();return `<h3>Sauvegarde en ligne</h3>${c?`<p>${c.error?esc(c.error):c.at?'Dernière sauvegarde : '+when(c.at):'Première sauvegarde en cours'}</p>${btn('cloudShow','Voir mon code')}${btn('cloudOff','Arrêter sur cet appareil')}`:`<p>Protège ta progression et retrouve-la sur un autre appareil, avec un code secret.</p>${btn('cloudOn','Activer la sauvegarde')}${btn('cloudAsk','J’ai déjà un code')}`}`;};
  async function checkCloud(){
    const c=cloud();if(!c?.base)return;
    try{const r=await rpc('save_get',{p_code:c.code});if(Date.parse(r.updated_at)>Date.parse(c.base)+1000&&!document.querySelector('#modal .race-modal')){paused=true;conflict(r.updated_at);}}catch{/* hors ligne : nouvel essai à la prochaine visite */}
  }

  /* ---------- Audience anonyme ---------- */
  const noAudience=()=>prefs.audience===false||navigator.doNotTrack==='1';
  const visited=new Set();
  function visit(section){
    const key=today()+section;if(noAudience()||visited.has(key)||!so().ready)return;visited.add(key);
    let id=localStorage.getItem('pitwall:audience');
    if(!id){id=[...crypto.getRandomValues(new Uint8Array(16))].map(b=>b.toString(16).padStart(2,'0')).join('');try{localStorage.setItem('pitwall:audience',id);}catch{return;}}
    rpc('note_visit',{p_browser:id,p_section:section}).catch(()=>{});
  }
  commands.audience=(_,b)=>{prefs.audience=noAudience();save();b.setAttribute('aria-pressed',prefs.audience);b.textContent=prefs.audience?'Activée':'Désactivée';if(!prefs.audience)localStorage.removeItem('pitwall:audience');};
  const audienceCard=()=>`<h3>Mesure d’audience</h3><p>Pitwall compte ses visiteurs avec un numéro aléatoire, sans nom ni adresse, pour savoir quelles pages servent vraiment.</p>${btn('audience',noAudience()?'Désactivée':'Activée','',!noAudience())}`;

  async function refreshCards(){const a=$('#fidApp');if(!a)return;const on=!!await current().catch(()=>null);if($('#fidApp')){$('#fidApp').innerHTML=appCard(on);$('#fidCloud').innerHTML=cloudCard();}}

  /* ---------- Premiers pas ---------- */
  const steps=()=>{const m=store.get().manager||{};return [
    ['Suis ton pilote ou ton écurie',list('watch').length>0,btn('directory','Choisir')],
    ['Réponds au quiz du jour',list('quizzes').length>0,link('quiz','Jouer')],
    ['Monte ton écurie',!!(m.driver&&m.chassis),link('manager','Recruter')],
    ['Crée ton profil et rejoins une ligue',!!so().me,link('ligues','Créer')],
    ['Prédis le champion du monde',!!Object.values(get('pitwall:season-picks:v1',{})).some(a=>a?.champ),link('pronos-saison','Prédire')]];};
  function tour(){
    const p=store.get(),m=p.manager||{};
    if(prefs.tour===undefined){prefs.tour=!p.bets?.length&&!m.races?.length&&!m.chassis;save();}
    if(!prefs.tour)return '';
    const s=steps(),n=s.filter(x=>x[1]).length;
    if(n===s.length){prefs.tour=false;save();if(store.grantOnce('premiers-pas','jt',200,'Premiers pas'))setTimeout(()=>X.api.notify('Premiers pas terminés : +200 jetons'),600);return '';}
    return `<section class="fid-tour"><header><div><h2>Bienvenue sur Pitwall</h2><p>Cinq étapes pour découvrir le site. 200 jetons à la clé.</p></div><b>${n} / ${s.length}</b></header><ol>${s.map(([l,ok,b])=>`<li class="${ok?'done':''}"><span>${l}</span>${ok?'<em>Fait</em>':b}</li>`).join('')}</ol>${btn('tourOff','Masquer')}</section>`;
  }
  commands.tourOff=(_,b)=>{prefs.tour=false;save();b.closest('.fid-tour').remove();};
  commands.nudgeOff=(_,b)=>{prefs.nudge=true;save();b.closest('.fid-nudge').remove();};

  let started;
  F.social.onChange(s=>{if(s.ready&&!started){started=true;visit(sectionOf(location.hash.replace(/^#\/?/,'').split('/')[0]));checkCloud();sendSub().catch(()=>{});}});
  const sectionOf=p=>({'':'accueil',manager:'manager',carriere:'carriere',ligues:'pronos',paris:'paris',paddock:'actus',quiz:'quiz',intersaison:'intersaison','pronos-saison':'pronos-saison',clubs:'clubs','et-si':'et-si',bilan:'bilan',direct:'direct',pass:'pass'})[p]||'autres';
  X.modules.push((page,tab,c,add)=>{
    visit(sectionOf(page));
    if(!page){
      const t=tour();add(t,'.pit-home','afterbegin');
      prefs.days??=[];if(!prefs.days.includes(today())){prefs.days.unshift(today());prefs.days.length=Math.min(30,prefs.days.length);save();}
      if(!t&&!prefs.nudge&&prefs.days.length>1&&(canPush&&Notification.permission==='default'||ios&&!standalone()))add(`<div class="fid-nudge"><span>Reçois un rappel avant la fermeture de ta grille.</span>${link('parametres','Régler les rappels')}${btn('nudgeOff','Plus tard')}</div>`,'.pit-home','afterbegin');
      const s=X.streak(),q=$('.pit-challenge h3');if(q&&s.n>1&&q.closest('[href*="quiz"]'))q.insertAdjacentHTML('beforeend',` <span class="fid-chip">${s.n} jours de suite</span>`);
    }
    if(page==='parametres'){add('<div class="card set-c pwX-body" id="fidApp"></div><div class="card set-c pwX-body" id="fidCloud"></div><div class="card set-c pwX-body">'+audienceCard()+'</div>','.set-grid','afterbegin');refreshCards();}
  });
})(globalThis.F1);

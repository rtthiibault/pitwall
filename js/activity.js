/* Extensions du paddock. Préférences locales, progression attachée à la sauvegarde active. */
(function(F){
  const store=F.store, mg=F.manager, $=(s,r=document)=>r.querySelector(s);
  const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const fmt=n=>Number(n).toLocaleString('fr-FR',{maximumFractionDigits:2});
  const date=t=>new Date(t).toLocaleDateString('fr-FR',{day:'numeric',month:'short'});
  const row=(label,value)=>`<div class="pwX-row"><span>${label}</span><b>${value}</b></div>`;
  const link=(url,label)=>`<a class="pwX-btn" href="#/${esc(url)}">${label}</a>`;
  const btn=(id,label,v='',pressed)=>`<button type="button" class="pwX-btn" data-pwx="${esc(id)}" data-x="${esc(v)}" ${pressed==null?'':`aria-pressed="${pressed}"`}>${label}</button>`;
  const select=(key,items,val)=>`<select aria-label="${esc(key)}" data-pwx="${esc(key)}">${items.map(([v,l])=>`<option value="${esc(v)}" ${String(v)===String(val)?'selected':''}>${esc(l)}</option>`).join('')}</select>`;
  const panel=(name,body,sub='',open=false)=>`<details class="pwX" ${open?'open':''}><summary>${esc(name)}<small>${esc(sub)}</small></summary><div class="pwX-body">${body}</div></details>`;
  const key='pitwall:activity:v1';
  let prefs={};
  try{prefs=JSON.parse(localStorage.getItem(key))||{};}catch{}
  const previous=prefs.visit||Date.now();
  function save(){try{localStorage.setItem(key,JSON.stringify(prefs));}catch{F.activity.api?.notify('Stockage local indisponible');}}
  const list=k=>prefs[k]??=[];
  function toggle(k,id,limit=100){
    const l=list(k),i=l.indexOf(id);
    if(i>=0)l.splice(i,1);
    else if(l.length<limit)l.unshift(id);
    else {F.activity.api.notify('Limite atteinte · retire une sélection');return false;}
    save();return true;
  }
  const commands={}, modules=[];
  let dialog;
  function show(title,html,close){
    if(!dialog?.open){
      dialog=document.createElement('dialog');dialog.className='pwX-modal';
      const current=dialog;
      document.body.append(dialog);
      current.onclose=()=>{current.remove();close?.();};
      current.addEventListener('keydown',e=>e.stopPropagation());
      current.addEventListener('click',e=>{if(e.target===current||e.target.closest('a'))current.close();});
      current.showModal();
    }
    dialog.setAttribute('aria-label',title);
    dialog.innerHTML=`<div><header><h2>${esc(title)}</h2>${btn('close','Fermer ×')}</header><section class="pwX-body">${html}</section></div>`;
  }
  commands.close=()=>dialog?.close();
  window.addEventListener('hashchange',commands.close);
  function handle(e){
    const el=e.target.closest('[data-pwx]');
    if(!el||(e.type==='change')!==el.matches('select,input'))return;
    const fn=commands[el.dataset.pwx];
    if(fn)fn(el.dataset.x??el.value,el);
  }
  document.addEventListener('click',handle);
  document.addEventListener('change',handle);
  const X=F.activity={store,mg,$,esc,fmt,date,row,link,btn,select,panel,prefs,list,save,toggle,commands,modules,pages:{},show,
    close:()=>dialog?.close(), get dialog(){return dialog;},
    mount(api){
      X.api=api;
      const {parts:[page='',tab,choice],S}=api;
      if(!S.f1)return;
      const app=$('#app');
      if(!X.started){prefs.visit=Date.now();save();X.started=true;}
      const add=(content,target,where='afterend')=>{
        const anchor=target?$(target,app):$('.fm-header',app)||$('.pit-heading,.market-head,.pw-sections',app);
        if(anchor&&content)anchor.insertAdjacentHTML(where,content);
      };
      for(const f of modules)f(page,tab,choice,add,api);
    }
  };
  const tracked=id=>list('watch').includes(id);
  const watch=(id,name)=>btn('follow',(tracked(id)?'★ ':'☆ ')+esc(name),id,tracked(id));
  function directory(){
    const s=X.api.S.f1;
    show('Mon paddock', [['Écuries',s.teams],['Pilotes',s.drivers]].map(([label,group])=>`<h3>${label}</h3><div class="pwX-tools">${[...group.values()].map(d=>watch(d.id,d.family||d.short||d.name)).join('')}</div>`).join(''));
  }
  commands.directory=directory;
  commands.follow=(id,el)=>{
    toggle('watch',id);
    document.querySelectorAll('[data-pwx=follow]').forEach(b=>{
      if(b.dataset.x!==id)return;
      b.setAttribute('aria-pressed',tracked(id));b.textContent=(tracked(id)?'★ ':'☆ ')+b.textContent.slice(2);
    });
    if(document.body.dataset.page==='paddock')X.api.filter();
  };
  X.watched=ids=>ids.some(tracked);
  X.newsLinks=(x,t)=>{
    const targets=[...t.drivers,...t.teams],w=F.news.weight(x),im=x.impact;
    let impact='';
    if(im&&w>0){
      const mods=im.managerModifiers||{};
      const stats=[['Appui',mods.aero],['Vitesse',mods.powerUnit],['Fiabilité',mods.reliability]].filter(a=>a[1]&&im.targetType!=='driver').map(([l,n])=>l+' '+(n>0?'+':'')+fmt(n*w));
      if(im.bettingOddsMultiplier&&im.bettingOddsMultiplier!==1)stats.push('Coefficient de cote ×'+fmt(im.bettingOddsMultiplier**w));
      if(stats.length)impact=`<small>Effet de jeu isolé avant plafonds · ${stats.join(' · ')}</small>`;
    }
    return `<div class="pwX-inline">${impact}${targets.map(id=>link((t.drivers.includes(id)?'pilote/':'ecurie/')+id,esc(X.api.name(id)))).join('')}${targets.length?link(t.drivers.length?'manager/pilotes':'manager/chassis/'+targets[0],'Marché'):''}${targets.length&&X.api.S.season.next?link(t.drivers.length?'paris/pilotes':'paris/ecuries','Cotes'):''}</div>`;
  };
  commands.pin=(id,b)=>{
    if(toggle('pins',id,3)){b.textContent=list('pins').includes(id)?'Retirer':'Épingler';b.setAttribute('aria-pressed',list('pins').includes(id));}
  };
  function pins(){
    return list('pins').map(id=>store.ACH.find(a=>a.id===id)).filter(Boolean).map(a=>{
      const p=store.achProgress(a);return row(esc(a.title),fmt(p.v)+' / '+fmt(p.max)+' '+link(({paris:'paris',paddock:'paddock',manager:'manager',profil:'profil',ligues:'ligues'})[a.cat]||'succes','Ouvrir'));
    }).join('');
  }
  function home(api){
    const p=store.get(),s=api.S.f1,news=api.items().filter(x=>Date.parse(x.firstSeen||x.timestamp)>previous);
    const chosen=news.filter(x=>{const t=api.tags(x);return X.watched([...t.teams,...t.drivers]);});
    const lines=[['manager',p.manager,'F1 Manager'],['carriere',p.career,'Carrière']].map(([path,m,label])=>{
      if(!m?.chassis&&!m?.driver)return '';
      const c=m.cal,missing=!m.chassis||!m.driver||c&&!m.mate;
      const state=missing?'Compléter les contrats':!c?'Préparer la course':c.over?'Bilan de saison':c.mediaGp!==c.gp?'Point presse':c.quali?'Course '+(c.run+1):'Qualifications';
      const gp=c?s.races[c.gp]:s.next;
      const ready=(m.tunnel?.jobs||[]).filter(j=>j.end<=Date.now()).length;
      return row(`<strong>${label} · ${esc(m.chassis?.name||m.driver?.name)}</strong><small>${esc(gp?.nameFr||'')} · ${fmt(m.pc)} PC</small>`,(ready?link(path+'/rd',ready+' en atelier'):'')+link(path,state));
    }).join('');
    const interests=list('watch').map(id=>link((s.teams.has(id)?'ecurie/':'pilote/')+id,esc(api.name(id)))).join('');
    const settled=p.bets.filter(b=>b.settledAt>previous).length;
    const actions=lines+pins()+(settled?row('Tickets réglés depuis ta visite',link('mes-paris',settled+' résultats')):'')+
      (chosen.length?row(esc(chosen[0].title),link('paddock','Lire')):'')+`<div class="pwX-tools">${btn('directory','Modifier mon suivi')}${interests}${link('paddock',news.length?news.length+' nouvelles actus':'Paddock Wire')}</div>`;
    return panel('Mon paddock',actions,previous<Date.now()-60000?'Depuis le '+date(previous):'Pilotes et écuries',!!lines||!!interests);
  }
  commands['Mes paris · saison']=commands['Mes paris · marché']=(_,el)=>{
    const target=el.closest('.pwX-body'),[year,market]=[...target.querySelectorAll('select')].map(e=>e.value);
    const bets=store.get().bets.filter(b=>b.legs.some(l=>(!year||String(l.season)===year)&&(!market||l.kind===market)));
    const done=bets.filter(b=>b.status!=='open'),stake=done.reduce((a,b)=>a+b.stake,0),gain=done.reduce((a,b)=>a+b.payout,0);
    $('output',target).innerHTML=row(done.length+' réglés · '+(bets.length-done.length)+' ouverts',fmt(gain-stake)+' jetons nets')+row('Misé / encaissé',fmt(stake)+' / '+fmt(gain))+
      bets.slice(0,20).map(b=>row(esc(b.legs.map(l=>l.label).join(' + '))+'<small>'+date(b.placedAt)+' · ×'+fmt(b.odds)+'</small>',b.status==='open'?'En cours':fmt(b.payout-b.stake))).join('');
  };
  X.noticeKind=x=>x.ic==='👋'||x.ic==='💬'?'social':x.sub==='F1 Manager'||x.href?.includes('manager')?'manager':'rewards';
  X.noticeId=x=>String(mg.hash([x.href,x.ic,x.t,x.sub,new Date().toDateString()].join('|')));
  X.unread=x=>!list('read').includes(X.noticeId(x))&&!list('mute').includes(X.noticeKind(x));
  commands.mute=(v,b)=>{
    toggle('mute',v);
    b.setAttribute('aria-pressed',!list('mute').includes(v));
    X.api.avatarBadge();filterNotifs();
  };
  commands.read=(id,b)=>{
    const read=list('read');if(read.length>=300&&!read.includes(id))read.pop();
    toggle('read',id,300);X.api.avatarBadge();b.closest('.ntf-i').classList.toggle('pwX-read',list('read').includes(id));b.textContent=list('read').includes(id)?'Non lu':'Marquer lu';filterNotifs();
  };
  commands['Notifications']=(v)=>{prefs.notifs=v;save();filterNotifs();};
  function filterNotifs(){document.querySelectorAll('.ntf-i').forEach(el=>{el.hidden=prefs.notifs==='new'&&(el.classList.contains('pwX-read')||list('mute').includes(el.dataset.kind));});}
  modules.push((page,tab,c,add,api)=>{
    if(!page)add(home(api),'.pit-home','afterbegin');
    if(page==='paddock'){
      add(`<div class="pwX-tools">${btn('directory','Mon suivi')}${btn('only','Mes pilotes et écuries','',false)}</div>`,'.pw-search','afterend');
    }
    if(['pilote','ecurie'].includes(page))add(`<div class="pwX-tools">${watch(tab,api.name(tab))}${link('paddock','Actualités')}</div>`);
    if(['pilotes','ecuries','favoris'].includes(page))add(`<div class="pwX-tools">${btn('directory','Gérer mes pilotes et écuries')}</div>`);
    if(page==='succes')document.querySelectorAll('.achv-act').forEach(el=>{
      const a=store.ACH.find(x=>x.title===$('.achv-body b',el.parentElement)?.textContent);
      if(a)el.insertAdjacentHTML('beforeend',btn('pin',list('pins').includes(a.id)?'Retirer':'Épingler',a.id,list('pins').includes(a.id)));
    });
    if(page==='notifications'){
      add(panel('Boîte de réception',select('Notifications',[['all','Toutes'],['new','Non lues']],prefs.notifs)+'<p>Catégories incluses dans le compteur et les non lues du jour</p>'+[['manager','Manager'],['social','Amis et messages'],['rewards','Récompenses']].map(([k,l])=>btn('mute',l,k,!list('mute').includes(k))).join(''),'Filtrer',true));
      document.querySelectorAll('.ntf-i').forEach(el=>{
        const id=el.dataset.notif;el.classList.toggle('pwX-read',list('read').includes(id));el.insertAdjacentHTML('beforeend',btn('read',list('read').includes(id)?'Non lu':'Marquer lu',id));
      });filterNotifs();
    }
    if(page==='mes-paris'){
      const legs=store.get().bets.flatMap(b=>b.legs);
      const opts=(k,name)=>[['',name],...new Map(legs.filter(l=>l[k]!=null).map(l=>[l[k],k==='kind'?l.mtitle:l[k]])).entries()];
      add(panel('Analyse des tickets',select('Mes paris · saison',opts('season','Toutes les saisons'))+select('Mes paris · marché',opts('kind','Tous les marchés'))+'<output></output><small>Chaque combiné correspondant compte une fois, pour son montant total. Les 20 derniers tickets sont détaillés.</small>','Saison et marché'));
      const el=$('[data-pwx="Mes paris · saison"]');if(el)commands['Mes paris · saison']('',el);
    }
    if(page==='classements'){
      const s=api.season(+tab),teams=c==='teams',last=s?.races.filter(r=>r.results?.length).at(-1);
      if(!last)return;
      const table=[...(teams?s.teams:s.drivers).values()].map(d=>{
        const pts=[...last.results,...(last.sprintResults||[])].filter(x=>(teams?x.teamId:x.driverId)===d.id).reduce((a,r)=>a+Number(r.points||0),0);
        return {name:d.short||d.family,now:d.points,before:d.points-pts,pts};
      });
      const rank=(d,k)=>1+table.filter(x=>x[k]>d[k]).length;
      add(panel('Mouvements du classement',table.sort((a,b)=>b.now-a.now).map(d=>row(esc(d.name)+' · +'+fmt(d.pts)+' pts','P'+rank(d,'before')+' → P'+rank(d,'now'))).join('')+'<small>Par points, ex æquo inclus. Avant et après le week-end, sprint compris.</small>',last.nameFr));
    }
  });
  commands.only=(_,el)=>{
    if(!list('watch').length)return directory();
    el.setAttribute('aria-pressed',el.getAttribute('aria-pressed')!=='true');X.api.filter();
  };
})(globalThis.F1);

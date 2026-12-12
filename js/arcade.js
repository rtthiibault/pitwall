/* Direction artistique, préférences locales et raccourcis du paddock. */
(function(F1) {
  'use strict';
  const $=s=>document.querySelector(s);
  function read(k,fallback){
    try{return JSON.parse(localStorage.getItem('pitwall:arcade:'+k))??fallback;}catch{return fallback;}
  }
  function save(k,value){
    try{localStorage.setItem('pitwall:arcade:'+k,JSON.stringify(value));}catch{/* navigation privée */}
  }
  const groups=[
    ['Championnat',[
      ['','Accueil','apex'],['paddock','Paddock Wire','presse'],['calendrier','Calendrier','damier'],
      ['circuits','Circuits 3D','nuit'],['classements','Classements','podium'],['pilotes','Pilotes','casques'],
      ['ecuries','Écuries','box'],['duel','Duel de pilotes','duel']
    ]],
    ['Communauté',[
      ['communaute','Communauté','tribune'],['ligues','Mes ligues','podium'],['paris','Paris','pronos'],
      ['mes-paris','Statistiques','muret'],['quiz','Quiz du jour','damier'],['pass','Pass','pass'],
      ['succes','Succès','podium'],['favoris','Articles enregistrés','presse']
    ]],
    ['F1 Manager',[
      ['manager','QG','box'],['manager/chassis','Équipe','rouge'],['manager/pilotes','Pilotes','casques'],
      ['manager/transferts','Transferts','pronos'],['manager/muret','Muret','muret'],['manager/rd','Atelier R&D','atelier'],
      ['manager/aero','Bureau aéro','argent'],['manager/garage','Garage','box'],['manager/sponsors','Sponsors','pass'],
      ['manager/hebdo','GP hebdo','nuit'],['manager/ligues','Ligues','podium']
    ]],
    ['Carrière',[
      ['carriere/weekend','Week-end','apex'],['carriere/championnat','Championnat','podium'],['carriere/duel','Duel','duel'],
      ['carriere/presse','Presse','presse'],['carriere/contrats','Contrats','casques'],['carriere/rd','Atelier R&D','atelier'],
      ['carriere/aero','Bureau aéro','argent'],['carriere/muret','Muret','muret'],['carriere/garage','Garage','box'],
      ['carriere/sponsors','Sponsors','pass']
    ]],
    ['Mon espace',[
      ['profil','Mon profil','casques'],['amis','Mes amis','tribune'],['messagerie','Messagerie','muret'],
      ['notifications','Notifications','presse'],['parametres','Paramètres','atelier']
    ]]
  ];
  const entries=new Map(groups.flatMap(([section,items])=>items.map(([path,label,art])=>[path,{section,label,art,path}])));
  const themes=[['apex','Crépuscule'],['nuit','Sous les projecteurs'],['duel','Roue contre roue'],['damier','Jour de course']];
  const asset=key=>'assets/arcade/'+key+'.webp';
  let enabled=read('active',true)!==false;
  let backdrop=themes.findIndex(([key])=>key===read('hero','apex'));
  if(backdrop<0)backdrop=0;
  let group=0;
  const stored=read('pins',[]);
  const pins=new Set(Array.isArray(stored)?stored.filter(k=>entries.has(k)).slice(0,5):[]);
  const html=document.documentElement;
  html.classList.toggle('arcade',enabled);

  const portraitCache=new Map();
  // Filtre d'affichage local pour les portraits Commons. Le fichier et sa fiche de crédit restent intacts.
  function portrait(img) {
    if(!enabled || !img.matches('#app img[src^="assets/portraits/"]') || !img.naturalWidth)return;
    const url=img.src;
    if(new URL(url).origin!==location.origin)return;
    if(!portraitCache.has(url)){
      const buffer=document.createElement('canvas'), ctx=buffer.getContext('2d');
      if(!ctx)return;
      const w=buffer.width=76, h=buffer.height=Math.max(1,Math.min(190,Math.round(w*img.naturalHeight/img.naturalWidth)));
      ctx.drawImage(img,0,0,w,h);
      const frame=ctx.getImageData(0,0,w,h),v=frame.data;
      // Palette réduite. Teintes bleu nuit dans les ombres, tons crème dans les hautes lumières.
      for(let i=0;i<v.length;i+=4) {
        const lum=(v[i]*.3+v[i+1]*.6+v[i+2]*.1)/255;
        const tone=(c,k)=>Math.round(((c-115)*1.13+115)/22)*22+k;
        v[i]=tone(v[i],lum*8);
        v[i+1]=tone(v[i+1],4);
        v[i+2]=tone(v[i+2],37-46*lum);
      }
      ctx.putImageData(frame,0,0);
      portraitCache.set(url,buffer.toDataURL());
    }
    img.style.setProperty('--portrait','url('+portraitCache.get(url)+')');
    img.classList.add('arc-face');
  }
  document.addEventListener('load',e=>{if(e.target instanceof HTMLImageElement)portrait(e.target);},true);
  function story(x,tags,index) {
    const title=(x.title||'').toLowerCase();
    if(/ailerons?|châssis|moteur|suspension|soufflerie|règlement technique|plancher|aérody/.test(title))return 'atelier';
    if(/champion du monde|titre mondial|trophée|podium/.test(title))return 'podium';
    if(/stratégie|ingénieur|radio/.test(title))return 'muret';
    if(/duel|bataille|accrochage/.test(title))return 'duel';
    if(/contrat|transfert|débutant/.test(title))return 'casques';
    const team=tags.teams[0]||({hamilton:'ferrari',leclerc:'ferrari',piastri:'mclaren',norris:'mclaren',max_verstappen:'red_bull',antonelli:'mercedes',russell:'mercedes'})[tags.drivers[0]];
    const car=({ferrari:'rouge',red_bull:'bleu',mclaren:'papaye',mercedes:'argent'})[team];
    if(car)return car;
    const options=['presse','duel','casques','nuit','box','muret','damier','tribune'];
    return options[(index??F1.manager.hash(x.id||title))%options.length];
  }
  function decorate(route,sub) {
    const selected=route==='carriere'?$('.crx-nav a.on')?.hash.slice(2):route+'/'+sub;
    const art=entries.get(selected)?.art||entries.get(route)?.art||({gp:'damier',pilote:'casques',ecurie:'box',carriere:'casques'})[route]||'apex';
    $('#app').style.setProperty('--arc-scene','url("'+new URL(asset(art),document.baseURI).href+'")');
    const head=$('#app .hq :is(.box,.crx-head)');
    if(head&&sub&&!['weekend','ecurie'].includes(sub)){
      const team=head.closest('.hq'), key=route+':summary';
      const button=document.createElement('button');
      button.type='button';
      button.className='arc-summary';
      function summary(open) {
        team.classList.toggle('arc-fold',!open);
        button.textContent=open?'Réduire −':'Bilan +';
        button.setAttribute('aria-expanded',String(open));
        button.setAttribute('aria-label',open?'Réduire le bilan de l’équipe':'Afficher le bilan de l’équipe');
      }
      summary(read(key,false));
      button.onclick=()=>{
        const open=team.classList.contains('arc-fold');
        summary(open);
        save(key,open);
      };
      head.append(button);
    }
    if($('#arc-menu')?.open&&$('#arc-menu').dataset.route!==location.hash)$('#arc-menu').close();
  }
  function setEnabled(on) {
    enabled=on;
    html.classList.toggle('arcade',on);
    save('active',on);
    if($('.pit-scene'))applyHero($('.pit-scene'));
    document.querySelectorAll('[data-arc-toggle]').forEach(t=>{t.checked=enabled;});
    if(on)document.querySelectorAll('#app img[src^="assets/portraits/"]').forEach(portrait);
    else document.querySelectorAll('img[data-editor]').forEach(img=>{img.src=img.dataset.editor;img.removeAttribute('data-editor');});
  }
  function applyHero(shot){
    shot.src=enabled?asset(themes[backdrop][0]):'assets/photos/spielberg.jpg';
    shot.alt=enabled?'Illustration de course en pixel art':shot.dataset.credit;
  }
  function selectArt(i) {
    backdrop=(i+themes.length)%themes.length;
    const [key,label]=themes[backdrop];
    save('hero',key);
    const shot=$('.pit-scene');
    if(shot){applyHero(shot);$('.arc-scene-name').textContent=label;}
  }
  const thumb=key=>`<img loading="lazy" decoding="async" class="arc-shot" src="${asset(key)}" alt="">`;
  const control=()=>`<button class="arc-open" data-arc="open" title="Raccourcis et affichage (Alt + K)" aria-label="Raccourcis et affichage" aria-haspopup="dialog"><svg viewBox="0 0 16 16" aria-hidden="true" fill="currentColor"><path d="M1 1h6v6H1zM9 1h6v6H9zM1 9h6v6H1zM11 9h2v2h2v2h-2v2h-2v-2H9v-2h2z"/></svg><span>Raccourcis</span></button>`;
  const hero=credit=>`<img class="pit-scene" fetchpriority="high" src="${enabled?asset(themes[backdrop][0]):'assets/photos/spielberg.jpg'}" alt="${enabled?'Illustration de course en pixel art':credit}" data-credit="${credit}">
    <div class="arc-gallery"><button data-arc="previous" aria-label="Décor précédent">‹</button><span class="arc-scene-name" aria-live="polite">${themes[backdrop][1]}</span><button data-arc="next" aria-label="Décor suivant">›</button></div>`;
  const toggle=()=>`<label class="arc-switch"><input type="checkbox" data-arc-toggle ${enabled?'checked':''}><i></i>Pixel art</label>`;
  const fullLabel=k=>{
    const {section,label}=entries.get(k);
    return k.includes('/')?section+' · '+label:label;
  };
  const links=()=>Array.from(pins,k=>`<a href="#/${k}">${thumb(entries.get(k).art)}${fullLabel(k)}</a>`).join('');
  const strip=()=>`<div class="arc-pins pit-wrap">${links()}</div>`;
  function menu() {
    const dialog=$('#arc-menu');
    const card=([path,label,art])=>`<div class="arc-tile">
      <a href="#/${path}">${thumb(art)}<b>${label}</b></a>
      <button data-arc="pin" data-path="${path}" aria-label="Épingler ${label}" aria-pressed="${pins.has(path)}">${pins.has(path)?'★':'☆'}</button>
    </div>`;
    dialog.innerHTML=`<header><h2 id="arc-title">Raccourcis</h2>${toggle()}<button aria-label="Fermer" data-arc="close">×</button></header>
      <p role="status">${pins.size} / 5 · Utilise les étoiles pour épingler tes onglets sur l’accueil.</p>
      <div class="arc-pins">${links()}</div>
      <nav aria-label="Rubriques">${groups.map(([label],i)=>`<button data-arc="group" data-group="${i}" aria-pressed="${i===group}">${label}</button>`).join('')}</nav>
      <div class="arc-grid">${groups[group][1].map(card).join('')}</div>`;
  }
  function open(){
    if($('dialog[open],#modal>*'))return;
    if(!$('#arc-menu')){
      document.body.insertAdjacentHTML('beforeend','<dialog id="arc-menu" aria-labelledby="arc-title"></dialog>');
      $('#arc-menu').addEventListener('click',e=>{if(e.target.closest('a'))$('#arc-menu').close();});
    }
    const route=document.body.dataset.page;
    group=Math.max(0,groups.findIndex(([,items])=>items.some(([k])=>k.split('/')[0]===route)));
    menu();
    $('#arc-menu').dataset.route=location.hash;
    $('#arc-menu').showModal();
  }
  document.addEventListener('keydown',e=>{
    if(e.altKey&&e.code==='KeyK'&&!e.repeat){
      e.preventDefault();
      if($('#arc-menu')?.open)$('#arc-menu').close();else open();
    }
  });
  document.addEventListener('change',e=>{if(e.target.matches('[data-arc-toggle]'))setEnabled(e.target.checked);});
  document.addEventListener('click',e=>{
    const target=e.target.closest('[data-arc]');
    if(!target)return;
    const {arc,path}=target.dataset;
    if(arc==='open')open();
    if(arc==='close')$('#arc-menu').close();
    if(arc==='previous'||arc==='next')selectArt(backdrop+(arc==='next'?1:-1));
    if(arc==='group'){
      group=Number(target.dataset.group);
      menu();
      $('[data-group="'+group+'"][data-arc]').focus({preventScroll:true});
    }
    if(arc==='pin'){
      if(pins.has(path)) pins.delete(path);
      else if(pins.size<5)pins.add(path);
      else {$('#arc-menu p').textContent='Tes cinq raccourcis sont occupés. Retire une étoile pour en ajouter un.';return;}
      save('pins',[...pins]);
      menu();
      $('[data-path="'+path+'"][data-arc]').focus({preventScroll:true});
      if($('#app .arc-pins'))$('#app .arc-pins').innerHTML=links();
    }
  });
  F1.arcade={enabled:()=>enabled,decorate,asset,story,thumb,control,hero,toggle,strip};
})(globalThis.F1);

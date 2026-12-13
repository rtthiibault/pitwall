/* Raccourcis et bilan repliable du paddock. */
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
      ['','Accueil','spielberg'],['paddock','Paddock Wire','monza'],['calendrier','Calendrier','sakhir'],
      ['circuits','Circuits 3D','singapour'],['classements','Classements','silverstone'],['pilotes','Pilotes','piastri'],
      ['ecuries','Écuries','antonelli'],['duel','Duel de pilotes','zandvoort']
    ]],
    ['Communauté',[
      ['communaute','Communauté','silverstone'],['ligues','Mes ligues','zandvoort'],['paris','Paris','monza'],
      ['mes-paris','Statistiques','antonelli'],['quiz','Quiz du jour','sakhir'],['pass','Pass','singapour'],
      ['succes','Succès','verstappen'],['favoris','Articles enregistrés','spielberg']
    ]],
    ['F1 Manager',[
      ['manager','QG','monza'],['manager/chassis','Équipe','sakhir'],['manager/pilotes','Pilotes','piastri'],
      ['manager/transferts','Transferts','silverstone'],['manager/muret','Muret','zandvoort'],['manager/rd','Atelier R&D','antonelli'],
      ['manager/aero','Bureau aéro','verstappen'],['manager/garage','Garage','monza'],['manager/sponsors','Sponsors','singapour'],
      ['manager/hebdo','GP hebdo','spielberg'],['manager/ligues','Ligues','silverstone']
    ]],
    ['Carrière',[
      ['carriere/weekend','Week-end','spielberg'],['carriere/championnat','Championnat','piastri'],['carriere/duel','Duel','zandvoort'],
      ['carriere/presse','Presse','monza'],['carriere/contrats','Contrats','sakhir'],['carriere/rd','Atelier R&D','antonelli'],
      ['carriere/aero','Bureau aéro','verstappen'],['carriere/muret','Muret','silverstone'],['carriere/garage','Garage','monza'],
      ['carriere/sponsors','Sponsors','singapour']
    ]],
    ['Mon espace',[
      ['profil','Mon profil','piastri'],['amis','Mes amis','silverstone'],['messagerie','Messagerie','zandvoort'],
      ['notifications','Notifications','singapour'],['parametres','Paramètres','antonelli']
    ]]
  ];
  const entries=new Map(groups.flatMap(([section,items])=>items.map(([path,label,art])=>[path,{section,label,art,path}])));
  let group=0;
  const stored=read('pins',[]);
  const pins=new Set(Array.isArray(stored)?stored.filter(k=>entries.has(k)).slice(0,5):[]);

  function decorate(route,sub) {
    const head=$('#app .hq :is(.box,.crx-head,.fm-inner)');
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
      (head.querySelector('.fm-subtitle') || head).append(button);
    }
    if($('#arc-menu')?.open&&$('#arc-menu').dataset.route!==location.hash)$('#arc-menu').close();
  }
  const thumb=key=>`<img loading="lazy" decoding="async" src="assets/photos/${key}.jpg" alt="">`;
  const control=()=>`<button class="arc-open" data-arc="open" title="Raccourcis (Alt + K)" aria-label="Raccourcis" aria-haspopup="dialog"><svg viewBox="0 0 16 16" aria-hidden="true" fill="currentColor"><path d="M1 1h6v6H1zM9 1h6v6H9zM1 9h6v6H1zM11 9h2v2h2v2h-2v2h-2v-2H9v-2h2z"/></svg><span>Raccourcis</span></button>`;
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
    dialog.innerHTML=`<header><h2 id="arc-title">Raccourcis</h2><button aria-label="Fermer" data-arc="close">×</button></header>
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
  document.addEventListener('click',e=>{
    const target=e.target.closest('[data-arc]');
    if(!target)return;
    const {arc,path}=target.dataset;
    if(arc==='open')open();
    if(arc==='close')$('#arc-menu').close();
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
  F1.arcade={decorate,control,strip};
})(globalThis.F1);

/* Identités des quatorze partenaires fictifs. Chaque signature se décline sur la fiche et le contrat. */
(function(F){
 const line=(d,w=3)=>`<path d="${d}" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
 const fill=d=>`<path fill="currentColor" d="${d}"/>`;
 const circle=(r,w=2)=>`<circle cx="32" cy="32" r="${r}" stroke-width="${w}" stroke="currentColor" fill="none"/>`;
 const rays=(n,d)=>Array.from({length:n},(_,i)=>`<g transform="rotate(${360*i/n} 32 32)">${d}</g>`).join('');
 const designs={
   voltrush:['#cbfa12','#101606','VOLT<span>RUSH</span>',fill('M32 1 4 38h21L16 63 60 21H37L53 1Z'), 'flash'],
   pixelforge:['#281352','#c197ff','PIXEL<br>FORGE',fill('M4 5h56v27H48v11H27v17H4V37h11V26h12V15H4ZM37 15v17h10V15Z'), 'pixel'],
   dumas:['#123f9a','#fbf7df','<small>GARAGE</small>DUMAS',circle(28,4)+circle(21)+fill('M14 39h5l7-15h11l7 15h6v5H14ZM27 36h10l-3-7h-5Z'),'race'],
   lumen:['#f4dbbb','#582615','Lumen<small>BRÛLERIE</small>',circle(28,1)+line('M16 28h30c0 25-30 25-30 0M47 29c13-3 10 13-3 10M32 24c-9-6 7-8 0-15M24 24c-6-4 4-6 0-10M21 51h24',2.4),'coffee'],
   rivio:['#054643','#6ffbc3','rivio',line('M12 41c13-2 17-28 29-28 18 0 15 34 2 34S25 16 15 25c-12 10-1 33 14 18',6),'wave'],
   nexa:['#007477','#effffc','nexa<small>TELECOM</small>',rays(4,line('M32 28V12Q32 3 42 5T51 14',6)),'sound'],
   blockvault:['#ff901b','#22190f','BLOCK<span>VAULT</span>',line('M32 4 57 18V46L32 60 7 46V18ZM7 18 32 33 57 18M32 33V59M19 11 44 26V43',5),'cube'],
   torq:['#b91227','#fff5ed','TORQ<small>PARTS</small>',circle(18,9)+rays(8,fill('M26 2h12v10H26Z'))+line('M33 33 54 54',7),'speed'],
   aeris:['#91dfff','#053c69','AERIS<small>AIRWAYS</small>',fill('M2 42 62 8 34 56 24 41 48 20 19 38Z'),'sky'],
   stratos:['#fff4bf','#a84812','Stratos<small>ÉNERGIE</small>',rays(16,line('M32 4V14',3))+circle(12,5),'sun'],
   valcourt:['#062f26','#f6d69d','VALCOURT<small>G E N È V E</small>',circle(28,1)+rays(12,line('M32 9V13',2))+line('M20 24 32 35 46 18M32 35V20',2),'watch'],
   meridian:['#1b2439','#e9d8b8','Meridian<small>PRIVATE BANK</small>',fill('M3 19 32 4 61 19ZM7 23h50v4H7ZM9 51h46v4H9ZM4 57h56v4H4ZM13 30h6v19h-6ZM29 30h6v19h-6ZM45 30h6v19h-6Z'),'bank'],
   orbital:['#e7ebee','#1d253a','ORBITAL<small>DYNAMICS</small>',circle(19,5)+line('M13 30C-8 50 9 56 38 39S66 8 47 17',3)+fill('M52 10h8v8h-8Z'),'orbit'],
   synapse:['#131329','#96ebff','synapse<span>AI</span>',rays(6,line('M32 32Q3 21 21 10Q32 4 32 32',2.8)),'neural']
 };
 function signature(s,compact=false){
    const [bg,ink,name,logo,style]=designs[s.id];
    return `<div class="brand-sign mark-${style} ${compact?'compact':''}" style="--paper:${bg};--ink:${ink}" role="img" aria-label="${s.name}">
      <svg viewBox="0 0 64 64" aria-hidden="true">${logo}</svg><strong>${name}</strong></div>`;
 }
 const current={mode:'main',available:false};
 function toolbar(sp){
    if(sp.main&&!sp.sub)current.mode='sub';
    else if(!sp.main&&sp.sub)current.mode='main';
    return `<div class="partners-nav"><h2>Offres de partenariat</h2><div>
     <button data-offer="main">Principal</button><button data-offer="sub">Secondaire</button>
     <button data-offer="available">Disponibles</button></div></div><p class="partners-empty" hidden>Aucune offre disponible pour cet emplacement. Change de filtre pour voir les autres contrats.</p>`;
 }
 function update(){
    if(!document.querySelector('.partners-nav'))return;
    const show=current.mode;
    document.querySelectorAll('[data-offer]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.offer==='available'?current.available:b.dataset.offer===show));
    document.querySelectorAll('.sp-grid .sp-card').forEach(card=>{
      card.querySelectorAll('[data-terms]').forEach(t=>t.hidden=t.dataset.terms!==show);
      card.hidden=current.available&&!card.querySelector('[data-slot="'+show+'"]:enabled');
    });
    let count=0;
    document.querySelectorAll('.sp-grid').forEach(grid=>{
      const n=grid.querySelectorAll('.sp-card:not([hidden])').length;
      grid.closest('.sp-tier').hidden=!n;count+=n;
    });
    document.querySelector('.partners-empty').hidden=!!count;
 }
 document.addEventListener('click',e=>{
   const k=e.target.closest('[data-offer]')?.dataset.offer;
   if(!k)return;
   if(k==='available')current.available=!current.available;else current.mode=k;
   update();
 });
 // Les mêmes tracés vectoriels servent aux cartes et aux textures synchrones de Three.js.
 const decals=new Map();
 function decal(sp,compact=false){
   const id=sp.id||F.manager.SPONSORS.find(s=>s.name===sp.name)?.id;
   if(!designs[id])return null;
   const key=id+Number(compact);
   if(decals.has(key))return decals.get(key);
   const [bg,ink,,svg,style]=designs[id];
   const cv=document.createElement('canvas'),c=cv.getContext('2d');
   cv.width=compact?256:768;cv.height=256;
   const w=cv.width;
   const disk=['coffee','watch','sun','race'].includes(style);
   const shape=new Path2D();
   if(compact||disk){
     if(['cube','pixel'].includes(style)){
       shape.moveTo(128,0);shape.lineTo(244,55);shape.lineTo(244,200);shape.lineTo(128,256);shape.lineTo(12,200);shape.lineTo(12,55);shape.closePath();
     }else if(disk||['wave','orbit','neural'].includes(style))shape.arc(128,128,126,0,Math.PI*2);
     else shape.roundRect(2,2,252,252,style==='bank'?2:38);
   }else if(style==='cube'||style==='neural'){
     shape.moveTo(0,128);for(const [x,y] of [[85,4],[690,4],[768,128],[690,252],[85,252]])shape.lineTo(x,y);shape.closePath();
   }else if(['flash','sky','speed'].includes(style)){
     shape.moveTo(0,238);shape.lineTo(90,18);shape.lineTo(768,18);shape.lineTo(678,238);shape.closePath();
   }else shape.roundRect(2,15,w-4,226,style==='pixel'||style==='bank'?0:style==='orbit'?110:62);
   c.fillStyle=bg;c.fill(shape);
   c.strokeStyle=ink;c.lineWidth=5;c.stroke(shape);
   c.fillStyle=ink;c.lineJoin=c.lineCap='round';
   const mark=document.createElementNS('http://www.w3.org/2000/svg','svg');
   mark.innerHTML=svg;
   c.save();
   const size=disk||compact?202:155;
   c.translate((disk||compact?128:151)-size/2,128-size/2);c.scale(size/64,size/64);
   for(const node of mark.querySelectorAll('path,circle')){
     c.save();
     const angle=node.parentNode.getAttribute('transform');
     if(angle){c.translate(32,32);c.rotate(parseFloat(angle.slice(7))*Math.PI/180);c.translate(-32,-32);}
     const path=new Path2D(node.getAttribute('d')||'');
     if(node.localName==='circle')path.arc(32,32,+node.getAttribute('r'),0,Math.PI*2);
     c.lineWidth=+node.getAttribute('stroke-width')||1;
     if(node.hasAttribute('stroke'))c.stroke(path);else c.fill(path);
     c.restore();
   }
   c.restore();
   if(!compact){
     const label={dumas:'DUMAS',lumen:'Lumen',nexa:'nexa',torq:'TORQ',aeris:'AERIS',stratos:'Stratos',valcourt:'VALCOURT',meridian:'Meridian',orbital:'ORBITAL',rivio:'rivio'}[id]||sp.name.toUpperCase();
     const font=['coffee','watch','bank'].includes(style)?'Georgia,serif':style==='pixel'?'monospace':'Arial,sans-serif';
     c.font=(['flash','speed','sky','coffee'].includes(style)?'italic ':'')+'900 138px '+font;
     c.textAlign='center';c.textBaseline='middle';
     if(disk){c.strokeStyle=bg;c.lineWidth=19;c.strokeText(label,506,136,470);}
     c.fillText(label,disk?506:465,136,disk?470:414);
     if(style==='bank'||style==='pixel')for(const y of [26,223])c.fillRect(22,y,724,7);
   }
   decals.set(key,cv);return cv;
 }
 F.partners={signature,toolbar,update,decal};
})(window.F1);

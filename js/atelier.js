/* Les valeurs modifiées en soufflerie sont les cinq réglages utilisés par le jeu. */
(function(F){
 const M=F.manager;
 function stage(ctx,livery,colour,options,meta){
   const {ch}=ctx,aero=options.aero;
   const team=ch?.id;
   const cfg=encodeURIComponent(JSON.stringify({...options,team,livery,colour}));
   return `<section class="atelier ${aero?'wind-bay':'garage-scene'}" style="--paint:${colour}">
     <header><b>${aero?'Soufflerie':'Box 01'} <em>${team?F.ref.TEAM_SHORT[team]||team:'Sans châssis'}</em></b><small>${meta}</small></header>
     <div class="atelier-view" ${team?`data-atelier="${cfg}"`:''}>
       <div class="atelier-wait">${team?F.visuals.svgCar(team,{sponsor:livery}):'Choisissez un châssis pour voir votre monoplace.'}</div>
       <div class="studio-surface"></div>
       <div class="studio-controls" hidden>
         <button data-studio="camera" aria-label="Changer de point de vue"><span>${aero?'Profil':'Trois quarts'}</span> ↻</button>
         <button data-studio="pause"></button>
       </div>
     </div>`;
 }
 function garage(ctx,livery,colour,count,total,max,zones){
   return stage(ctx,livery,colour,{crew:count,levels:ctx.m.garage||{}},`${count} mécaniciens · ${total} / ${max} niveaux`)+`<div class="arc-zones">${zones}</div></section>`;
 }
 function tunnel(ctx,livery,colour,slot,xp){
   const {race,m}=ctx;
   if(!race)return '';
   const cid=race.circuitId,index=M.AERO_SLOTS.indexOf(slot),eng=M.aeroEngOf(m,slot.id);
   const win=M.aeroWindow(race,index,eng?.tier,xp),values=F.store.aeroVals(cid);
   const value=Math.round(values[index]*100);
   const lo=win?Math.ceil(win.lo*100):0,hi=win?Math.floor(win.hi*100):100;
   return stage(ctx,livery,colour,{aero:true,values,index},`${F.atlas.venues[cid]?.[0]||cid} · Flux illustratifs`)+`
     <div class="flow-panel" data-course="${cid}" data-param="${index}">
       <div><small>Réglage du circuit</small><strong>${slot.name} <output>${value}</output></strong></div>
       <div class="flow-adjust">
         <div>${win?`<i style="left:${win.lo*100}%;width:${win.width*100}%"></i>`:''}<input type="range" min="0" max="100" step="1" value="${value}" aria-label="${slot.name}"></div>
         <small>${slot.lo}<span>${slot.hi}</span></small>
       </div>
       <div><small class="flow-note" aria-live="polite">${win?`Fenêtre · ${lo} – ${hi}`:'Sans ingénieur'}</small>
       ${win?`<button data-center="${Math.round((win.lo+win.hi)*50)}">Centrer dans la fenêtre</button>`:'<button data-action="ae-open">Tous les réglages</button>'}</div>
     </div></section>`;
 }
 function bind(app){
   const drawer=app.querySelector('.paint-drawer');
   if(drawer){
     drawer.open=!!F.atelier.paintOpen;
     drawer.ontoggle=()=>{F.atelier.paintOpen=drawer.open;};
   }else F.atelier.paintOpen=false;
   const ui=app.querySelector('.flow-panel');
   if(!ui)return;
   const input=ui.querySelector('input'),note=ui.querySelector('.flow-note'),label=note.textContent;
   const preview=()=>{
     ui.querySelector('output').value=input.value;note.textContent=label;
     ui.closest('.atelier').querySelector('.atelier-view').dispatchEvent(new CustomEvent('flow',{detail:input.valueAsNumber/100}));
   };
   const save=()=>{
     const values=F.store.aeroVals(ui.dataset.course);
     values[+ui.dataset.param]=input.valueAsNumber/100;
     F.store.setAero(ui.dataset.course,values);
     note.textContent=label+' · Enregistré';
   };
   input.oninput=preview;input.onchange=save;
   const center=ui.querySelector('[data-center]');
   if(center)center.onclick=()=>{input.value=center.dataset.center;preview();save();};
 }
 F.atelier={garage,tunnel,bind};
})(window.F1);

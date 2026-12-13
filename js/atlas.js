/* Les décors sont des miniatures. Seul le tracé en plan provient des relevés.
   [nom, monument, note, ambiance, relief, couleur locale] */
(function(F1) {
  const venues = {
    bahrain: ['Sakhir', 'Tour de Sakhir', 'Les étages circulaires de la tour dominent le désert. À la tombée du jour, les projecteurs prennent le relais.', 'dunes', .6, '#ff8255'],
    jeddah: ['Djeddah', 'Mosquée Al-Rahma', 'Le long de la corniche, le dôme turquoise de la mosquée flottante se détache sur la mer Rouge.', 'bay', .2, '#1de6cc'],
    albert_park: ['Melbourne', 'Lac Albert Park', 'Les routes du parc entourent un plan d’eau bordé de palmiers et de clubs de voile, au sud de Melbourne.', 'lake', .35, '#55d6ff'],
    suzuka: ['Suzuka', 'Grande roue', 'Les nacelles de la grande roue surplombent le tracé en huit. Sur le retour, la piste passe au-dessus du premier secteur.', 'sakura', 1.2, '#ff92ac'],
    shanghai: ['Shanghai', 'Perle de l’Orient', 'Les deux grandes passerelles de la ligne des stands côtoient ici une miniature de la tour de télévision de Pudong.', 'city', .5, '#fd625d'],
    miami: ['Miami', 'Hard Rock Stadium', 'La piste s’enroule autour du stade aux quatre flèches blanches et longe une marina éphémère.', 'lagoon', .25, '#ff69af'],
    villeneuve: ['Montréal', 'Biosphère', 'Entre le fleuve et le bassin olympique de l’île Notre-Dame, on aperçoit le dôme géodésique de l’île voisine.', 'river', .25, '#ff4446'],
    monaco: ['Monte-Carlo', 'Port Hercule', 'Les yachts du port s’alignent entre le quai des États-Unis, le virage du Tabac et la Piscine.', 'bay', 1.15, '#51d2f6'],
    portimao: ['Portimão', 'Collines de l’Algarve', 'Les maisons blanches et les moulins de l’Algarve entourent les crêtes aveugles et les descentes du circuit.', 'med', 2.45, '#ffb338'],
    silverstone: ['Silverstone', 'The Wing', 'Le toit anguleux des stands rappelle les origines du circuit, aménagé sur les pistes d’un ancien aérodrome.', 'park', .45, '#778cff'],
    red_bull_ring: ['Spielberg', 'Taureau de Spielberg', 'Un taureau traverse un anneau géant, au milieu des prairies en pente de Styrie.', 'alpine', 2.6, '#ff4949'],
    spa: ['Spa-Francorchamps', 'Chalet des Ardennes', 'Des chalets émergent de la forêt ardennaise. Au pied du Raidillon, la piste plonge avant de remonter vers Kemmel.', 'alpine', 3.2, '#42d8a0'],
    hungaroring: ['Mogyoród', 'Château d’eau', 'Au nord-est de Budapest, les collines forment un amphithéâtre naturel autour des enchaînements du Hungaroring.', 'park', 1.55, '#b8e167'],
    monza: ['Monza', 'L’anneau de vitesse', 'Le béton de l’ancien ovale se cache sous les arbres du parc royal. Les tribunes se parent du drapeau italien.', 'woods', .36, '#50e79f'],
    madring: ['Madrid', 'Porte de l’Europe', 'Les tours inclinées de Madrid rejoignent ici les pavillons du parc des expositions IFEMA.', 'med', 1.1, '#ffa359'],
    baku: ['Bakou', 'Remparts de la vieille ville', 'Les créneaux de la vieille ville contrastent avec la silhouette en verre des trois Flame Towers, face à la Caspienne.', 'bay', .8, '#5ccbea'],
    istanbul: ['Istanbul', 'Coupoles du Bosphore', 'Un clin d’œil aux coupoles de la Mosquée bleue et au pont qui relie les rives européenne et asiatique de la ville.', 'med', 2, '#54bacf'],
    marina_bay: ['Singapour', 'Marina Bay Sands', 'Le SkyPark relie les trois tours de l’hôtel au-dessus de la baie, face aux nacelles du Singapore Flyer.', 'bay', .25, '#ae88ff'],
    americas: ['Austin', 'Tour d’observation', 'Les tubes rouges se courbent au sommet de la tour. Au sol, le rouge, le blanc et le bleu soulignent les dégagements.', 'park', 2.15, '#ff4b57'],
    rodriguez: ['Mexico', 'Stade du Foro Sol', 'La piste traverse les tribunes du stade. La pyramide miniature est un hommage aux sites de la vallée de Mexico.', 'park', .32, '#3ed297'],
    interlagos: ['São Paulo', 'Tours de São Paulo', 'Entre les réservoirs de Guarapiranga et Billings, le circuit gravit le relief de la ville jusqu’à la ligne d’arrivée.', 'lake', 2.35, '#ffdb42'],
    vegas: ['Las Vegas', 'Sphere', 'Une sphère lumineuse, la tour Eiffel du Strip et les enseignes des hôtels éclairent le circuit de nuit.', 'strip', .18, '#ff5acf'],
    losail: ['Lusail', 'Tours de Lusail', 'Les tours jumelles en croissant et les toits en forme de tente évoquent la ville au bord du désert qatari.', 'dunes', .3, '#fc65b1'],
    yas_marina: ['Yas Marina', 'Hôtel W', 'Sous sa résille lumineuse, l’hôtel enjambe la piste. Les bateaux sont amarrés dans le port de plaisance voisin.', 'bay', .35, '#a08aff']
  };
  const season = Object.keys(venues);
  // Les courses hebdomadaires et les archives peuvent sélectionner ces quatre autres pistes.
  const legacy = {
    catalunya: ['Barcelone', 'La Sagrada Família', 'Les flèches de la basilique rappellent la ville voisine du circuit de Montmeló.', 'med', 1.5, '#ffc062'],
    zandvoort: ['Zandvoort', 'Phare des dunes', 'Un phare rouge et blanc veille sur les dunes qui séparent le circuit de la mer du Nord.', 'river', 1.6, '#ff964b'],
    sepang: ['Sepang', 'Tours Petronas', 'Les deux tours de Kuala Lumpur dominent une miniature des tribunes tropicales de Sepang.', 'lagoon', 1, '#74ecc9'],
    imola: ['Imola', 'Tour de contrôle', 'Les tribunes et la tour donnent sur la ligne droite, dans un parc au bord du Santerno.', 'woods', 1.8, '#eb7872']
  };
  Object.assign(venues,legacy);
  const has = id => Object.hasOwn(venues, id) && !!F1.CIRCUITS[id];
  const cube = '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" aria-hidden="true"><path d="M12 2 22 7.5v9L12 22 2 16.5v-9zM2 7.5 12 13l10-5.5M12 13v9"/></svg>';
  const source=new URL(document.currentScript.src);
  const loadView=()=>import(new URL('trackview.js'+source.search,source).href);
  const poster = id => `<img class="pw-model" src="assets/circuits/${id}.webp${source.search}" width="1152" height="680" loading="lazy" decoding="async" alt="Circuit de ${venues[id][0]} en miniature">`;
  const button = id => has(id) ? `<button type="button" class="pw-explore" style="--local:${venues[id][5]}" data-atlas="${id}" aria-label="Explorer en 3D · ${venues[id][0]}">${poster(id)}<b>${cube} Explorer en 3D</b></button>` : '';
  const ribbon = id => has(id) ? `<button class="pw-ribbon" type="button" data-atlas="${id}" style="--local:${venues[id][5]}">${poster(id)}<span><small>${venues[id][0]}</small>${cube} Circuit 3D</span></button>` : '';
  // Ces réglages ne changent jamais la simulation d'une course.
  const skies = {
    clear: {cloud:0},
    cloud: {cloud:.77,wind:17,windA:.5},
    rain: {cloud:.96,rain:.82,wet:.85,wind:18,windA:.5}
  };
  let current;
  async function open(id,origin,sky='clear') {
    if(!has(id))return;
    current?.close();
    const [city,place,story,,,accent]=venues[id];
    const dialog=document.createElement('dialog');
    current=dialog;
    dialog.className='pw-atlas';
    dialog.style.setProperty('--local',accent);
    dialog.setAttribute('aria-labelledby','pw-place');
    const night=F1.racemap.isNight(id);
    const conditions=[['clear',night?'moon':'sun',night?'Nuit claire':'Soleil'],['cloud','cloud','Nuages'],['rain','rain','Pluie']];
    const archive=Object.hasOwn(legacy,id);
    const ids=archive?Object.keys(legacy):season;
    const index=ids.indexOf(id);
    dialog.innerHTML=`<header><div><small>${archive?'Autres circuits':'Circuits 2027'} · ${String(index+1).padStart(2,'0')} / ${ids.length}</small>
      <h2 id="pw-place">${city}</h2></div>
      <div class="pw-step"><button data-next="-1" aria-label="Circuit précédent">←</button><button data-next="1" aria-label="Circuit suivant">→</button>
      <button data-close aria-label="Fermer" autofocus>×</button></div></header>
      <div class="pw-stage">${poster(id)}</div>
      <div class="pw-conditions" role="group" aria-label="Aperçu météo hors course">
        ${conditions.map(([key,icon,title])=>`<button type="button" data-sky="${key}" aria-pressed="${key===sky}">${F1.icon(icon)}${title}</button>`).join('')}
      </div>
      <section><div><button class="pw-pin" disabled>${cube} ${place}</button><p>${story}</p></div>
        <div class="pw-acts"><button class="pw-play" disabled>Lancer un tour</button>
        ${archive?'<a href="#/circuits">Circuits 2027</a>':`<a href="#/gp/${index+1}/2027">Fiche GP →</a>`}</div>
      </section>
      <div class="pw-info" role="status">Préparation de la maquette…</div>`;
    let active=true,controller,playing=false;
    const play=dialog.querySelector('.pw-play'),pin=dialog.querySelector('.pw-pin');
    const stage=dialog.querySelector('.pw-stage'),info=dialog.querySelector('.pw-info');
    function close(){
      if(!active)return;
      active=false;controller?.dispose();
      window.removeEventListener('hashchange',close);
      dialog.close();dialog.remove();
      if(current===dialog)current=null;
      origin?.focus({preventScroll:true});
    }
    function fallback(){
      controller?.dispose();controller=null;
      stage.classList.remove('ready');
      play.disabled=pin.disabled=true;
      info.textContent='Aperçu fixe · La navigation 3D nécessite WebGL sur cet appareil.';
    }
    function toggle(on){
      playing=on;controller?.play(on);
      play.textContent=on?'Pause':'Tour de piste';
    }
    dialog.onclick=e=>{
      if(e.target.closest('[data-close],a')||e.target===dialog)close();
      const wx=e.target.closest('[data-sky]');
      if(wx&&controller){
        sky=wx.dataset.sky;
        dialog.querySelectorAll('[data-sky]').forEach(btn=>btn.setAttribute('aria-pressed',String(btn===wx)));
        controller.preview(skies[sky]);
      }
      const step=e.target.closest('[data-next]');
      if(step){close();open(ids[(index+Number(step.dataset.next)+ids.length)%ids.length],origin,sky);}
    };
    dialog.onclose=close;
    dialog.oncancel=e=>{e.preventDefault();close();};
    window.addEventListener('hashchange',close);
    document.body.append(dialog);dialog.showModal();
    try{
      const {mount}=await loadView();
      if(!active||!dialog.open)return;
      controller=mount(stage,id,{fail:fallback});
      controller.preview(skies[sky]);
      stage.classList.add('ready');
      play.disabled=pin.disabled=false;
      info.textContent='Glisser pour tourner · Pincer ou utiliser + / − pour zoomer · Décor et relief stylisés';
      play.onclick=()=>{if(!playing)controller.command('follow');toggle(!playing);};
      pin.onclick=()=>{toggle(false);controller.command('landmark');};
      toggle(false);
    } catch {fallback();}
  }
  document.addEventListener('click',e=>{
    const button=e.target.closest('[data-atlas]');
    if(button){e.preventDefault();open(button.dataset.atlas,button);}
  });
  F1.atlas = {loadView, venues, has, poster, button, ribbon, open, cube};
})(window.F1);

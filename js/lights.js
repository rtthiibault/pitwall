/* Départ au chargement du document. La navigation interne garde le même document. */
(() => {
  const panel = document.getElementById('lights');
  const pods = [...panel.querySelectorAll('.pod')];
  const caption = document.getElementById('lightsCaption');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let seen = false;
  try { seen = sessionStorage.getItem('pitwall:lights') === '1'; } catch { /* stockage privé */ }
  const step = seen ? 100 : 240;
  const timers = [];
  const later = (fn, ms) => timers.push(setTimeout(fn, ms));
  let ready = false, lit = false, starting = false;

  function close() {
    if (!panel.isConnected) return;
    timers.forEach(clearTimeout);
    document.removeEventListener('pitwall:ready', onReady);
    try { sessionStorage.setItem('pitwall:lights', '1'); } catch { /* facultatif */ }
    panel.close();
    panel.remove();
  }
  function launch() {
    if (!ready || !lit || starting) return;
    starting = true;
    if (reduce) return close();
    panel.classList.add('go');
    caption.innerHTML = '<b>Extinction des feux</b> — c’est parti !';
    later(() => {
      panel.classList.add('fade');
      later(close, 240);
    }, seen ? 110 : 250);
  }
  function onReady() {
    ready = true;
    launch();
  }

  pods.forEach((pod, i) => pod.style.setProperty('--delay', ((i + 1) * step) + 'ms'));
  panel.showModal();
  panel.addEventListener('click', close);
  panel.addEventListener('cancel', close);
  document.addEventListener('pitwall:ready', onReady);
  // Laisser les cinq feux allumés jusqu’au premier rendu de la page.
  later(() => {
    lit = true;
    launch();
  }, reduce ? 140 : pods.length * step + (seen ? 120 : 380));
  // En cas de chargement lent, ne jamais bloquer l’accès au site.
  later(close, 6000);
})();

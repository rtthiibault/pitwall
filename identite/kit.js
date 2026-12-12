const options = document.querySelectorAll('[data-logo]');
options.forEach((button) => {
  button.addEventListener('click', () => {
    const name = button.dataset.logo;
    const url = `../assets/brand/${name}.svg`;
    document.getElementById('wordmark').src = url;
    document.getElementById('save-logo').href = url;
    document.getElementById('stage').classList.toggle('light', ['pitwall-clair', 'pitwall-noir'].includes(name));
    options.forEach((opt) => opt.setAttribute('aria-pressed', String(opt === button)));
  });
});

const feedback = document.getElementById('feedback');
document.querySelectorAll('.swatches button').forEach((button) => {
  const name = button.textContent;
  const hex = getComputedStyle(button).getPropertyValue('--swatch').trim().toUpperCase();
  const code = document.createElement('small');
  code.textContent = hex;
  button.append(code);
  button.setAttribute('aria-label', `Copier ${name}, ${hex}`);
  button.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(hex);
      feedback.textContent = `${name} · ${hex} copié.`;
    } catch {
      feedback.textContent = `Sélectionne le code ${hex}`;
    }
  });
});

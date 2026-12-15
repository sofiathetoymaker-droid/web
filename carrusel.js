(() => {
  const root = document.getElementById('vista-app');
  const screens = Array.from(root.querySelectorAll('.captura'));
  const area = root.querySelector('.escena');
  let index = 0, start;
  function move(step) {
    screens[index].hidden = true;
    index = (index + step + screens.length) % screens.length;
    screens[index].hidden = false;
    root.querySelector('strong').textContent = screens[index].dataset.name + ' · ' + (index+1) + ' de ' + screens.length;
  }
  root.querySelectorAll('[data-step]').forEach(b => b.addEventListener('click', () => move(Number(b.dataset.step))));
  root.addEventListener('keydown', e => {
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault();
      move(e.key === 'ArrowLeft' ? -1 : 1);
    }
  });
  area.addEventListener('pointerdown', e => {
    if (!e.isPrimary || e.button !== 0) return;
    start = e;
    area.setPointerCapture(e.pointerId);
  });
  area.addEventListener('pointercancel', () => { start = null; });
  area.addEventListener('pointerup', e => {
    if (!start || start.pointerId !== e.pointerId) return;
    const dx = e.clientX - start.clientX, dy = e.clientY - start.clientY;
    start = null;
    if (Math.abs(dx) > Math.max(32, Math.abs(dy))) move(dx < 0 ? 1 : -1);
  });
})();

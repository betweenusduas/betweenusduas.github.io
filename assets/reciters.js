// Reciter pages: one shared player, one play button per dua.
(function () {
  const a = document.getElementById('raud'); if (!a) return;
  const btns = [...document.querySelectorAll('.rplay')]; let cur = null;
  const icon = on => on ? 'M7 5.5h3.5v13H7zM13.5 5.5H17v13h-3.5z' : 'M8 5.5v13l10.5-6.5z';
  const sync = () => btns.forEach(b => { const on = b === cur && !a.paused; b.setAttribute('aria-pressed', String(on)); b.querySelector('path').setAttribute('d', icon(on)); });
  btns.forEach(b => b.addEventListener('click', () => {
    if (cur === b) { a.paused ? a.play().catch(() => {}) : a.pause(); return; }
    cur = b; a.src = b.dataset.src; a.play().catch(() => {}); sync();
  }));
  ['play', 'pause', 'ended'].forEach(e => a.addEventListener(e, sync));
})();

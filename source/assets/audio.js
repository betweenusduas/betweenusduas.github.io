// Recitation player: one button that plays or pauses the full-ayah recitation of the current item.
(function (root) {
  const $ = id => document.getElementById(id);
  let base = '';
  function label(playing) {
    const b = $('listen'); if (!b) return;
    b.setAttribute('aria-pressed', String(playing));
    b.querySelector('span').textContent = BUI18N.s(playing ? 'Pause' : 'Listen to the recitation');
    b.querySelector('path').setAttribute('d', playing ? 'M7 5.5h3.5v13H7zM13.5 5.5H17v13h-3.5z' : 'M8 5.5v13l10.5-6.5z');
  }
  function set(item) {
    const box = $('listenbox'), a = $('aud'); if (!box || !a) return;
    a.pause(); label(false);
    if (!item || !item.audio) { box.hidden = true; a.removeAttribute('src'); return; }
    box.hidden = false;
    a.src = base + item.audio; a.preload = 'none';
    $('reciter').textContent = 'Recitation: ' + item.reciter + (item.audioNote ? ' · ' + item.audioNote : '');
  }
  function init(item, b) {
    base = b || ''; const a = $('aud'), btn = $('listen'); if (!a || !btn) return;
    btn.addEventListener('click', () => { if (a.paused) a.play().catch(() => label(false)); else a.pause(); });
    a.addEventListener('play', () => label(true));
    a.addEventListener('pause', () => label(false));
    a.addEventListener('ended', () => { a.currentTime = 0; label(false); });
    set(item);
  }
  root.BUAudio = { init, set };
})(this);

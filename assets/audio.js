// Recitation player: the Listen button and a floating play button share one <audio>.
// Browsers do not allow sound before the visitor touches the page, so the recitation tries to start
// on open and otherwise starts on the visitor's first tap or key press. Pausing turns this off (remembered).
(function (root) {
  const $ = id => document.getElementById(id);
  const PREF = 'bu-autoplay';
  let base = '', armed = false;
  const auto = () => { try { return localStorage.getItem(PREF) !== 'off'; } catch (e) { return true; } };
  const remember = on => { try { localStorage.setItem(PREF, on ? 'on' : 'off'); } catch (e) {} };
  function label(playing) {
    const b = $('listen'), f = $('fab');
    const icon = playing ? 'M7 5.5h3.5v13H7zM13.5 5.5H17v13h-3.5z' : 'M8 5.5v13l10.5-6.5z';
    if (b) { b.setAttribute('aria-pressed', String(playing)); b.querySelector('span').textContent = BUI18N.s(playing ? 'Pause' : 'Listen to the recitation'); b.querySelector('path').setAttribute('d', icon); }
    if (f) { f.setAttribute('aria-pressed', String(playing)); f.setAttribute('aria-label', BUI18N.s(playing ? 'Pause' : 'Listen to the recitation')); f.querySelector('path').setAttribute('d', icon); }
  }
  function toggle() {
    const a = $('aud'); if (!a || !a.src) return;
    disarm();
    if (a.paused) { remember(true); a.play().catch(() => label(false)); } else { remember(false); a.pause(); }
  }
  function onFirst(e) {
    const t = e.target;
    if (t.closest && t.closest('#listen, #fab, select, input, textarea')) return; // those handle themselves
    disarm();
    const a = $('aud'); if (a && a.src && a.paused) a.play().catch(() => {});
  }
  function arm() { if (armed) return; armed = true; document.addEventListener('pointerdown', onFirst, true); document.addEventListener('keydown', onFirst, true); }
  function disarm() { if (!armed) return; armed = false; document.removeEventListener('pointerdown', onFirst, true); document.removeEventListener('keydown', onFirst, true); }
  function start() {
    const a = $('aud'); if (!a || !a.src || !auto()) return;
    a.play().catch(() => arm());
  }
  function set(item, autostart) {
    const box = $('listenbox'), a = $('aud'); if (!box || !a) return;
    a.pause(); label(false);
    if (!item || !item.audio) { box.hidden = true; a.removeAttribute('src'); disarm(); return; }
    box.hidden = false;
    a.src = base + item.audio; a.preload = 'auto';
    $('reciter').textContent = 'Recitation: ' + item.reciter + (item.audioNote ? ' · ' + item.audioNote : '');
    if (autostart) start();
  }
  function init(item, b) {
    base = b || ''; const a = $('aud'), btn = $('listen'), fab = $('fab'); if (!a || !btn) return;
    btn.addEventListener('click', toggle);
    if (fab) fab.addEventListener('click', toggle);
    a.addEventListener('play', () => label(true));
    a.addEventListener('pause', () => label(false));
    a.addEventListener('ended', () => { a.currentTime = 0; label(false); });
    set(item, true);
  }
  root.BUAudio = { init, set };
})(this);

// Recitation player: the Listen button and a floating play button share one <audio>.
// Browsers do not allow sound before the visitor touches the page, so the recitation tries to start
// on open and otherwise starts on the visitor's first tap or key press. Pausing turns this off (remembered).
(function (root) {
  const $ = id => document.getElementById(id);
  const PREF = 'bu-autoplay';
  let base = '', armed = false, cur = null;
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
    let file = item.audio, name = item.reciter;
    const vs = $('voice'), voices = item.voices || [];
    if (vs) {
      let pref = null; try { pref = localStorage.getItem('bu-voice'); } catch (e) {}
      const pick = voices.find(v => v.id === pref);
      if (pick) { file = pick.file; name = pick.name; }
      vs.innerHTML = voices.map(v => '<option value="' + v.id + '">' + v.name + '</option>').join('');
      vs.value = (pick || voices[0] || {}).id || '';
      $('voicebox').hidden = voices.length < 2;
    }
    a.src = base + file; a.preload = 'auto';
    $('reciter').textContent = 'Recitation: ' + name + (item.audioNote ? ' · ' + item.audioNote : '');
    cur = item;
    if (autostart) start();
  }
  function init(item, b) {
    base = b || ''; const a = $('aud'), btn = $('listen'), fab = $('fab'); if (!a || !btn) return;
    btn.addEventListener('click', toggle);
    if (fab) fab.addEventListener('click', toggle);
    a.addEventListener('play', () => label(true));
    a.addEventListener('pause', () => label(false));
    a.addEventListener('ended', () => { a.currentTime = 0; label(false); });
    const vs = $('voice');
    if (vs) vs.addEventListener('change', () => {
      const v = (cur && cur.voices || []).find(x => x.id === vs.value); if (!v) return;
      try { localStorage.setItem('bu-voice', v.id); } catch (e) {}
      const was = !a.paused; a.src = base + v.file;
      $('reciter').textContent = 'Recitation: ' + v.name + (cur.audioNote ? ' · ' + cur.audioNote : '');
      label(false); if (was || auto()) { remember(true); a.play().catch(() => {}); }
    });
    set(item, true);
  }
  root.BUAudio = { init, set };
})(this);

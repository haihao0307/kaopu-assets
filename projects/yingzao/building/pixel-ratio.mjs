// A viewer can change screens without changing its CSS viewport. Some Chromium
// hosts then expose a new pixel ratio before sending any layout or media event.
// Check one scalar while visible. Only redraw on a real scale change.
export function watchPixelRatio(redraw) {
  let ratio, media, timer;
  function read() {
    if (document.hidden) return;
    const next = window.devicePixelRatio || 1;
    if (next === ratio) return;
    ratio = next;
    media?.removeEventListener('change', read);
    media = matchMedia('(resolution: ' + ratio + 'dppx)');
    media.addEventListener('change', read);
    redraw();
  }
  function pause() {
    clearInterval(timer);
    timer = undefined;
  }
  function resume() {
    if (document.hidden) { pause(); return; }
    read();
    if (timer === undefined) timer = setInterval(read, 350);
  }
  function leave(e) {
    pause();
    if (e.persisted) return;
    media?.removeEventListener('change', read);
    document.removeEventListener('visibilitychange', resume);
    window.removeEventListener('pageshow', resume);
    window.removeEventListener('pagehide', leave);
  }
  document.addEventListener('visibilitychange', resume);
  window.addEventListener('pageshow', resume);
  window.addEventListener('pagehide', leave);
  resume();
}

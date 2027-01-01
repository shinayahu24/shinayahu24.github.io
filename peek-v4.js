// The DubHacks project on the front page. Point at it and a short recording of Dub-E plays, with a little label that follows the cursor.
// On a phone, where there's nothing to point with, it plays once when you scroll to it.
{
  // What the label says, and when (start and end, in seconds)
  const SAY = [[0.7, 1.45, 'pick a team'], [2.85, 3.85, 'read seven short steps'], [4.3, 5.35, 'pass a quick check'], [6.7, 7.75, 'ask anything'], [9.45, 11.7, 'see the sources']];
  // The part of the screen to look at from each moment on (0 is the top, 1 is the bottom). The card only has room for part of it
  const LOOK = [[0, 0.3], [0.6, 0.42], [1.5, 0.3], [2.5, 0.75], [3.95, 0.585], [5.4, 0.5], [6.6, 0.75], [8.6, 0.32], [10.1, 0.43]];
  // Where the cursor is in the recording: seconds, across, down
  const PATH = [[0.6,0.563,0.953],[0.7,0.515,0.836],[0.8,0.455,0.708],[0.9,0.402,0.608],[1.0,0.373,0.559],[1.1,0.368,0.552],[2.8,0.365,0.554],[2.9,0.35,0.587],[3.0,0.314,0.658],[3.2,0.198,0.839],[3.3,0.15,0.903],[3.4,0.129,0.93],[4.5,0.127,0.932],[4.6,0.134,0.929],[4.7,0.182,0.913],[4.9,0.34,0.847],[5.0,0.385,0.823],[5.1,0.394,0.816],[6.6,0.394,0.816],[6.7,0.392,0.824],[6.8,0.358,0.851],[6.9,0.304,0.876],[7.0,0.296,0.881],[7.9,0.298,0.881],[8.0,0.381,0.881],[8.2,0.81,0.883],[8.3,0.921,0.883],[8.4,0.932,0.882],[9.4,0.932,0.883],[9.5,0.892,0.857],[9.6,0.669,0.711],[9.7,0.379,0.535],[9.8,0.269,0.473],[10.1,0.271,0.473],[10.2,0.369,0.495],[10.3,0.562,0.548],[10.4,0.68,0.584],[10.5,0.692,0.587],[11.9,0.692,0.587]];
  const card = document.querySelector('.peek'), stage = card.querySelector('.peek-stage'), screen = card.querySelector('.peek-screen'), video = screen.querySelector('video'), tag = screen.querySelector('.peek-tag');
  let on = false, once = false, again = 0, view = -1, said = '';
  const place = (t) => {
    // Slide the screen so the part that matters shows
    const n = LOOK.findLastIndex(([at]) => t >= at);
    if (n !== view) {
      view = n;
      const h = screen.offsetHeight, room = stage.offsetHeight, top = screen.offsetTop;
      screen.style.translate = `0 ${-Math.max(0, Math.min(top + LOOK[n][1] * h - room / 2, top + h - room + 22))}px`;
    }
    const line = SAY.find(([a, b]) => t >= a && t < b);
    if ((line?.[2] || '') !== said) { said = line?.[2] || ''; if (said) tag.textContent = said; tag.classList.toggle('on', !!said); }
    const i = Math.max(1, PATH.findIndex(([at]) => at >= t)), [ta, xa, ya] = PATH[i - 1], [tb, xb, yb] = PATH[i];
    const k = Math.max(0, Math.min(1, (t - ta) / (tb - ta))), x = (xa + (xb - xa) * k) * screen.offsetWidth + 20, y = (ya + (yb - ya) * k) * screen.offsetHeight;
    tag.style.translate = `${Math.min(x, screen.offsetWidth - tag.offsetWidth - 8)}px ${y + (y > screen.offsetHeight * 0.86 ? -34 : 16)}px`;
  };
  const tick = () => { if (!on) return; place(video.currentTime); requestAnimationFrame(tick); };
  const stop = () => {
    on = false; clearTimeout(again);
    card.classList.remove('playing'); tag.classList.remove('on');
    said = ''; view = -1; screen.style.translate = '';
    video.pause();
  };
  const play = async () => {
    if (on) return;
    on = true;
    video.currentTime = 0;
    try { await video.play(); } catch { if (on) stop(); return; } // the picture simply stays
    if (!on) return video.pause();
    card.classList.add('playing');
    tick();
  };
  video.addEventListener('ended', () => { if (!on) return; if (once) return stop(); again = setTimeout(() => { if (on) { video.currentTime = 0; video.play().catch(() => {}); } }, 500); });
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
    setTimeout(() => { video.preload = 'auto'; }, 2500); // once the page itself is ready
    card.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') play(); });
    card.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') stop(); });
    card.addEventListener('focus', () => { if (card.matches(':focus-visible')) play(); });
    card.addEventListener('blur', stop);
    if (matchMedia('(hover: none)').matches) { // waits for a scroll, so it never plays over the opening
      const check = () => {
        const r = card.getBoundingClientRect();
        if (scrollY < 40 || !card.classList.contains('in') || (Math.min(r.bottom, innerHeight) - Math.max(r.top, 0)) / r.height < 0.6) return;
        removeEventListener('scroll', check);
        once = true; play();
      };
      addEventListener('scroll', check, { passive: true });
    }
  }
  addEventListener('pageshow', (e) => { if (e.persisted) stop(); });
}

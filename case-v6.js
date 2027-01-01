// Case study: the links on the side. One dot glides to the part you're reading
{
  const toc = document.querySelector('.toc'), links = [...toc.querySelectorAll('a')];
  const parts = links.map((a) => document.querySelector(a.hash));
  const dot = toc.appendChild(document.createElement('i'));
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let now = null;
  const mark = () => {
    const end = innerHeight + scrollY >= document.documentElement.scrollHeight - 4;
    const line = innerHeight * 0.4;
    const next = end ? links.at(-1) : links[parts.findLastIndex((p) => p.getBoundingClientRect().top < line)] || null;
    if (next === now) return;
    now = next;
    links.forEach((a) => { a.classList.toggle('now', a === now); if (a === now) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
    dot.classList.toggle('on', !!now);
    if (now) dot.style.transform = `translateY(${now.offsetTop + now.offsetHeight / 2}px)`;
  };
  toc.addEventListener('click', (e) => {
    const a = e.target.closest('a');
    if (!a || e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    e.stopPropagation();
    const part = document.querySelector(a.hash);
    part.scrollIntoView({ behavior: calm ? 'auto' : 'smooth' });
    part.tabIndex = -1;
    part.focus({ preventScroll: true });
  });
  addEventListener('scroll', mark, { passive: true });
  addEventListener('resize', mark);
  mark();
}

// Research notes: they land all over the board, sit there for a moment, then sort themselves into the three problems
{
  const board = document.querySelector('.notes-board');
  const notes = [...board.querySelectorAll('li')], titles = [...board.querySelectorAll('h3')];
  // Where each note lands first, as parts of the board's width and height, and how much it tilts
  const MESS = [[0.62, 0.5, 7], [0.2, 0.68, -6], [0.45, 0.2, 5], [0.17, 0.25, -8], [0.8, 0.72, 6], [0.5, 0.78, -4], [0.37, 0.48, 8], [0.8, 0.24, -7], [0.66, 0.3, 4]];
  const ORDER = [3, 7, 0, 4, 2, 1, 8, 5, 6];
  const LAND = 110, REST = 750, SORT = 1000; // time between notes landing, how long the mess stays, and how long sorting takes, in milliseconds
  const show = (el, from, delay, time) => el.animate([{ opacity: 0, ...from }, { opacity: 1 }], { duration: time, delay, easing: 'cubic-bezier(0.2, 0.7, 0.2, 1)', fill: 'backwards' });
  const play = () => {
    board.classList.remove('wait');
    const b = board.getBoundingClientRect(), sorted = LAND * notes.length + 300 + REST;
    notes.forEach((el, i) => {
      const r = el.getBoundingClientRect(), [x, y, tilt] = MESS[i], turn = ORDER.indexOf(i);
      const away = { translate: `${b.left + b.width * x - r.left - r.width / 2}px ${b.top + b.height * y - r.top - r.height / 2}px`, rotate: `${tilt}deg` };
      const home = { translate: '0 0', rotate: '0deg' };
      el.style.zIndex = turn + 1;
      el.animate([{ ...away, opacity: 0, scale: 0.8 }, { ...away, opacity: 1, scale: 1 }], { duration: 340, delay: turn * LAND, easing: 'cubic-bezier(0.2, 0.7, 0.2, 1)', fill: 'backwards' });
      el.animate([away, home], { duration: SORT, delay: sorted + i * 55, easing: 'cubic-bezier(0.5, 0, 0.15, 1)', fill: 'backwards', composite: 'replace' });
    });
    titles.forEach((el, i) => show(el, { translate: '0 8px' }, sorted + SORT * 0.75 + i * 110, 500));
  };
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
    board.classList.add('wait');
    const small = matchMedia('(max-width: 760px)').matches; // on a phone the board is taller than the screen, so each group comes in when you reach it
    if (small) titles.concat(notes).forEach((el) => { el.style.opacity = 0; });
    const watch = new IntersectionObserver((seen) => seen.forEach(({ isIntersecting, target }) => {
      if (!isIntersecting) return;
      watch.unobserve(target);
      if (!small) return play();
      board.classList.remove('wait');
      [...target.querySelectorAll('h3, li')].forEach((el, i) => { el.style.opacity = ''; show(el, { translate: `${i % 2 ? 22 : -22}px 10px`, rotate: `${i ? (i % 2 ? 4 : -4) : 0}deg` }, i * 130, 620); });
    }), { threshold: small ? 0.25 : 0.55 });
    (small ? [...board.children] : [board]).forEach((el) => watch.observe(el));
  }
}

// Before and after: the old screen, a comment about it, the new screen, then both side by side
document.querySelectorAll('.swap').forEach((stage) => {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const q = (s) => stage.querySelector(s);
  const was = q('.was .scr'), now = q('.new .scr'), mark = q('.mark'), remark = q('.remark'), again = q('.again');
  const captions = [...stage.querySelectorAll('figcaption')];
  const small = matchMedia('(max-width: 760px)').matches;
  const soft = 'cubic-bezier(0.2, 0.7, 0.2, 1)', both = 'both';
  let running = [];

  const play = async () => {
    running.forEach((a) => a.cancel());
    stage.classList.remove('wait');
    stage.classList.add('playing');
    const box = stage.getBoundingClientRect();
    // Both screens start in the middle, bigger, with the new one on top of the old one
    const middle = (el) => {
      const r = el.getBoundingClientRect(), by = Math.min(1.42, (box.height - 44) / r.height);
      return `translate(${box.left + box.width / 2 - r.left - r.width / 2}px, ${box.top + box.height / 2 - r.top - r.height / 2}px) scale(${by})`;
    };
    const a = middle(was), b = middle(now);
    const S = { come: 0, mark: 1100, say: 1450, read: 4700, turn: 5050, look: 6150, split: 7500 }; // when each part starts, in milliseconds
    const run = (el, frames, delay, duration, easing = soft) => { const x = el.animate(frames, { delay, duration, easing, fill: both }); running.push(x); return x; };
    running = [];
    q('.was').style.zIndex = 1; q('.new').style.zIndex = 2;
    run(was, [{ opacity: 0 }, { opacity: 1 }], S.come, 600);
    run(mark, [{ opacity: 0, scale: 1.04 }, { opacity: 1, scale: 1 }], S.mark, 400);
    run(remark, [{ opacity: 0, scale: 0.5 }, { opacity: 1, scale: 1.03, offset: 0.65 }, { opacity: 1, scale: 1 }], S.say, 460, 'ease-out');
    [mark, remark].forEach((el) => el.animate([{ opacity: 1 }, { opacity: 0 }], { delay: S.read, duration: 320, easing: 'ease-in', fill: 'forwards' }).finished.catch(() => {}));
    running.push(...mark.getAnimations(), ...remark.getAnimations());
    run(now, [{ clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0% 0 0)' }], S.turn, 950, 'cubic-bezier(0.5, 0, 0.2, 1)');
    run(was, [{ transform: a }, { transform: 'none' }], S.split, 1000, 'cubic-bezier(0.5, 0, 0.15, 1)');
    const last = run(now, [{ transform: b }, { transform: 'none' }], S.split, 1000, 'cubic-bezier(0.5, 0, 0.15, 1)');
    captions.forEach((el, i) => run(el, [{ opacity: 0 }, { opacity: 1 }], S.split + 800 + i * 120, 450));
    try { await last.finished; } catch { return; }
    stage.classList.remove('playing');
  };

  if (small) { // on a phone it reads like a thread: the old screen, the comment, the new screen
    const parts = [q('.was'), remark, q('.new')];
    const watch = new IntersectionObserver((seen) => seen.forEach(({ isIntersecting, target }) => {
      if (!isIntersecting) return;
      watch.unobserve(target);
      target.style.opacity = '';
      target.animate([{ opacity: 0, ...(target === remark ? { scale: 0.6 } : { translate: '0 14px' }) }, { opacity: 1 }], { duration: target === remark ? 420 : 620, delay: target === remark ? 500 : 0, easing: soft, fill: 'backwards' });
    }), { threshold: 0.4 });
    parts.forEach((el) => { el.style.opacity = 0; watch.observe(el); });
    return;
  }
  stage.classList.add('wait');
  again.addEventListener('click', play);
  new IntersectionObserver((seen, watch) => {
    if (!seen.some((e) => e.isIntersecting)) return;
    watch.disconnect();
    const pics = [...stage.querySelectorAll('.scr img')];
    pics.forEach((p) => { p.loading = 'eager'; });
    Promise.all(pics.map((p) => p.decode().catch(() => {}))).then(play);
  }, { threshold: 0.6 }).observe(stage);
});

// Dub-E: the eyes follow your mouse, and a click gets a little hop and a wave. (Waking up when the page opens is in the styles file.)
{
  const dube = document.querySelector('.dube');
  const part = (s) => dube.querySelector(s);
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const look = part('.look'), grin = part('.grin'), face = part('.lid');
    let asked = 0;
    addEventListener('pointermove', (e) => {
      if (e.pointerType === 'touch' || asked) return;
      asked = requestAnimationFrame(() => {
        asked = 0;
        const r = face.getBoundingClientRect();
        if (r.bottom < 0) return;
        const x = e.clientX - r.left - r.width / 2, y = e.clientY - r.top - r.height * 0.4, far = Math.hypot(x, y) || 1;
        const pull = Math.min(1, far / 260); // the closer the mouse, the smaller the look
        look.style.translate = `${x / far * pull * 20}px ${y / far * pull * 11}px`;
        grin.style.translate = `${x / far * pull * 8}px ${y / far * pull * 4}px`;
      });
    }, { passive: true });
    let busy = false;
    dube.addEventListener('click', () => {
      if (busy) return;
      busy = true;
      const ease = 'ease-in-out';
      part('.hop').animate([{ transform: 'none' }, { transform: 'translateY(-16px)', offset: 0.45 }, { transform: 'none' }], { duration: 420, easing: 'cubic-bezier(0.3, 0, 0.4, 1)' });
      part('.ground').animate([{ opacity: 1 }, { opacity: 0.5, offset: 0.45 }, { opacity: 1 }], { duration: 420 });
      part('.open').animate([{ transform: 'none' }, { transform: 'scaleY(0.22)', offset: 0.2 }, { transform: 'scaleY(0.22)', offset: 0.75 }, { transform: 'none' }], { duration: 800, easing: ease });
      part('.wave').animate([{ transform: 'none' }, { transform: 'rotate(18deg)' }], { duration: 210, iterations: 6, direction: 'alternate', easing: ease }).finished.finally(() => { busy = false; });
    });
  }
}

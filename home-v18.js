// The front page. Left: your name and a word that pixelates into the next one.
// Right: a user story that types itself, until the same cursor that said hi accepts the suggestion on "fill a role". Pointing at a page in the menu changes the story.
const WORDS = ['hackathon director', 'product builder', 'storyteller', 'creative thinker']; // change these any time
const EVERY = 3200;        // how long each word stays, in milliseconds
const SLIP = 'fill a role'; // typed first, underlined in yellow, then swapped for the suggestion
const SPEED = 0.3;            // typing speed: smaller is faster, 1 is a slow, careful typist
const TIP = 'try instead';  // the small words on the suggestion
const WHO = ['recruiter', 'product manager', 'student'];
// What each person wants from each page. Point at a page in the menu to change the page, scroll to change the person
const STORIES = {
  recruiter: {
    about: ['meet Shinaya', 'I can get to know the person behind the resume'],
    experience: ['see what she’s led', 'I can trust her to bring people together'],
    projects: ['follow a project from problem to result', 'I can see how she makes decisions'],
    resume: ['review her resume', 'I have the full picture on one page'],
  },
  'product manager': {
    about: ['understand her background', 'I can see what she’d bring to my team'],
    experience: ['review how she leads', 'I can see how she works across teams'],
    projects: ['review her product decisions', 'I can see how she weighs trade‑offs'],
    resume: ['review her qualifications', 'I can assess her fit for the role'],
  },
  student: {
    about: ['get to know Shinaya', 'I have a friendly face on campus'],
    experience: ['see how she got involved', 'I know where to start, too'],
    projects: ['see what she’s building', 'I can get ideas for my own project'],
    resume: ['look at her resume', 'I can get mine ready for the career fair'],
  },
};
const COLORS = { about: '#2B73A5', experience: '#7859C2', projects: '#B65530', resume: '#287B5E' };
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/* The word under your name */
let wordIn = () => {};
const pixels = () => {
  const box = document.querySelector('.ld-word'), canvas = box.querySelector('canvas'), ctx = canvas.getContext('2d');
  const small = document.createElement('canvas'), sctx = small.getContext('2d');
  const up = (w) => w.toUpperCase();
  let n = 0, W, H, D, font, ink, gap;
  const size = () => {
    const css = getComputedStyle(box);
    D = Math.min(3, devicePixelRatio || 1);
    font = `${css.fontWeight} ${parseFloat(css.fontSize) * D}px ${css.fontFamily}`;
    ink = css.color;
    gap = css.letterSpacing === 'normal' ? '0px' : `${parseFloat(css.letterSpacing) * D}px`;
    ctx.font = font; ctx.letterSpacing = gap;
    W = Math.ceil(Math.max(...WORDS.map((w) => ctx.measureText(up(w)).width)) + 8 * D);
    H = Math.ceil(parseFloat(css.fontSize) * 1.5 * D);
    canvas.width = W; canvas.height = H;
    canvas.style.width = `${W / D}px`; canvas.style.height = `${H / D}px`;
    draw(WORDS[n], 1);
  };
  // Draws the word tiny, then blows it back up with hard edges, so it turns into blocks
  const draw = (word, block) => {
    const b = block === 1 ? 1 : block * D, w = Math.ceil(W / b), h = Math.ceil(H / b);
    small.width = w; small.height = h;
    sctx.setTransform(1 / b, 0, 0, 1 / b, 0, 0);
    sctx.font = font; sctx.letterSpacing = gap; sctx.fillStyle = ink; sctx.textBaseline = 'middle';
    sctx.fillText(up(word), 0, H / 2);
    ctx.clearRect(0, 0, W, H);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(small, 0, 0, w, h, 0, 0, w * b, h * b);
  };
  size();
  addEventListener('resize', size);
  if (calm) return;
  // Arrives the same way it changes: from blocks into a word
  let t = 0;
  wordIn = async (still) => {
    clearTimeout(t);
    n = 0;
    if (still) { draw(WORDS[0], 1); box.style.opacity = 1; t = setTimeout(next, EVERY); return; }
    for (const b of [9, 7, 5, 3, 2, 1]) { draw(WORDS[0], b); box.style.opacity = 1; await sleep(70); }
    clearTimeout(t);
    t = setTimeout(next, EVERY);
  };
  const next = async () => {
    if (!document.hidden) {
      const from = WORDS[n];
      n = (n + 1) % WORDS.length;
      for (const [w, b] of [[from, 2], [from, 3], [from, 5], [from, 7], [WORDS[n], 7], [WORDS[n], 5], [WORDS[n], 3], [WORDS[n], 2], [WORDS[n], 1]]) { draw(w, b); await sleep(48); }
    }
    clearTimeout(t);
    t = setTimeout(next, EVERY);
  };
};

/* The user story */
const story = document.querySelector('.ld-story'), who = story.querySelector('button'), tail = story.querySelector('.ld-tail');
const segs = [...story.querySelectorAll('[data-s]')], want = segs[3];
const caret = document.createElement('i');
caret.className = 'ld-caret';
let job = 0, me = 0, page = 'about', helpers = [];
const texts = (w) => { const [a, y] = STORIES[WHO[me]][page]; return ['As a ', WHO[me], ', I want to ', w ?? a, ' so that ', `${y}.`]; };
const put = (i, t) => { segs[i].textContent = t; segs[i].append(caret); };
const plain = (i, t) => { segs[i].textContent = t; };
const link = (on) => { if (on) { want.href = LINKS[page]; want.target = page === 'resume' ? '_blank' : ''; } else want.removeAttribute('href'); };
const color = () => { story.style.setProperty('--c', COLORS[page]); };
const clean = () => { helpers.forEach((h) => h.remove()); helpers = []; want.classList.remove('hmm', 'good'); };

// People type in quick bursts, slow down between words, and stop to think at a comma
const beat = (c, next) => SPEED * (
  c === ',' ? 230 + Math.random() * 90
  : c === ' ' ? 40 + Math.random() * 65 + (Math.random() < 0.12 ? 130 : 0)
  : next === ' ' ? 36 + Math.random() * 30
  : 24 + Math.random() * 40 + (Math.random() < 0.05 ? 70 : 0));
const SLIPUP = ['know', 'knwo']; // one small typo, caught and fixed right away

// The one cursor on the page: it draws the box, says hi, waits by your name, then comes over to fix "fill a role"
let guide = null;
const leave = () => {
  if (!guide) return;
  const { C } = guide;
  guide = null;
  C.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 320, fill: 'forwards' }).finished.then(() => C.remove()).catch(() => {});
};

const begin = async () => {
  const id = ++job, T = texts(SLIP), live = () => id === job;
  clean(); color(); link(false);
  if (calm) { texts().forEach((t, i) => plain(i, t)); who.classList.add('set'); return link(true); }
  for (let i = 0; i < T.length; i++) {
    if (i) plain(i - 1, T[i - 1]);
    const at = T[i].indexOf(` ${SLIPUP[0]} `) + 1;
    for (let k = 1; k <= T[i].length; k++) {
      if (at && k === at + 3) { // the typo: "knwo", a pause, two steps back
        for (const n of [3, 4]) { put(i, T[i].slice(0, at) + SLIPUP[1].slice(0, n)); await sleep(30); if (!live()) return; }
        await sleep(150); if (!live()) return;
        for (const n of [3, 2]) { put(i, T[i].slice(0, at) + SLIPUP[1].slice(0, n)); await sleep(60); if (!live()) return; }
        await sleep(50); if (!live()) return;
      }
      put(i, T[i].slice(0, k));
      await sleep(beat(T[i][k - 1], T[i][k]));
      if (!live()) return;
    }
    if (i === 1) who.classList.add('set');
    if (i === 3) { want.classList.add('hmm'); await sleep(110); if (!live()) return; }
  }
  await sleep(60);
  if (!live()) return;
  tabs.enter(true); // the story is typed, so now the pages can come in

  // The cursor comes over to the underlined words
  if (!guide) return;
  await guide.greeted; if (!live() || !guide) return;
  guide.C.classList.add('hush');
  await sleep(200); if (!live() || !guide) return;
  const go = guide;
  // It slows down as it arrives, and takes a slightly curved way, like a hand would
  const walk = async (to, least, most) => {
    const from = go.at, far = Math.hypot(to[0] - from[0], to[1] - from[1]), arc = Math.min(34, far * 0.09);
    await go.run(Math.max(least, Math.min(most, 420 + far * 0.9)), (t) => { const k = go.soft(t); go.place(from[0] + (to[0] - from[0]) * k, from[1] + (to[1] - from[1]) * k + Math.sin(k * Math.PI) * arc); });
    go.at = to;
  };
  const fix = texts()[3], r = want.getClientRects()[0];
  await walk([r.left + r.width * 0.55, r.top + r.height * 0.62], 620, 980);
  if (!live()) return;
  await sleep(140); if (!live()) return;

  // Only once it's resting on them does the suggestion pop up above
  const s = story.getBoundingClientRect(), w = want.getClientRects()[0], card = document.createElement('span');
  card.className = 'ld-tip'; card.setAttribute('aria-hidden', 'true');
  card.innerHTML = `<small>${TIP}</small><b>${fix}</b>`;
  helpers = [card];
  story.append(card);
  card.style.left = `${Math.max(0, Math.min(w.left - s.left - 14, s.width - card.offsetWidth))}px`;
  card.style.top = `${w.top - s.top - card.offsetHeight - 10}px`;
  card.animate([{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }], { duration: 260, easing: 'ease-out' });
  await sleep(480); if (!live()) return;

  // Then a short move up to take it
  const pill = card.querySelector('b'), p = pill.getBoundingClientRect();
  await walk([p.left + p.width * 0.6, p.top + p.height * 0.55], 380, 480);
  if (!live()) return;
  pill.classList.add('over');
  await sleep(230); if (!live()) return;
  pill.classList.add('down');
  guide?.C.classList.add('press');
  await sleep(120); if (!live()) return;
  pill.classList.remove('down');
  guide?.C.classList.remove('press');
  await want.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 130, fill: 'forwards' }).finished;
  if (!live()) return want.getAnimations().forEach((a) => a.cancel());
  want.getAnimations().forEach((a) => a.cancel());
  plain(3, fix);
  want.classList.replace('hmm', 'good');
  want.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 260 });
  card.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 240, delay: 120, fill: 'both' });
  await sleep(700); if (!live()) return;
  leave();
  await sleep(200); if (!live()) return;
  clean();
  link(true);
  intro = 0;
};

// The page or the person changed: the words fade across, nothing is retyped
const swap = async (dir) => {
  tabs.enter(true); // in case someone picks before the typing is done
  const id = ++job, half = !who.classList.contains('set') || !segs[5].textContent.endsWith('.');
  leave(); clean(); caret.remove(); link(false);
  if (dir) turn(dir); else plain(1, WHO[me]);
  who.classList.add('set');
  const T = texts();
  tail.getAnimations().forEach((a) => a.cancel());
  if (!calm && !half) { await tail.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 150, easing: 'ease-in', fill: 'forwards' }).finished.catch(() => {}); if (id !== job) return; }
  tail.getAnimations().forEach((a) => a.cancel());
  color();
  [0, 2, 3, 4, 5].forEach((i) => plain(i, T[i]));
  link(true);
  if (!calm) tail.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 320, easing: 'ease-out' });
};
// The person rolls up or down like a small dial
const turn = (dir) => {
  const slot = who.querySelector('.ld-slot'), a = segs[1], w0 = slot.offsetWidth;
  slot.querySelectorAll('.old').forEach((o) => o.remove());
  const old = document.createElement('span');
  old.className = 'old'; old.textContent = a.textContent;
  a.textContent = WHO[me];
  if (calm) return;
  const w1 = a.offsetWidth;
  slot.append(old);
  const o = { duration: 340, easing: 'cubic-bezier(0.3, 0.9, 0.3, 1)' };
  slot.animate([{ width: `${w0}px` }, { width: `${w1}px` }], o);
  a.animate([{ transform: `translateY(${dir * 90}%)`, opacity: 0 }, { transform: 'none', opacity: 1 }], o);
  old.animate([{ transform: 'none', opacity: 1 }, { transform: `translateY(${dir * -90}%)`, opacity: 0 }], { ...o, fill: 'forwards' }).finished.then(() => old.remove()).catch(() => {});
};
const roll = (dir) => { me = (me + dir + WHO.length) % WHO.length; swap(dir); };
who.addEventListener('click', () => roll(1));
who.addEventListener('keydown', (e) => { const d = { ArrowDown: 1, ArrowUp: -1 }[e.key]; if (d) { e.preventDefault(); roll(d); } });
// Scroll anywhere to change the person. On a very short window, where the page itself scrolls, only over the word. One notch, or one swipe on a trackpad, moves one step
let push = 0, rest = 0, quiet = 0;
addEventListener('wheel', (e) => {
  const fits = document.documentElement.scrollHeight <= innerHeight + 2;
  if (e.ctrlKey || (!fits && !who.contains(e.target))) return;
  e.preventDefault();
  clearTimeout(quiet);
  quiet = setTimeout(() => { push = 0; rest = 0; }, 160);
  if (Date.now() < rest) return;
  push += e.deltaY;
  if (Math.abs(push) > 24) { roll(Math.sign(push)); push = 0; rest = Date.now() + 520; }
}, { passive: false });
let y0 = null;
who.addEventListener('touchstart', (e) => { y0 = e.touches[0].clientY; }, { passive: true });
who.addEventListener('touchmove', (e) => { const d = y0 - e.touches[0].clientY; if (Math.abs(d) > 20) { roll(Math.sign(d)); y0 = e.touches[0].clientY; } }, { passive: true });

/* The pages, in the menu at the top (menu-v7.js). Pointing at one changes the story, and the project card comes in when the story is typed */
const tabs = (() => {
  const key = (a) => a.textContent.trim().toLowerCase(), links = siteMenu.links.filter((a) => STORIES.recruiter[key(a)]);
  const card = document.querySelector('.peek');
  const point = (a) => {
    const p = key(a);
    if (p !== page || !segs[5].textContent.endsWith('.') || want.classList.contains('hmm')) { page = p; swap(); }
  };
  links.forEach((a) => {
    a.style.setProperty('--c', COLORS[key(a)]);
    a.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') point(a); });
    a.addEventListener('focus', () => { if (a.matches(':focus-visible')) point(a); });
  });
  return {
    links: Object.fromEntries(links.map((a) => [key(a), a.getAttribute('href')])),
    hide: () => card.classList.remove('in'),
    enter: () => card.classList.add('in'),
  };
})();
const LINKS = tabs.links;
// Makes room for the longest story, so the pages never move when it changes
const room = () => {
  const copy = story.cloneNode(true), parts = [...copy.querySelectorAll('[data-s]')];
  copy.querySelectorAll('.ld-tip, .ld-caret, .old').forEach((x) => x.remove());
  copy.setAttribute('aria-hidden', 'true');
  copy.style.cssText = `position: absolute; visibility: hidden; min-height: 0; width: ${story.clientWidth}px;`;
  story.after(copy);
  let most = 0;
  WHO.forEach((w) => Object.values(STORIES[w]).forEach(([a, y]) => {
    ['As a ', w, ', I want to ', a, ' so that ', `${y}.`].forEach((t, i) => { parts[i].textContent = t; });
    most = Math.max(most, copy.offsetHeight);
  }));
  copy.remove();
  story.style.minHeight = `${Math.ceil(most)}px`;
};
addEventListener('resize', room);

/* The way in: a cursor clicks "New document" in the middle of an empty page, and a short loading bar fills.
   Then my name, the menu, and the project fade in together, and only the story types. A click anywhere skips to the end. */
const HELLO = 'welcome!', NAME = 'Shinaya Hu';
const name = document.querySelector('.ld h1'), wordBox = document.querySelector('.ld-word');
const ARROW = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4.500 3.200l5.200 16.300 3-6.900 6.900-3z" fill="currentColor" stroke="#fff" stroke-width="1.600" stroke-linejoin="round"/></svg>';
let entry = 0, intro = 0; // intro is the story that's still playing ('soon' before it starts), so a click knows what to skip
const soft = (t) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);
const fade = (el, ms = 420, y = 8) => el.animate([{ opacity: 0, transform: `translateY(${y}px)` }, { opacity: 1, transform: 'none' }], { duration: ms, easing: 'cubic-bezier(0.2, 0.7, 0.2, 1)', fill: 'backwards' });

const makeCursor = (ok) => {
  const C = document.createElement('div');
  C.className = 'ld-who'; C.setAttribute('aria-hidden', 'true'); C.innerHTML = `${ARROW}<b></b>`;
  C.style.opacity = 0; C.style.zIndex = 60;
  document.body.append(C);
  const tag = C.querySelector('b');
  const place = (x, y) => { C.style.transform = `translate(${x}px, ${y}px)`; tag.style.transform = `translate(${-Math.max(0, x + 30 + tag.offsetWidth - innerWidth)}px, ${y > innerHeight - 90 ? -44 : 0}px)`; };
  const run = (ms, step) => new Promise((done) => {
    const t0 = performance.now();
    const f = (now) => { if (!ok()) return done(); const t = Math.min(1, Math.max(0, (now - t0) / ms)); step(t); if (t < 1) requestAnimationFrame(f); else done(); };
    requestAnimationFrame(f);
  });
  return { C, tag, place, run, soft, at: [0, 0] };
};
const glideTo = (me, to, ms, arc = 26) => { const from = me.at; me.at = to; return me.run(ms, (t) => { const q = soft(t); me.place(from[0] + (to[0] - from[0]) * q, from[1] + (to[1] - from[1]) * q - Math.sin(q * Math.PI) * arc); }); };

// Click, then load
const opening = async (ok, me) => {
  const box = document.createElement('div');
  box.className = 'nd'; box.setAttribute('aria-hidden', 'true');
  box.innerHTML = '<span><svg viewBox="0 0 20 20"><path d="M11.5 2.5h-6A1.5 1.5 0 0 0 4 4v12a1.500 1.500 0 0 0 1.500 1.500h9A1.500 1.500 0 0 0 16 16V7z"/><path d="M11.500 2.500V7H16M10 9.800v4.600M7.700 12.100h4.600"/></svg>New document</span><i><u></u></i>';
  document.body.append(box);
  const label = box.querySelector('span'), bar = box.querySelector('i'), fill = bar.querySelector('u');
  label.animate([{ opacity: 0, scale: 0.94 }, { opacity: 1, scale: 1 }], { duration: 260, easing: 'ease-out', fill: 'backwards' });
  const r = label.getBoundingClientRect(), to = [r.left + r.width * 0.68, r.top + r.height * 0.6];
  me.at = [to[0] + 120, to[1] + 105];
  me.place(...me.at);
  await me.run(140, () => {}); if (!ok()) return box;
  me.C.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 180 }); me.C.style.opacity = 1;
  await glideTo(me, to, 480, 10); if (!ok()) return box;
  label.classList.add('over');
  await sleep(130); if (!ok()) return box;
  label.classList.add('down'); me.C.classList.add('press');
  await sleep(120); if (!ok()) return box;
  label.classList.remove('down'); me.C.classList.remove('press');
  label.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 160, fill: 'forwards' });
  bar.animate([{ opacity: 0, width: '60px' }, { opacity: 1, width: `${bar.offsetWidth}px` }], { duration: 200, easing: 'ease-out', fill: 'forwards' });
  await sleep(140); if (!ok()) return box;
  await fill.animate([{ transform: 'scaleX(0)' }, { transform: 'scaleX(0.38)', offset: 0.3, easing: 'ease-in-out' }, { transform: 'scaleX(0.52)', offset: 0.55, easing: 'ease-in' }, { transform: 'scaleX(1)' }], { duration: 620, fill: 'forwards' }).finished;
  await sleep(90);
  return box;
};
const sayHi = async (me, ok) => {
  const n = name.getBoundingClientRect(), small = innerWidth <= 760;
  await glideTo(me, small ? [n.left + 214, n.bottom - 8] : [n.left + 196, n.bottom + 62], 720, 30); if (!ok()) return;
  me.C.classList.add('talk');
  me.tag.animate([{ opacity: 0, scale: 0.6 }, { opacity: 1, scale: 1 }], { duration: 240, easing: 'cubic-bezier(0.3, 1.4, 0.5, 1)' });
  for (const c of HELLO) { me.tag.textContent += c; await sleep(24); if (!ok()) return; }
  await sleep(800);
};

// Coming back from another page, or after a click to skip: everything is simply in place
const settle = (skipped) => {
  leave();
  intro = 0;
  document.querySelectorAll('.nd, .ld-who').forEach((x) => x.remove());
  siteMenu.enter();
  name.textContent = NAME;
  name.style.minHeight = '';
  const id = ++entry;
  job++;
  wordIn(true);
  clean(); caret.remove(); color();
  texts().forEach((t, i) => plain(i, t));
  who.classList.add('set');
  link(true);
  tabs.enter();
  if (!calm && !skipped) document.querySelector('.ld').animate([{ opacity: 0 }, { opacity: 1 }], { duration: 380, easing: 'ease-out' });
  return id;
};
const clear = () => {
  document.querySelectorAll('.nd, .ld-who').forEach((x) => x.remove());
  guide = null; page = 'about'; me = 0; job++;
  clean(); caret.remove(); tabs.hide();
  menu.classList.add('hush');
  who.classList.remove('set');
  segs.forEach((x) => { x.textContent = ''; });
  name.style.minHeight = ''; name.textContent = NAME;
  name.setAttribute('aria-label', NAME);
  name.style.minHeight = `${name.offsetHeight}px`;
  name.textContent = '';
  wordBox.style.opacity = 0;
};
const showMenu = () => { siteMenu.enter(); menu.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 400 }); };
const play = async () => {
  const id = ++entry, ok = () => id === entry;
  scrollTo(0, 0);
  clear();
  if (calm) { settle(); return; }
  intro = 'soon';
  const cur = makeCursor(ok), box = await opening(ok, cur);
  if (!ok()) { box.remove(); return; }
  box.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 200, fill: 'forwards' }).finished.then(() => box.remove()).catch(() => box.remove());
  guide = cur;
  showMenu();
  name.textContent = NAME; name.style.minHeight = '';
  fade(name);
  wordIn();
  setTimeout(() => { if (ok()) tabs.enter(); }, 650); // the project card comes in a beat later, as its own part of the page
  await sleep(300);
  if (!ok()) return;
  cur.greeted = sayHi(cur, () => ok() && guide === cur);
  begin();
  intro = job;
};
// Skip: a click anywhere that isn't a link or a button, or Esc
const skip = () => { if (intro && (intro === 'soon' || intro === job)) settle(true); };
addEventListener('pointerdown', (e) => { if (!e.target.closest('a[href], button')) skip(); });
addEventListener('keydown', (e) => { if (e.key === 'Escape') skip(); });
document.fonts.load('500 20px "Hanken Grotesk"').then(() => document.fonts.ready).then(() => { document.documentElement.classList.add('ld-ready'); pixels(); room();
  // The opening plays once per visit. Refreshing plays it again
  let seen = false;
  try { seen = !!sessionStorage.getItem('landed'); sessionStorage.setItem('landed', '1'); } catch { /* storage is off */ }
  const reload = performance.getEntriesByType('navigation')[0]?.type === 'reload';
  if ((seen && !reload) || location.hash) settle(); else play();
});

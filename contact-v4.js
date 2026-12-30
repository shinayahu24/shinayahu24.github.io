// Contact page: a line of words that pixelate into each other, two big links, a cursor that points them out, and a quiet copy button
const PHRASES = ['let’s chat!', 'reach out!', 'get in touch!', 'coffee chat?', 'let’s make something!']; // change these any time
const EVERY = 3200; // how long each one stays, in milliseconds

const page = document.querySelector('.hey'), ways = [...page.querySelectorAll('.hey-way')];
const cursor = page.querySelector('.hey-cursor'), bubble = cursor.querySelector('b'), words = bubble.querySelector('span');
const copy = page.querySelector('.hey-copy'), address = page.querySelector('.hey-id'), said = page.querySelector('.said');
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/* The words at the top. They turn into blocks and into each other, the same way as on the front page */
const pixels = async () => {
  const box = page.querySelector('.hey-word'), canvas = box.querySelector('canvas'), ctx = canvas.getContext('2d');
  const small = document.createElement('canvas'), sctx = small.getContext('2d');
  let n = 0, W, H, D, font, ink, gap;
  // Draws the words tiny, then blows them back up with hard edges, so they turn into blocks
  const draw = (text, block) => {
    const b = block === 1 ? 1 : block * D, w = Math.ceil(W / b), h = Math.ceil(H / b);
    small.width = w; small.height = h;
    sctx.setTransform(1 / b, 0, 0, 1 / b, 0, 0);
    sctx.font = font; sctx.letterSpacing = gap; sctx.fillStyle = ink; sctx.textBaseline = 'middle';
    sctx.fillText(text.toUpperCase(), 0, H / 2);
    ctx.clearRect(0, 0, W, H);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(small, 0, 0, w, h, 0, 0, w * b, h * b);
  };
  const size = () => {
    const css = getComputedStyle(box);
    D = Math.min(3, devicePixelRatio || 1);
    font = `${css.fontWeight} ${parseFloat(css.fontSize) * D}px ${css.fontFamily}`;
    ink = css.color;
    gap = `${parseFloat(css.letterSpacing) * D || 0}px`;
    ctx.font = font; ctx.letterSpacing = gap;
    W = Math.ceil(Math.max(...PHRASES.map((t) => ctx.measureText(t.toUpperCase()).width)) + 8 * D);
    H = Math.ceil(parseFloat(css.fontSize) * 1.5 * D);
    canvas.width = W; canvas.height = H;
    canvas.style.width = `${W / D}px`; canvas.style.height = `${H / D}px`;
    draw(PHRASES[n], 1);
  };
  size();
  addEventListener('resize', size);
  if (calm) return;
  for (;;) {
    await sleep(EVERY);
    if (document.hidden) continue;
    const from = PHRASES[n];
    n = (n + 1) % PHRASES.length;
    for (const [t, b] of [[from, 2], [from, 3], [from, 5], [from, 7], [PHRASES[n], 7], [PHRASES[n], 5], [PHRASES[n], 3], [PHRASES[n], 2], [PHRASES[n], 1]]) { draw(t, b); await sleep(48); }
  }
};

/* The cursor */
let busy = false, on = null;
const place = () => {
  if (!on) return;
  const p = page.getBoundingClientRect(), r = on.querySelector('.hey-big').getBoundingClientRect(), x = r.right - p.left + 4;
  cursor.classList.toggle('flip', p.left + x + bubble.offsetWidth + 30 > innerWidth);
  cursor.style.transform = `translate(${x}px, ${r.top - p.top + r.height * (innerWidth < 760 ? 0.08 : 0.32)}px)`;
};
const point = (way) => {
  on = way;
  ways.forEach((w) => w.classList.toggle('on', w === way));
  cursor.classList.toggle('here', !!way);
  if (way) { words.textContent = way.dataset.say; place(); }
};
addEventListener('resize', place);
let touring = true; // until someone points at something themselves
ways.forEach((w) => {
  w.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') { touring = false; point(w); } });
  w.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse' && !busy) point(null); });
  w.addEventListener('focusin', (e) => { if (e.target.matches(':focus-visible')) { touring = false; point(w); } });
  w.addEventListener('focusout', () => { if (!busy && !w.matches(':hover')) point(null); });
});
// It points out both once, then leaves
const tour = async () => {
  await sleep(calm ? 0 : 900);
  cursor.style.transition = 'none';
  cursor.style.transform = `translate(${Math.min(page.offsetWidth * 0.6, 520)}px, ${page.offsetHeight}px)`;
  cursor.getBoundingClientRect();
  cursor.style.transition = '';
  for (const w of [...ways, null]) { if (!touring) return; point(w); await sleep(2300); }
};

/* Copying: the address gets selected, two keys press, and a check appears. Nothing on the page moves */
const copyText = async (text) => {
  try { await navigator.clipboard.writeText(text); return true; } catch {
    // Older browsers, and pages shown inside another page, may block the first way
    const box = document.createElement('textarea');
    box.value = text;
    box.style.cssText = 'position: fixed; opacity: 0;';
    document.body.append(box);
    box.select();
    const worked = document.execCommand('copy');
    box.remove();
    copy.focus({ preventScroll: true });
    return worked;
  }
};
const KEYS = /Mac|iPhone|iPad/.test(navigator.platform)
  ? '<i><svg viewBox="0 0 24 24"><path d="M9 9h6v6H9zM9 9H6.5A2.5 2.5 0 1 1 9 6.5zM15 9V6.5A2.5 2.5 0 1 1 17.5 9zM15 15h2.5A2.5 2.5 0 1 1 15 17.5zM9 15v2.5A2.5 2.5 0 1 1 6.5 15z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/></svg></i><i>C</i>'
  : '<i>Ctrl</i><i>C</i>';
copy.addEventListener('click', async () => {
  if (busy || !await copyText(address.textContent)) return;
  busy = true; touring = false;
  said.textContent = 'Email copied';
  const keys = document.createElement('span');
  keys.className = 'hey-keys';
  keys.setAttribute('aria-hidden', 'true');
  keys.innerHTML = KEYS;
  address.parentNode.append(keys);
  keys.getBoundingClientRect();
  keys.classList.add('in');
  address.classList.add('sel');
  await sleep(260); keys.classList.add('press');
  await sleep(150); copy.classList.add('done');
  await sleep(230); keys.classList.remove('press');
  await sleep(750); keys.classList.remove('in'); address.classList.remove('sel');
  await sleep(900); keys.remove(); copy.classList.remove('done'); said.textContent = '';
  await sleep(350); busy = false;
  if (on && !on.matches(':hover, :focus-within')) point(null);
});
address.addEventListener('click', () => { if (!getSelection().toString()) copy.click(); }); // the address copies too, unless someone is selecting it

document.fonts.ready.then(() => { pixels(); tour(); });

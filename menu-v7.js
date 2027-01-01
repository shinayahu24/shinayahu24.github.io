// The menu: plain words in the center, at the top of every page. Scroll down and the others tuck in
// behind the page you're on, so only its name is left. Back at the top, or when you point at (or tap) it, they slide out again.
const menu = document.querySelector('.ld-menu');
const siteMenu = (() => {
  const LONG = 480;            // how long it takes to open, in milliseconds
  const FOLD = 70, FULL = 24;  // folds after scrolling this far down, and opens again this close to the top
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const word = menu.querySelector('button'), name = word.querySelector('span'), bar = menu.querySelector('.ld-bar'), links = [...menu.querySelectorAll('a')];
  const cut = (t) => Math.max(0, Math.min(1, t));
  const ease = (t) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);
  // One small dot marks the page you're on, and glides to each page you point at
  const dot = bar.appendChild(Object.assign(document.createElement('i'), { className: 'ld-glide' }));
  const here = links.find((a) => a.hasAttribute('aria-current'));
  const glide = (a, jump) => {
    if (!a) return dot.classList.remove('on');
    if (jump || !dot.classList.contains('on')) dot.style.transition = 'none';
    dot.style.transform = `translate(${a.offsetLeft + a.offsetWidth / 2}px, ${a.offsetTop + a.offsetHeight - 7}px)`;
    dot.offsetWidth;
    dot.style.transition = '';
    dot.classList.add('on');
  };
  let k = 0, goal = 0, ticking = false, clock = 0, shut = 0;
  let down = false, asked = false, from = 0, opened = -1e4; // scrolled down, opened by pointing or tapping, and where the page was at that moment

  // Everything is drawn from one number, 0 (folded) to 1 (open), so it can turn around halfway without a jump
  const draw = () => {
    const q = ease(k), f = cut((k - 0.2) / 0.5);
    const middle = bar.offsetWidth / 2 + name.offsetLeft + name.offsetWidth / 2 - word.offsetWidth / 2; // where the one word rests when folded
    links.forEach((a) => {
      const w = a.firstChild, far = middle - a.offsetLeft - a.offsetWidth / 2;
      w.style.transform = k < 1 ? `translateX(${(1 - q) * far * (a === here ? 1 : 0.6)}px)` : '';
      w.style.opacity = a === here ? 1 : f * f * (3 - 2 * f);
    });
    word.style.opacity = cut(1 - k / 0.45);
    menu.classList.toggle('busy', k > 0);
  };
  const tick = (now) => {
    const dt = Math.min(40, now - clock) / LONG;
    clock = now;
    k = goal ? Math.min(1, k + dt) : Math.max(0, k - dt * 1.2);
    draw();
    if (k !== goal) requestAnimationFrame(tick); else ticking = false;
  };
  const set = (jump) => {
    const on = !down || asked;
    menu.classList.toggle('in', on);
    menu.classList.toggle('down', down);
    document.documentElement.classList.toggle('scrolled', down);
    word.setAttribute('aria-expanded', on);
    word.tabIndex = on ? -1 : 0;
    goal = on ? 1 : 0;
    if (calm || jump) { k = goal; draw(); } else if (!ticking && k !== goal) { ticking = true; clock = performance.now(); requestAnimationFrame(tick); }
  };
  const open = (on) => { clearTimeout(shut); if (on && !asked && down) opened = performance.now(); asked = on; from = scrollY; if (!on) glide(here); set(); };
  const look = (jump) => {
    const was = down;
    down = down ? scrollY > FULL : scrollY > FOLD;
    if (asked && !menu.matches(':hover') && Math.abs(scrollY - from) > 40) { asked = false; glide(here); set(); }
    if (was !== down || jump === true) set(jump === true);
  };
  addEventListener('scroll', look, { passive: true });
  menu.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') open(true); });
  menu.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') { glide(here); shut = setTimeout(() => open(false), 320); } });
  menu.addEventListener('focusin', (e) => { if (e.target !== word && e.target.matches(':focus-visible')) open(true); });
  menu.addEventListener('focusout', (e) => { if (e.relatedTarget && !menu.contains(e.relatedTarget)) open(false); });
  // A quick click on the folded word shouldn't land on the page name that just slid in under the mouse
  menu.addEventListener('click', (e) => { if (e.detail && e.target.closest('a') && performance.now() - opened < 650) e.preventDefault(); }, true);
  word.addEventListener('click', (e) => { open(true); if (e.detail === 0) links[0].focus(); });
  document.addEventListener('click', (e) => { if (asked && !menu.contains(e.target)) open(false); });
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && asked) open(false); });
  addEventListener('resize', () => { draw(); glide(here, true); });
  links.forEach((a) => {
    a.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') glide(a); });
    a.addEventListener('focus', () => { if (a.matches(':focus-visible')) glide(a); });
  });
  look(true);
  glide(here, true);
  document.fonts.ready.then(() => { draw(); glide(here, true); });
  // The words fade in one after another, but only the first time. From page to page, they are simply there
  const enter = (delay = 0) => {
    menu.classList.remove('hush');
    let seen = false;
    try { seen = !!sessionStorage.getItem('menu-seen'); sessionStorage.setItem('menu-seen', '1'); } catch { /* storage is off */ }
    if (!calm && !seen) links.forEach((a, i) => a.animate([{ opacity: 0, translate: '0 -6px' }, { opacity: 1, translate: '0 0' }], { duration: 420, delay: delay + i * 60, easing: 'cubic-bezier(0.2, 0.7, 0.2, 1)', fill: 'backwards' }));
  };
  return { open, enter, links };
})();
addEventListener('pageshow', (e) => { if (e.persisted) siteMenu.open(false); });

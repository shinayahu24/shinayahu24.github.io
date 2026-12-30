// Experience page: a line runs down the side with a dot for each role. As you scroll, color fills down the line,
// and each role lights up when the color reaches its dot
{
  const box = document.querySelector('.jobs');
  const every = [...box.querySelectorAll('section, .turn')]; // each role, and the "earlier roles" button
  const past = box.querySelector('.past');
  const more = box.querySelector('.turn button');
  const COLORS = ['#AE94EC', '#7CC0E8', '#7BD0B0', '#F7A584', '#F092B6']; // in order down the line, then around again
  const color = (i) => COLORS[i % COLORS.length];
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const make = (name) => { const d = document.createElement('div'); d.className = name; d.setAttribute('aria-hidden', 'true'); return d; };

  const rail = make('rail'), fill = make('fill'), tip = make('tip');
  box.prepend(rail, fill, tip);
  every.forEach((role, i) => { role.style.setProperty('--dot', color(i)); role.append(make('dot')); });

  let roles = [], dots = [], top = 0, length = 0; // where each dot is, where the line starts, and how long it is
  const measure = () => {
    roles = every.filter((role) => past.classList.contains('open') || !past.contains(role));
    dots = roles.map((role) => { const d = role.querySelector('.dot'); return role.offsetTop + d.offsetTop + d.offsetHeight / 2; });
    top = dots[0];
    const last = roles.at(-1);
    // Folded up, the line ends at the "earlier roles" dot. Opened, it grows along with the list
    length = roles.length === every.length ? Math.min(last.offsetTop + last.offsetHeight, box.offsetHeight) - top : dots.at(-1) - top;
    [rail, fill].forEach((line) => { line.style.top = `${top}px`; line.style.height = `${length}px`; });
    fill.style.background = `linear-gradient(${dots.map((y, i) => `${color(i)} ${y - top}px`).join(', ')})`;
  };
  // The color fills to just past the middle of the screen, and reaches the bottom of the screen as the page ends
  const goal = () => {
    const room = document.documentElement.scrollHeight - innerHeight;
    const done = room > 0 ? Math.min(1, scrollY / room) : 1;
    const y = innerHeight * (0.52 + 0.48 * done * done) - box.getBoundingClientRect().top - top;
    // With the earlier roles open, the color never slips back above their button
    const least = past.classList.contains('open') ? dots[every.indexOf(more.parentNode)] - top : 0;
    return Math.max(least, Math.min(length, y));
  };
  let now = 0, started = false, running = false, last = 0;
  const draw = () => {
    fill.style.clipPath = `inset(0 0 ${Math.max(0, length - now)}px 0 round 3px)`;
    tip.style.transform = `translateY(${top + now}px)`;
    let reached = 0;
    roles.forEach((role, i) => {
      const lit = started && now + top >= dots[i] - 1;
      role.classList.toggle('lit', lit);
      if (lit) reached = i; // scroll back up past a role and it slides away again
    });
    tip.style.setProperty('--now', color(reached));
    tip.style.opacity = now > 2 && now < length - 2 ? 1 : 0;
  };
  const step = (time) => {
    const dt = Math.min(0.04, (time - last) / 1000 || 0.016);
    last = time;
    const to = goal(), gap = to - now;
    now += calm ? gap : Math.sign(gap) * Math.min(Math.abs(gap) * (1 - Math.exp(-dt * 6)), dt * 900);
    if (Math.abs(to - now) < 0.3) now = to;
    draw();
    running = now !== to;
    if (running) requestAnimationFrame(step);
  };
  const go = () => { if (started && !running) { running = true; last = performance.now(); requestAnimationFrame(step); } };

  more.addEventListener('click', () => {
    const open = past.classList.toggle('open');
    more.setAttribute('aria-expanded', open);
    every.forEach((role) => { if (past.contains(role)) role.classList.remove('lit'); });
    measure();
    now = Math.min(now, length);
    draw();
    go();
  });

  document.fonts.ready.then(() => {
    measure();
    draw();
    addEventListener('scroll', go, { passive: true });
    addEventListener('resize', () => { measure(); go(); });
    new ResizeObserver(() => { measure(); draw(); go(); }).observe(box); // opening "details" makes the line longer
    setTimeout(() => { started = true; go(); }, 350);
  });
}

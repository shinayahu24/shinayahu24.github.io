// Moving between pages: the page fades out, then the next one comes in. The menu stays put.
{
  const OUT = 170; // how long the fade out takes, in milliseconds (the fade in is in the styles file)
  const KEY = 'page-from';
  const root = document.documentElement;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isHome = (path) => /\/(index\.html)?$/.test(path);
  root.classList.add('menu'); // the menu starts folded up

  // Nothing shows until the fonts and the page's own scripts are ready. Otherwise the page could appear, hide, and fade in again
  root.classList.add('wait');
  const show = () => root.classList.remove('wait');
  const built = new Promise((r) => document.addEventListener('DOMContentLoaded', r, { once: true }));
  const fonts = Promise.all(['400 18px "Hanken Grotesk"', '400 14px "JetBrains Mono"', '550 40px "Funnel Display"'].map((f) => document.fonts.load(f))).catch(() => {});
  Promise.all([built, Promise.race([fonts, new Promise((r) => setTimeout(r, 600))])]).then(show);
  setTimeout(show, 4000); // whatever happens, the page shows

  // Links to other pages of this site
  const pageOf = (a) => {
    if (!a || a.target === '_blank') return null;
    const to = new URL(a.href, location.href);
    return to.origin === location.origin && /(\/|\.html)$/.test(to.pathname) && to.pathname !== location.pathname ? to : null;
  };

  // Arriving
  try {
    const from = JSON.parse(sessionStorage.getItem(KEY));
    sessionStorage.removeItem(KEY);
    if (from && !calm && Date.now() - from.at < 8000) root.classList.add('enter');
  } catch {}

  // Leaving
  let back;
  addEventListener('click', (e) => {
    if (calm || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const to = pageOf(e.target.closest?.('a[href]'));
    if (!to) return;
    e.preventDefault();
    if (root.classList.contains('leave')) return;
    const menu = !isHome(location.pathname) && !isHome(to.pathname);
    root.classList.add('leave', ...(menu ? [] : ['leave-all']));
    try { sessionStorage.setItem(KEY, JSON.stringify({ menu, at: Date.now() })); } catch {}
    setTimeout(() => { location.href = to.href; }, OUT);
    back = setTimeout(stay, 4000); // if the next page never opens, bring this one back
  });
  const stay = () => { clearTimeout(back); root.classList.remove('leave', 'leave-all', 'enter'); };
  addEventListener('pageshow', (e) => { if (e.persisted) stay(); });

  // Start loading a page as soon as someone points at its link
  const ready = new Set();
  addEventListener('pointerover', (e) => {
    const to = pageOf(e.target.closest?.('a[href]'));
    if (!to || ready.has(to.pathname)) return;
    ready.add(to.pathname);
    const link = document.createElement('link');
    link.rel = 'prefetch';
    link.href = to.href;
    document.head.append(link);
  });
}

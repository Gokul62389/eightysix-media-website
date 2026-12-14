// News Room: "Load more" batching + empty state; article: contents card, sticky contents bar, share.
(() => {
  /* ---------- listing ---------- */
  const grid = document.querySelector('.nr__grid');
  if (grid) {
    const BATCH = 9; // Figma shows the first 3 rows (9 cards)
    const more = document.querySelector('.nr__more');
    const empty = document.querySelector('.nr__empty');
    let shown = BATCH;
    const apply = () => {
      const value = document.querySelector('[data-filter] [aria-pressed="true"]')?.dataset.value || 'all';
      const match = c => value === 'all' || c.dataset.cat.split(' ').includes(value);
      let n = 0;
      grid.querySelectorAll('.card').forEach(c => { const ok = match(c) && n < shown; if (match(c)) n++; c.hidden = !ok; if (ok) c.classList.add('is-in'); });
      const feat = document.querySelector('.feat');
      feat.hidden = !match(feat);
      more.hidden = n <= shown;
      empty.hidden = n > 0 || !feat.hidden;
      window.ScrollTrigger?.refresh();
    };
    document.addEventListener('filter:change', () => { shown = BATCH; apply(); });
    document.querySelector('[data-loadmore]').addEventListener('click', () => {
      const first = shown;
      shown += BATCH; apply();
      grid.querySelectorAll('.card:not([hidden])')[first]?.querySelector('a')?.focus({ preventScroll: true });
    });
    apply();
  }

  /* ---------- article ---------- */
  const toc = document.getElementById('toc');
  if (!toc) return;
  const list = toc.querySelector('.toc__list');
  const rows = Math.ceil(list.children.length / 2);
  document.querySelectorAll('.toc__list').forEach(l => l.style.setProperty('--rows', rows));

  const toggle = toc.querySelector('.toc__toggle');
  toggle.addEventListener('click', () => {
    const open = toggle.getAttribute('aria-expanded') !== 'true';
    toggle.setAttribute('aria-expanded', open);
    toggle.setAttribute('aria-label', open ? 'Collapse contents' : 'Expand contents');
    list.hidden = !open;
  });

  const go = (e, a) => {
    const el = document.querySelector(a.getAttribute('href'));
    if (!el) return;
    e.preventDefault();
    window.lenis ? window.lenis.scrollTo(el, { offset: -170 }) : el.scrollIntoView({ behavior: 'smooth' });
    history.replaceState(null, '', a.getAttribute('href'));
  };
  document.querySelectorAll('[data-toc-link], .art__scroll').forEach(a => a.addEventListener('click', e => { go(e, a); setPanel(false); }));

  // sticky bar
  const bar = document.querySelector('[data-tocbar]');
  const open = bar.querySelector('.tocbar__open');
  const panel = bar.querySelector('.tocbar__panel');
  const iEl = bar.querySelector('[data-tocbar-i]');
  const tEl = bar.querySelector('[data-tocbar-t]');
  const nEl = bar.querySelector('[data-tocbar-next]');
  const pEl = bar.querySelector('[data-tocbar-p]');
  const nav = document.querySelector('[data-nav]');
  const secs = [...document.querySelectorAll('[data-toc]')];
  const article = document.querySelector('.art');
  let scrim = null;
  bar.hidden = false;

  function setPanel(on) {
    open.setAttribute('aria-expanded', on);
    panel.hidden = !on;
    if (on && !scrim) { scrim = document.createElement('div'); scrim.className = 'tocbar-scrim'; scrim.addEventListener('click', () => setPanel(false)); document.body.append(scrim); }
    if (!on && scrim) { scrim.remove(); scrim = null; }
  }
  open.addEventListener('click', () => setPanel(open.getAttribute('aria-expanded') !== 'true'));
  addEventListener('keydown', e => { if (e.key === 'Escape' && !panel.hidden) { setPanel(false); open.focus(); } });

  const links = [...document.querySelectorAll('[data-toc-link]')];
  const update = () => {
    const y = window.scrollY;
    // stick as soon as the contents card reaches the bar's slot, so the card reads as locking in place
    const slot = (nav.classList.contains('is-hidden') ? 0 : nav.offsetHeight) + 12;
    const end = article.getBoundingClientRect().bottom;
    const on = toc.getBoundingClientRect().top < slot && end > innerHeight * 0.4;
    bar.classList.toggle('is-on', on);
    if (!on && !panel.hidden) setPanel(false);
    document.body.classList.toggle('nav-hidden', nav.classList.contains('is-hidden'));
    bar.style.setProperty('--nav-h', nav.offsetHeight + 'px');

    let cur = 0;
    secs.forEach((s, i) => { if (s.getBoundingClientRect().top < innerHeight * 0.35) cur = i; });
    const id = secs[cur]?.id;
    links.forEach(a => a.classList.toggle('is-current', a.getAttribute('href') === '#' + id));
    iEl.textContent = String(cur + 1).padStart(2, '0');
    tEl.textContent = secs[cur]?.querySelector('h2').textContent || '';
    nEl.textContent = secs[cur + 1]?.querySelector('h2').textContent || 'Sources & FAQs';
    const top = article.offsetTop, h = article.offsetHeight - innerHeight;
    pEl.style.transform = `scaleX(${Math.min(1, Math.max(0, (y - top) / h))})`;
  };
  addEventListener('scroll', update, { passive: true });
  addEventListener('resize', update);
  update();

  // "more" share: native share sheet, else copy link
  document.querySelector('[data-share]')?.addEventListener('click', async e => {
    const b = e.currentTarget, url = b.dataset.share;
    if (navigator.share) { try { await navigator.share({ title: b.dataset.title, url }); } catch {} return; }
    await navigator.clipboard?.writeText(url);
    b.setAttribute('aria-label', 'Link copied');
    b.animate([{ transform: 'scale(1.15)' }, { transform: 'scale(1)' }], { duration: 400 });
  });
})();

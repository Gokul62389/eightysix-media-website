// Shared behaviour for every page: smooth scroll, nav state, mobile menu, reveals, filter chips, newsletter form.
(() => {
  const reduce = !window.MOTION || matchMedia('(prefers-reduced-motion: reduce)').matches;

  // smooth scroll (Lenis) driven by GSAP's ticker so ScrollTrigger stays in sync
  let lenis = null;
  if (!reduce && window.Lenis) {
    lenis = new Lenis({ lerp: 0.085, wheelMultiplier: 0.9, anchors: true }); // damped: the page glides to a stop
    window.lenis = lenis;
    if (window.gsap && window.ScrollTrigger) {
      gsap.registerPlugin(ScrollTrigger);
      lenis.on('scroll', ScrollTrigger.update);
      gsap.ticker.add(t => lenis.raf(t * 1000));
      gsap.ticker.lagSmoothing(0);
    } else {
      const raf = t => { lenis.raf(t); requestAnimationFrame(raf); };
      requestAnimationFrame(raf);
    }
  }
  const scrollTo = y => lenis ? lenis.scrollTo(y) : window.scrollTo({ top: typeof y === 'number' ? y : y.offsetTop, behavior: reduce ? 'auto' : 'smooth' });
  window.siteScrollTo = scrollTo;

  // nav: solid after the first screen fold, hides on scroll down, returns on scroll up
  const nav = document.querySelector('[data-nav]');
  let lastY = 0;
  const onScroll = () => {
    const y = window.scrollY;
    nav.classList.toggle('is-solid', y > 40);
    nav.classList.toggle('is-hidden', y > 400 && y > lastY && !document.body.classList.contains('menu-open'));
    lastY = y;
  };
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  // mobile menu
  const btn = document.querySelector('.nav__menu');
  const menu = document.getElementById('menu');
  const setMenu = open => {
    btn.setAttribute('aria-expanded', open);
    btn.querySelector('span').textContent = open ? 'Close' : 'Menu';
    menu.hidden = !open;
    document.body.classList.toggle('menu-open', open);
    open ? lenis?.stop() : lenis?.start();
  };
  btn.addEventListener('click', () => setMenu(btn.getAttribute('aria-expanded') !== 'true'));
  addEventListener('keydown', e => { if (e.key === 'Escape' && !menu.hidden) { setMenu(false); btn.focus(); } });

  // back to top
  document.querySelectorAll('[data-totop]').forEach(a => a.addEventListener('click', e => { e.preventDefault(); scrollTo(0); }));

  /* ---------- reveals: content below the first screen rises in as it arrives, in reading order ----------
     Picked by type, so every page behaves the same: the outermost heading, text, button, card or image of each block.
     Whatever is on screen when the page opens is left alone (no loading moment). Sideways carousels reveal as one piece. */
  // hand-placed data-reveal attributes from the old markup are replaced by the picks below
  document.querySelectorAll('[data-reveal]').forEach(el => el.removeAttribute('data-reveal'));
  if (!reduce) {
    const UNIT = ':is(h1, h2, h3, h4, p, .btn, .more, img, video, picture, figure, blockquote, details, article, li, form, table, .card, .tile, .stat, '
      + '.services__stage, .s-related__track, .clients__rows, .table-wrap, .pcard, .s-card, .svc, .work-card, .rcard, .post, .split-hero__text, .touch__box, .toc, .share, .art__sec, .c-pills)';
    const SKIP = '.services__track > *, .s-related__track > *, .clients__rows *, .table-wrap *, .hero, .wa, [data-no-reveal]';
    const main = document.querySelector('main') || document.body;
    const units = [...main.querySelectorAll(UNIT)].filter(el => !el.closest(SKIP) && !el.parentElement.closest(UNIT));
    const fold = innerHeight * 0.92;
    const rise = (el, delay) => {
      el.classList.add('is-in');
      const o = { duration: 1000, delay, easing: 'cubic-bezier(0.16, 1, 0.3, 1)', fill: 'backwards' };
      // offset 0: a lone keyframe is the START, the element's own style the end
      const img = el.matches('img, video') ? el : el.querySelector('.media img, .media video, :scope > img, :scope > picture img');
      if (img) {
        // photos and cards open upward out of their frame while the photo settles from a zoom
        el.animate([{ clipPath: 'inset(22% 0% 0% 0% round 24px)', opacity: 0.4, translate: '0 40px', offset: 0 }, { clipPath: 'inset(0% 0% 0% 0% round 0px)' }], { ...o, duration: 1300 });
        if (img !== el) img.animate([{ scale: 1.18, offset: 0 }], { ...o, duration: 1600 });
      } else {
        el.animate([{ opacity: 0, translate: '0 48px', offset: 0 }], o);
      }
      // the section kicker's line draws in after its text
      if (el.classList.contains('kicker')) try { el.animate([{ transform: 'scaleX(0)', transformOrigin: 'left' }, { transformOrigin: 'left' }], { ...o, delay: delay + 250, pseudoElement: '::after' }); } catch (e) {}
    };
    const io = new IntersectionObserver(entries => {
      const hits = entries.filter(en => en.isIntersecting).map(en => en.target);
      hits.sort((a, b) => { const r = a.getBoundingClientRect(), s = b.getBoundingClientRect(); return r.top - s.top || r.left - s.left; });
      hits.forEach((el, i) => {
        io.unobserve(el);
        if (el.getBoundingClientRect().bottom < 0) return el.classList.add('is-in'); // already scrolled past: just show it
        rise(el, Math.min(i, 5) * 100); // stagger what arrives together
      });
    }, { rootMargin: '0px 0px -12% 0px' }); // start once it's properly on screen, so the reveal is seen
    units.forEach(el => {
      if (el.getBoundingClientRect().top < fold && el.offsetParent) return; // already on screen: leave it
      el.setAttribute('data-reveal', ''); io.observe(el);
    });

    // large photos drift a little slower than the page, so the layout has depth while you scroll
    const drift = [...main.querySelectorAll('img')].filter(img => {
      if (img.closest(SKIP + ', .svc, .s-card, .tile')) return false;
      const box = img.parentElement, w = img.getBoundingClientRect().width;
      return w > innerWidth * 0.4 && getComputedStyle(box).overflow !== 'visible' && Math.abs(box.offsetHeight - img.offsetHeight) < 4;
    });
    if (drift.length) {
      drift.forEach(img => { img.style.scale = '1.1'; });
      const move = () => drift.forEach(img => {
        const r = img.parentElement.getBoundingClientRect();
        if (r.bottom < 0 || r.top > innerHeight) return;
        const p = (r.top + r.height / 2 - innerHeight / 2) / (innerHeight + r.height); // -0.5 … 0.5 across the screen
        img.style.translate = `0 ${(p * -r.height * 0.08).toFixed(1)}px`; // stays inside the 1.1 zoom's 5% margin
      });
      lenis ? lenis.on('scroll', move) : addEventListener('scroll', move, { passive: true });
      move();
    }
  }

  // count-up numbers: <b data-count>500+</b>: counts from 0 to the number in the text, keeping any prefix/suffix
  const counters = new IntersectionObserver(entries => entries.forEach(en => {
    if (!en.isIntersecting) return;
    counters.unobserve(en.target);
    const el = en.target, { final, pre, post, to, dec } = el._count;
    const dur = 1800, t0 = performance.now();
    const tick = now => {
      const p = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - p, 4); // ease-out quart
      el.textContent = p < 1 ? pre + (to * e).toLocaleString('en', { minimumFractionDigits: dec, maximumFractionDigits: dec }) + post : final;
      if (p < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }), { threshold: 0.6 });
  if (!reduce) document.querySelectorAll('[data-count]').forEach(el => {
    const final = el.textContent, m = final.match(/^(\D*)([\d.,]+)(.*)$/s);
    if (!m) return;
    const [, pre, num, post] = m;
    el._count = { final, pre, post, to: parseFloat(num.replace(/,/g, '')), dec: (num.split('.')[1] || '').length };
    el.style.display = 'inline-block';
    el.style.minWidth = el.getBoundingClientRect().width + 'px'; // stop the layout shifting while digits change
    el.textContent = pre + '0' + post; // start at 0 so the real number doesn't flash first
    counters.observe(el);
  });

  // filter chips: <div data-filter="#target"> chips with data-value; items carry data-cat="a b"
  document.querySelectorAll('[data-filter]').forEach(bar => {
    const target = document.querySelector(bar.dataset.filter);
    // hide categories with nothing in them; they come back by themselves once an item carries that category
    const cats = new Set([...target.querySelectorAll('[data-cat]')].flatMap(it => it.dataset.cat.split(' ')));
    bar.querySelectorAll('.chip').forEach(c => { c.hidden = c.dataset.value !== 'all' && !cats.has(c.dataset.value); });
    bar.addEventListener('click', e => {
      const chip = e.target.closest('.chip');
      if (!chip) return;
      bar.querySelectorAll('.chip').forEach(c => c.setAttribute('aria-pressed', c === chip));
      const v = chip.dataset.value;
      target.querySelectorAll('[data-cat]').forEach(it => { it.hidden = v !== 'all' && !it.dataset.cat.split(' ').includes(v); });
      document.dispatchEvent(new CustomEvent('filter:change', { detail: { bar, value: v } }));
      window.ScrollTrigger?.refresh();
    });
  });

  // page transition: an orange curtain sweeps up with a curved leading edge, shows the 86 mark and where you're
  // going, then lifts off the next page. The next page paints already covered (html.pt-in, set in <head>).
  const pt = document.querySelector('.pt');
  if (pt && window.MOTION && window.PAGE_TRANSITION) {
    const html = document.documentElement, sheet = pt.querySelector('.pt__sheet'), ink = pt.querySelector('.pt__ink');
    const label = pt.querySelector('.pt__label > span'), mark = pt.querySelector('.pt__mark');
    const EASE = 'cubic-bezier(0.76, 0, 0.24, 1)';
    const NAMES = { '': 'Home', services: 'Services', work: 'Work', about: 'About', news: 'News Room', contact: 'Contact', careers: 'Careers' };
    const store = (v) => { try { v == null ? sessionStorage.removeItem('pt') : sessionStorage.setItem('pt', v); } catch (e) {} };
    const stored = () => { try { return sessionStorage.getItem('pt'); } catch (e) { return null; } };
    // curved edge only while moving; flat when the screen is fully covered or clear
    const up = (from, to, curve) => [{ clipPath: from }, { clipPath: curve, offset: 0.5 }, { clipPath: to }];
    const BELOW = 'inset(100% 0% 0% 0% round 0% 0% 0% 0% / 0vh 0vh 0vh 0vh)', FULL = 'inset(0% 0% 0% 0% round 0% 0% 0% 0% / 0vh 0vh 0vh 0vh)';
    const ABOVE = 'inset(0% 0% 100% 0% round 0% 0% 0% 0% / 0vh 0vh 0vh 0vh)';
    const RISING = 'inset(45% 0% 0% 0% round 50% 50% 0% 0% / 20vh 20vh 0vh 0vh)', LIFTING = 'inset(0% 0% 45% 0% round 0% 0% 50% 50% / 0vh 0vh 20vh 20vh)';

    // arriving
    if (html.classList.contains('pt-in')) {
      label.textContent = stored() || '';
      store(null);
      const o = { duration: 900, easing: EASE, fill: 'both' };
      label.animate([{ translate: '0 0' }, { translate: '0 -110%' }], { duration: 500, easing: 'cubic-bezier(0.5, 0, 0.75, 0)', fill: 'both' });
      mark.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 300, fill: 'both' });
      sheet.animate(up(FULL, ABOVE, LIFTING), { ...o, delay: 250 });
      const last = ink.animate(up(FULL, ABOVE, LIFTING), { ...o, delay: 390 });
      const main = document.querySelector('main');
      const settle = main?.animate([{ transform: 'translateY(9vh)' }, { transform: 'none' }], { duration: 1300, delay: 330, easing: 'cubic-bezier(0.16, 1, 0.3, 1)' });
      last.finished.then(() => { html.classList.remove('pt-in'); pt.getAnimations({ subtree: true }).forEach(a => a.cancel()); });
      // measure scroll positions only once main has stopped moving, or pinned sections start in the wrong place
      (settle ? settle.finished : last.finished).then(() => window.ScrollTrigger?.refresh());
    }

    // leaving
    document.addEventListener('click', e => {
      const a = e.target.closest('a[href]');
      if (!a || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || reduce) return;
      if (a.target && a.target !== '_self' || a.hasAttribute('download') || location.protocol === 'about:') return; // about: = inside the share bundle
      const url = new URL(a.href, location.href);
      if (url.origin !== location.origin || (url.pathname === location.pathname && url.search === location.search)) return;
      e.preventDefault();
      const name = NAMES[url.pathname.split('/')[1]] ?? '';
      label.textContent = name;
      store(name);
      pt.classList.add('is-busy');
      const o = { duration: 750, easing: EASE, fill: 'forwards' };
      ink.animate(up(BELOW, FULL, RISING), o);
      sheet.animate(up(BELOW, FULL, RISING), { ...o, delay: 110 });
      mark.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 300, delay: 600, fill: 'forwards' });
      label.animate([{ translate: '0 110%' }, { translate: '0 0' }], { duration: 650, delay: 520, easing: 'cubic-bezier(0.16, 1, 0.3, 1)', fill: 'forwards' })
        .finished.then(() => { location.href = url.href; });
    });

    // back/forward cache brings the page back still covered; clear it
    addEventListener('pageshow', ev => { if (ev.persisted) { pt.classList.remove('is-busy'); html.classList.remove('pt-in'); pt.getAnimations({ subtree: true }).forEach(a => a.cancel()); store(null); } });
  }

  /* ---------- cursor + magnetic buttons (mouse only) ---------- */
  if (matchMedia('(hover: hover) and (pointer: fine)').matches && window.gsap && !reduce) {
    const cur = document.querySelector('.cursor'), label = cur.querySelector('.cursor__label');
    // cursor labels for cards on every page (the homepage sets its own in the markup)
    const CARD_LABELS = { 'a.svc--case': 'View', 'a.svc': 'Explore', 'a.work-card, .rcard': 'View', '.card__link, .card__title a, .feat a': 'Read', '.s-card, .tile': 'Explore' };
    Object.entries(CARD_LABELS).forEach(([sel, text]) => document.querySelectorAll(sel).forEach(el => { el.dataset.cursor ||= text; }));
    document.documentElement.classList.add('has-cursor');
    const xTo = gsap.quickTo(cur, 'x', { duration: 0.22, ease: 'power3' });
    const yTo = gsap.quickTo(cur, 'y', { duration: 0.22, ease: 'power3' });
    addEventListener('pointermove', (e) => { xTo(e.clientX); yTo(e.clientY); cur.classList.add('is-on'); });
    document.documentElement.addEventListener('pointerleave', () => cur.classList.remove('is-on'));
    addEventListener('pointerdown', () => cur.classList.add('is-down'));
    addEventListener('pointerup', () => cur.classList.remove('is-down'));
    document.addEventListener('pointerover', (e) => {
      const t = e.target.closest('[data-cursor], a, button, summary, label, select, .chip');
      cur.classList.toggle('is-text', !!e.target.closest('input:not([type="submit"]), textarea, iframe')); // the native I-beam takes over
      cur.classList.toggle('is-label', !!t?.dataset?.cursor);
      cur.classList.toggle('is-hover', !!t && !t.dataset.cursor);
      if (t?.dataset?.cursor) label.textContent = t.dataset.cursor;
    });
    // big photo cards answer the cursor: the photo zooms a touch and leans toward the pointer
    document.querySelectorAll('a.svc, a.s-card').forEach((card) => {
      const img = card.querySelector(':scope > img');
      if (!img) return;
      const ix = gsap.quickTo(img, 'x', { duration: 0.8, ease: 'power3' }), iy = gsap.quickTo(img, 'y', { duration: 0.8, ease: 'power3' });
      card.addEventListener('pointerenter', () => gsap.to(img, { scale: 1.08, duration: 0.9, ease: 'power3' }));
      card.addEventListener('pointermove', (e) => { const r = card.getBoundingClientRect(); ix((e.clientX - r.left - r.width / 2) * 0.05); iy((e.clientY - r.top - r.height / 2) * 0.05); });
      card.addEventListener('pointerleave', () => { ix(0); iy(0); gsap.to(img, { scale: 1, duration: 0.9, ease: 'power3' }); });
    });
    // buttons lean toward the pointer
    document.querySelectorAll('.btn, .arrow-btn, .nav__menu, .subscribe button').forEach(m => m.classList.add('magnetic'));
    document.querySelectorAll('.magnetic').forEach((m) => {
      const mx = gsap.quickTo(m, 'x', { duration: 0.6, ease: 'elastic.out(1, 0.4)' });
      const my = gsap.quickTo(m, 'y', { duration: 0.6, ease: 'elastic.out(1, 0.4)' });
      m.addEventListener('pointermove', (e) => { const r = m.getBoundingClientRect(); mx((e.clientX - r.left - r.width / 2) * 0.25); my((e.clientY - r.top - r.height / 2) * 0.25); });
      m.addEventListener('pointerleave', () => { mx(0); my(0); });
    });
  } else {
    document.querySelector('.cursor')?.remove();
  }

  // newsletter (no backend yet)
  document.querySelectorAll('[data-subscribe]').forEach(f => f.addEventListener('submit', e => {
    e.preventDefault();
    const i = f.querySelector('input');
    i.value = ''; i.placeholder = 'Thanks, you’re in.';
  }));
})();

/* ---------- lead forms (landing pages): form service if configured, else the visitor's email app ---------- */
// ponytail: paste the form service's endpoint URL here (Formspree, Basin…) to receive submissions directly;
// while it's empty the form opens an email to ahlan@ with the details filled in.
const FORM_ENDPOINT = '';
document.querySelectorAll('form[data-lead]').forEach((form) => form.addEventListener('submit', async (e) => {
  e.preventDefault();
  let ok = true;
  form.querySelectorAll('[required]').forEach((i) => { const bad = !i.checkValidity(); i.closest('label')?.classList.toggle('is-bad', bad); ok = ok && !bad; });
  if (!ok) { form.querySelector(':invalid')?.focus(); return; }
  const data = new FormData(form), status = form.querySelector('[role="status"]');
  data.append('page', document.title);
  if (data.has('phone_cc')) { data.set('phone', `${data.get('phone_cc')} ${data.get('phone')}`); data.delete('phone_cc'); }
  if (FORM_ENDPOINT) {
    const btn = form.querySelector('[type="submit"]'); btn.disabled = true;
    try {
      const r = await fetch(FORM_ENDPOINT, { method: 'POST', body: data, headers: { Accept: 'application/json' } });
      if (!r.ok) throw new Error(r.status);
      location.href = '/thank-you/';
    } catch {
      btn.disabled = false;
      if (status) { status.hidden = false; status.textContent = 'Sorry, that didn’t send. Please call +971 2 635 9729 or email ahlan@eightysixmedia.ae.'; }
    }
    return;
  }
  const body = [...data].map(([k, v]) => `${k[0].toUpperCase() + k.slice(1)}: ${v}`).join('\n');
  location.href = `mailto:ahlan@eightysixmedia.ae?subject=${encodeURIComponent('New enquiry from ' + data.get('name'))}&body=${encodeURIComponent(body)}`;
}));

/* ---------- phone fields: country code picker with flags (every tel input on the site) ---------- */
// ISO code + dialling code; the first six (UAE + GCC) are pinned at the top, the rest sort by name.
// ponytail: flags are emoji, which Windows renders as two letters ("AE"); swap in flag images if that matters.
const DIAL = 'AE971 SA966 QA974 KW965 BH973 OM968 AF93 AL355 DZ213 AD376 AO244 AG1 AR54 AM374 AU61 AT43 AZ994 BS1 BD880 BB1 BY375 BE32 BZ501 BJ229 BT975 BO591 BA387 BW267 BR55 BN673 BG359 BF226 BI257 KH855 CM237 CA1 CV238 CF236 TD235 CL56 CN86 CO57 KM269 CG242 CD243 CR506 CI225 HR385 CU53 CY357 CZ420 DK45 DJ253 DM1 DO1 EC593 EG20 SV503 GQ240 ER291 EE372 SZ268 ET251 FJ679 FI358 FR33 GA241 GM220 GE995 DE49 GH233 GR30 GD1 GT502 GN224 GW245 GY592 HT509 HN504 HK852 HU36 IS354 IN91 ID62 IR98 IQ964 IE353 IL972 IT39 JM1 JP81 JO962 KZ7 KE254 KI686 XK383 KG996 LA856 LV371 LB961 LS266 LR231 LY218 LI423 LT370 LU352 MO853 MG261 MW265 MY60 MV960 ML223 MT356 MH692 MR222 MU230 MX52 FM691 MD373 MC377 MN976 ME382 MA212 MZ258 MM95 NA264 NR674 NP977 NL31 NZ64 NI505 NE227 NG234 KP850 MK389 NO47 PK92 PW680 PS970 PA507 PG675 PY595 PE51 PH63 PL48 PT351 PR1 RO40 RU7 RW250 KN1 LC1 VC1 WS685 SM378 ST239 SN221 RS381 SC248 SL232 SG65 SK421 SI386 SB677 SO252 ZA27 KR82 SS211 ES34 LK94 SD249 SR597 SE46 CH41 SY963 TW886 TJ992 TZ255 TH66 TL670 TG228 TO676 TT1 TN216 TR90 TM993 TV688 UG256 UA380 GB44 US1 UY598 UZ998 VU678 VA39 VE58 VN84 YE967 ZM260 ZW263'
  .split(' ').map((s) => [s.slice(0, 2), '+' + s.slice(2)]);
const regionName = new Intl.DisplayNames(['en'], { type: 'region' });
const flagOf = (iso) => String.fromCodePoint(...[...iso].map((c) => 127397 + c.charCodeAt(0)));
const dialOptions = (() => {
  const opt = ([iso, code]) => `<option value="${code}" data-iso="${iso}">${flagOf(iso)} ${regionName.of(iso)} (${code})</option>`;
  const rest = DIAL.slice(6).sort((a, b) => regionName.of(a[0]).localeCompare(regionName.of(b[0])));
  return DIAL.slice(0, 6).map(opt).join('') + '<option disabled>──────────</option>' + rest.map(opt).join('');
})();
document.querySelectorAll('input[type="tel"]').forEach((input) => {
  const wrap = document.createElement('span'), face = document.createElement('span'), sel = document.createElement('select');
  wrap.className = 'tel'; face.className = 'tel__face'; face.setAttribute('aria-hidden', 'true');
  sel.className = 'tel__cc'; sel.name = input.name + '_cc'; sel.setAttribute('aria-label', 'Country code'); sel.innerHTML = dialOptions;
  const show = () => { const o = sel.selectedOptions[0]; face.textContent = `${flagOf(o.dataset.iso)} ${o.value}`; };
  sel.addEventListener('change', show);
  input.form?.addEventListener('reset', () => setTimeout(show));
  input.before(wrap); wrap.append(face, sel, input); show();
  face.style.color = getComputedStyle(input).color;
  // the picker takes the left of the pill, so shorten the placeholder to what fits
  const w = input.offsetWidth; input.placeholder = w > 300 ? 'Phone Number' : w > 200 ? 'Phone' : '';  // match the pill's text colour (light and dark forms)
});

// client logo rows (partials/clients.html): hovering eases the drift down to a quarter speed instead of stopping it
document.querySelectorAll('.clients__rows').forEach((rows) => {
  let raf, rate = 1;                                   // track the rate ourselves: updatePlaybackRate applies a frame late
  const ease = (to) => {
    cancelAnimationFrame(raf);
    const anims = rows.getAnimations({ subtree: true });
    let last = performance.now();
    const step = (now = last) => {
      rate += (to - rate) * (1 - Math.exp(-(now - last) / 150)); last = now;   // time-based, ~0.5s to settle
      if (Math.abs(to - rate) < 0.01) rate = to;
      anims.forEach((a) => a.updatePlaybackRate(rate));
      if (rate !== to) raf = requestAnimationFrame(step);
    };
    step();
  };
  rows.addEventListener('mouseenter', () => ease(0.25));
  rows.addEventListener('mouseleave', () => ease(1));
});

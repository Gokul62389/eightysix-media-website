// Homepage: services carousel arrows, showreel autoplay, contact form. Nav, menu and footer come from site.js.
const $ = (s, r = document) => r.querySelector(s);

/* ---------- hero slideshow: fades every 5s, pauses while a dot has keyboard focus ---------- */
{
  const slides = [...document.querySelectorAll('.hero__img')], dots = [...document.querySelectorAll('.hero__dots button')];
  const hero = document.querySelector('.hero');
  let i = 0, timer;
  const show = (n) => {
    slides[i].classList.remove('is-on'); dots[i].removeAttribute('aria-current');
    i = (n + slides.length) % slides.length;
    slides[i].classList.add('is-on'); dots[i].setAttribute('aria-current', 'true');
  };
  const stop = () => clearInterval(timer);
  const start = () => { stop(); timer = setInterval(() => show(i + 1), 5000); };
  dots.forEach((d, n) => d.addEventListener('click', () => { show(n); start(); }));
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
    start();
    hero.addEventListener('focusin', stop); hero.addEventListener('focusout', start);
  }
}

/* ---------- services + case study carousels ---------- */
// services and top case studies share this carousel
document.querySelectorAll('.services__stage').forEach((stage) => {
  const track = stage.querySelector('.services__track');
  const step = () => track.firstElementChild.offsetWidth + 24; // one card + gap
  stage.querySelector('.arrow-btn--prev').addEventListener('click', () => track.scrollBy({ left: -step() }));
  stage.querySelector('.arrow-btn--next').addEventListener('click', () => track.scrollBy({ left: step() }));
});


/* ---------- showreel: plays muted while on screen, pauses when scrolled away ---------- */
const video = $('.reel__frame video');
if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
  new IntersectionObserver(([en]) => { en.isIntersecting ? video.play().catch(() => {}) : video.pause(); }, { threshold: 0.35 }).observe(video);
}

/* ---------- contact form → email with details filled in ---------- */
$('#contact-form').addEventListener('submit', (e) => {
  e.preventDefault();
  const f = e.target; let ok = true;
  f.querySelectorAll('input[required]').forEach((i) => { const bad = !i.checkValidity(); i.closest('.field').classList.toggle('is-bad', bad); ok = ok && !bad; });
  if (!ok) return;
  const v = (n) => f.elements[n].value.trim();
  const body = `Hi Eighty Six Media,\n\nI'd like to talk about a project.\n\nName: ${v('first')} ${v('last')}\nEmail: ${v('email')}\nPhone: ${v('phone_cc')} ${v('phone')}\nCity: ${v('city')}\n`;
  location.href = `mailto:ahlan@eightysixmedia.ae?subject=${encodeURIComponent('New enquiry from ' + v('first'))}&body=${encodeURIComponent(body)}`;
});

// WhatsApp pill is fixed on screen: dark backing when it sits below the hero, and it folds to the icon once the visitor scrolls
const wa = document.querySelector('.wa'), hero = wa?.closest('section');
if (wa && hero) {
  const dots = hero.querySelector('.hero__dots');
  const onScroll = () => {
    wa.classList.toggle('is-solid', hero.getBoundingClientRect().bottom < innerHeight - 40);
    wa.classList.toggle('is-stuck', scrollY > 80);
    // on screens where the hero ends near the bottom edge, the slide dots land in the button's spot: lift it just above them
    const d = dots.getBoundingClientRect();
    const base = wa.classList.contains('is-stuck') || matchMedia('(max-width: 767px)').matches ? 24 : 56; // the CSS bottom offsets
    const btnBottom = innerHeight - base, btnTop = btnBottom - wa.offsetHeight;
    const lift = d.bottom > btnTop - 12 && d.top < btnBottom + 12 ? btnBottom - d.top + 12 : 0;
    wa.style.setProperty('--wa-lift', `${Math.max(0, Math.ceil(lift))}px`);
  };
  addEventListener('scroll', onScroll, { passive: true }); addEventListener('resize', onScroll); onScroll();
}

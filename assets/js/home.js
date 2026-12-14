// Homepage: services carousel arrows, showreel play/pause, contact form. Nav, menu and footer come from site.js.
const $ = (s, r = document) => r.querySelector(s);

/* ---------- services carousel ---------- */
const track = $('#svc-track'), prev = $('.arrow-btn--prev'), next = $('.arrow-btn--next');
const step = () => track.firstElementChild.offsetWidth + 24; // one card + gap
prev.addEventListener('click', () => track.scrollBy({ left: -step() }));
next.addEventListener('click', () => track.scrollBy({ left: step() }));

/* ---------- showreel ---------- */
const video = $('.reel__frame video'), play = $('.reel__play');
const setPlaying = (on) => {
  play.setAttribute('aria-pressed', String(on));
  play.setAttribute('aria-label', on ? 'Pause showreel' : 'Play showreel');
};
let userPaused = false;
play.addEventListener('click', () => {
  const on = video.paused;
  userPaused = !on;
  on ? video.play().catch(() => {}) : video.pause();
  setPlaying(on);
});
// plays by itself (muted) while on screen, pauses when scrolled away; a manual pause sticks
if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
  new IntersectionObserver(([en]) => {
    if (en.isIntersecting && !userPaused) video.play().then(() => setPlaying(true)).catch(() => {});
    else if (!en.isIntersecting && !video.paused) { video.pause(); setPlaying(false); }
  }, { threshold: 0.35 }).observe(video);
}

/* ---------- contact form → email with details filled in ---------- */
$('#contact-form').addEventListener('submit', (e) => {
  e.preventDefault();
  const f = e.target; let ok = true;
  f.querySelectorAll('input[required]').forEach((i) => { const bad = !i.checkValidity(); i.parentElement.classList.toggle('is-bad', bad); ok = ok && !bad; });
  if (!ok) return;
  const v = (n) => f.elements[n].value.trim();
  const body = `Hi Eighty Six Media,\n\nI'd like to talk about a project.\n\nName: ${v('first')} ${v('last')}\nEmail: ${v('email')}\nPhone: ${v('phone')}\nCity: ${v('city')}\n`;
  location.href = `mailto:ahlan@eightysixmedia.ae?subject=${encodeURIComponent('New enquiry from ' + v('first'))}&body=${encodeURIComponent(body)}`;
});

// WhatsApp pill is fixed on screen; give it a solid background once the hero has scrolled away
const wa = document.querySelector('.wa'), hero = wa?.closest('section');
if (wa && hero) {
  const onScroll = () => wa.classList.toggle('is-stuck', hero.getBoundingClientRect().bottom < innerHeight - 40);
  addEventListener('scroll', onScroll, { passive: true }); onScroll();
}

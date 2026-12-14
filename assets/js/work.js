// Work page enquiry form: no backend yet, so confirm in place.
document.querySelectorAll('[data-touch]').forEach(f => f.addEventListener('submit', e => {
  e.preventDefault();
  f.querySelector('.touch__done').hidden = false;
  f.reset();
}));

// "Trusted by" logos: two marquee rows moving in opposite directions.
// Speed changes (scroll boost, hover stop) are eased through playbackRate so nothing jumps.
const rows = document.querySelector('.trusted__rows');
if (rows && window.MOTION && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
  let hover = false, rate = 1;
  rows.addEventListener('pointerenter', () => hover = true);
  rows.addEventListener('pointerleave', () => hover = false);
  const anims = [...rows.querySelectorAll('.trusted__row')].map(row => {
    [...row.children].forEach(img => { const c = img.cloneNode(); c.alt = ''; c.setAttribute('aria-hidden', 'true'); row.append(c); });
    row.classList.add('is-marquee');
    return row.getAnimations()[0];
  }).filter(Boolean);
  const tick = () => {
    const v = Math.abs(window.lenis?.velocity || 0);
    const target = hover ? 0 : 1 + Math.min(v * 0.03, 1); // at most 2x while scrolling
    rate += (target - rate) * 0.03;
    anims.forEach(a => a.playbackRate = rate);
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

// Figma has no "All" chip: clicking the active category again clears the filter (site.js handles the rest).
document.querySelector('.work-cats [data-filter]')?.addEventListener('click', e => {
  const chip = e.target.closest('.chip');
  if (chip?.getAttribute('aria-pressed') !== 'true') return;
  e.stopImmediatePropagation();
  chip.setAttribute('aria-pressed', 'false');
  document.querySelectorAll('#work-grid [data-cat]').forEach(it => it.hidden = false);
}, true);

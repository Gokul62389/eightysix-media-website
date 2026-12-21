// Work page enquiry form: no backend yet, so like the home and contact forms it opens the visitor's email app with the details filled in
document.querySelectorAll('[data-touch]').forEach(f => f.addEventListener('submit', e => {
  e.preventDefault();
  if (!f.reportValidity()) return;
  const v = n => f.elements[n].value.trim();
  const body = `Hi Eighty Six Media,\n\nI'd like to talk about a project.\n\nName: ${v('first')} ${v('last')}\nEmail: ${v('email')}\nPhone: ${v('phone')}\nCity: ${v('city')}\n`;
  location.href = `mailto:ahlan@eightysixmedia.ae?subject=${encodeURIComponent('New enquiry from ' + v('first'))}&body=${encodeURIComponent(body)}`;
  f.querySelector('.touch__done').hidden = false;
}));

// Figma has no "All" chip: clicking the active category again clears the filter (site.js handles the rest).
document.querySelector('.work-cats [data-filter]')?.addEventListener('click', e => {
  const chip = e.target.closest('.chip');
  if (chip?.getAttribute('aria-pressed') !== 'true') return;
  e.stopImmediatePropagation();
  chip.setAttribute('aria-pressed', 'false');
  document.querySelectorAll('#work-grid [data-cat]').forEach(it => it.hidden = false);
}, true);

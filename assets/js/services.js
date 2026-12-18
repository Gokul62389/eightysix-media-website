// Services: related-services carousel arrows + "Get in touch" form (no backend yet).
document.querySelectorAll('[data-carousel]').forEach(root => {
  const track = root.querySelector('.s-related__track');
  const [prev, next] = root.querySelectorAll('.s-related__ctrl button');
  const step = () => track.querySelector('.s-card').offsetWidth + 24;
  const update = () => {
    prev.disabled = track.scrollLeft < 4;
    next.disabled = track.scrollLeft + track.clientWidth > track.scrollWidth - 4;
  };
  prev.addEventListener('click', () => track.scrollBy({ left: -step(), behavior: 'smooth' }));
  next.addEventListener('click', () => track.scrollBy({ left: step(), behavior: 'smooth' }));
  track.addEventListener('scroll', update, { passive: true });
  addEventListener('resize', update);
  update();
});

// no backend yet: like the home and contact forms, open the visitor's email app with the details filled in
document.querySelectorAll('[data-touch]').forEach(form => form.addEventListener('submit', e => {
  e.preventDefault();
  if (!form.reportValidity()) return;
  const v = n => form.elements[n].value.trim();
  const page = document.querySelector('h1')?.textContent.trim().replace(/\s+/g, ' ') || 'Services';
  const body = `Hi Eighty Six Media,\n\nI'd like to talk about ${page}.\n\nName: ${v('first')} ${v('last')}\nEmail: ${v('email')}\nPhone: ${v('phone')}\nCity: ${v('city')}\n`;
  location.href = `mailto:ahlan@eightysixmedia.ae?subject=${encodeURIComponent('New enquiry from ' + v('first'))}&body=${encodeURIComponent(body)}`;
  form.querySelector('.s-touch__done').hidden = false;
}));

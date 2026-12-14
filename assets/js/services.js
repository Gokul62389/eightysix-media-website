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

document.querySelectorAll('[data-touch]').forEach(form => form.addEventListener('submit', e => {
  e.preventDefault();
  const done = form.querySelector('.s-touch__done');
  done.hidden = false;
  form.reset();
}));

// Get-in-touch form (About + Contact): two steps, client-side validation, no backend yet.
// ponytail: submission only opens the visitor's mail app; swap for a real endpoint when the site gets a backend.
document.querySelectorAll('[data-touch-form]').forEach(form => {
  const steps = form.querySelectorAll('.form__step');
  const status = form.querySelector('[data-status]');

  const check = field => {
    const input = field.querySelector('input, textarea');
    const err = field.querySelector('.field__err');
    let msg = '';
    if (input.validity.valueMissing) msg = 'Please fill this in.';
    else if (input.validity.typeMismatch) msg = 'Please enter a valid email address.';
    else if (input.validity.patternMismatch) msg = 'Please enter a valid phone number.';
    err.textContent = msg;
    field.toggleAttribute('data-invalid', !!msg);
    input.setAttribute('aria-invalid', !!msg);
    return !msg;
  };
  const stepValid = step => {
    const fields = [...step.querySelectorAll('.field')];
    const ok = fields.map(check).every(Boolean);
    if (!ok) fields.find(f => f.hasAttribute('data-invalid')).querySelector('input, textarea').focus();
    return ok;
  };
  form.querySelectorAll('.field input, .field textarea').forEach(i =>
    i.addEventListener('blur', () => i.value && check(i.closest('.field'))));

  form.querySelector('[data-next]').addEventListener('click', () => {
    if (!stepValid(steps[0])) return;
    steps[0].hidden = true; steps[1].hidden = false;
    steps[1].querySelector('textarea').focus();
  });
  form.querySelector('[data-back]').addEventListener('click', () => {
    steps[1].hidden = true; steps[0].hidden = false;
    steps[0].querySelector('input').focus();
  });

  form.addEventListener('submit', e => {
    e.preventDefault();
    if (!stepValid(steps[1])) return;
    const d = Object.fromEntries(new FormData(form));
    const body = `Name: ${d.first} ${d.last}\nEmail: ${d.email}\nPhone: ${d.phone_cc || ''} ${d.phone}\nCity: ${d.city}\n\n${d.message}`;
    location.href = `mailto:ahlan@eightysixmedia.ae?subject=${encodeURIComponent('New enquiry from ' + d.first + ' ' + d.last)}&body=${encodeURIComponent(body)}`;
    steps[1].hidden = true;
    status.hidden = false;
    status.focus();
  });
});

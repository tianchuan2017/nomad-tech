const header = document.querySelector('header');
const toggle = document.querySelector('#toggle');
const language = document.querySelector('.language');
const copy = document.querySelector('#copy');
const message = document.querySelector('#copied');
const chinese = document.documentElement.lang === 'zh-CN';

function menu(open) {
  header.classList.toggle('open', open);
  toggle.setAttribute('aria-expanded', String(open));
}

toggle.addEventListener('click', event => {
  const open = !header.classList.contains('open');
  menu(open);
  if (open && event.detail === 0) header.querySelector('nav a').focus();
});
document.addEventListener('click', event => {
  if (!toggle.contains(event.target)) menu(false);
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && header.classList.contains('open')) {
    menu(false);
    toggle.focus();
  }
});
document.addEventListener('focusin', event => {
  if (!header.contains(event.target)) menu(false);
});
language.addEventListener('click', () => {
  const atEnd = scrollY + innerHeight >= document.documentElement.scrollHeight - 2;
  const section = [...document.querySelectorAll('main > section')].find(el =>
    el.getBoundingClientRect().bottom > innerHeight * 0.35);
  const value = document.querySelector('#value').getBoundingClientRect();
  if (atEnd) language.hash = location.hash === '#contact' ? 'contact' : 'company';
  else if (value.top <= innerHeight * .35 && value.bottom > innerHeight * .35) language.hash = 'value';
  else language.hash = section?.id || '';
});

if (navigator.clipboard) {
  copy.hidden = false;
  let timer;
  copy.addEventListener('click', async () => {
    const address = document.querySelector('.email a');
    const ok = await navigator.clipboard.writeText(address.textContent.trim()).then(() => true, () => false);
    copy.classList.toggle('done', ok);
    message.textContent = ok ? (chinese ? '邮箱已复制' : 'Email copied') : (chinese ? '请选中邮箱地址复制' : 'Select the address to copy it');
    clearTimeout(timer);
    timer = setTimeout(() => {
      copy.classList.remove('done');
      message.textContent = '';
    }, 2500);
  });
}

const fields = [...document.querySelectorAll('.calculation input')];
const output = document.querySelector('.result output');
const error = document.querySelector('#calc-error');
const currency = new Intl.NumberFormat(chinese ? 'zh-CN' : 'en-US', { maximumFractionDigits: 2 });

function estimate() {
  const valid = fields.every(field => field.value !== '' && field.validity.valid);
  error.hidden = valid;
  for (const field of fields) field.setAttribute('aria-invalid', String(!field.validity.valid));
  if (!valid) {
    output.value = '—';
    return;
  }
  const [leads, rate, margin] = fields.map(field => field.valueAsNumber);
  output.value = (chinese ? '¥' : '$') + currency.format(leads * rate * margin / 100);
  output.classList.toggle('compact', output.value.length > 9);
}
for (const field of fields) field.addEventListener('input', estimate);
estimate();

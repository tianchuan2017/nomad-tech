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
  if (atEnd || section?.id === 'company') language.hash = location.hash === '#contact' ? 'contact' : 'company';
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

const sectors = [...document.querySelectorAll('.sectors button')];
document.querySelector('.sectors').hidden = false;
for (const sector of sectors) {
  sector.addEventListener('click', () => {
    for (const button of sectors) {
      button.setAttribute('aria-pressed', String(button === sector));
      document.getElementById(button.getAttribute('aria-controls')).hidden = button !== sector;
    }
  });
}

const address = document.querySelector('.email a').textContent.trim();
const request = document.querySelector('#request');
const scope = document.querySelector('#scope');
const product = document.querySelector('#product');
const market = document.querySelector('#market');
const draft = document.querySelector('#draft');
const note = document.querySelector('#draft-note');
const hint = note.textContent;
const manual = document.querySelector('#manual');
const study = new URLSearchParams(location.search).get('study');
const pilot = [...document.querySelector('#pilot-options').content.children].find(item => item.dataset.study === study);
const brief = document.querySelector('#pilot-brief');
if (pilot) {
  scope.add(pilot);
  pilot.selected = true;
  market.value = pilot.dataset.market;
}
let plainText;

function updateDraft() {
  const subject = (chinese ? '询价 · ' : 'Quote request — ') + scope.value;
  const body = chinese
    ? ['您好，想了解以下服务的交付范围、周期和费用。', '', '服务类型　' + scope.value, '产品或官网　' + product.value.trim(), '目标市场　' + market.value.trim()]
    : ['Hello, please send me a quote with the scope, timeline and fee.', '', 'Service · ' + scope.value, 'Product or website · ' + product.value.trim(), 'Target market · ' + market.value.trim()];
  if (pilot) {
    brief.hidden = !pilot.selected;
    language.search = pilot.selected ? '?study=' + study : '';
    if (pilot.selected) {
      brief.textContent = pilot.dataset.brief;
      body.push('', (chinese ? '希望试做的内容' : 'Requested pilot'), brief.textContent,
        location.origin + location.pathname + 'studies/' + study + '/#pilot');
    }
  }
  const text = body.join('\r\n');
  draft.href = 'mailto:' + address + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(text);
  plainText = [address, subject, '', text].join('\r\n');
  manual.hidden = true;
  note.textContent = hint;
}
for (const link of document.querySelectorAll('[data-plan]')) {
  link.href = '#contact';
  link.addEventListener('click', () => {
    scope.selectedIndex = Number(link.dataset.plan);
    updateDraft();
  });
}
request.addEventListener('input', updateDraft);
document.querySelector('#copy-request').addEventListener('click', async () => {
  const ok = navigator.clipboard && await navigator.clipboard.writeText(plainText).then(() => true, () => false);
  note.textContent = ok
    ? (chinese ? '已复制收件地址、主题和正文，请粘贴到邮箱中发送。' : 'Address, subject and message copied. Paste into your email app to send.')
    : (chinese ? '请复制下方内容，在邮箱中发送。' : 'Copy the text below and send it from your email app.');
  if (!ok) {
    manual.value = plainText;
    manual.hidden = false;
    manual.select();
  }
});
updateDraft();
request.hidden = false;
document.querySelector('.fallback').hidden = true;

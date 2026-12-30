(() => {
  'use strict';
  const el = id => document.getElementById(id);
  const query = new URLSearchParams(location.search);
  const previous = el('previous');
  if (previous) {
    const city = query.get('sample');
    const market = ['london', 'shanghai', 'tokyo'].includes(city) ? '?market=' + city : '';
    location.replace(previous.href + (query.has('sample') ? 'xiaomi/' + market : ''));
    return;
  }

  const language = document.querySelector('.language');
  if (el('report')) {
    if (/^#(?:q|industry|page)=/.test(location.hash)) {
      for (const link of document.querySelectorAll('.language, header .dark, .back')) link.hash = location.hash;
    }
    const cities = [...document.querySelectorAll('.place')];
    const index = cities.findIndex(city => city.dataset.city === query.get('market'));
    if (index >= 0) {
      const param = '?market=' + cities[index].dataset.city;
      language.search = param;
      cities[index].classList.add('selected');
      for (const row of document.querySelectorAll('.platform-row')) {
        row.querySelectorAll('.position')[index].classList.add('selected');
        row.querySelectorAll('article')[index].classList.add('selected');
      }
      document.querySelector('.platform-row').open = true;
    }
    return;
  }

  const cards = [...document.querySelectorAll('.case')];
  const zh = document.documentElement.lang === 'zh-CN';
  const search = el('filter');
  const industry = el('industry');
  const fold = s => s.normalize('NFKD').toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
  const names = cards.map(card => fold(card.dataset.terms));
  const batch = 12;
  const state = new URLSearchParams(location.hash.slice(1));
  const step = Number(state.get('page'));
  let limit = step >= 1 && step <= Math.ceil(cards.length / batch) && Number.isInteger(step) ? step * batch : batch;
  search.value = (state.get('q') || '').slice(0, search.maxLength);
  industry.value = state.get('industry') || '';
  if (industry.selectedIndex < 0) industry.selectedIndex = 0;

  function filter() {
    const words = search.value.split(/\s+/).map(fold).filter(Boolean);
    const group = industry.value;
    let hits = 0;
    cards.forEach((card, i) => {
      const match = (!group || group === card.dataset.sector) && words.every(word => names[i].includes(word));
      if (match) hits++;
      card.hidden = !match || hits > limit;
    });
    el('showing').textContent = hits === cards.length ? '' : hits ?
      (zh ? '匹配 ' + hits + ' 个案例' : hits + (hits === 1 ? ' case' : ' cases')) :
      (zh ? '没有匹配的案例' : 'No matching cases');
    el('reset').hidden = hits > 0;
    el('more').hidden = hits <= limit;
    const params = new URLSearchParams();
    if (search.value) params.set('q', search.value);
    if (group) params.set('industry', group);
    if (limit > batch) params.set('page', limit / batch);
    const hash = params.toString() ? '#' + params : '';
    if (location.hash !== hash) history.replaceState(null, '', location.pathname + hash);
    language.hash = hash;
    for (const card of cards) if (!card.hidden) card.hash = hash;
  }
  function refresh() {
    limit = batch;
    filter();
  }
  search.addEventListener('input', refresh);
  industry.addEventListener('change', refresh);
  el('reset').addEventListener('click', () => {
    search.value = industry.value = '';
    refresh();
    search.focus();
  });
  el('more').addEventListener('click', () => {
    const visible = cards.filter(card => !card.hidden).length;
    limit += batch;
    filter();
    cards.filter(card => !card.hidden)[visible].focus({preventScroll:true});
  });
  filter();
  el('filters').hidden = false;
})();

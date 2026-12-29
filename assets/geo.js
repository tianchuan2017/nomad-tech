(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const zh = document.documentElement.lang === 'zh-CN';
  const t = (en, cn) => zh ? cn : en;
  const api = 'https://geo.178.157.60.143.nip.io:8443/v1';
  const auth = $('auth'), history = $('history'), form = $('check');
  const messages = {
    credentials: t('Check your username and use at least 8 characters for your password.', '请检查用户名格式，密码至少 8 位。'),
    incorrect: t('The username or password is incorrect.', '用户名或密码有误。'),
    taken: t('That username is taken. Try another or sign in.', '用户名已注册，请换一个或直接登录。'),
    invalid: t('Enter a product category and a brand.', '请填写有效的商品品类和品牌。'),
    locations: t('Enter 1–3 locations of up to 60 characters each, separated by commas.', '请填写 1 至 3 个地区，每个最多 60 字，用逗号或顿号分隔。'),
    category: t('Add a product category, such as headphones.', '请填写具体品类，例如降噪耳机。'),
    busy: t('All model slots are busy. Try again shortly. Your check is still available.', '当前查询较多，请稍后再试。免费次数已保留。'),
    failed: t('Fewer than two platforms returned full lists. Your free check is still available. Try again later.', '返回完整名单的平台少于两家，已保留免费次数，请稍后再试。'),
    session: t('Your session has expired. Please sign in again.', '登录已过期，请重新登录。'),
    network: t('Could not connect. Check your connection and try again.', '连接暂时中断，请检查网络后重试。'),
    limited: t('Too many requests. Try again in a minute.', '操作较频繁，请稍等一分钟再试。')
  };
  const date = seconds => new Date(seconds * 1000).toLocaleString(zh ? 'zh-CN' : 'en', {
    year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit'
  });
  const statuses = {running: t('In progress', '查询中'), failed: t('Retry available', '可重试')};
  let token = sessionStorage.getItem('nomad.geo.session');
  let register, resume, timer, generation = 0;

  async function request(path, body) {
    const headers = {};
    if (token) headers.Authorization = 'Bearer ' + token;
    if (body) headers['Content-Type'] = 'application/json';
    const response = await fetch(api + path, {
      method: body ? 'POST' : 'GET', headers, credentials: 'omit',
      signal: AbortSignal.timeout(20000), body: body ? JSON.stringify(body) : undefined
    });
    const payload = response.headers.get('Content-Type')?.includes('application/json') ? await response.json() : {};
    if (!response.ok) throw {error: response.status === 429 && !payload.error ? 'limited' : payload.error, id: payload.id};
    return payload;
  }

  function add(parent, tag, text, cls) {
    const el = document.createElement(tag);
    if (text != null) el.textContent = text;
    if (cls) el.className = cls;
    parent.append(el);
    return el;
  }

  function show(section) {
    for (const id of ['check', 'pending', 'report']) $(id).hidden = section !== id;
    $('intro').hidden = section === 'report';
    $('signin').hidden = !!token;
    $('account').hidden = !token;
    $('signin').disabled = false;
    $('run').disabled = section !== 'check';
    $('trial').textContent = token ? t('1 free check available', '剩余 1 次免费查询') :
      t('One free check per account.', '每个账号可免费查询一次。');
    $('notice').hidden = $('refresh').hidden = true;
  }

  function reset() {
    generation++;
    clearTimeout(timer);
    token = null;
    sessionStorage.removeItem('nomad.geo.session');
    sessionStorage.removeItem('nomad.geo.draft');
    form.reset();
    $('credentials').reset();
    for (const id of ['profile','entries','score','subject','summary-text','meta','averages','markets','pending-info']) $(id).replaceChildren();
    if (history.open) history.close();
    show('check');
  }

  function warn(code, retry = false) {
    if (code === 'session') reset();
    $('notice').textContent = messages[code] || messages.network;
    $('notice').hidden = false;
    $('refresh').hidden = !(retry && token);
    $('run').disabled = retry && !!token;
  }

  function login(create, withCheck) {
    register = create;
    resume = withCheck;
    $('auth-title').textContent = create ? t('Create an account','注册账号') : t('Sign in','登录');
    $('auth-copy').textContent = withCheck ? t('Continue to run your free check and save your report.', '本次免费查询的报告会自动保存到账号。') :
      t('One free check per account. Revisit your reports anytime.', '免费查询一次，历史报告可随时回看。');
    $('confirm').textContent = create ?
      (withCheck ? t('Create account & run check', '注册并查询') : t('Create account', '注册')) :
      (withCheck ? t('Sign in & run check', '登录并查询') : t('Sign in','登录'));
    $('switch').textContent = create ? t('Already have an account? Sign in', '已有账号？直接登录') : t('New here? Create an account', '没有账号？免费注册');
    $('password').autocomplete = create ? 'new-password' : 'current-password';
    $('password').value = '';
    $('auth-error').hidden = true;
    if (!auth.open) auth.showModal();
    $('username').focus();
  }

  function present(report) {
    const {product, brand, created, score, locations, result} = report;
    const platforms = result.platforms;
    const rows = platforms.flatMap(p => p.markets);
    const hits = rows.filter(r => r.rank).length;
    $('score').textContent = score;
    $('arc').setAttribute('stroke-dasharray', score + ' 100');
    $('subject').textContent = brand + ' · ' + product;
    $('summary-text').textContent = t(
      'Your brand appeared on ' + hits + ' of ' + rows.length + ' shortlists.',
      '共获得 ' + rows.length + ' 份推荐名单，你的品牌上榜 ' + hits + ' 次。');
    $('meta').textContent = t(platforms.length + ' platforms · ' + locations.length + (locations.length === 1 ? ' market' : ' markets'),
      platforms.length + ' 个平台 · ' + locations.length + ' 个地区') + '  ·  ' + date(created);
    $('averages').replaceChildren();
    if (locations.length > 1) {
      for (const p of platforms) {
        const label = add($('averages'), 'span', p.platform + ' ');
        add(label, 'strong', p.score + t(' pts',' 分'));
      }
    }
    $('markets').replaceChildren();
    locations.forEach((location, i) => {
      const group = add($('markets'), 'section', null, 'market');
      const header = add(group, 'div', null, 'market-heading');
      add(header, 'h2', location);
      const localScore = Math.round(platforms.reduce((sum,p) => sum + p.markets[i].score, 0) / platforms.length);
      add(header, 'span', t('Market GEO ', '地区 GEO ') + localScore + '/100');
      const cards = add(group, 'div', null, 'lists');
      for (const {platform, model, markets} of platforms) {
        const row = markets[i];
        const card = add(cards, 'article', null, 'panel');
        const head = add(card, 'div', null, 'model-heading');
        add(head, 'h3', platform);
        add(head, 'strong', row.score + t(' pts',' 分'));
        add(card, 'p', model.split('/').at(-1).replace(/:free$/, ''), 'model');
        add(card, 'p', row.rank ? t('Ranked #' + row.rank, '排名第 ' + row.rank + ' 位') :
          t('Outside top 5', '未进前五'), row.rank ? 'rank found' : 'rank');
        const list = add(card, 'ol');
        row.names.forEach((name, index) => {
          const matched = row.rank === index + 1;
          const item = add(list, 'li', null, matched ? 'hit' : '');
          add(item, 'span', index + 1).ariaHidden = 'true';
          const alias = result.aliases[name];
          add(item, 'span', zh && matched && alias && alias !== name ? name + ' · ' + alias : name);
        });
      }
    });
    show('report');
    $('report').focus({preventScroll: true});
    window.scrollTo(0, 0);
  }

  function listReports(data) {
    $('profile').textContent = data.username + '  ·  ' + (data.free ?
      t('1 free check left','剩余 1 次免费查询') : t('Report history','历史记录'));
    $('entries').replaceChildren();
    if (!data.reports.length) add($('entries'), 'p', t('Your first report will appear here.', '首次查询后，报告会显示在这里。'));
    for (const r of data.reports) {
      const button = add($('entries'), 'button');
      add(button, 'strong', r.brand + ' · ' + r.product);
      add(button, 'span', r.locations.join(zh ? '、' : ', ') + ' · ' + date(r.created));
      const archived = r.status === 'failed' && !data.free;
      add(button, 'b', archived ? t('Incomplete','未完成') : (r.score == null ? statuses[r.status] : r.score + '/100'));
      button.disabled = archived;
      button.onclick = () => {
        history.close();
        refresh(r.id);
      };
    }
  }

  async function refresh(id, shouldRun = false) {
    const turn = ++generation;
    clearTimeout(timer);
    $('run').disabled = true;
    $('refresh').hidden = true;
    try {
      const data = await request('/queries');
      if (turn !== generation) return;
      listReports(data);
      if (data.free && shouldRun) return submit();
      const active = data.reports.find(r => r.status !== 'failed');
      const entry = active || data.reports.find(r => r.id === id) || data.reports[0];
      if (!entry || entry.status === 'failed') {
        show('check');
        if (entry) {
          $('product').value = entry.product;
          $('locations').value = entry.locations.join(zh ? '、' : ', ');
          $('brand').value = entry.brand;
          warn('failed');
        }
      } else if (entry.status === 'running') {
        $('pending-info').textContent = [entry.brand, entry.product, ...entry.locations].join(' · ');
        show('pending');
        timer = setTimeout(() => refresh(entry.id), 3000);
      } else {
        const report = await request('/queries/' + entry.id);
        if (turn === generation) present(report);
      }
    } catch (error) {
      if (turn === generation) warn(error.error, true);
    }
  }

  function inputs() {
    return {product: $('product').value.trim(), brand: $('brand').value.trim(),
      locations: $('locations').value.split(/[,，、;；\n]+/).map(i => i.trim()).filter(Boolean)};
  }

  async function submit() {
    const body = inputs();
    if (!body.brand || !body.product) return warn('invalid');
    if (body.locations.length < 1 || body.locations.length > 3 || body.locations.some(s => s.length > 60)) return warn('locations');
    if (body.product.toLowerCase() === body.brand.toLowerCase()) return warn('category');
    if (!token) return login(true, true);
    const turn = ++generation;
    $('run').disabled = true;
    $('notice').hidden = true;
    $('trial').textContent = t('Starting your check…','正在提交查询…');
    try {
      const entry = await request('/queries', body);
      if (turn === generation) refresh(entry.id);
    } catch (error) {
      if (turn !== generation) return;
      if (error.id) return refresh(error.id);
      $('trial').textContent = t('1 free check available', '剩余 1 次免费查询');
      warn(error.error, !error.error);
    }
  }

  $('credentials').onsubmit = async e => {
    e.preventDefault();
    const runAfterAuth = resume;
    const body = {username: $('username').value.trim(), password: $('password').value};
    $('auth-error').hidden = true;
    $('switch').disabled = $('confirm').disabled = auth.querySelector('.close').disabled = true;
    try {
      const user = await request(register ? '/register' : '/login', body);
      token = user.token;
      sessionStorage.setItem('nomad.geo.session', token);
      auth.close();
      $('credentials').reset();
      $('signin').hidden = true;
      $('account').hidden = false;
      refresh(null, runAfterAuth);
    } catch (error) {
      $('auth-error').textContent = messages[error.error] || messages.network;
      $('auth-error').hidden = false;
    } finally {
      $('switch').disabled = $('confirm').disabled = auth.querySelector('.close').disabled = false;
    }
  };

  for (const close of document.querySelectorAll('.close')) close.onclick = () => close.closest('dialog').close();
  auth.oncancel = e => { if ($('confirm').disabled) e.preventDefault(); };
  auth.onclose = () => { $('password').value = ''; resume = false; };
  $('signin').onclick = () => login(false, false);
  $('switch').onclick = () => login(!register, resume);
  $('account').onclick = () => history.showModal();
  $('logout').onclick = async () => {
    const pending = request('/logout', {});
    reset();
    await pending.catch(() => warn('network'));
  };
  $('refresh').onclick = () => refresh();
  form.onsubmit = e => { e.preventDefault(); submit(); };
  document.querySelector('.language').onclick = () => {
    if (!form.hidden) sessionStorage.setItem('nomad.geo.draft', JSON.stringify(inputs()));
  };
  const draft = sessionStorage.getItem('nomad.geo.draft');
  if (draft) {
    const values = JSON.parse(draft);
    sessionStorage.removeItem('nomad.geo.draft');
    $('product').value = values.product;
    $('brand').value = values.brand;
    $('locations').value = values.locations.join(zh ? '、' : ', ');
  }
  if (token) refresh();
  else show('check');
  window.addEventListener('pageshow', e => {
    if (e.persisted) {
      token = sessionStorage.getItem('nomad.geo.session');
      if (token) refresh();
      else reset();
    }
  });
})();

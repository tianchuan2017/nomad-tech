const controls = document.getElementById('options');
const answers = [...document.querySelectorAll('#results li')];
const languageLink = document.querySelector('.language');
const sheet = document.getElementById('worksheet');
const chinese = document.documentElement.lang === 'zh-CN';
const word = (en, zh) => chinese ? zh : en;

function updateSheet() {
  const kind = sheet.dataset.sheet;
  const fields = [...sheet.querySelectorAll('input[type="number"]')];
  const mode = sheet.querySelector('select')?.selectedIndex || 0;
  const output = sheet.querySelector('output');
  const actions = sheet.querySelector('.reply-actions');
  const values = fields.map(field => field.valueAsNumber);
  const [a,b,c,d,e] = values;
  const selected = Number(controls.dataset.choice);
  const cash = (v,currency) => currency + (v/100).toLocaleString('en-GB',{minimumFractionDigits:2,maximumFractionDigits:2});
  const fmt = n => String(Number(n.toFixed(4)));
  const ask = word('Fill in all amounts to calculate.','请填齐各项金额。');
  let summary = '';
  let detail = '';
  let english = '';
  let hint = '';
  delete sheet.dataset.english;
  actions.querySelector('small').textContent = '';
  if (!fields.every(f => f.validity.valid && f.valueAsNumber <= 10000000)) {
    if (fields.some(f => f.valueAsNumber > 10000000 || f.validity.stepMismatch || f.validity.rangeUnderflow || f.validity.badInput)) {
      hint = word('Check the amount, units and decimal places.','请检查数值、单位和小数位。');
    } else if (kind === 'precision-scanning') {
      hint = word('Enter the reference, tolerance and three readings in mm.','填好基准、允许偏差和三次读数后计算。');
    } else if (kind === 'lawn-care') {
      hint = word('Enter a slope reading.','请输入坡面读数。');
    } else if (kind === 'camp-coffee') {
      hint = word('Enter the group size and number of mornings.','请填写人数和早餐次数。');
    } else hint = ask;
  } else if (kind === 'pool-care') {
    const lo = Math.round(a*100), hi = Math.round(b*100);
    const total = e+values[5]-c-d;
    const premium = values[5]-d;
    const gap = hi-lo, change = lo*total+gap*premium;
    const basis = mode===2 ? word('Contribution','贡献额') : word('Revenue','销售额');
    const aud = v => cash(v,'A$');
    if (lo <= 0 || (mode!==2 && hi < lo)) hint = word('Check the price order and enter a positive amount per extra sale.','请核对两档价格，每笔新增订单的金额应大于零。');
    else {
      const sign = n => n>0 ? '+'+n : String(n);
      summary = basis + ' ' + (change < 0 ? '−' : change > 0 ? '+' : '') + aud(Math.abs(change));
      detail = word(`Old page ${aud(lo*c+hi*d)}, new page ${aud(lo*e+hi*values[5])}. Change in units ${sign(total)}, including ${sign(premium)} on the higher model. `,
        `原页 ${aud(lo*c+hi*d)}，新页 ${aud(lo*e+hi*values[5])}。总销量变化 ${sign(total)} 台，其中贵款变化 ${sign(premium)} 台。`);
      if (premium<0 && total>0) {
        const threshold = aud(Math.floor(lo*total/-premium));
        detail += word(`At these volumes the break-even gap per unit is ${threshold}. `,`按这组销量，单台价差最多可以到 ${threshold}。`);
      }
      if (premium<0 && gap>0) {
        const min = Math.ceil(-premium*gap/lo);
        detail += word(`With ${-premium} fewer premium orders, total sales must rise by at least ${min} units to break even.`,`贵款少卖 ${-premium} 台，总销量至少多出 ${min} 台才能补平。`);
      }
    }
  } else if (kind === 'precision-scanning') {
    if (selected>=2) hint = word('For shape only, send the marked-up mesh. Select the dimension check above to assess readings.','外形复刻请交付标注网格。若还需核对读数，先在上方选择核对配合尺寸。');
    else if (a<=0 || Math.min(c,d,e)<=0) hint = word('Use diameters above zero.','外径读数应大于零。');
    else {
      const [ref,tolerance,...readings] = values.map(v => Math.round(v*10000));
      const deviations = readings.map(v=>Math.abs(v-ref));
      const max = Math.max(...deviations);
      const spread = Math.max(...readings)-Math.min(...readings);
      const result = max<=tolerance;
      const peak = fmt(max/10000), span = fmt(spread/10000);
      const sample = [c,d,e].join(' / ');
      summary = result ? word('All three within the agreed limit','三次读数均在约定偏差内') :
        word('Outside limit on scan ' + (deviations.indexOf(max)+1),'最大偏差超限，复查第 '+(deviations.indexOf(max)+1)+' 次');
      english = `Reference ${a} ± ${b} mm. Scans ${sample} mm. Largest absolute difference ${peak} mm. Range ${span} mm.`;
      detail = word(english,`参考值 ${a} ± ${b} 毫米。读数 ${sample} 毫米。最大绝对偏差 ${peak} 毫米，极差 ${span} 毫米。`);
      if (readings.every(v=>v>ref+tolerance) && !(selected%2)) {
        detail += word(' All three are high. Check coating thickness before changing calibration.','三次都偏大且超限。调校机器前，先核涂层厚度。');
        english += ' All three are high. Check coating thickness before changing calibration.';
      }
      english += result ? ' All three readings are within the agreed limit.' : ' Please review the setup before sign-off.';
    }
  } else if (kind === 'indoor-cycling') {
    const slot = sheet.querySelector('[type=date]');
    const [trainer,hub,fit] = values.map(v=>Math.round(v*100));
    const gbp = v=>cash(v,'£');
    const total = gbp(trainer+hub+fit);
    if (a<=0) hint = word('Enter the trainer price.','请填主机售价。');
    else if (selected>=2) hint = word('Confirm the cassette interface above before quoting the freehub.','上方确认飞轮接口后，再把塔基计入总价。');
    else if (!slot.disabled && !slot.validity.valid) hint = word('Check the fitting date.','请核对装车日期。');
    else {
      const ready = selected===1 ? word('Fitting subject to parts delivery.','调货到店后安排装车。') :
        slot.value ? word('Earliest fitting ','最早可装日期 ')+slot.value : word('Fitting date to be confirmed.','装车日期待定。');
      summary = word('Fitted price ','含安装合计 ')+total;
      english = `Trainer ${gbp(trainer)} + freehub ${gbp(hub)} + fitting ${gbp(fit)}.`;
      detail = word(english,`主机 ${gbp(trainer)} + 塔基 ${gbp(hub)} + 工时 ${gbp(fit)}。`)+' '+ready;
      english += ' Fitted total '+total+'. '+(selected===1?'Fitting subject to parts delivery.':slot.value?'Earliest fitting '+slot.value+'.':'Fitting date to be confirmed.');
    }
  } else if (kind === 'parking-watch') {
    const saved = Math.round(a*Math.round(b*100))+Math.round(c*100)-Math.round(d*100);
    summary = word('Per 100 bookings ','每百次预约 ')+(saved<0?'−':saved>0?'+':'')+cash(Math.abs(saved),'£');
    detail = word(`${a} hours at £${b} plus £${c} in parts, less £${d} for checks.`,`工位 ${a} 小时 × £${b}，加上配件 £${c}，扣除核验成本 £${d}。`);
  } else if (kind === 'camp-coffee') {
    const n = a*b;
    if (a<1 || b<1) hint = word('Enter at least one person and one morning.','人数、早餐次数都要大于零。');
    else {
      const min = Math.max(0,n-5),max = Math.max(0,n-3);
      const reserve = min===max?String(max):min+'–'+max;
      summary = word(`${n} shots · ${50*n} ml of water`,`${n} 份浓缩 · ${50*n} 毫升水`);
      detail = word(`For ${a} people over ${b} mornings, allow ${reserve} backup servings. The cold-water guidance is 3–5 shots per charge.`,`${a} 人吃 ${b} 次早餐。按冷水一充 3 至 5 杯备货，另留 ${reserve} 份后备。`);
    }
  } else if (kind === 'lawn-care') {
    if (mode && a>=90) hint = word('Enter an angle below 90°.','坡角应小于 90°。');
    else {
      const grade = mode ? Math.tan(a*Math.PI/180)*100 : a;
      const angle = mode ? a : Math.atan(a/100)*180/Math.PI;
      summary = fmt(grade)+'% ≈ '+fmt(angle)+'°';
      detail = word('Interior limit of 80%','内部工作区 80% 上限')+
        (grade>80 ? word(' exceeded. Revise the mowing area.','已超出。先调整作业范围。') : word(' met. Check the surface and space for turns.','以内。再核查地面和转向空间。'));
      if (selected%2) detail = word('Edge selected. Check the boundary and turning instructions for this model.','选中了边界或掉头处，请按该型号的边界安装规范单独核对。');
    }
  }
  output.replaceChildren();
  if (hint) output.textContent = hint;
  else {
    const strong = document.createElement('strong');
    strong.textContent = summary;
    output.append(strong,detail);
    if (english) sheet.dataset.english = english;
  }
  actions.hidden = !!hint;
}

function showAdvice() {
  const values = [...controls.querySelectorAll('input:checked')].map(input => Number(input.value));
  const selected = values[0] * 2 + values[1];
  answers.forEach((answer, i) => { answer.hidden = i !== selected; });
  controls.dataset.choice = selected;
  document.querySelector('.picker .reply-actions small').textContent = '';
  if (sheet) {
    const date = sheet.querySelector('[type=date]');
    if (date) date.disabled = selected!==0;
    if (sheet.dataset.sheet==='lawn-care') sheet.querySelector('select').selectedIndex = values[0];
    updateSheet();
  }
}

function restoreGuide() {
  const match = /^#guide-([0-3])$/.exec(location.hash);
  if (match) {
    const selected = Number(match[1]);
    controls.querySelectorAll('fieldset').forEach((fieldset, i) => {
      fieldset.querySelectorAll('input')[i === 0 ? selected >> 1 : selected % 2].checked = true;
    });
  }
  showAdvice();
  if (match) document.getElementById('guide').scrollIntoView({behavior: 'instant'});
}

if (sheet) {
  sheet.hidden = false;
  const date = sheet.querySelector('[type=date]');
  if (date) {
    const today = new Date();
    date.min = new Date(today.getTime()-today.getTimezoneOffset()*60000).toISOString().slice(0,10);
  }
  if (sheet.dataset.sheet==='pool-care') {
    const choice = sheet.querySelector('select');
    const amounts = [...sheet.querySelectorAll('input')].slice(0,2);
    const saved = [amounts.map(f=>f.value),['2299','3499'],['','']];
    let previous = 0;
    choice.onchange = () => {
      const mode = choice.selectedIndex;
      saved[previous] = amounts.map(f=>f.value);
      previous = mode;
      amounts.forEach((f,i)=>{f.value=saved[mode][i];});
      updateSheet();
    };
  }
  if (sheet.dataset.sheet==='lawn-care') {
    const unit = sheet.querySelector('select');
    unit.onchange = () => {
      controls.querySelectorAll('input[name="group-0"]')[unit.selectedIndex].checked = true;
      showAdvice();
    };
  }
  sheet.addEventListener('input', updateSheet);
}
document.querySelector('.picker .reply-actions').hidden = false;
for (const button of document.querySelectorAll('[data-copy]')) {
  button.addEventListener('click', async () => {
    const feedback = button.parentElement.querySelector('small');
    const active = answers[controls.dataset.choice];
    const isTotal = button.dataset.copy==='calculation';
    const isEnglish = button.dataset.copy==='en';
    let value = isEnglish ? active.dataset.en : active.querySelector('p').textContent;
    if (isTotal) {
      value = sheet.querySelector('output').innerText;
      if (sheet.dataset.sheet==='indoor-cycling') value = active.querySelector('p').textContent+'\n'+value;
      if (sheet.dataset.sheet==='precision-scanning') value = word('Diameter check','外径复核')+'\n'+value;
    }
    if (button.dataset.copy==='worksheet-en') {
      value = sheet.dataset.english;
      if (sheet.dataset.sheet==='indoor-cycling') value = active.dataset.en+'\n'+value;
    }
    if (!value) return;
    const manual = () => {
      feedback.textContent = word('Select and copy the text below.','选中下方文字即可复制。');
      const field = document.createElement('textarea');
      field.readOnly = true;
      field.value = value;
      field.setAttribute('aria-label',word('Text to copy','待复制文字'));
      feedback.append(field);
      field.select();
    };
    if (!navigator.clipboard) return manual();
    await navigator.clipboard.writeText(value).then(() => {
      feedback.textContent = word('Copied','已复制');
    },manual);
  });
}
controls.hidden = false;
controls.addEventListener('change', showAdvice);
document.getElementById('results').classList.add('interactive');
window.addEventListener('pageshow', restoreGuide);
languageLink.addEventListener('click', () => {
  const active = [...document.querySelectorAll('.chapter:not([hidden]), #method')].find(node => {
    const box = node.getBoundingClientRect();
    return box.top < innerHeight * .5 && box.bottom > innerHeight * .35;
  });
  if (active?.id === 'guide') languageLink.hash = 'guide-' + controls.dataset.choice;
  else languageLink.hash = active?.id || '';
});
restoreGuide();

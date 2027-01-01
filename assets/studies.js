const controls = document.getElementById('options');
const answers = [...document.querySelectorAll('#results li')];
const languageLink = document.querySelector('.language');

function showAdvice() {
  const values = [...controls.querySelectorAll('input:checked')].map(input => Number(input.value));
  const selected = values[0] * 2 + values[1];
  answers.forEach((answer, i) => { answer.hidden = i !== selected; });
  controls.dataset.choice = selected;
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

controls.hidden = false;
controls.addEventListener('change', showAdvice);
document.getElementById('results').classList.add('interactive');
window.addEventListener('pageshow', restoreGuide);
languageLink.addEventListener('click', () => {
  const active = [...document.querySelectorAll('.chapter, #method')].find(node => {
    const box = node.getBoundingClientRect();
    return box.top < innerHeight * .5 && box.bottom > innerHeight * .35;
  });
  if (active?.id === 'guide') languageLink.hash = 'guide-' + controls.dataset.choice;
  else languageLink.hash = active?.id || '';
});
restoreGuide();

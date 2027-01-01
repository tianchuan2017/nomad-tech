const zh = document.documentElement.lang === 'zh-CN';
const language = document.querySelector('header .language');
function openStudySection() {
  const target = document.getElementById(location.hash.slice(1));
  if (target instanceof HTMLDetailsElement) target.open = true;
  language.hash = target?.id || '';
}
openStudySection();
window.addEventListener('hashchange', openStudySection);

for (const button of document.querySelectorAll('.copy-query')) {
  if (!navigator.clipboard?.writeText) continue;
  button.hidden = false;
  button.addEventListener('click', async () => {
    const prompt = button.previousElementSibling.textContent;
    const status = button.nextElementSibling;
    try {
      await navigator.clipboard.writeText(prompt);
      status.textContent = zh ? '已复制' : 'Copied';
    } catch {
      status.textContent = zh ? '请选中上方英文复制' : 'Select the prompt above to copy';
    }
  });
}

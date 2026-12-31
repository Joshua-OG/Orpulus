// Work instructions: larger pictures, and finding a task by any word in it.
const big = document.getElementById('big'), large = big.querySelector('img');
document.querySelectorAll('.pic').forEach((b) => b.addEventListener('click', () => {
  const i = b.querySelector('img'); large.src = i.src; large.alt = i.alt; big.showModal();
}));
big.addEventListener('click', () => big.close());

const find = document.getElementById('find'), nothing = document.getElementById('nothing'), toc = document.getElementById('toc');
const small = matchMedia('(max-width: 1000px)');
const words = new Map([...toc.querySelectorAll('li')].map((li) => [li, (document.querySelector(li.firstChild.getAttribute('href'))?.textContent || li.textContent).toLowerCase()]));
const was = [...toc.querySelectorAll('details')].map((d) => [d, d.open]);
if (small.matches) toc.open = false;          // on a phone the text comes first
small.addEventListener('change', () => { toc.open = !small.matches; });
find.addEventListener('input', () => {
  const w = find.value.trim().toLowerCase().split(/\s+/).filter(Boolean); let n = 0;
  if (w.length) toc.open = true;
  for (const [li, t] of words) { const ok = w.every((x) => t.includes(x)); li.classList.toggle('none', !ok); if (ok) n += 1; }
  for (const [d, o] of was) { const has = [...d.querySelectorAll('li')].some((li) => !li.classList.contains('none')); d.classList.toggle('none', w.length > 0 && !has); d.open = w.length ? has : o; }
  toc.querySelectorAll('.toc-h').forEach((h) => h.classList.toggle('none', w.length > 0));
  nothing.classList.toggle('none', n > 0);
});
toc.addEventListener('click', (e) => { if (small.matches && e.target.closest('li a')) toc.open = false; });

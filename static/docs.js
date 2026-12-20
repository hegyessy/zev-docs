// Use the catalog links as delivered, including a static host's project prefix.
const openSearch = document.querySelector('.find-guide');
const dialog = document.querySelector('dialog');
const input = dialog.querySelector('input');
const count = dialog.querySelector('[role=status]');
const results = dialog.querySelector('nav');

function normalize(text) {
  return text.toLowerCase().replace(/['’]/g, '');
}

const guides = Array.from(document.querySelectorAll('.desktop-nav .nav-group a'), (link) => {
  const group = link.parentElement.querySelector('summary').textContent;
  const title = link.textContent;
  const name = normalize(title);
  const terms = normalize([title, group, link.dataset.search].join(' '));
  const result = document.createElement('a');
  result.href = link.href;
  const label = document.createElement('span');
  label.textContent = group;
  result.append(title, label);
  return { name, terms, result };
});

function filterGuides() {
  const query = normalize(input.value.trim());
  const words = query.split(/\s+/);
  const matches = guides.filter(({ terms }) => words.every(word => terms.includes(word)));
  const rank = ({ name }) => name === query ? 0 : name.includes(query) ? 1 : 2;
  matches.sort((a, b) => rank(a) - rank(b));
  results.replaceChildren(...matches.map(({ result }) => result));
  results.scrollTop = 0;
  count.textContent = matches.length === 0 ? 'No guides found' :
    matches.length === 1 ? '1 guide' : matches.length + ' guides';
}

function showSearch() {
  // WebKit may leave focus inside a closed dialog if it had no opener.
  if (document.activeElement === document.body) openSearch.focus({ preventScroll: true });
  input.value = '';
  filterGuides();
  dialog.showModal();
}

openSearch.hidden = !dialog.showModal;
openSearch.addEventListener('click', showSearch);
dialog.querySelector('button').addEventListener('click', () => dialog.close());
input.addEventListener('input', filterGuides);
dialog.addEventListener('keydown', event => {
  if (event.isComposing) return;
  if (event.key === 'Escape') {
    event.preventDefault();
    dialog.close();
  }
  if (event.key === 'Enter' && event.target === input) results.firstElementChild?.click();
  if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
  const link = event.target.closest('a');
  const next = event.key === 'ArrowDown'
    ? (link ? link.nextElementSibling : results.firstElementChild)
    : link?.previousElementSibling ?? input;
  event.preventDefault();
  next?.focus();
});
document.addEventListener('keydown', event => {
  if (event.key !== '/' || openSearch.hidden || dialog.open || event.isComposing ||
      event.ctrlKey || event.altKey || event.metaKey || event.defaultPrevented ||
      event.target.closest('input, textarea, select, [contenteditable]')) return;
  event.preventDefault();
  showSearch();
});

// Once the open chapter has its final height, scroll only the index.
requestAnimationFrame(() => {
  const sidebar = document.querySelector('.sidebar');
  const current = sidebar.querySelector('.desktop-nav [aria-current]');
  const below = current.getBoundingClientRect().bottom - sidebar.getBoundingClientRect().bottom;
  if (below > 0) sidebar.scrollTop += below + current.offsetHeight;
});

// Controls stay outside the source so wrapping never changes copied text.
function copyButton(code) {
  const copy = document.createElement('button');
  copy.type = 'button';
  copy.textContent = 'Copy';
  copy.setAttribute('aria-live', 'polite');
  let reset;
  copy.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(code.textContent);
      copy.textContent = 'Copied';
    } catch {
      window.getSelection().selectAllChildren(code);
      copy.textContent = 'Selected';
    }
    clearTimeout(reset);
    reset = setTimeout(() => copy.textContent = 'Copy', 1800);
  });
  return copy;
}

// Measure unwrapped lines, including when a reader opens a collapsed example.
const widths = new ResizeObserver(entries => {
  for (const { target: pre } of entries) {
    if (!pre.clientWidth) continue;
    const wrap = pre.previousElementSibling.querySelector('[aria-pressed]');
    pre.classList.remove('wrapped');
    wrap.hidden = pre.scrollWidth <= pre.clientWidth;
    if (wrap.hidden) wrap.setAttribute('aria-pressed', 'false');
    else if (wrap.getAttribute('aria-pressed') === 'true') pre.classList.add('wrapped');
  }
});

for (const code of document.querySelectorAll('pre > code')) {
  const pre = code.parentElement;
  pre.tabIndex = 0;
  let label = pre.previousElementSibling;
  if (!label?.classList.contains('code-label')) {
    label = document.createElement('div');
    label.className = 'code-label unlabelled';
    pre.before(label);
  }

  const controls = document.createElement('div');
  controls.className = 'code-controls';
  if (label.textContent) {
    controls.setAttribute('role', 'group');
    controls.setAttribute('aria-label', label.textContent);
  }
  const wrap = document.createElement('button');
  wrap.type = 'button';
  wrap.textContent = 'Wrap';
  wrap.hidden = true;
  wrap.setAttribute('aria-pressed', 'false');
  wrap.addEventListener('click', () => {
    wrap.setAttribute('aria-pressed', String(pre.classList.toggle('wrapped')));
  });
  controls.append(wrap);
  if (navigator.clipboard?.writeText) controls.append(copyButton(code));
  label.append(controls);
  widths.observe(pre);
}

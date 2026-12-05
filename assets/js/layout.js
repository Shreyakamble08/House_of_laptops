/* Resolves paths, configures Tailwind and loads the shared header and footer. */
if (window.tailwind) {
  tailwind.config = { theme: { extend: { colors: {
    navy: 'var(--navy)', navy2: 'var(--navy2)', brand: 'var(--blue)', accent: 'var(--accent)',
    ink: 'var(--ink)', muted: 'var(--muted)', line: 'var(--line)' } } } };
}

/* Every page sets <html data-root=""> (home) or data-root="../" (inside /pages). */
const ROOT = document.documentElement.dataset.root || '';
const url = path => ROOT + path;

function fixLinks(scope) {
  scope.querySelectorAll('[data-href]').forEach(a => a.setAttribute('href', url(a.dataset.href)));
}

async function loadComponent(name) {
  const slot = document.getElementById(`site-${name}`);
  if (!slot) return;
  try {
    const css = document.createElement('link');
    css.rel = 'stylesheet';
    css.href = url(`components/${name}/${name}.css`);
    document.head.appendChild(css);
    const res = await fetch(url(`components/${name}/${name}.html`));
    if (!res.ok) throw new Error(res.status);
    slot.innerHTML = await res.text();
    fixLinks(slot);
    await new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = url(`components/${name}/${name}.js`);
      s.onload = resolve; s.onerror = reject;
      document.body.appendChild(s);
    });
  } catch (e) {
    slot.innerHTML = '<p class="note" style="margin:16px">The site ' + name + ' could not load. Open the project with VS Code Live Server instead of double-clicking the file.</p>';
  }
}

document.addEventListener('DOMContentLoaded', async () => {
  fixLinks(document);
  await Promise.all([loadComponent('header'), loadComponent('footer')]);
  document.dispatchEvent(new Event('layout:ready'));
});

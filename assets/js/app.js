/* Shared functions and page controllers. Demo only: all state lives in localStorage. */

/* ---------- utilities ---------- */
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const inr = n => '₹' + Math.round(n).toLocaleString('en-IN');
const fmtDate = iso => new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' });
const params = new URLSearchParams(location.search);
const product = id => PRODUCTS.find(p => p.id === id);
const storageLabel = gb => gb >= 1024 ? `${gb / 1024}TB SSD` : `${gb}GB SSD`;

const store = {
  get(key, fallback) { try { return JSON.parse(localStorage.getItem('nb_' + key)) ?? fallback; } catch { return fallback; } },
  set(key, val) { try { localStorage.setItem('nb_' + key, JSON.stringify(val)); } catch { toast('Your browser is blocking storage, so this was not saved.'); } }
};

function toast(message) {
  let box = $('#toasts');
  if (!box) { box = document.createElement('div'); box.id = 'toasts'; box.setAttribute('role', 'status'); document.body.appendChild(box); }
  const t = document.createElement('div');
  t.className = 'toast'; t.textContent = message;
  box.appendChild(t);
  setTimeout(() => t.remove(), 3200);
}

/* ---------- cart and wishlist ---------- */
const getCart = () => store.get('cart', []).filter(i => product(i.id));
const getWish = () => store.get('wishlist', []).filter(product);
const MAX_QTY = 5;

function updateCounts(bump) {
  const set = (sel, n) => {
    const el = $(sel); if (!el) return;
    el.textContent = n;
    if (bump === sel) { el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump'); }
  };
  set('#cartCount', getCart().reduce((s, i) => s + i.qty, 0));
  set('#wishCount', getWish().length);
  $('#accountLink')?.classList.toggle('signed', !!store.get('user', null));
}

function addToCart(id, qty = 1) {
  const p = product(id);
  if (!p.stock) { toast('This laptop is out of stock.'); return false; }
  const cart = getCart();
  const line = cart.find(i => i.id === id);
  const limit = Math.min(MAX_QTY, p.stock);
  if (line && line.qty >= limit) { toast(`Limit of ${limit} per order reached.`); return false; }
  if (line) line.qty = Math.min(limit, line.qty + qty); else cart.push({ id, qty: Math.min(limit, qty) });
  store.set('cart', cart);
  updateCounts('#cartCount');
  toast(`Added to cart: ${p.brand} ${p.model}`);
  return true;
}

function toggleWish(id) {
  let list = getWish();
  const had = list.includes(id);
  list = had ? list.filter(x => x !== id) : [...list, id];
  store.set('wishlist', list);
  $$(`[data-wish="${id}"]`).forEach(b => paintWish(b, !had));
  updateCounts('#wishCount');
  toast(had ? 'Removed from wishlist' : 'Saved to wishlist');
}
function paintWish(btn, on) {
  btn.setAttribute('aria-pressed', on);
  $('i', btn).className = `${on ? 'fa-solid' : 'fa-regular'} fa-heart`;
}

/* Price summary. Product prices include GST. */
function totals(lines = getCart()) {
  let mrp = 0, sub = 0;
  lines.forEach(i => { const p = product(i.id); mrp += p.mrp * i.qty; sub += p.price * i.qty; });
  const shipping = !sub || sub >= STORE.freeShippingAbove ? 0 : STORE.shippingFee;
  return { mrp, discount: mrp - sub, sub, shipping, tax: sub - sub / (1 + STORE.gstRate), total: sub + shipping };
}
const summaryRows = t => `
  <dl class="space-y-3 text-[.95rem]">
    <div class="flex justify-between"><dt class="text-muted">Subtotal (MRP)</dt><dd>${inr(t.mrp)}</dd></div>
    <div class="flex justify-between"><dt class="text-muted">Discount</dt><dd class="text-green-700">−${inr(t.discount)}</dd></div>
    <div class="flex justify-between"><dt class="text-muted">Shipping</dt><dd>${t.shipping ? inr(t.shipping) : 'Free'}</dd></div>
    <div class="flex justify-between"><dt class="text-muted">GST included in price</dt><dd>${inr(t.tax)}</dd></div>
    <div class="flex justify-between border-t border-line pt-4 text-lg font-bold"><dt>Total</dt><dd>${inr(t.total)}</dd></div>
  </dl>`;

/* ---------- shared markup ---------- */
const stars = r => `<span class="text-amber-500" aria-hidden="true">${[1, 2, 3, 4, 5].map(n =>
  `<i class="fa-${r >= n - .25 ? 'solid fa-star' : r >= n - .75 ? 'solid fa-star-half-stroke' : 'regular fa-star'}"></i>`).join('')}</span>`;


function productCard(p) {
  const wished = getWish().includes(p.id);
  const link = url('pages/product.html?id=' + p.id);

  const processor = p.processor || 'Processor N/A';
  const processorShort = processor.split(' ').slice(0, 2).join(' ');

  return `
    <article class="group bg-white rounded-xl border border-slate-200 p-2 hover:border-blue-200 hover:shadow-[0_12px_35px_rgba(30,58,109,0.09)] transition-all duration-300">

      <!-- Product Image -->
      <div class="relative bg-[#f7f9fc] border border-slate-100 rounded-xl h-[175px] flex items-center justify-center overflow-hidden">

        <a href="${link}" class="w-full h-full flex items-center justify-center p-4">
          <img
            src="${url(p.images?.[0] || 'assets/images/product-placeholder.png')}"
            alt="${esc(p.model)}"
            loading="lazy"
            class="max-w-full max-h-full object-contain transition-transform duration-500 group-hover:scale-105"
          >
        </a>

        <span class="absolute top-2.5 left-2.5 bg-blue-50 text-blue-700 border border-blue-100 text-[10px] font-bold px-2.5 py-1 rounded-md">
          ${p.discount}% OFF
        </span>

        <button
          data-wish="${esc(p.id)}"
          aria-pressed="${wished}"
          aria-label="Wishlist ${esc(p.model)}"
          class="absolute top-2.5 right-2.5 w-8 h-8 rounded-full bg-white border border-slate-200 flex items-center justify-center text-slate-500 hover:text-red-500 hover:border-red-200 transition"
        >
          <i class="${wished ? 'fa-solid text-red-500' : 'fa-regular'} fa-heart text-sm"></i>
        </button>
      </div>

      <!-- Product Details -->
      <div class="pt-2 ">

        <div class="flex items-center justify-between gap-2 mb-1">
          <span class="text-[10px] font-bold uppercase tracking-wider text-blue-700">
            ${esc(p.brand)}
          </span>

          <span class="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-700">
            <i class="fa-solid fa-star text-amber-400"></i>
            ${p.rating ?? 'N/A'}
          </span>
        </div>

        <h3 class="text-[14px] font-bold text-[#17243d] leading-snug line-clamp-2 min-h-[20px]">
          <a href="${link}" class="hover:text-blue-700 transition-colors">
            ${esc(p.model)}
          </a>
        </h3>

        <!-- Key Specification Pills -->
        <div class="flex flex-wrap gap-1.5 mt-3 mb-3">
          <span class="text-[10px] font-semibold text-slate-600 bg-slate-50 border border-slate-200 rounded-md px-2 py-1">
            ${esc(processorShort)}
          </span>

          <span class="text-[10px] font-semibold text-slate-600 bg-slate-50 border border-slate-200 rounded-md px-2 py-1">
            ${esc(String(p.ram ?? '—'))} GB RAM
          </span>

          <span class="text-[10px] font-semibold text-slate-600 bg-slate-50 border border-slate-200 rounded-md px-2 py-1">
            ${esc(storageLabel(p.storage))}
          </span>
        </div>

        <!-- Price -->
        <div class="flex items-center flex-wrap gap-x-2 gap-y-1 border-t border-slate-100 pt-2">
          <span class="text-[19px] font-extrabold tracking-tight text-[#101c3a]">
            ${inr(p.price)}
          </span>
          <s class="text-xs text-slate-400">${inr(p.mrp)}</s>
        </div>

        <!-- Cart Button -->
        <button
          data-add="${esc(p.id)}"
          ${p.stock ? '' : 'disabled'}
          class="w-full mt-2 h-8 rounded-lg text-xs font-bold flex items-center justify-center gap-2 transition-all
          ${p.stock
      ? 'bg-[#101c3a] text-white hover:bg-[#3478d4]'
      : 'bg-slate-100 text-slate-400 cursor-not-allowed'}"
        >
          <i class="fa-solid ${p.stock ? 'fa-cart-plus' : 'fa-ban'}"></i>
          ${p.stock ? 'Add to Cart' : 'Out of Stock'}
        </button>

      </div>
    </article>
  `;
}


const emptyState = (icon, title, text, label = 'Browse laptops', href = 'pages/shop.html') =>
  `<div class="panel empty"><i class="fa-solid ${icon}"></i><h2 class="text-2xl font-bold mt-4">${title}</h2>
   <p class="text-muted mt-2 mb-6">${text}</p><a class="btn btn-primary" href="${url(href)}">${label}</a></div>`;

/* Simple form validation: shows one message under each invalid field. */
function validate(form) {
  $$('.err', form).forEach(e => e.remove());
  let first;
  $$('input,select,textarea', form).forEach(f => {
    let msg = '';
    const v = f.type === 'checkbox' ? f.checked : f.value.trim();
    if (f.required && !v) msg = f.type === 'checkbox' ? 'Tick this box to continue.' : 'This field is required.';
    else if (v && f.type === 'email' && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v)) msg = 'Enter an email like name@example.com.';
    else if (v && f.dataset.type === 'mobile' && !/^(\+91[\s-]?)?[6-9]\d{9}$/.test(v)) msg = 'Enter a 10-digit Indian mobile number.';
    else if (v && f.dataset.type === 'pin' && !/^[1-9]\d{5}$/.test(v)) msg = 'Enter a 6-digit PIN code.';
    else if (v && f.dataset.type === 'login' && !/^([^@\s]+@[^@\s]+\.[^@\s]+|(\+91[\s-]?)?[6-9]\d{9})$/.test(v)) msg = 'Enter a valid email or 10-digit mobile number.';
    else if (v && f.minLength > 0 && v.length < f.minLength) msg = `Use at least ${f.minLength} characters.`;
    else if (f.dataset.match && f.value !== form.elements[f.dataset.match].value) msg = 'Passwords do not match.';
    f.setAttribute('aria-invalid', !!msg);
    if (msg) {
      const e = document.createElement('span'); e.className = 'err'; e.textContent = msg;
      (f.closest('.field') || f.parentElement).appendChild(e);
      first = first || f;
    }
  });
  first?.focus();
  return !first;
}

function reveal() {
  const items = $$('.reveal:not(.in)');
  if (!('IntersectionObserver' in window)) return items.forEach(i => i.classList.add('in'));
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -40px' });
  items.forEach(i => io.observe(i));
}

/* ---------- pages ---------- */
const pages = {};

pages.home = () => {

  const modes = {
    gaming: {
      id: 'lenovo-legion5',
      title: 'Frames that keep up with you',
      text: 'RTX graphics, 240Hz screens and cooling that holds its pace.',
      art: 'hero-gaming.png'
    },

    business: {
      id: 'lenovo-x1',
      title: 'Work that travels light',
      text: 'Secure, quiet laptops with the battery for a full day out.',
      art: 'hero-business.png'
    },

    creator: {
      id: 'mbp14-m4pro',
      title: 'See the colour you meant',
      text: 'High-resolution displays and headroom for edits and renders.',
      art: 'hero-creator.png'
    },

    student: {
      id: 'hp-pavilion14',
      title: 'Ready for every lecture',
      text: 'Light in the bag, easy on the budget, quick to wake.',
      art: 'hero-student.png'
    }
  };

  const show = key => {
    const m = modes[key];
    const p = product(m.id);
    const art = $('#heroArt');

    if (!p || !art) return;

    $('#heroTitle').innerHTML = `${m.title}`;
    $('#heroText').textContent = m.text;

    $('#heroPick').innerHTML = `
    <b>${p.brand} ${p.model}</b>
    <span>${p.graphics}, ${p.ram}GB RAM</span>
    <span class="display text-lg text-white">${inr(p.price)}</span>
  `;

    $('#heroPick').href = url('pages/product.html?id=' + p.id);
    $('#heroCta').href = url('pages/shop.html?category=' + key);
    $('#heroCta').innerHTML = `Shop ${key} laptops <i class="fa-solid fa-arrow-right"></i>`;

    art.classList.add('swap');

    const newImage = url(`assets/images/banners/${m.art}`);

    const preload = new Image();

    preload.onload = () => {
      art.src = newImage;
      art.classList.remove('swap');
    };

    preload.onerror = () => {
      console.warn('Hero image not found:', newImage); // Changed to warning
      art.classList.remove('swap');
    };

    preload.src = newImage;

    $$('.mode').forEach(button => {
      button.setAttribute('aria-selected', button.dataset.mode === key);
    });
  };

  $$('.mode').forEach(button => {
    button.addEventListener('click', () => show(button.dataset.mode));
  });

  show('creator');

  /* ---------- Scrolling manufacturer logos ---------- */
  const brandsContainer = $('#brands');

  if (brandsContainer) {
    const createBrandItems = () => BRANDS.map(brand => {
      const slug = {
        'HP': 'hp',
        'ASUS': 'asus',
        'Apple': 'apple',
        'Lenovo': 'lenovo',
        'Dell': 'dell',
        'Acer': 'acer',
        'MSI': 'msi',
        'Samsung': 'samsung',
        'Microsoft': 'windows', // Fixed 404 by changing to 'windows'
        'LG': 'lg'
      }[brand] || brand.toLowerCase().replace(/\s+/g, '');

      return `
        <a
          class="nb-brand-item"
          href="${url('pages/shop.html?brand=' + encodeURIComponent(brand))}"
          aria-label="Shop ${esc(brand)} laptops"
        >
          <img
            src="https://cdn.simpleicons.org/${slug}"
            alt="${esc(brand)}"
            loading="lazy"
            onerror="this.style.display='none'"
          >
        </a>
      `;
    }).join('');

    brandsContainer.innerHTML = createBrandItems() + createBrandItems();
  }

  /* ---------- Null-safe rendering for Homepage Sections ---------- */
  const render = (sel, html) => {
    const el = $(sel);
    if (el) el.innerHTML = html;
    else console.warn(`[Northbit] Skipping ${sel} — element not in DOM`);
  };

  render('#cats', Object.entries(CATEGORIES).map(([k, c]) => `
    <a class="cat reveal" href="${url('pages/shop.html?category=' + k)}">
      <div><h3>${c.name}</h3><p>${PRODUCTS.filter(p => p.categories.includes(k)).length} laptops</p></div>
      <img loading="lazy" src="${url(`assets/images/categories/${k}.svg`)}" alt="">
    </a>`).join(''));

  const by = fn => [...PRODUCTS].sort(fn);

// Featured Products
render(
  '#featured',
  ['mba13-m3', 'asus-g14', 'lenovo-x1', 'hp-pavilion14']
    .map(id => productCard(product(id)))
    .join('')
);

// Best Sellers - 8 Products
render(
  '#best',
  by((a, b) => b.popularity - a.popularity)
    .slice(0, 8)
    .map(productCard)
    .join('')
);

// Latest Arrivals - 10 Products
render(
  '#latest',
  by((a, b) => b.added.localeCompare(a.added))
    .slice(0, 10)
    .map(productCard)
    .join('')
);

// Offers
render(
  '#offers',
  by((a, b) => b.discount - a.discount)
    .slice(0, 4)
    .map(productCard)
    .join('')
);

  /* Buying guide: three questions, live picks */
  const finder = $('#finder');
  if (finder) {
    const run = () => {
      const f = new FormData(finder);
      const use = f.get('use'), budget = +f.get('budget'), light = f.get('light');
      const found = PRODUCTS.filter(p => p.categories.includes(use) && p.price <= budget && p.stock && (!light || p.weight <= 1.5))
        .sort((a, b) => b.rating - a.rating || b.popularity - a.popularity).slice(0, 3);

      const out = $('#finderOut');
      if (out) out.innerHTML = found.length ? found.map(p => `
        <a class="pick" href="${url('pages/product.html?id=' + p.id)}">
          <img src="${url(p.images[0])}" alt="">
          <span class="min-w-0"><b>${p.brand} ${p.model}</b><small>${p.ram}GB, ${p.weight}kg, rated ${p.rating}</small></span>
          <span class="font-bold whitespace-nowrap">${inr(p.price)}</span></a>`).join('')
        : '<p class="note">Nothing matches all three. Try a higher budget or allow a heavier laptop.</p>';
    };
    finder.addEventListener('change', run);
    finder.addEventListener('submit', e => e.preventDefault());
    run();
  }

  const newsletter = $('#newsletter');
  if (newsletter) {
    newsletter.addEventListener('submit', e => {
      e.preventDefault();
      if (validate(e.target)) { e.target.reset(); toast('Subscribed (demo). No email will be sent.'); }
    });
  }
};

pages.shop = () => {
  const PER_PAGE = 9;
  let shown = PER_PAGE;
  const groups = [
    ['brand', 'Brand', BRANDS.map(b => [b, b]), (p, v) => p.brand === v],
    ['category', 'Category', Object.entries(CATEGORIES).map(([k, c]) => [k, c.name]), (p, v) => p.categories.includes(v)],
    ['cpu', 'Processor', ['Intel', 'AMD', 'Apple', 'Snapdragon'].map(v => [v, v]), (p, v) => p.processor.startsWith(v)],
    ['ram', 'RAM', [['8', '8GB'], ['16', '16GB'], ['24', '24GB'], ['32', '32GB'], ['36', '36GB'], ['64', '64GB']], (p, v) => p.ram === +v],
    ['storage', 'Storage', [['512', '512GB SSD'], ['1024', '1TB SSD'], ['2048', '2TB SSD']], (p, v) => p.storage === +v],
    ['display', 'Display size', [['s', 'Up to 13.9″'], ['m', '14″ to 15″'], ['l', 'Over 15″']], (p, v) => v === 's' ? p.size < 14 : v === 'm' ? p.size >= 14 && p.size <= 15 : p.size > 15],
    ['gpu', 'Graphics', [['Dedicated', 'Dedicated'], ['Integrated', 'Integrated']], (p, v) => p.gpuType === v]
  ];
  const form = $('#filters');
  form.innerHTML = groups.map(([key, label, opts], i) => `
    <details ${i < 2 || params.has(key) ? 'open' : ''}><summary>${label}</summary><div class="pb-3">
      ${opts.map(([v, text]) => `<label class="check"><input type="checkbox" name="${key}" value="${v}" ${params.getAll(key).includes(v) ? 'checked' : ''}>${text}</label>`).join('')}
    </div></details>`).join('') + `
    <div class="py-4"><label class="field">Maximum price: <output id="priceOut"></output>
      <input class="w-full mt-3 accent-[var(--blue)]" type="range" name="price" min="35000" max="350000" step="5000" value="${+params.get('max') || 350000}"></label></div>`;

  const cat = params.get('category');
  const deals = params.has('deals');
  const q = (params.get('q') || '').toLowerCase().trim();
  const title = q ? `Results for “${params.get('q')}”` : deals ? 'Deals and offers' : CATEGORIES[cat]?.name || (params.get('brand') && BRANDS.includes(params.get('brand')) ? `${params.get('brand')} laptops` : 'All laptops');
  $('#title').textContent = title;
  $('#crumb').textContent = title;
  document.title = `${title} | ${STORE.name}`;
  if (CATEGORIES[cat]) {
    $('#banner').hidden = false;
    $('#bannerText').textContent = CATEGORIES[cat].desc;
    $('#bannerTitle').textContent = CATEGORIES[cat].name;
    $('#bannerImg').src = url(`assets/images/banners/${cat}.svg`);
    $('#plainHead').classList.add('sr-only');
  }

  const render = () => {
    const f = new FormData(form);
    const max = +f.get('price');
    $('#priceOut').textContent = inr(max);
    let list = PRODUCTS.filter(p => p.price <= max
      && groups.every(([key, , , test]) => { const vals = f.getAll(key); return !vals.length || vals.some(v => test(p, v)); })
      && (!deals || p.discount >= 18)
      && (!q || q.split(/\s+/).every(w => `${p.brand} ${p.model} ${p.processor} ${p.graphics} ${p.categories.join(' ')}`.toLowerCase().includes(w))));
    const sorts = { popular: (a, b) => b.popularity - a.popularity, low: (a, b) => a.price - b.price, high: (a, b) => b.price - a.price, rating: (a, b) => b.rating - a.rating };
    list.sort(sorts[$('#sort').value]);
    $('#count').textContent = `${list.length} ${list.length === 1 ? 'laptop' : 'laptops'}`;
    $('#applyCount').textContent = `Show ${list.length} results`;
    $('#results').innerHTML = list.slice(0, shown).map(productCard).join('');
    $('#none').hidden = !!list.length;
    $('#more').hidden = list.length <= shown;
  };
  const reset = () => { shown = PER_PAGE; render(); };
  form.addEventListener('input', reset);
  form.addEventListener('submit', e => e.preventDefault());
  $('#sort').addEventListener('change', reset);
  $('#more').addEventListener('click', () => { shown += PER_PAGE; render(); });
  $$('[data-clear]').forEach(b => b.addEventListener('click', () => {
    $$('input[type=checkbox]', form).forEach(c => c.checked = false);
    form.price.value = 350000; reset();
  }));
  const panel = $('#filterPanel');
  const openPanel = on => { panel.classList.toggle('open', on); document.body.style.overflow = on ? 'hidden' : ''; };
  $('#openFilters').addEventListener('click', () => openPanel(true));
  $$('[data-close]', panel).forEach(b => b.addEventListener('click', () => openPanel(false)));
  render();
};

pages.product = () => {
  const p = product(params.get('id') || 'mba13-m3');
  const root = $('#product');
  if (!p) { root.innerHTML = emptyState('fa-laptop', 'Laptop not found', 'This listing may have been removed.'); $('#extra').hidden = true; return; }
  document.title = `${p.brand} ${p.model} | ${STORE.name}`;
  $('#crumb').textContent = `${p.brand} ${p.model}`;
  const views = ['Front view', 'Side view', 'Keyboard view', 'Ports view'];
  const src = i => url(p.images[i] || p.images[0]);
  const wished = getWish().includes(p.id);
  root.innerHTML = `
    <div class="grid lg:grid-cols-[1.15fr_1fr] gap-8 lg:gap-12">
      <div class="min-w-0 lg:sticky lg:top-40 self-start">
        <div class="shot !rounded-3xl"><img id="mainImg" src="${src(0)}" alt="${esc(p.brand + ' ' + p.model)}, ${views[0]} placeholder"></div>
        <p id="viewName" class="text-center text-sm text-muted mt-2">${views[0]}</p>
        <div class="grid grid-cols-4 gap-3 mt-3">${views.map((v, i) => `<button class="thumb" aria-pressed="${!i}" aria-label="${v}" data-view="${i}"><img src="${src(i)}" alt=""></button>`).join('')}</div>
      </div>
      <div class="min-w-0">
        <a class="link" href="${url('pages/shop.html?brand=' + p.brand)}">${p.brand}</a>
        <h1 class="text-3xl sm:text-4xl font-bold mt-1">${p.model}</h1>
        <p class="mt-3 text-sm text-muted">${stars(p.rating)} <b class="text-ink">${p.rating}</b>, ${p.reviews.toLocaleString('en-IN')} ratings (sample data)</p>
        <p class="mt-5"><span class="display text-4xl font-bold">${inr(p.price)}</span> <s class="text-muted ml-2">${inr(p.mrp)}</s> <b class="text-green-700 ml-2">${p.discount}% off</b></p>
        <p class="text-sm text-muted">Inclusive of GST. You save ${inr(p.mrp - p.price)}.</p>
        <p class="mt-4 font-semibold ${p.stock ? p.stock < 5 ? 'text-amber-700' : 'text-green-700' : 'text-red-700'}">${p.stock ? p.stock < 5 ? `Only ${p.stock} left` : 'In stock' : 'Out of stock'}</p>
        <div class="flex flex-wrap gap-3 mt-5">
          <div class="qty"><button data-q="-1" aria-label="Decrease quantity">−</button><output id="qty">1</output><button data-q="1" aria-label="Increase quantity">+</button></div>
          <button class="btn btn-primary flex-1 min-w-[160px]" id="addNow" ${p.stock ? '' : 'disabled'}>Add to cart</button>
          <button class="btn btn-ghost wish-wide" data-wish="${p.id}" aria-pressed="${wished}"><i class="${wished ? 'fa-solid' : 'fa-regular'} fa-heart"></i> Wishlist</button>
        </div>
        <form id="pinForm" class="panel mt-6" novalidate>
          <label class="field" for="pin">Check delivery to your PIN code</label>
          <div class="flex gap-2 mt-2"><input id="pin" class="input !mt-0" inputmode="numeric" maxlength="6" placeholder="6-digit PIN"><button class="btn btn-dark">Check</button></div>
          <p id="pinOut" class="text-sm mt-2" role="status"></p>
        </form>
        <h2 class="text-xl font-bold mt-8 mb-3">Highlights</h2>
        <div class="grid grid-cols-2 gap-3">${[
      ['fa-microchip', 'Processor', p.processor], ['fa-memory', 'Memory and storage', `${p.ram}GB, ${storageLabel(p.storage)}`],
      ['fa-display', 'Display', `${p.size}″ ${p.panel}`], ['fa-cube', 'Graphics', p.graphics],
      ['fa-battery-three-quarters', 'Battery', p.battery], ['fa-weight-hanging', 'Weight', p.weight + ' kg']
    ].map(([i, k, v]) => `<div class="panel !p-4"><i class="fa-solid ${i} text-brand"></i><p class="text-xs text-muted mt-2">${k}</p><p class="font-semibold text-sm">${v}</p></div>`).join('')}</div>
      </div>
    </div>`;

  const apple = p.brand === 'Apple';
  const specs = {
    'Processor': p.processor, 'RAM': `${p.ram}GB`, 'Storage': storageLabel(p.storage), 'Display size': `${p.size} inches`,
    'Display type': p.panel, 'Graphics card': p.graphics, 'Operating system': p.os,
    'Connectivity': apple ? 'Wi-Fi 6E, Bluetooth 5.3, Thunderbolt / USB-C, headphone jack' : 'Wi-Fi 6E or newer, Bluetooth 5.3, USB-C, USB-A or HDMI depending on model',
    'Battery': `${p.battery} (manufacturer-style estimate)`, 'Weight': `${p.weight} kg`, 'Warranty': '1-year manufacturer warranty (confirm per model)'
  };
  $('#specs').innerHTML = Object.entries(specs).map(([k, v]) => `<tr><th scope="row">${k}</th><td>${v}</td></tr>`).join('');
  $('#desc').textContent = `The ${p.brand} ${p.model} pairs the ${p.processor} with ${p.ram}GB of memory and ${storageLabel(p.storage)}. Its ${p.size}-inch ${p.panel} display and ${p.graphics} graphics suit ${p.categories.map(c => CATEGORIES[c].name.toLowerCase()).join(' and ')} buyers. It weighs ${p.weight} kg and runs ${p.os}. This is sample copy: confirm every specification against the manufacturer's listing before selling.`;
  $('#reviews').innerHTML = [
    ['Sample reviewer A', 5, 'Example of a positive review. Real customer feedback will appear here.'],
    ['Sample reviewer B', 4, 'Example of a mixed review mentioning battery life, screen or keyboard.']
  ].map(([n, r, t]) => `<article class="panel"><p>${stars(r)}</p><p class="mt-2">${t}</p><p class="text-sm text-muted mt-2">${n}, placeholder</p></article>`).join('');
  const related = PRODUCTS.filter(x => x.id !== p.id && x.categories.some(c => p.categories.includes(c)))
    .sort((a, b) => Math.abs(a.price - p.price) - Math.abs(b.price - p.price)).slice(0, 4);
  $('#related').innerHTML = related.map(productCard).join('');

  let qty = 1;
  root.addEventListener('click', e => {
    const q = e.target.closest('[data-q]'), v = e.target.closest('[data-view]');
    if (q) { qty = Math.max(1, Math.min(Math.min(MAX_QTY, p.stock || 1), qty + +q.dataset.q)); $('#qty').textContent = qty; }
    if (v) {
      const i = +v.dataset.view;
      $('#mainImg').src = src(i); $('#viewName').textContent = views[i];
      $$('.thumb').forEach(t => t.setAttribute('aria-pressed', t === v));
    }
  });
  $('#addNow').addEventListener('click', () => addToCart(p.id, qty));
  $('#pinForm').addEventListener('submit', e => {
    e.preventDefault();
    const ok = /^[1-9]\d{5}$/.test($('#pin').value);
    const out = $('#pinOut');
    out.className = `text-sm mt-2 ${ok ? 'text-green-700' : 'text-red-700'}`;
    out.textContent = ok ? `Demo estimate: delivery to ${$('#pin').value} in 3 to 6 business days.` : 'Enter a valid 6-digit PIN code.';
  });
};

pages.cart = () => {
  const root = $('#cart');
  const render = () => {
    const cart = getCart();
    if (!cart.length) { root.innerHTML = emptyState('fa-bag-shopping', 'Your cart is empty', 'Add a laptop and it will wait here for you.'); return; }
    root.innerHTML = `<div class="grid lg:grid-cols-[1fr_360px] gap-6 items-start">
      <ul class="space-y-3">${cart.map(i => {
      const p = product(i.id); return `
        <li class="panel line-item">
          <a class="shot" href="${url('pages/product.html?id=' + p.id)}"><img src="${url(p.images[0])}" alt="${esc(p.model)}"></a>
          <div class="min-w-0">
            <p class="text-xs font-semibold text-brand">${p.brand}</p>
            <h2 class="font-bold text-lg"><a href="${url('pages/product.html?id=' + p.id)}">${p.model}</a></h2>
            <p class="text-sm text-muted">${p.processor}, ${p.ram}GB, ${storageLabel(p.storage)}</p>
            <p class="mt-1"><b>${inr(p.price)}</b> <s class="text-sm text-muted">${inr(p.mrp)}</s></p>
            <div class="flex flex-wrap items-center gap-3 mt-3">
              <div class="qty"><button data-step="-1" data-id="${p.id}" aria-label="Decrease quantity" ${i.qty <= 1 ? 'disabled' : ''}>−</button><output>${i.qty}</output><button data-step="1" data-id="${p.id}" aria-label="Increase quantity" ${i.qty >= Math.min(MAX_QTY, p.stock) ? 'disabled' : ''}>+</button></div>
              <button class="link !text-red-700 min-h-[44px]" data-remove="${p.id}">Remove</button>
              <b class="ml-auto">${inr(p.price * i.qty)}</b>
            </div>
          </div></li>`;
    }).join('')}</ul>
      <aside class="panel lg:sticky lg:top-40"><h2 class="text-xl font-bold mb-4">Summary</h2>${summaryRows(totals(cart))}
        <a class="btn btn-primary w-full mt-5" href="${url('pages/checkout.html')}">Proceed to checkout</a>
        <a class="btn btn-ghost w-full mt-2" href="${url('pages/shop.html')}">Continue shopping</a></aside></div>`;
  };
  root.addEventListener('click', e => {
    const step = e.target.closest('[data-step]'), rm = e.target.closest('[data-remove]');
    if (!step && !rm) return;
    let cart = getCart();
    if (step) { const l = cart.find(i => i.id === step.dataset.id); l.qty = Math.max(1, Math.min(MAX_QTY, l.qty + +step.dataset.step)); }
    else { cart = cart.filter(i => i.id !== rm.dataset.remove); toast('Removed from cart'); }
    store.set('cart', cart); updateCounts('#cartCount'); render();
  });
  render();
};

pages.wishlist = () => {
  const root = $('#wishlist');
  const render = () => {
    const list = getWish().map(product);
    root.innerHTML = list.length ? `<div class="grid-products compact">${list.map(p => `
      <article class="card">
        <a class="shot" href="${url('pages/product.html?id=' + p.id)}"><img src="${url(p.images[0])}" alt="${esc(p.model)}"></a>
        <div class="flex flex-col flex-1 p-2">
          <h2 class="font-bold"><a href="${url('pages/product.html?id=' + p.id)}">${p.brand} ${p.model}</a></h2>
          <p class="display text-xl font-bold mt-2 mb-3">${inr(p.price)}</p>
          <div class="actions flex gap-2 mt-auto">
            <button class="btn btn-dark flex-1" data-move="${p.id}" ${p.stock ? '' : 'disabled'}>${p.stock ? 'Move to cart' : 'Out of stock'}</button>
            <button class="btn btn-ghost" data-drop="${p.id}">Remove</button>
          </div></div></article>`).join('')}</div>`
      : emptyState('fa-heart', 'No saved laptops yet', 'Tap the heart on any laptop to keep it here.');
  };
  root.addEventListener('click', e => {
    const move = e.target.closest('[data-move]'), drop = e.target.closest('[data-drop]');
    if (!move && !drop) return;
    const id = move ? move.dataset.move : drop.dataset.drop;
    if (move && !addToCart(id)) return;
    store.set('wishlist', getWish().filter(x => x !== id));
    updateCounts('#wishCount');
    if (drop) toast('Removed from wishlist');
    render();
  });
  render();
};

pages.checkout = () => {
  const cart = getCart();
  if (!cart.length) { $('#checkout').innerHTML = emptyState('fa-bag-shopping', 'Nothing to check out', 'Your cart is empty.'); return; }
  const form = $('#checkoutForm');
  if (!STORE.codEnabled) $('#cod').remove();
  const user = store.get('user', null);
  if (user) { form.fullName.value = user.name || ''; form.email.value = user.email || ''; form.mobile.value = user.mobile || ''; }
  $('#summary').innerHTML = `<ul class="space-y-3 mb-5">${cart.map(i => {
    const p = product(i.id); return `
    <li class="flex gap-3 items-center"><img class="w-16 rounded-lg bg-slate-100" src="${url(p.images[0])}" alt="">
      <span class="min-w-0 flex-1 text-sm"><b class="block">${p.brand} ${p.model}</b><span class="text-muted">Quantity ${i.qty}</span></span>
      <b class="text-sm">${inr(p.price * i.qty)}</b></li>`;
  }).join('')}</ul>${summaryRows(totals(cart))}`;

  form.addEventListener('submit', async e => {
    e.preventDefault();
    if (!validate(form)) return;
    const btn = $('#placeOrder'); btn.disabled = true; btn.textContent = 'Placing order…';
    const d = Object.fromEntries(new FormData(form));
    const order = {
      id: 'NB-' + Date.now().toString(36).toUpperCase(),
      date: new Date().toISOString(),
      customer: { name: d.fullName.trim(), email: d.email.trim(), mobile: d.mobile.trim() },
      address: { house: d.house, street: d.street, city: d.city, state: d.state, pin: d.pin },
      items: cart.map(i => { const p = product(i.id); return { id: p.id, name: `${p.brand} ${p.model}`, qty: i.qty, price: p.price }; }),
      totals: totals(cart),
      method: d.payment
    };
    const result = await processPayment(order);
    order.payment = result.status;
    order.fulfilment = 'Order received';
    store.set('orders', [order, ...store.get('orders', [])]);
    store.set('cart', []);
    location.href = url('pages/order-success.html?order=' + order.id);
  });
};

/*
 * PAYMENT INTEGRATION POINT (Razorpay or Stripe)
 * 1. POST the cart item ids and quantities to your server. The server recalculates the amount.
 * 2. The server creates the gateway order or checkout session using the SECRET key (server only).
 * 3. Open the gateway's hosted checkout here with the PUBLIC key.
 * 4. The server verifies the signature or webhook before marking the order as paid.
 * Never collect card numbers in your own form, and never trust a "paid" status from the browser.
 */
async function processPayment(order) {
  await new Promise(r => setTimeout(r, 700));
  return { status: order.method === 'Cash on delivery' ? 'Due on delivery' : 'Pending (demo, not charged)' };
}

function receipt(o) {
  const a = o.address;
  return `<div class="panel invoice">
    <div class="flex flex-wrap justify-between gap-4 border-b border-line pb-5">
      <div><p class="display text-2xl font-bold">${STORE.name}</p><p class="text-sm text-muted">Order receipt (demo, not a tax invoice)</p></div>
      <div class="text-sm sm:text-right"><p>Order reference <b>${esc(o.id)}</b></p><p class="text-muted">${fmtDate(o.date)}</p></div></div>
    <div class="grid sm:grid-cols-3 gap-5 py-5 text-sm">
      <div><h3 class="font-bold text-base mb-1">Customer</h3><p>${esc(o.customer.name)}<br><span class="break-all">${esc(o.customer.email)}</span><br>${esc(o.customer.mobile)}</p></div>
      <div><h3 class="font-bold text-base mb-1">Delivery address</h3><p>${esc(a.house)}, ${esc(a.street)}<br>${esc(a.city)}, ${esc(a.state)} ${esc(a.pin)}</p></div>
      <div><h3 class="font-bold text-base mb-1">Payment</h3><p>${esc(o.method)}<br>Status: <b>${esc(o.payment)}</b></p></div></div>
    <table class="w-full text-sm"><thead><tr class="text-left text-muted border-y border-line"><th class="py-2 font-medium">Product</th><th class="font-medium text-center">Qty</th><th class="font-medium text-right">Amount</th></tr></thead>
      <tbody>${o.items.map(i => `<tr class="border-b border-line"><td class="py-3 pr-2">${esc(i.name)}</td><td class="text-center">${+i.qty}</td><td class="text-right whitespace-nowrap">${inr(i.price * i.qty)}</td></tr>`).join('')}</tbody></table>
    <div class="max-w-sm ml-auto mt-5">${summaryRows(o.totals)}</div></div>`;
}

pages.success = () => {
  const o = store.get('orders', []).find(x => x.id === params.get('order'));
  const root = $('#success');
  if (!o) { root.innerHTML = emptyState('fa-receipt', 'No order to show', 'We could not find that order in this browser.', 'View orders', 'pages/orders.html'); return; }
  root.innerHTML = `
    <div class="text-center mb-8 no-print"><span class="tick"><i class="fa-solid fa-check"></i></span>
      <h1 class="text-3xl sm:text-4xl font-bold mt-4">Order placed</h1>
      <p class="text-muted mt-2">Thank you, ${esc(o.customer.name)}. Your reference is <b class="text-ink">${esc(o.id)}</b>. This is a demo order.</p></div>
    ${receipt(o)}
    <div class="flex flex-wrap justify-center gap-3 mt-6 no-print">
      <a class="btn btn-primary" href="${url('pages/shop.html')}">Continue shopping</a>
      <a class="btn btn-ghost" href="${url('pages/orders.html')}">View orders</a>
      <button class="btn btn-ghost" onclick="window.print()">Print receipt</button></div>`;
};

pages.orders = () => {
  const orders = store.get('orders', []);
  const root = $('#orders');
  if (!orders.length) { root.innerHTML = emptyState('fa-box-open', 'No orders yet', 'Orders placed in this browser will appear here.'); return; }
  root.innerHTML = orders.map(o => `
    <article class="panel mb-4">
      <div class="grid grid-cols-2 md:grid-cols-5 gap-4 text-sm">
        <div><p class="text-muted">Order number</p><b>${esc(o.id)}</b></div>
        <div><p class="text-muted">Date</p><b>${fmtDate(o.date)}</b></div>
        <div><p class="text-muted">Amount</p><b>${inr(o.totals.total)}</b></div>
        <div><p class="text-muted">Payment</p><b>${esc(o.payment)}</b></div>
        <div><p class="text-muted">Fulfilment</p><b>${esc(o.fulfilment)}</b></div></div>
      <p class="mt-4">${o.items.map(i => `${esc(i.name)} × ${+i.qty}`).join(', ')}</p>
      <div class="flex flex-wrap gap-2 mt-4">
        <button class="btn btn-dark" data-detail="${esc(o.id)}" aria-expanded="false">Order details</button>
        <button class="btn btn-ghost" data-invoice><i class="fa-solid fa-download"></i> Download invoice</button></div>
      <div class="mt-4" hidden>${receipt(o)}</div></article>`).join('');
  root.addEventListener('click', e => {
    const d = e.target.closest('[data-detail]');
    if (d) {
      const box = d.parentElement.nextElementSibling;
      box.hidden = !box.hidden;
      d.setAttribute('aria-expanded', !box.hidden);
      d.textContent = box.hidden ? 'Order details' : 'Hide details';
    }
    if (e.target.closest('[data-invoice]')) toast('Invoice download will work once the billing service is connected.');
  });
};

function passwordToggles() {
  $$('[data-eye]').forEach(btn => btn.addEventListener('click', () => {
    const input = btn.previousElementSibling;
    const show = input.type === 'password';
    input.type = show ? 'text' : 'password';
    btn.setAttribute('aria-label', show ? 'Hide password' : 'Show password');
    $('i', btn).className = `fa-regular ${show ? 'fa-eye-slash' : 'fa-eye'}`;
  }));
}

/* Demo authentication: passwords are checked for format and then discarded, never stored. */
pages.login = () => {
  passwordToggles();
  const form = $('#loginForm');
  form.identity.value = store.get('remember', '');
  form.remember.checked = !!form.identity.value;
  const status = () => {
    const u = store.get('user', null);
    $('#signedIn').hidden = !u;
    if (u) $('#who').textContent = u.name || u.email || u.mobile;
  };
  status();
  $('#signOut').addEventListener('click', () => { store.set('user', null); status(); updateCounts(); toast('Signed out'); });
  form.addEventListener('submit', e => {
    e.preventDefault();
    if (!validate(form)) return;
    const id = form.identity.value.trim();
    store.set('remember', form.remember.checked ? id : '');
    store.set('user', id.includes('@') ? { email: id } : { mobile: id });
    form.password.value = '';
    status(); updateCounts(); toast('Signed in (demo)');
  });
  const modal = $('#forgot');
  $('#forgotOpen').addEventListener('click', () => modal.showModal());
  $('#forgotClose').addEventListener('click', () => modal.close());
  $('#forgotForm').addEventListener('submit', e => {
    e.preventDefault();
    if (!validate(e.target)) return;
    modal.close(); e.target.reset(); toast('Demo only: no reset link was sent.');
  });
};

pages.signup = () => {
  passwordToggles();
  const form = $('#signupForm');
  form.addEventListener('submit', e => {
    e.preventDefault();
    if (!validate(form)) return;
    store.set('user', { name: form.fullName.value.trim(), email: form.email.value.trim(), mobile: form.mobile.value.trim() });
    form.reset(); updateCounts(); toast('Account created (demo). You are signed in.');
    setTimeout(() => location.href = url('index.html'), 1400);
  });
};

pages.contact = () => $('#contactForm').addEventListener('submit', e => {
  e.preventDefault();
  if (validate(e.target)) { e.target.reset(); toast('Message checked (demo). Nothing was sent.'); }
});

/* ---------- start ---------- */
document.addEventListener('click', e => {
  const add = e.target.closest('[data-add]'), wish = e.target.closest('[data-wish]');
  if (add) addToCart(add.dataset.add);
  if (wish) toggleWish(wish.dataset.wish);
});
document.addEventListener('layout:ready', () => updateCounts());
window.addEventListener('storage', () => updateCounts());
document.addEventListener('DOMContentLoaded', () => { pages[document.body.dataset.page]?.(); reveal(); });
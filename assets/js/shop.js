/*
 * Northbit shop page. Load AFTER app.js and nb-shared.js.
 * It replaces pages.shop and reuses: PRODUCTS, CATEGORIES, BRANDS, STORE (data.js),
 * url (layout.js), $, $$, esc, inr, store, toast, stars, storageLabel, getWish,
 * addToCart and toggleWish (app.js; cart and wishlist clicks use data-add / data-wish).
 */
(() => {
  const PER_PAGE = 12;

  const { cpuModel, driveLabel, card } = NB;   // shared with the product page

  /* ---------- values derived only from fields that exist in data.js ---------- */
  const text = v => String(v || '');
  const cpuBrand = p => ['Intel', 'AMD', 'Apple', 'Snapdragon'].find(b => text(p.processor).startsWith(b));
  function gpuTags(p) {
    const g = text(p.graphics), tags = [p.gpuType];
    const nv = g.match(/(RTX|GTX) ?(\d{4})?/);
    if (nv) tags.push(nv[1] === 'GTX' ? 'NVIDIA GTX' : `NVIDIA RTX ${nv[2]}`);
    if (/Iris|Arc/.test(g)) tags.push('Intel Iris / Arc');
    if (/Radeon/.test(g)) tags.push('AMD Radeon');
    return tags;
  }
  function features(p) {
    const s = text(p.panel), f = [];
    if (/FHD|Full HD|WUXGA/i.test(s)) f.push('Full HD');
    if (/QHD|WQXGA|2\.8K|3K|2K|2560/i.test(s)) f.push('2K / QHD');
    if (/4K|UHD/i.test(s)) f.push('4K / UHD');
    if (/OLED/i.test(s)) f.push('OLED');
    if (/IPS/i.test(s)) f.push('IPS');
    if (/touch/i.test(s)) f.push('Touchscreen');
    const hz = s.match(/(\d+)Hz/);
    if (hz && +hz[1] >= 90) f.push('High refresh rate');
    return f;
  }
  const sizeBand = p => p.size < 13 ? 'u13' : p.size < 14 ? '13' : p.size <= 15.6 ? '14' : p.size <= 16 ? '156' : 'o16';
  const osName = p => ['Windows 11', 'macOS', 'Linux', 'ChromeOS', 'DOS'].find(o => text(p.os).startsWith(o));
  const PRICE_BANDS = [
    ['0-30000', 'Under ₹30,000'], ['30000-50000', '₹30,000–₹50,000'], ['50000-75000', '₹50,000–₹75,000'],
    ['75000-100000', '₹75,000–₹1,00,000'], ['100000-150000', '₹1,00,000–₹1,50,000'], ['150000-', 'Above ₹1,50,000']
  ];
  const inBand = (p, v) => { const [a, b] = v.split('-'); return p.price >= +a && (!b || p.price < +b); };

  const same = list => list.map(v => [v, v]);
  const nums = key => [...new Set(PRODUCTS.map(p => p[key]))].sort((a, b) => a - b);
  const CAT_LABEL = { gaming: 'Gaming', business: 'Business', student: 'Student', creator: 'Creator & Professional', ultrabook: 'Ultrabooks', everyday: 'Everyday Laptops' };

  /* [url key, heading, options [value,label], test]. Within a group = OR, between groups = AND. */
  const GROUPS = [
    ['price', 'Price', PRICE_BANDS, inBand],
    ['brand', 'Brand', same([...new Set([...BRANDS, ...PRODUCTS.map(p => p.brand)])]), (p, v) => p.brand === v],
    ['cpu', 'Processor brand', [['Intel', 'Intel'], ['AMD', 'AMD'], ['Apple', 'Apple Silicon'], ['Snapdragon', 'Qualcomm']], (p, v) => cpuBrand(p) === v],
    ['model', 'Processor model', same(['Intel Core i3', 'Intel Core i5', 'Intel Core i7', 'Intel Core i9', 'Intel Core 5', 'Intel Core Ultra 5', 'Intel Core Ultra 7', 'Intel Core Ultra 9', 'AMD Ryzen 3', 'AMD Ryzen 5', 'AMD Ryzen 7', 'AMD Ryzen 9', 'Apple M-series', 'Snapdragon X series']), (p, v) => cpuModel(p) === v],
    ['ram', 'RAM', nums('ram').map(n => [String(n), `${n}GB`]), (p, v) => p.ram === +v],
    ['storage', 'Storage', nums('storage').map(n => [String(n), storageLabel(n)]), (p, v) => p.storage === +v],
    ['gpu', 'Graphics', [['Integrated', 'Integrated graphics'], ['Dedicated', 'Dedicated graphics'], ...same(['Intel Iris / Arc', 'NVIDIA GTX', 'NVIDIA RTX 2050', 'NVIDIA RTX 3050', 'NVIDIA RTX 4050', 'NVIDIA RTX 4060', 'NVIDIA RTX 4070', 'AMD Radeon'])], (p, v) => gpuTags(p).includes(v)],
    ['display', 'Display size', [['u13', 'Under 13″'], ['13', '13″ to under 14″'], ['14', '14″ to 15.6″'], ['156', 'Above 15.6″ to 16″'], ['o16', 'Above 16″']], (p, v) => sizeBand(p) === v],
    ['feature', 'Display features', same(['Full HD', '2K / QHD', '4K / UHD', 'OLED', 'IPS', 'Touchscreen', 'High refresh rate']), (p, v) => features(p).includes(v)],
    ['category', 'Laptop usage', Object.keys(CATEGORIES).map(k => [k, CAT_LABEL[k] || CATEGORIES[k].name]), (p, v) => p.categories.includes(v)],
    ['os', 'Operating system', same(['Windows 11', 'macOS', 'Linux', 'ChromeOS', 'DOS']), (p, v) => osName(p) === v],
    ['stock', 'Availability', [['in', 'In stock'], ['out', 'Out of stock']], (p, v) => (v === 'in') === p.stock > 0],
    ['rating', 'Customer rating', [['4', '4★ and above'], ['3', '3★ and above'], ['2', '2★ and above']], (p, v) => p.rating >= +v]
  ]
    /* Only offer values that at least one product really has. */
    .map(([key, label, opts, test]) => [key, label, opts.filter(([v]) => PRODUCTS.some(p => test(p, v))), test])
    .filter(g => g[2].length);

  function shopPage() {
    const FLOOR = Math.floor(Math.min(...PRODUCTS.map(p => p.price)) / 1000) * 1000;
    const CEIL = Math.ceil(Math.max(...PRODUCTS.map(p => p.price)) / 1000) * 1000;
    const query = new URLSearchParams(location.search);
    const q = (query.get('q') || '').trim();
    const deals = query.has('deals');

    const state = {
      sel: Object.fromEntries(GROUPS.map(([key, , opts]) => [key, new Set(query.getAll(key).filter(v => opts.some(o => o[0] === v)))])),
      min: clamp(+query.get('min') || FLOOR), max: clamp(+query.get('max') || CEIL),
      sort: query.get('sort') || 'relevance',
      page: Math.max(1, parseInt(query.get('page'), 10) || 1),
      q, deals,
      view: store.get('shopView', 'grid')
    };
    function clamp(n) { return Math.min(CEIL, Math.max(FLOOR, n)); }

    const form = $('#filters');
    const sort = $('#sort');
    $('#sortMobile').innerHTML = sort.innerHTML;
    if (![...sort.options].some(o => o.value === state.sort)) state.sort = 'relevance';

    /* ---------- filtering and sorting ---------- */
    const haystack = p => `${p.brand} ${p.model} ${p.processor} ${p.graphics} ${p.categories.join(' ')}`.toLowerCase();
    const matches = (p, skip) =>
      p.price >= state.min && p.price <= state.max
      && (!state.deals || p.discount >= 18)
      && (!state.q || state.q.toLowerCase().split(/\s+/).every(w => haystack(p).includes(w)))
      && GROUPS.every(([key, , , test]) => key === skip || !state.sel[key].size || [...state.sel[key]].some(v => test(p, v)));

    const score = p => state.q.toLowerCase().split(/\s+/).reduce((s, w) => s + (`${p.brand} ${p.model}`.toLowerCase().includes(w) ? 1 : 0), 0);
    const SORTS = {
      relevance: (a, b) => (state.q ? score(b) - score(a) : (b.stock > 0) - (a.stock > 0)) || b.popularity * b.rating - a.popularity * a.rating,
      popular: (a, b) => b.popularity - a.popularity,
      low: (a, b) => a.price - b.price,
      high: (a, b) => b.price - a.price,
      new: (a, b) => b.added.localeCompare(a.added),
      rating: (a, b) => b.rating - a.rating || b.reviews - a.reviews,
      discount: (a, b) => b.discount - a.discount
    };

    /* ---------- filter sidebar ---------- */
    form.innerHTML = GROUPS.map(([key, label, opts], i) => `
      <details data-group="${key}" ${i < 2 || state.sel[key].size ? 'open' : ''}>
        <summary>${label} <em hidden></em></summary>
        <div class="sx-options">
          ${key === 'price' ? `
            <p class="sx-price-out"><output id="minOut"></output><span>to</span><output id="maxOut"></output></p>
            <div class="sx-dual"><div id="track"></div>
              <input type="range" id="minRange" min="${FLOOR}" max="${CEIL}" step="1000" aria-label="Minimum price">
              <input type="range" id="maxRange" min="${FLOOR}" max="${CEIL}" step="1000" aria-label="Maximum price"></div>` : ''}
          ${opts.map(([v, t]) => `<label><input type="checkbox" name="${key}" value="${esc(v)}"><span>${t}</span><small></small></label>`).join('')}
        </div>
      </details>`).join('');

    function syncControls() {
      $$('input[type=checkbox]', form).forEach(box => {
        const [, , , test] = GROUPS.find(g => g[0] === box.name);
        box.checked = state.sel[box.name].has(box.value);
        const n = PRODUCTS.filter(p => matches(p, box.name) && test(p, box.value)).length;
        box.parentElement.querySelector('small').textContent = n;
        box.disabled = !n && !box.checked;
      });
      $$('details', form).forEach(d => {
        const n = state.sel[d.dataset.group].size + (d.dataset.group === 'price' && (state.min > FLOOR || state.max < CEIL) ? 1 : 0);
        const em = $('summary em', d); em.textContent = n; em.hidden = !n;
      });
      $('#minRange').value = state.min; $('#maxRange').value = state.max;
      $('#minOut').textContent = inr(state.min); $('#maxOut').textContent = inr(state.max);
      const pct = n => (n - FLOOR) / (CEIL - FLOOR || 1) * 100;
      $('#track').style.background = `linear-gradient(90deg,var(--line) ${pct(state.min)}%,var(--blue) ${pct(state.min)}% ${pct(state.max)}%,var(--line) ${pct(state.max)}%)`;
      sort.value = $('#sortMobile').value = state.sort;
    }

    /* ---------- chips ---------- */
    function activeFilters() {
      const list = [];
      if (state.q) list.push(['q', '', `Search: ${state.q}`]);
      if (state.deals) list.push(['deals', '', 'Deals only']);
      if (state.min > FLOOR || state.max < CEIL) list.push(['range', '', `${inr(state.min)}–${inr(state.max)}`]);
      GROUPS.forEach(([key, , opts]) => state.sel[key].forEach(v => {
        let label = opts.find(o => o[0] === v)[1];
        if (key === 'ram') label += ' RAM';
        list.push([key, v, label]);
      }));
      return list;
    }
    function removeFilter(key, value) {
      if (key === 'q') { state.q = ''; const s = $('#searchForm input'); if (s) s.value = ''; }
      else if (key === 'deals') state.deals = false;
      else if (key === 'range') { state.min = FLOOR; state.max = CEIL; }
      else state.sel[key].delete(value);
    }
    function clearAll() {
      activeFilters().forEach(([k, v]) => removeFilter(k, v));
      update();
    }

    /* ---------- heading, banner, category tiles ---------- */
    const bannerImg = $('#bannerImg');
    const DEFAULT_BANNER = { src: bannerImg.getAttribute('src'), title: $('#bannerTitle').textContent, text: $('#bannerText').textContent };
    const CAT_IMAGES = ['gaming', 'business', 'creator', 'student'];   // categories with assets/images/banners/hero-<name>.png
    bannerImg.addEventListener('error', () => {
      if (bannerImg.getAttribute('src') !== DEFAULT_BANNER.src) bannerImg.src = DEFAULT_BANNER.src;
      else bannerImg.hidden = true;
    });

    function paintContext() {
      const cats = [...state.sel.category], brands = [...state.sel.brand];
      const cat = cats.length === 1 ? cats[0] : '';
      const title = state.q ? `Results for “${state.q}”` : state.deals ? 'Deals and Offers'
        : cat ? CATEGORIES[cat].name : brands.length === 1 && !cats.length ? `${brands[0]} Laptops` : 'All Laptops';
      $('#title').textContent = $('#crumb').textContent = title;
      document.title = `${title} | ${STORE.name}`;
      $('#bannerTitle').textContent = cat ? CATEGORIES[cat].name : DEFAULT_BANNER.title;
      $('#bannerText').textContent = cat ? CATEGORIES[cat].desc : DEFAULT_BANNER.text;
      const src = CAT_IMAGES.includes(cat) ? url(`assets/images/banners/hero-${cat}.png`) : DEFAULT_BANNER.src;
      if (bannerImg.getAttribute('src') !== src) { bannerImg.hidden = false; bannerImg.src = src; }

      $('#catNav').innerHTML = [['', 'All Laptops', 'fa-laptop'], ...Object.keys(CATEGORIES).map(k => [k, CAT_LABEL[k], CATEGORIES[k].icon])]
        .map(([k, label, icon]) => `<button type="button" data-cat="${k}" aria-pressed="${k ? cat === k : !cats.length}"><i class="fa-solid ${icon}"></i><span>${label}</span></button>`).join('');
    }

    /* ---------- render ---------- */
    function writeUrl() {
      const out = new URLSearchParams();
      if (state.q) out.set('q', state.q);
      if (state.deals) out.set('deals', '1');
      GROUPS.forEach(([key]) => state.sel[key].forEach(v => out.append(key, v)));
      if (state.min > FLOOR) out.set('min', state.min);
      if (state.max < CEIL) out.set('max', state.max);
      if (state.sort !== 'relevance') out.set('sort', state.sort);
      if (state.page > 1) out.set('page', state.page);
      history.replaceState(null, '', location.pathname + (out.toString() ? '?' + out : ''));
    }

    function render() {
      const list = PRODUCTS.filter(p => matches(p)).sort(SORTS[state.sort]);
      const pagesTotal = Math.max(1, Math.ceil(list.length / PER_PAGE));
      state.page = Math.min(state.page, pagesTotal);
      const start = (state.page - 1) * PER_PAGE;
      const visible = list.slice(start, start + PER_PAGE);

      $('#count').textContent = `${list.length} ${list.length === 1 ? 'laptop' : 'laptops'}`;
      $('#range').textContent = list.length ? `· Showing ${start + 1}–${start + visible.length} of ${list.length}` : '';
      const results = $('#results');
      results.className = `sx-grid ${state.view === 'list' ? 'list' : ''}`;
      results.innerHTML = visible.map(card).join('');
      $('#none').hidden = !!list.length;

      const nums = [...Array(pagesTotal)].map((_, i) => i + 1);
      $('#pager').innerHTML = pagesTotal > 1 ? `
        <button type="button" data-page="${state.page - 1}" ${state.page === 1 ? 'disabled' : ''}>Previous</button>
        ${nums.map(n => `<button type="button" data-page="${n}" ${n === state.page ? 'aria-current="page"' : ''}>${n}</button>`).join('')}
        <button type="button" data-page="${state.page + 1}" ${state.page === pagesTotal ? 'disabled' : ''}>Next</button>` : '';

      const active = activeFilters();
      const chips = $('#chips');
      chips.hidden = !active.length;
      chips.innerHTML = active.map(([k, v, label]) => `<button type="button" class="sx-chip" data-chip="${k}" data-value="${esc(v)}" aria-label="Remove filter ${esc(label)}">${esc(label)} <i class="fa-solid fa-xmark"></i></button>`).join('')
        + '<button type="button" class="sx-text-btn" data-clear>Clear All</button>';
      [$('#filterCount'), $('#mobileBadge')].forEach(el => { el.textContent = active.length; el.hidden = !active.length; });
      $('#applyFilters').textContent = `Apply filters (${list.length})`;
      $$('[data-view]').forEach(b => b.setAttribute('aria-pressed', b.dataset.view === state.view));

      syncControls();
      paintContext();
      writeUrl();
    }
    const update = () => { state.page = 1; render(); };

    /* ---------- mobile drawer: changes are kept on Apply, undone on close ---------- */
    const panel = $('#filterPanel'), backdrop = $('#backdrop'), opener = $('#openFilters');
    let snapshot = null;
    const copy = () => ({ ...state, sel: Object.fromEntries(Object.entries(state.sel).map(([k, v]) => [k, new Set(v)])) });
    function drawer(open, keep) {
      if (open) snapshot = copy();
      else if (!keep && snapshot) { Object.assign(state, snapshot); render(); }
      panel.classList.toggle('open', open);
      backdrop.classList.toggle('open', open);
      document.body.style.overflow = open ? 'hidden' : '';
      (open ? $('#closeFilters') : opener).focus();
    }
    opener.addEventListener('click', () => drawer(true));
    $('#closeFilters').addEventListener('click', () => drawer(false));
    backdrop.addEventListener('click', () => drawer(false));
    $('#applyFilters').addEventListener('click', () => { drawer(false, true); $('#listing').scrollIntoView(); });
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && panel.classList.contains('open')) drawer(false); });
    matchMedia('(min-width:1024px)').addEventListener('change', e => { if (e.matches && panel.classList.contains('open')) drawer(false, true); });

    /* ---------- events ---------- */
    form.addEventListener('submit', e => e.preventDefault());
    form.addEventListener('change', e => {
      const box = e.target;
      if (box.type !== 'checkbox') return;
      state.sel[box.name][box.checked ? 'add' : 'delete'](box.value);
      update();
    });
    form.addEventListener('input', e => {
      if (e.target.id === 'minRange') state.min = Math.min(+e.target.value, state.max);
      else if (e.target.id === 'maxRange') state.max = Math.max(+e.target.value, state.min);
      else return;
      update();
    });
    [sort, $('#sortMobile')].forEach(s => s.addEventListener('change', () => { state.sort = s.value; update(); }));

    $('#main').addEventListener('click', e => {
      const t = sel => e.target.closest(sel);
      let el;
      if (t('[data-clear]')) clearAll();
      else if ((el = t('[data-chip]'))) { removeFilter(el.dataset.chip, el.dataset.value); update(); }
      else if ((el = t('[data-cat]'))) { state.sel.category = new Set(el.dataset.cat ? [el.dataset.cat] : []); state.deals = false; update(); }
      else if ((el = t('#pager [data-page]'))) { state.page = +el.dataset.page; render(); $('#listing').scrollIntoView(); }
      else if ((el = t('[data-view]'))) { state.view = el.dataset.view; store.set('shopView', state.view); render(); }
      else if ((el = t('[data-brand]'))) {
        activeFilters().forEach(([k, v]) => removeFilter(k, v));
        state.sel.brand.add(el.dataset.brand); update(); $('#listing').scrollIntoView();
      }
    });
    /* Brand showcase: logo from Simple Icons (as on your home page), name always shown. */
    const SLUG = { HP: 'hp', ASUS: 'asus', Apple: 'apple', Lenovo: 'lenovo', Dell: 'dell', Acer: 'acer', MSI: 'msi' };
    $('#brandShowcase').innerHTML = Object.entries(SLUG).filter(([b]) => PRODUCTS.some(p => p.brand === b))
      .map(([b, slug]) => `<button type="button" data-brand="${b}"><img src="https://cdn.simpleicons.org/${slug}/101c3a" alt="" loading="lazy" onerror="this.style.visibility='hidden'"><span>${b}</span></button>`).join('');

    NB.init();
    render();
  }

  pages.shop = shopPage;
})();
/*
 * Shared by the shop and product pages: product card, compare, quick view, image fallback.
 * Load AFTER app.js and BEFORE shop.js / product.js.
 * A page using it needs: <main id="main" class="sx">, #compareBar, #compareDialog, #quickDialog and shop.css.
 */
const NB = (() => {
    const COMPARE_MAX = 4;

    /* DEMO merchandising content. Optional fields on a product (p.warranty, p.delivery, p.offer) override it. */
    const DEMO = {
        emiMonths: 12,
        emi: p => Math.ceil(p.price / DEMO.emiMonths),
        warranty: p => p.warranty || '1-year warranty',
        delivery: p => p.delivery || (p.price >= STORE.freeShippingAbove ? 'Free delivery in 3–6 days' : `Delivery ${inr(STORE.shippingFee)}, 3–6 days`),
        badge(p) {
            if (p.offer) return p.offer;
            if (p.popularity >= 90) return 'Best seller';
            if (p.added >= '2026-09-01') return 'New arrival';
            if (p.rating >= 4.7) return 'Top rated';
            if (p.popularity >= 80) return 'Popular choice';
            return '';
        }
    };

    const find = id => PRODUCTS.find(p => p.id === id);
    const image = (p, i = 0) => url(p.images?.[i] || '');

    function cpuModel(p) {
        const s = String(p.processor || '');
        let m;
        if ((m = s.match(/Core Ultra ([579])/))) return `Intel Core Ultra ${m[1]}`;
        if ((m = s.match(/Core (i[3579])/))) return `Intel Core ${m[1]}`;
        if ((m = s.match(/^Intel Core ([3579]) /))) return `Intel Core ${m[1]}`;
        if ((m = s.match(/Ryzen (?:AI )?([3579])/))) return `AMD Ryzen ${m[1]}`;
        if (/^Apple M/.test(s)) return 'Apple M-series';
        if (/Snapdragon X/.test(s)) return 'Snapdragon X series';
        return '';
    }
    const driveLabel = p => !p.storage ? '' : p.storageType === 'HDD' ? `${p.storage >= 1024 ? p.storage / 1024 + 'TB' : p.storage + 'GB'} HDD` : storageLabel(p.storage);
    const stockState = p => !p.stock ? ['out', 'Out of stock'] : p.stock < 5 ? ['low', `Only ${p.stock} left`] : ['in', 'In stock'];

    let compare = store.get('compare', []).filter(find).slice(0, COMPARE_MAX);

    /* ---------- product card ---------- */
    function card(p) {
        const wished = getWish().includes(p.id);
        const link = url('pages/product.html?id=' + p.id);
        const badge = DEMO.badge(p);
        const name = esc(`${p.brand} ${p.model}`);
        const [stockClass, stockText] = stockState(p);
        const specs = [cpuModel(p).replace(/^(Intel |AMD )/, '') || p.processor, p.ram && `${p.ram}GB RAM`, driveLabel(p), p.size && `${p.size}″`].filter(Boolean);
        const listOnly = [p.graphics, p.panel, p.os].filter(Boolean);
        return `
      <article class="sx-card">
        <div class="sx-media">
          <a href="${link}" tabindex="-1" aria-hidden="true"><img src="${image(p)}" alt="${name}" loading="lazy" data-fallback></a>
          ${badge ? `<span class="sx-badge">${esc(badge)}</span>` : ''}
          <button type="button" class="sx-heart" data-wish="${esc(p.id)}" aria-pressed="${wished}" aria-label="Wishlist ${name}"><i class="${wished ? 'fa-solid' : 'fa-regular'} fa-heart"></i></button>
          <button type="button" class="sx-quick" data-quick="${esc(p.id)}">Quick view</button>
        </div>
        <div class="sx-body">
          <p class="sx-brand">${esc(p.brand)}</p>
          <h3><a href="${link}">${name}</a></h3>
          <p class="sx-rating"><span>${p.rating} <i class="fa-solid fa-star"></i></span> ${(p.reviews || 0).toLocaleString('en-IN')} ratings</p>
          <ul class="sx-specs">${specs.map(s => `<li>${esc(s)}</li>`).join('')}${listOnly.map(s => `<li class="sx-list-only">${esc(s)}</li>`).join('')}</ul>
        </div>
        <div class="sx-buy">
          <p class="sx-price"><b>${inr(p.price)}</b><s>${inr(p.mrp)}</s><em>${p.discount}% off</em></p>
          <p class="sx-emi">EMI from ${inr(DEMO.emi(p))}/month*</p>
         
          <button type="button" class="sx-add" data-add="${esc(p.id)}" ${p.stock ? '' : 'disabled'}><i class="fa-solid ${p.stock ? 'fa-cart-plus' : 'fa-ban'}"></i> ${p.stock ? 'Add to Cart' : 'Out of Stock'}</button>
          <label class="sx-cmp"><input type="checkbox" data-compare="${esc(p.id)}" ${compare.includes(p.id) ? 'checked' : ''}> Compare</label>
        </div>
      </article>`;
    }

    const FALLBACK = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 150"><g fill="none" stroke="#9aabc8" stroke-width="5" stroke-linejoin="round"><rect x="50" y="35" width="100" height="65" rx="7"/><path d="M32 112h136"/></g><text x="100" y="138" text-anchor="middle" font-family="sans-serif" font-size="12" fill="#71809a">Image coming soon</text></svg>');

    /* ---------- wiring (call once per page) ---------- */
    function init() {
        const root = $('#main'), bar = $('#compareBar'), compareDialog = $('#compareDialog'), quick = $('#quickDialog');

        const syncBoxes = () => $$('[data-compare]').forEach(c => c.checked = compare.includes(c.dataset.compare));
        function paintBar() {
            bar.hidden = !compare.length;
            document.body.classList.toggle('has-compare', !!compare.length);
            bar.innerHTML = `<div class="wrap">
        <ul>${compare.map(id => { const p = find(id); return `<li><img src="${image(p)}" alt="" data-fallback><span>${esc(p.model)}</span><button type="button" data-uncompare="${id}" aria-label="Remove ${esc(p.model)}"><i class="fa-solid fa-xmark"></i></button></li>`; }).join('')}</ul>
        <div><small>${compare.length}/${COMPARE_MAX} selected</small><button type="button" class="sx-text-btn" id="compareClear">Clear</button>
        <button type="button" class="btn btn-primary" id="compareGo" ${compare.length < 2 ? 'disabled' : ''}>Compare</button></div></div>`;
        }
        function setCompare(next) { compare = next; store.set('compare', compare); syncBoxes(); paintBar(); }

        function openCompare() {
            const items = compare.map(find);
            const rows = [['Price', p => inr(p.price)], ['MRP', p => inr(p.mrp)], ['Rating', p => `${p.rating}★ (demo)`], ['Processor', p => p.processor],
            ['RAM', p => p.ram && `${p.ram}GB`], ['Storage', driveLabel], ['Graphics', p => p.graphics], ['Display', p => [p.size && `${p.size}″`, p.panel].filter(Boolean).join(', ')],
            ['Operating system', p => p.os], ['Battery', p => p.battery], ['Weight', p => p.weight && `${p.weight} kg`]];
            compareDialog.innerHTML = `<div class="sx-dialog-head"><h2>Compare laptops</h2><button type="button" data-shut aria-label="Close"><i class="fa-solid fa-xmark"></i></button></div>
        <div class="sx-table"><table><thead><tr><td></td>${items.map(p => `<th><img src="${image(p)}" alt="" data-fallback><a href="${url('pages/product.html?id=' + p.id)}">${esc(p.brand + ' ' + p.model)}</a><button type="button" class="sx-add" data-add="${p.id}" ${p.stock ? '' : 'disabled'}>${p.stock ? 'Add to Cart' : 'Out of Stock'}</button></th>`).join('')}</tr></thead>
        <tbody>${rows.map(([label, get]) => `<tr><th scope="row">${label}</th>${items.map(p => `<td>${esc(get(p) || 'Not available')}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
            compareDialog.showModal();
        }
        function openQuick(id) {
            const p = find(id), wished = getWish().includes(id);
            const rows = [['Processor', p.processor], ['Memory', p.ram && `${p.ram}GB RAM`], ['Storage', driveLabel(p)], ['Graphics', p.graphics], ['Display', [p.size && `${p.size}″`, p.panel].filter(Boolean).join(' ')], ['Battery', p.battery]].filter(r => r[1]);
            quick.innerHTML = `<div class="sx-dialog-head"><h2>${esc(p.brand + ' ' + p.model)}</h2><button type="button" data-shut aria-label="Close"><i class="fa-solid fa-xmark"></i></button></div>
        <div class="sx-media"><img src="${image(p)}" alt="${esc(p.model)}" data-fallback></div>
        <p class="sx-price"><b>${inr(p.price)}</b><s>${inr(p.mrp)}</s><em>${p.discount}% off</em></p>
        <dl>${rows.map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>
        <div class="flex gap-2 mt-4"><button type="button" class="sx-add" data-add="${p.id}" ${p.stock ? '' : 'disabled'}>${p.stock ? 'Add to Cart' : 'Out of Stock'}</button>
        <button type="button" class="sx-heart static" data-wish="${p.id}" aria-pressed="${wished}" aria-label="Wishlist"><i class="${wished ? 'fa-solid' : 'fa-regular'} fa-heart"></i></button>
        <a class="btn btn-ghost" href="${url('pages/product.html?id=' + p.id)}">Full details</a></div>`;
            quick.showModal();
        }

        root.addEventListener('click', e => {
            let el;
            if ((el = e.target.closest('[data-quick]'))) openQuick(el.dataset.quick);
            else if ((el = e.target.closest('[data-uncompare]'))) setCompare(compare.filter(id => id !== el.dataset.uncompare));
            else if (e.target.closest('#compareClear')) setCompare([]);
            else if (e.target.closest('#compareGo')) openCompare();
        });
        root.addEventListener('change', e => {
            const box = e.target.closest('[data-compare]');
            if (!box) return;
            const id = box.dataset.compare;
            if (box.checked && compare.length >= COMPARE_MAX) { box.checked = false; toast(`You can compare up to ${COMPARE_MAX} laptops.`); return; }
            setCompare(box.checked ? [...compare, id] : compare.filter(x => x !== id));
        });
        root.addEventListener('error', e => { const i = e.target; if (i.matches?.('img[data-fallback]') && i.src !== FALLBACK) i.src = FALLBACK; }, true);

        /* Toasts must sit inside an open dialog to be visible above it. */
        [quick, compareDialog].forEach(d => {
            d.addEventListener('click', e => {
                if (e.target === d || e.target.closest('[data-shut]')) d.close();
                else if (e.target.closest('[data-add],[data-wish]')) setTimeout(() => { const box = $('#toasts'); if (box && d.open) d.appendChild(box); });
            });
            d.addEventListener('close', () => { const box = $('#toasts'); if (box) document.body.appendChild(box); });
        });

        /* --sx-top: space taken by the sticky header, used by sticky page elements. */
        const setTop = () => {
            const h = $('#site-header');
            document.documentElement.style.setProperty('--sx-top', Math.max(0, h.offsetHeight + (parseFloat(getComputedStyle(h).top) || 0)) + 12 + 'px');
        };
        document.addEventListener('layout:ready', setTop);
        window.addEventListener('resize', setTop);

        paintBar();
    }

    return { DEMO, card, init, cpuModel, driveLabel, stockState, image, find };
})();
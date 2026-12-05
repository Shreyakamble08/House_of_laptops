/*
 * Northbit product page. Load AFTER app.js and nb-shared.js. It replaces pages.product.
 * The laptop comes from ?id= in the URL and PRODUCTS in data.js.
 *
 * OPTIONAL product fields (the page hides whatever is missing):
 *   images: [paths]          imageLabels: ['Front view', ...]
 *   subtitle, description    warranty, delivery, offer
 *   specs: { 'Connectivity': { 'Wi-Fi': '...' }, 'Physical details': { 'Colour': '...' } }
 *   reviewList: [{ name, rating, date: 'YYYY-MM-DD', text, verified: true }]
 */
(() => {
  const { DEMO, card, cpuModel, driveLabel, stockState, image, find } = NB;
  const LOGOS = { Apple: 'apple', HP: 'hp', Dell: 'dell', Lenovo: 'lenovo', ASUS: 'asus', Acer: 'acer', MSI: 'msi', Samsung: 'samsung', LG: 'lg' };
  const USE = { gaming: 'Gaming', business: 'Business', student: 'Student', creator: 'Creator and professional', ultrabook: 'Portable premium use', everyday: 'Everyday use' };
  const join = (...parts) => parts.filter(Boolean).join(', ');
  const link = p => url('pages/product.html?id=' + p.id);

  /* ---------- facts derived from existing fields only ---------- */
  function facts(p) {
    const panel = String(p.panel || ''), cpu = String(p.processor || ''), gpu = String(p.graphics || '');
    const hz = panel.match(/(\d+)Hz/);
    const res = panel.match(/\d{4}\s?×\s?\d{4}|\b(?:FHD\+?|WUXGA|QHD\+?|WQXGA|[234](?:\.8)?K)/);
    const gen = cpu.match(/Core i[3579]-(1[2-4])\d{3}/);
    return {
      cpuBrand: (cpu.match(/^(Intel|AMD|Apple|Snapdragon)/) || [])[1]?.replace('Snapdragon', 'Qualcomm'),
      generation: gen && `${gen[1]}th generation`,
      hz: hz && +hz[1],
      resolution: res && res[0],
      panelType: join(/AMOLED/i.test(panel) ? 'AMOLED' : /OLED/i.test(panel) && 'OLED', /IPS/i.test(panel) && 'IPS', /Liquid Retina( XDR)?/.test(panel) && panel.match(/Liquid Retina( XDR)?/)[0]),
      touch: /touch/i.test(panel),
      vram: (gpu.match(/(\d+)GB/) || [])[0],
      hours: +(String(p.battery || '').match(/(\d+)\s*hours/) || [])[1] || 0
    };
  }

  function specGroups(p, f) {
    const groups = {
      'Performance': { 'Processor brand': f.cpuBrand, 'Processor': p.processor, 'Processor generation': f.generation },
      'Memory and storage': { 'RAM': p.ram && `${p.ram}GB`, 'Storage': driveLabel(p), 'Storage type': p.storage && (p.storageType || 'SSD') },
      'Display': { 'Screen size': p.size && `${p.size} inches`, 'Resolution': f.resolution, 'Panel type': f.panelType, 'Refresh rate': f.hz && `${f.hz}Hz`, 'Touchscreen': f.touch && 'Yes', 'As listed': p.panel },
      'Graphics': { 'Type': p.gpuType, 'Model': p.graphics, 'Graphics memory': f.vram },
      'Connectivity': {},
      'Battery and power': { 'Battery life (claimed)': p.battery },
      'Physical details': { 'Weight': p.weight && `${p.weight} kg` },
      'Software and warranty': { 'Operating system': p.os, 'Warranty (demo)': DEMO.warranty(p) }
    };
    Object.entries(p.specs || {}).forEach(([name, rows]) => groups[name] = { ...groups[name], ...rows });
    return Object.entries(groups)
      .map(([name, rows]) => [name, Object.entries(rows).filter(([, v]) => v)])
      .filter(([, rows]) => rows.length);
  }

  function sellingPoints(p, f) {
    return [
      p.ram >= 16 && `${p.ram}GB of memory for many apps and tabs at once`,
      p.storage >= 1024 && `${driveLabel(p)} of room for projects and media`,
      p.gpuType === 'Dedicated' && `Dedicated ${p.graphics} graphics`,
      f.hz >= 120 && `${f.hz}Hz display for smoother motion`,
      /OLED/i.test(p.panel) && 'OLED panel with deep blacks',
      p.weight && p.weight <= 1.5 && `Light to carry at ${p.weight} kg`,
      f.hours >= 12 && `Claimed battery life of up to ${f.hours} hours`
    ].filter(Boolean).slice(0, 4);
  }

  function productPage() {
    const p = find(params.get('id') || 'mba13-m3');   // same default as before
    const root = $('#product');
    NB.init();

    if (!p) {
      root.innerHTML = emptyState('fa-laptop', 'Laptop not found', 'This listing may have been removed.');
      return;
    }
    const f = facts(p), name = `${p.brand} ${p.model}`;
    const [stockClass, stockText] = stockState(p);
    const uses = (p.categories || []).filter(c => CATEGORIES[c]);
    const limit = Math.max(1, Math.min(MAX_QTY, p.stock || 1));
    const wished = getWish().includes(p.id);
    const off = p.stock ? '' : 'disabled';
    document.title = `${name} | ${STORE.name}`;
    $('meta[name=description]').content = `${name}: ${join(p.processor, p.ram && p.ram + 'GB RAM', driveLabel(p))}.`;

    $('#crumbs').innerHTML = [
      [url('index.html'), 'Home'], [url('pages/shop.html'), 'Laptops'], [url('pages/shop.html?brand=' + encodeURIComponent(p.brand)), p.brand]
    ].map(([href, t]) => `<a href="${href}">${esc(t)}</a><i class="fa-solid fa-chevron-right" aria-hidden="true"></i>`).join('') + `<span aria-current="page">${esc(p.model)}</span>`;

    /* ---------- gallery + purchase card ---------- */
    const images = p.images?.length ? p.images : [''];
    const labels = images.map((_, i) => p.imageLabels?.[i] || (images.length > 1 ? `View ${i + 1}` : 'Product view'));
    const many = images.length > 1;
    const badge = DEMO.badge(p);

    root.innerHTML = `
      <div class="pd-split">
        <div class="pd-gallery">
          <div class="pd-thumbs" role="group" aria-label="Product images">
            ${images.map((_, i) => `<button type="button" data-shot="${i}" aria-pressed="${!i}" aria-label="${esc(labels[i])}"><img src="${image(p, i)}" alt="" data-fallback></button>`).join('')}
          </div>
          <div class="pd-stage" id="stage">
            <button type="button" class="pd-zoom" id="openLightbox" aria-label="Open full screen preview"><img id="mainImg" src="${image(p)}" alt="${esc(name)}, ${esc(labels[0])}" data-fallback></button>
            ${badge ? `<span class="sx-badge">${esc(badge)}</span>` : ''}
            ${many ? `<button type="button" class="pd-nav prev" data-move="-1" aria-label="Previous image"><i class="fa-solid fa-chevron-left"></i></button>
            <button type="button" class="pd-nav next" data-move="1" aria-label="Next image"><i class="fa-solid fa-chevron-right"></i></button>` : ''}
            <p class="pd-caption"><span id="shotName">${esc(labels[0])}</span><span><i class="fa-solid fa-expand"></i> Click to enlarge</span></p>
          </div>
        </div>

        <div class="pd-buy">
          <a class="pd-brand" href="${url('pages/shop.html?brand=' + encodeURIComponent(p.brand))}">
            ${LOGOS[p.brand] ? `<img src="https://cdn.simpleicons.org/${LOGOS[p.brand]}/101c3a" alt="" onerror="this.remove()">` : ''}${esc(p.brand)}</a>
          <h1>${esc(p.model)}</h1>
          <p class="pd-sub">${esc(p.subtitle || join(p.size && `${p.size}-inch laptop`, cpuModel(p), p.gpuType === 'Dedicated' && p.graphics))}</p>
          <p class="sx-rating"><span>${p.rating} <i class="fa-solid fa-star"></i></span><a href="#reviews">${(p.reviews || 0).toLocaleString('en-IN')} ratings (demo)</a><b class="sx-stock ${stockClass}">${stockText}</b></p>
          <ul class="sx-specs">${[p.processor, p.ram && `${p.ram}GB RAM`, driveLabel(p)].filter(Boolean).map(s => `<li>${esc(s)}</li>`).join('')}</ul>

          <div class="pd-pricebox">
            <p class="sx-price"><b>${inr(p.price)}</b><s>${inr(p.mrp)}</s><em>${p.discount}% off</em></p>
            <p>You save ${inr(p.mrp - p.price)}. Inclusive of GST.</p>
            <p><i class="fa-solid fa-credit-card"></i> EMI from <b>${inr(DEMO.emi(p))}/month</b> (illustrative, ${DEMO.emiMonths} months)</p>
          </div>

          <form id="pinForm" class="pd-pin" novalidate>
            <label for="pin"><i class="fa-solid fa-location-dot"></i> Deliver to</label>
            <input id="pin" inputmode="numeric" maxlength="6" autocomplete="postal-code" placeholder="6-digit PIN code">
            <button type="submit">Check</button>
            <p id="pinOut" role="status">${esc(DEMO.delivery(p))} (demo estimate)</p>
          </form>

          <div class="pd-qty-row">
            <span id="qtyLabel">Quantity</span>
            <div class="qty" role="group" aria-labelledby="qtyLabel"><button type="button" data-q="-1" aria-label="Decrease quantity" disabled>−</button><output id="qty">1</output><button type="button" data-q="1" aria-label="Increase quantity" ${limit < 2 || !p.stock ? 'disabled' : ''}>+</button></div>
          </div>
          <div class="pd-actions" id="actions">
            <button type="button" class="pd-primary" data-cart ${off}><i class="fa-solid fa-cart-plus"></i> ${p.stock ? 'Add to Cart' : 'Out of Stock'}</button>
            <button type="button" class="pd-secondary" data-buy ${off}><i class="fa-solid fa-bolt"></i> Buy Now</button>
          </div>
          <div class="pd-minor">
            <button type="button" data-wish="${esc(p.id)}" aria-pressed="${wished}"><i class="${wished ? 'fa-solid' : 'fa-regular'} fa-heart"></i> Wishlist</button>
            <label><input type="checkbox" data-compare="${esc(p.id)}" ${store.get('compare', []).includes(p.id) ? 'checked' : ''}> Add to compare</label>
          </div>
        </div>
      </div>`;
    $('#extra').hidden = false;

    /* ---------- six highlight tiles ---------- */
    $('#highlights').innerHTML = [
      ['fa-microchip', 'Processor', p.processor], ['fa-memory', 'RAM', p.ram && `${p.ram}GB`], ['fa-hard-drive', 'Storage', driveLabel(p)],
      ['fa-cube', 'Graphics', p.graphics], ['fa-display', 'Display', join(p.size && `${p.size}″`, p.panel)], ['fa-laptop', 'Operating system', p.os]
    ].filter(r => r[2]).map(([icon, label, v]) => `<li><i class="fa-solid ${icon}"></i><div><small>${label}</small><b>${esc(v)}</b></div></li>`).join('');

    /* ---------- overview: text beside a compact "good for" block ---------- */
    const points = sellingPoints(p, f);
    $('#overview').innerHTML = `
      <div>
        <h2>About this laptop</h2>
        <p>${esc(p.description || `The ${name} combines ${join(p.processor, p.ram && `${p.ram}GB of memory`, driveLabel(p))} in a ${p.size}-inch body running ${p.os}.`)}</p>
        ${points.length ? `<ul class="pd-points">${points.map(t => `<li><i class="fa-solid fa-check"></i>${esc(t)}</li>`).join('')}</ul>` : ''}
      </div>
      ${uses.length ? `<aside><h3>Good for</h3>${uses.map(c => `<a href="${url('pages/shop.html?category=' + c)}"><i class="fa-solid ${CATEGORIES[c].icon}"></i><span><b>${USE[c] || CATEGORIES[c].name}</b><small>${esc(CATEGORIES[c].desc)}</small></span></a>`).join('')}</aside>` : ''}`;

    /* ---------- features: image and text ---------- */
    const features = [
      ['Performance', join(p.processor, p.ram && `${p.ram}GB RAM`), p.gpuType === 'Dedicated' ? 'A separate graphics chip takes on games, 3D and video work.' : 'Integrated graphics suit office work, study and streaming.'],
      ['Display', join(p.size && `${p.size} inches`, p.panel), p.size >= 15 ? 'A larger screen gives side-by-side windows more room.' : 'A compact screen keeps the laptop easy to carry.'],
      ['Day to day', join(p.weight && `${p.weight} kg`, p.battery && `battery ${p.battery.toLowerCase()}`), 'Battery figures are claims; real life depends on brightness and workload.']
    ].filter(r => r[1]);
    $('#features').innerHTML = `
      <div class="pd-feature">
        <figure><img src="${image(p, many ? 1 : 0)}" alt="${esc(name)}" loading="lazy" data-fallback></figure>
        <div><h2>How it fits your day</h2>
          <dl>${features.map(([t, spec, text]) => `<div><dt>${t}</dt><dd><b>${esc(spec)}</b>${text}</dd></div>`).join('')}</dl>
        </div>
      </div>`;

    /* ---------- grouped specification tables ---------- */
    $('#specs').innerHTML = specGroups(p, f).map(([title, rows]) => `
      <table><caption>${esc(title)}</caption><tbody>${rows.map(([k, v]) => `<tr><th scope="row">${esc(k)}</th><td>${esc(v)}</td></tr>`).join('')}</tbody></table>`).join('');

    /* ---------- reviews ---------- */
    const real = p.reviewList?.length ? p.reviewList : null;
    const reviews = real || [
      { name: 'Demo reviewer 1', rating: 5, date: '2026-11-18', text: 'Sample text showing where a buyer would describe setup, speed and screen quality.' },
      { name: 'Demo reviewer 2', rating: 4, date: '2026-10-30', text: 'Sample text showing where a buyer would mention battery life and carrying weight.' },
      { name: 'Demo reviewer 3', rating: 3, date: '2026-10-07', text: 'Sample text showing how a mixed opinion about ports, fans or keyboard would appear.' }
    ];
    // Real reviews: count them. Demo: an illustrative spread around the demo rating.
    let share;
    if (real) share = [5, 4, 3, 2, 1].map(s => Math.round(real.filter(r => Math.round(r.rating) === s).length / real.length * 100));
    else { const five = Math.round(Math.max(0, Math.min(.9, p.rating - 4 + .1)) * 100); share = [five, Math.round((100 - five) * .7), Math.round((100 - five) * .2), Math.round((100 - five) * .06)]; share.push(100 - share.reduce((a, b) => a + b, 0)); }
    const overall = real ? (real.reduce((s, r) => s + r.rating, 0) / real.length).toFixed(1) : p.rating;
    $('#reviews').innerHTML = `
      <h2>Ratings and reviews</h2>
      ${real ? '' : '<p class="note">Demo content: the score, counts, breakdown and reviews below are samples, not customer feedback.</p>'}
      <div class="pd-reviews">
        <div class="pd-score">
          <p><b>${overall}</b><span>${stars(+overall)}<small>${(real ? real.length : p.reviews || 0).toLocaleString('en-IN')} ratings</small></span></p>
          ${share.map((v, i) => `<div class="pd-bar"><span>${5 - i}★</span><i><i style="width:${v}%"></i></i><small>${v}%</small></div>`).join('')}
        </div>
        <ul>${reviews.map(r => `<li>
          <p>${stars(r.rating)} <b>${esc(r.name)}</b>${real && r.verified ? ' <em class="pd-verified">Verified purchase</em>' : ''}${real ? '' : ' <em>Demo review</em>'}</p>
          <p>${esc(r.text)}</p>${r.date ? `<small>${fmtDate(r.date)}</small>` : ''}</li>`).join('')}</ul>
      </div>`;

    /* ---------- similar and recently viewed ---------- */
    const shared = x => x.categories.filter(c => p.categories.includes(c)).length;
    const related = PRODUCTS.filter(x => x.id !== p.id && shared(x))
      .sort((a, b) => shared(b) - shared(a) || Math.abs(a.price - p.price) - Math.abs(b.price - p.price)).slice(0, 8);
    $('#related').innerHTML = related.map(card).join('');
    $('#similar').hidden = !related.length;

    const seen = store.get('recent', []).filter(id => id !== p.id && find(id));
    store.set('recent', [p.id, ...seen].slice(0, 7));
    if (seen.length) {
      $('#recent').hidden = false;
      $('#recentList').innerHTML = seen.slice(0, 6).map(id => { const x = find(id); return `
        <a href="${link(x)}"><img src="${image(x)}" alt="" loading="lazy" data-fallback><span><b>${esc(x.brand + ' ' + x.model)}</b><strong>${inr(x.price)}</strong></span></a>`; }).join('');
    }

    /* ---------- sticky purchase bar (phones and tablets) ---------- */
    const bar = $('#buyBar');
    bar.innerHTML = `<p><b>${inr(p.price)}</b><small>${esc(p.model)}</small></p>
      <button type="button" class="pd-primary" data-cart ${off}>${p.stock ? 'Add to Cart' : 'Out of Stock'}</button>
      <button type="button" class="pd-secondary" data-buy ${off}>Buy Now</button>`;
    const showBar = () => {
      const on = $('#actions').getBoundingClientRect().bottom < 0 && innerWidth < 1024;
      bar.hidden = !on;
      document.body.classList.toggle('has-buybar', on);
      document.documentElement.style.setProperty('--pd-compare', ($('#compareBar').hidden ? 0 : $('#compareBar').offsetHeight) + 'px');
    };
    window.addEventListener('scroll', showBar, { passive: true });
    window.addEventListener('resize', showBar);
    $('#main').addEventListener('change', () => requestAnimationFrame(showBar));
    $('#main').addEventListener('click', () => requestAnimationFrame(showBar));

    /* ---------- gallery behaviour ---------- */
    let current = 0, qty = 1;
    const lightbox = $('#lightbox'), stage = $('#stage'), mainImg = $('#mainImg');
    function show(i) {
      current = (i + images.length) % images.length;
      mainImg.src = image(p, current);
      mainImg.alt = `${name}, ${labels[current]}`;
      $('#shotName').textContent = labels[current];
      $$('[data-shot]').forEach(b => b.setAttribute('aria-pressed', +b.dataset.shot === current));
      const big = $('img', lightbox);
      if (big) { big.src = mainImg.src; big.alt = mainImg.alt; $('p', lightbox).textContent = `${labels[current]} (${current + 1} of ${images.length})`; }
    }
    function openLightbox() {
      lightbox.innerHTML = `<button type="button" class="close" aria-label="Close preview"><i class="fa-solid fa-xmark"></i></button>
        <img src="${mainImg.src}" alt="${esc(mainImg.alt)}" data-fallback>
        <p>${esc(labels[current])} (${current + 1} of ${images.length})</p>
        ${many ? '<button type="button" class="pd-nav prev" data-move="-1" aria-label="Previous image"><i class="fa-solid fa-chevron-left"></i></button><button type="button" class="pd-nav next" data-move="1" aria-label="Next image"><i class="fa-solid fa-chevron-right"></i></button>' : ''}`;
      lightbox.showModal();
    }
    lightbox.addEventListener('click', e => { if (e.target === lightbox || e.target.closest('.close')) lightbox.close(); });
    document.addEventListener('keydown', e => {
      if (!many || (!lightbox.open && !e.target.closest?.('.pd-gallery'))) return;
      if (e.key === 'ArrowLeft') show(current - 1);
      if (e.key === 'ArrowRight') show(current + 1);
    });
    /* Hover zoom, mouse only */
    stage.addEventListener('pointermove', e => {
      if (e.pointerType !== 'mouse') return;
      const r = stage.getBoundingClientRect();
      mainImg.style.transformOrigin = `${(e.clientX - r.left) / r.width * 100}% ${(e.clientY - r.top) / r.height * 100}%`;
      stage.classList.toggle('zooming', !!e.target.closest('.pd-zoom'));
    });
    stage.addEventListener('pointerleave', () => stage.classList.remove('zooming'));

    /* ---------- buying ---------- */
    function buyNow() {
      // Make sure the cart holds at least the chosen quantity, without stacking on repeat clicks.
      const have = getCart().find(i => i.id === p.id)?.qty || 0;
      if (have < qty && !addToCart(p.id, qty - have)) return;
      location.href = url('pages/checkout.html');
    }
    function pinCheck(e) {
      e.preventDefault();
      const pin = $('#pin').value.trim(), ok = /^[1-9]\d{5}$/.test(pin), out = $('#pinOut');
      out.className = ok ? 'good' : 'bad';
      out.textContent = !ok ? 'Enter a valid 6-digit PIN code.' : p.stock ? `${DEMO.delivery(p)} to ${pin} (demo estimate).` : `Out of stock, so no delivery date for ${pin}.`;
    }
    $('#pinForm').addEventListener('submit', pinCheck);

    /* One delegated listener. Wishlist and card "Add to Cart" are handled by app.js. */
    $('#main').addEventListener('click', e => {
      let el;
      if ((el = e.target.closest('[data-shot]'))) show(+el.dataset.shot);
      else if ((el = e.target.closest('[data-move]'))) show(current + +el.dataset.move);
      else if (e.target.closest('#openLightbox')) openLightbox();
      else if ((el = e.target.closest('[data-q]'))) {
        qty = Math.max(1, Math.min(limit, qty + +el.dataset.q));
        $('#qty').textContent = qty;
        $('[data-q="-1"]').disabled = qty <= 1;
        $('[data-q="1"]').disabled = qty >= limit;
      }
      else if (e.target.closest('[data-cart]')) addToCart(p.id, qty);
      else if (e.target.closest('[data-buy]')) buyNow();
      else if ((el = e.target.closest('[data-scroll]'))) $('#related').scrollBy({ left: el.dataset.scroll * $('#related').clientWidth * .85, behavior: 'smooth' });
    });
  }

  pages.product = productPage;
})();
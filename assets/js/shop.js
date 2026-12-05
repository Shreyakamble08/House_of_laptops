/*
 * Northbit shop page. Load AFTER app.js.
 * It replaces pages.shop and reuses: PRODUCTS, CATEGORIES, BRANDS, STORE (data.js),
 * url (layout.js), $, $$, esc, inr, store, toast, stars, storageLabel, getWish,
 * addToCart and toggleWish (app.js; cart and wishlist clicks use data-add / data-wish).
 */
(() => {
  const PER_PAGE = 12;
  const COMPARE_MAX = 4;

  /* DEMO merchandising content. Optional fields on a product (p.warranty, p.delivery, p.offer) override it. */
  const DEMO = {
    emiMonths: 12,
    warranty: (p) => p.warranty || "1-year warranty",
    delivery: (p) =>
      p.delivery ||
      (p.price >= STORE.freeShippingAbove
        ? "Free delivery in 3–6 days"
        : `Delivery ${inr(STORE.shippingFee)}, 3–6 days`),
    badge(p) {
      if (p.offer) return p.offer;
      if (p.popularity >= 90) return "Best seller";
      if (p.added >= "2026-09-01") return "New arrival";
      if (p.rating >= 4.7) return "Top rated";
      if (p.popularity >= 80) return "Popular choice";
      return "";
    },
  };

  /* ---------- values derived only from fields that exist in data.js ---------- */
  const text = (v) => String(v || "");
  const cpuBrand = (p) =>
    ["Intel", "AMD", "Apple", "Snapdragon"].find((b) =>
      text(p.processor).startsWith(b),
    );
  function cpuModel(p) {
    const s = text(p.processor);
    let m;
    if ((m = s.match(/Core Ultra ([579])/))) return `Intel Core Ultra ${m[1]}`;
    if ((m = s.match(/Core (i[3579])/))) return `Intel Core ${m[1]}`;
    if ((m = s.match(/^Intel Core ([3579]) /))) return `Intel Core ${m[1]}`;
    if ((m = s.match(/Ryzen (?:AI )?([3579])/))) return `AMD Ryzen ${m[1]}`;
    if (/^Apple M/.test(s)) return "Apple M-series";
    if (/Snapdragon X/.test(s)) return "Snapdragon X series";
    return "";
  }
  function gpuTags(p) {
    const g = text(p.graphics),
      tags = [p.gpuType];
    const nv = g.match(/(RTX|GTX) ?(\d{4})?/);
    if (nv) tags.push(nv[1] === "GTX" ? "NVIDIA GTX" : `NVIDIA RTX ${nv[2]}`);
    if (/Iris|Arc/.test(g)) tags.push("Intel Iris / Arc");
    if (/Radeon/.test(g)) tags.push("AMD Radeon");
    return tags;
  }
  function features(p) {
    const s = text(p.panel),
      f = [];
    if (/FHD|Full HD|WUXGA/i.test(s)) f.push("Full HD");
    if (/QHD|WQXGA|2\.8K|3K|2K|2560/i.test(s)) f.push("2K / QHD");
    if (/4K|UHD/i.test(s)) f.push("4K / UHD");
    if (/OLED/i.test(s)) f.push("OLED");
    if (/IPS/i.test(s)) f.push("IPS");
    if (/touch/i.test(s)) f.push("Touchscreen");
    const hz = s.match(/(\d+)Hz/);
    if (hz && +hz[1] >= 90) f.push("High refresh rate");
    return f;
  }
  const sizeBand = (p) =>
    p.size < 13
      ? "u13"
      : p.size < 14
        ? "13"
        : p.size <= 15.6
          ? "14"
          : p.size <= 16
            ? "156"
            : "o16";
  const osName = (p) =>
    ["Windows 11", "macOS", "Linux", "ChromeOS", "DOS"].find((o) =>
      text(p.os).startsWith(o),
    );
  const driveLabel = (p) =>
    p.storageType === "HDD"
      ? `${p.storage >= 1024 ? p.storage / 1024 + "TB" : p.storage + "GB"} HDD`
      : storageLabel(p.storage);

  const PRICE_BANDS = [
    ["0-30000", "Under ₹30,000"],
    ["30000-50000", "₹30,000–₹50,000"],
    ["50000-75000", "₹50,000–₹75,000"],
    ["75000-100000", "₹75,000–₹1,00,000"],
    ["100000-150000", "₹1,00,000–₹1,50,000"],
    ["150000-", "Above ₹1,50,000"],
  ];
  const inBand = (p, v) => {
    const [a, b] = v.split("-");
    return p.price >= +a && (!b || p.price < +b);
  };

  const same = (list) => list.map((v) => [v, v]);
  const nums = (key) =>
    [...new Set(PRODUCTS.map((p) => p[key]))].sort((a, b) => a - b);
  const CAT_LABEL = {
    gaming: "Gaming",
    business: "Business",
    student: "Student",
    creator: "Creator & Professional",
    ultrabook: "Ultrabooks",
    everyday: "Everyday Laptops",
  };

  /* [url key, heading, options [value,label], test]. Within a group = OR, between groups = AND. */
  const GROUPS = [
    ["price", "Price", PRICE_BANDS, inBand],
    [
      "brand",
      "Brand",
      same([...new Set([...BRANDS, ...PRODUCTS.map((p) => p.brand)])]),
      (p, v) => p.brand === v,
    ],
    [
      "cpu",
      "Processor brand",
      [
        ["Intel", "Intel"],
        ["AMD", "AMD"],
        ["Apple", "Apple Silicon"],
        ["Snapdragon", "Qualcomm"],
      ],
      (p, v) => cpuBrand(p) === v,
    ],
    [
      "model",
      "Processor model",
      same([
        "Intel Core i3",
        "Intel Core i5",
        "Intel Core i7",
        "Intel Core i9",
        "Intel Core 5",
        "Intel Core Ultra 5",
        "Intel Core Ultra 7",
        "Intel Core Ultra 9",
        "AMD Ryzen 3",
        "AMD Ryzen 5",
        "AMD Ryzen 7",
        "AMD Ryzen 9",
        "Apple M-series",
        "Snapdragon X series",
      ]),
      (p, v) => cpuModel(p) === v,
    ],
    [
      "ram",
      "RAM",
      nums("ram").map((n) => [String(n), `${n}GB`]),
      (p, v) => p.ram === +v,
    ],
    [
      "storage",
      "Storage",
      nums("storage").map((n) => [String(n), storageLabel(n)]),
      (p, v) => p.storage === +v,
    ],
    [
      "gpu",
      "Graphics",
      [
        ["Integrated", "Integrated graphics"],
        ["Dedicated", "Dedicated graphics"],
        ...same([
          "Intel Iris / Arc",
          "NVIDIA GTX",
          "NVIDIA RTX 2050",
          "NVIDIA RTX 3050",
          "NVIDIA RTX 4050",
          "NVIDIA RTX 4060",
          "NVIDIA RTX 4070",
          "AMD Radeon",
        ]),
      ],
      (p, v) => gpuTags(p).includes(v),
    ],
    [
      "display",
      "Display size",
      [
        ["u13", "Under 13″"],
        ["13", "13″ to under 14″"],
        ["14", "14″ to 15.6″"],
        ["156", "Above 15.6″ to 16″"],
        ["o16", "Above 16″"],
      ],
      (p, v) => sizeBand(p) === v,
    ],
    [
      "feature",
      "Display features",
      same([
        "Full HD",
        "2K / QHD",
        "4K / UHD",
        "OLED",
        "IPS",
        "Touchscreen",
        "High refresh rate",
      ]),
      (p, v) => features(p).includes(v),
    ],
    [
      "category",
      "Laptop usage",
      Object.keys(CATEGORIES).map((k) => [
        k,
        CAT_LABEL[k] || CATEGORIES[k].name,
      ]),
      (p, v) => p.categories.includes(v),
    ],
    [
      "os",
      "Operating system",
      same(["Windows 11", "macOS", "Linux", "ChromeOS", "DOS"]),
      (p, v) => osName(p) === v,
    ],
    [
      "stock",
      "Availability",
      [
        ["in", "In stock"],
        ["out", "Out of stock"],
      ],
      (p, v) => (v === "in") === p.stock > 0,
    ],
    [
      "rating",
      "Customer rating",
      [
        ["4", "4★ and above"],
        ["3", "3★ and above"],
        ["2", "2★ and above"],
      ],
      (p, v) => p.rating >= +v,
    ],
  ]
    /* Only offer values that at least one product really has. */
    .map(([key, label, opts, test]) => [
      key,
      label,
      opts.filter(([v]) => PRODUCTS.some((p) => test(p, v))),
      test,
    ])
    .filter((g) => g[2].length);

  function shopPage() {
    const FLOOR =
      Math.floor(Math.min(...PRODUCTS.map((p) => p.price)) / 1000) * 1000;
    const CEIL =
      Math.ceil(Math.max(...PRODUCTS.map((p) => p.price)) / 1000) * 1000;
    const query = new URLSearchParams(location.search);
    const q = (query.get("q") || "").trim();
    const deals = query.has("deals");

    const state = {
      sel: Object.fromEntries(
        GROUPS.map(([key, , opts]) => [
          key,
          new Set(
            query.getAll(key).filter((v) => opts.some((o) => o[0] === v)),
          ),
        ]),
      ),
      min: clamp(+query.get("min") || FLOOR),
      max: clamp(+query.get("max") || CEIL),
      sort: query.get("sort") || "relevance",
      page: Math.max(1, parseInt(query.get("page"), 10) || 1),
      q,
      deals,
      view: store.get("shopView", "grid"),
    };
    function clamp(n) {
      return Math.min(CEIL, Math.max(FLOOR, n));
    }

    const form = $("#filters");
    const sort = $("#sort");
    $("#sortMobile").innerHTML = sort.innerHTML;
    if (![...sort.options].some((o) => o.value === state.sort))
      state.sort = "relevance";

    /* ---------- filtering and sorting ---------- */
    const haystack = (p) =>
      `${p.brand} ${p.model} ${p.processor} ${p.graphics} ${p.categories.join(" ")}`.toLowerCase();
    const matches = (p, skip) =>
      p.price >= state.min &&
      p.price <= state.max &&
      (!state.deals || p.discount >= 18) &&
      (!state.q ||
        state.q
          .toLowerCase()
          .split(/\s+/)
          .every((w) => haystack(p).includes(w))) &&
      GROUPS.every(
        ([key, , , test]) =>
          key === skip ||
          !state.sel[key].size ||
          [...state.sel[key]].some((v) => test(p, v)),
      );

    const score = (p) =>
      state.q
        .toLowerCase()
        .split(/\s+/)
        .reduce(
          (s, w) =>
            s + (`${p.brand} ${p.model}`.toLowerCase().includes(w) ? 1 : 0),
          0,
        );
    const SORTS = {
      relevance: (a, b) =>
        (state.q ? score(b) - score(a) : (b.stock > 0) - (a.stock > 0)) ||
        b.popularity * b.rating - a.popularity * a.rating,
      popular: (a, b) => b.popularity - a.popularity,
      low: (a, b) => a.price - b.price,
      high: (a, b) => b.price - a.price,
      new: (a, b) => b.added.localeCompare(a.added),
      rating: (a, b) => b.rating - a.rating || b.reviews - a.reviews,
      discount: (a, b) => b.discount - a.discount,
    };

    /* ---------- filter sidebar ---------- */
    form.innerHTML = GROUPS.map(
      ([key, label, opts], i) => `
      <details data-group="${key}" ${i < 2 || state.sel[key].size ? "open" : ""}>
        <summary>${label} <em hidden></em></summary>
        <div class="sx-options">
          ${
            key === "price"
              ? `
            <p class="sx-price-out"><output id="minOut"></output><span>to</span><output id="maxOut"></output></p>
            <div class="sx-dual"><div id="track"></div>
              <input type="range" id="minRange" min="${FLOOR}" max="${CEIL}" step="1000" aria-label="Minimum price">
              <input type="range" id="maxRange" min="${FLOOR}" max="${CEIL}" step="1000" aria-label="Maximum price"></div>`
              : ""
          }
          ${opts.map(([v, t]) => `<label><input type="checkbox" name="${key}" value="${esc(v)}"><span>${t}</span><small></small></label>`).join("")}
        </div>
      </details>`,
    ).join("");

    function syncControls() {
      $$("input[type=checkbox]", form).forEach((box) => {
        const [, , , test] = GROUPS.find((g) => g[0] === box.name);
        box.checked = state.sel[box.name].has(box.value);
        const n = PRODUCTS.filter(
          (p) => matches(p, box.name) && test(p, box.value),
        ).length;
        box.parentElement.querySelector("small").textContent = n;
        box.disabled = !n && !box.checked;
      });
      $$("details", form).forEach((d) => {
        const n =
          state.sel[d.dataset.group].size +
          (d.dataset.group === "price" &&
          (state.min > FLOOR || state.max < CEIL)
            ? 1
            : 0);
        const em = $("summary em", d);
        em.textContent = n;
        em.hidden = !n;
      });
      $("#minRange").value = state.min;
      $("#maxRange").value = state.max;
      $("#minOut").textContent = inr(state.min);
      $("#maxOut").textContent = inr(state.max);
      const pct = (n) => ((n - FLOOR) / (CEIL - FLOOR || 1)) * 100;
      $("#track").style.background =
        `linear-gradient(90deg,var(--line) ${pct(state.min)}%,var(--blue) ${pct(state.min)}% ${pct(state.max)}%,var(--line) ${pct(state.max)}%)`;
      sort.value = $("#sortMobile").value = state.sort;
    }

    /* ---------- chips ---------- */
    function activeFilters() {
      const list = [];
      if (state.q) list.push(["q", "", `Search: ${state.q}`]);
      if (state.deals) list.push(["deals", "", "Deals only"]);
      if (state.min > FLOOR || state.max < CEIL)
        list.push(["range", "", `${inr(state.min)}–${inr(state.max)}`]);
      GROUPS.forEach(([key, , opts]) =>
        state.sel[key].forEach((v) => {
          let label = opts.find((o) => o[0] === v)[1];
          if (key === "ram") label += " RAM";
          list.push([key, v, label]);
        }),
      );
      return list;
    }
    function removeFilter(key, value) {
      if (key === "q") {
        state.q = "";
        const s = $("#searchForm input");
        if (s) s.value = "";
      } else if (key === "deals") state.deals = false;
      else if (key === "range") {
        state.min = FLOOR;
        state.max = CEIL;
      } else state.sel[key].delete(value);
    }
    function clearAll() {
      activeFilters().forEach(([k, v]) => removeFilter(k, v));
      update();
    }

    /* ---------- product card ---------- */
    function card(p) {
      const wished = getWish().includes(p.id);
      const link = url("pages/product.html?id=" + p.id);
      const badge = DEMO.badge(p);
      const name = esc(`${p.brand} ${p.model}`);

      return `
    <article class="sx-card">

      <!-- Product Image -->
      <div class="sx-media">
        <a href="${link}" tabindex="-1" aria-hidden="true">
          <img
            src="${url(p.images?.[0] || "")}"
            alt="${name}"
            loading="lazy"
            data-fallback
          >
        </a>

        ${badge ? `<span class="sx-badge">${esc(badge)}</span>` : ""}

        <button
          type="button"
          class="sx-heart"
          data-wish="${esc(p.id)}"
          aria-pressed="${wished}"
          aria-label="Wishlist ${name}"
        >
          <i class="${wished ? "fa-solid" : "fa-regular"} fa-heart"></i>
        </button>

        <button
          type="button"
          class="sx-quick"
          data-quick="${esc(p.id)}"
        >
          Quick view
        </button>
      </div>

      <!-- Product Details -->
      <div class="sx-body">
        <p class="sx-brand">${esc(p.brand)}</p>

        <h3>
          <a href="${link}">${name}</a>
        </h3>

        <p class="sx-rating">
          <span>${p.rating} <i class="fa-solid fa-star"></i></span>
          ${p.reviews.toLocaleString("en-IN")} ratings
        </p>

        <ul class="sx-specs">
          <li>${esc(cpuModel(p).replace(/^(Intel |AMD )/, "") || p.processor)}</li>
          <li>${p.ram}GB RAM</li>
          <li>${driveLabel(p)}</li>
          <li>${p.size}″</li>
          <li class="sx-list-only">${esc(p.graphics)}</li>
          <li class="sx-list-only">${esc(p.panel)}</li>
          <li class="sx-list-only">${esc(p.os)}</li>
        </ul>
      </div>

      <!-- Price and Actions -->
      <div class="sx-buy">

        <p class="sx-price">
          <b>${inr(p.price)}</b>
          <s>${inr(p.mrp)}</s>
          <em>${p.discount}% off</em>
        </p>

        <p class="sx-emi">
          EMI from ${inr(Math.ceil(p.price / DEMO.emiMonths))}/month*
        </p>

        <button
          type="button"
          class="sx-add"
          data-add="${esc(p.id)}"
          ${p.stock ? "" : "disabled"}
        >
          <i class="fa-solid ${p.stock ? "fa-cart-plus" : "fa-ban"}"></i>
          ${p.stock ? "Add to Cart" : "Out of Stock"}
        </button>

        <label class="sx-cmp">
          <input
            type="checkbox"
            data-compare="${esc(p.id)}"
            ${compare.includes(p.id) ? "checked" : ""}
          >
          Compare
        </label>

      </div>
    </article>
  `;
    }

    /* ---------- heading, banner, category tiles ---------- */
    const bannerImg = $("#bannerImg");
    const DEFAULT_BANNER = {
      src: bannerImg.getAttribute("src"),
      title: $("#bannerTitle").textContent,
      text: $("#bannerText").textContent,
    };
    const CAT_IMAGES = ["gaming", "business", "creator", "student"]; // categories with assets/images/banners/hero-<name>.png
    bannerImg.addEventListener("error", () => {
      if (bannerImg.getAttribute("src") !== DEFAULT_BANNER.src)
        bannerImg.src = DEFAULT_BANNER.src;
      else bannerImg.hidden = true;
    });

    function paintContext() {
      const cats = [...state.sel.category],
        brands = [...state.sel.brand];
      const cat = cats.length === 1 ? cats[0] : "";
      const title = state.q
        ? `Results for “${state.q}”`
        : state.deals
          ? "Deals and Offers"
          : cat
            ? CATEGORIES[cat].name
            : brands.length === 1 && !cats.length
              ? `${brands[0]} Laptops`
              : "All Laptops";
      $("#title").textContent = $("#crumb").textContent = title;
      document.title = `${title} | ${STORE.name}`;
      $("#bannerTitle").textContent = cat
        ? CATEGORIES[cat].name
        : DEFAULT_BANNER.title;
      $("#bannerText").textContent = cat
        ? CATEGORIES[cat].desc
        : DEFAULT_BANNER.text;
      const src = CAT_IMAGES.includes(cat)
        ? url(`assets/images/banners/hero-${cat}.png`)
        : DEFAULT_BANNER.src;
      if (bannerImg.getAttribute("src") !== src) {
        bannerImg.hidden = false;
        bannerImg.src = src;
      }

      $("#catNav").innerHTML = [
        ["", "All Laptops", "fa-laptop"],
        ...Object.keys(CATEGORIES).map((k) => [
          k,
          CAT_LABEL[k],
          CATEGORIES[k].icon,
        ]),
      ]
        .map(
          ([k, label, icon]) =>
            `<button type="button" data-cat="${k}" aria-pressed="${k ? cat === k : !cats.length}"><i class="fa-solid ${icon}"></i><span>${label}</span></button>`,
        )
        .join("");
    }

    /* ---------- render ---------- */
    function writeUrl() {
      const out = new URLSearchParams();
      if (state.q) out.set("q", state.q);
      if (state.deals) out.set("deals", "1");
      GROUPS.forEach(([key]) =>
        state.sel[key].forEach((v) => out.append(key, v)),
      );
      if (state.min > FLOOR) out.set("min", state.min);
      if (state.max < CEIL) out.set("max", state.max);
      if (state.sort !== "relevance") out.set("sort", state.sort);
      if (state.page > 1) out.set("page", state.page);
      history.replaceState(
        null,
        "",
        location.pathname + (out.toString() ? "?" + out : ""),
      );
    }

    function render() {
      const list = PRODUCTS.filter((p) => matches(p)).sort(SORTS[state.sort]);
      const pagesTotal = Math.max(1, Math.ceil(list.length / PER_PAGE));
      state.page = Math.min(state.page, pagesTotal);
      const start = (state.page - 1) * PER_PAGE;
      const visible = list.slice(start, start + PER_PAGE);

      $("#count").textContent =
        `${list.length} ${list.length === 1 ? "laptop" : "laptops"}`;
      $("#range").textContent = list.length
        ? `· Showing ${start + 1}–${start + visible.length} of ${list.length}`
        : "";
      const results = $("#results");
      results.className = `sx-grid ${state.view === "list" ? "list" : ""}`;
      results.innerHTML = visible.map(card).join("");
      $("#none").hidden = !!list.length;

      const nums = [...Array(pagesTotal)].map((_, i) => i + 1);
      $("#pager").innerHTML =
        pagesTotal > 1
          ? `
        <button type="button" data-page="${state.page - 1}" ${state.page === 1 ? "disabled" : ""}>Previous</button>
        ${nums.map((n) => `<button type="button" data-page="${n}" ${n === state.page ? 'aria-current="page"' : ""}>${n}</button>`).join("")}
        <button type="button" data-page="${state.page + 1}" ${state.page === pagesTotal ? "disabled" : ""}>Next</button>`
          : "";

      const active = activeFilters();
      const chips = $("#chips");
      chips.hidden = !active.length;
      chips.innerHTML =
        active
          .map(
            ([k, v, label]) =>
              `<button type="button" class="sx-chip" data-chip="${k}" data-value="${esc(v)}" aria-label="Remove filter ${esc(label)}">${esc(label)} <i class="fa-solid fa-xmark"></i></button>`,
          )
          .join("") +
        '<button type="button" class="sx-text-btn" data-clear>Clear All</button>';
      [$("#filterCount"), $("#mobileBadge")].forEach((el) => {
        el.textContent = active.length;
        el.hidden = !active.length;
      });
      $("#applyFilters").textContent = `Apply filters (${list.length})`;
      $$("[data-view]").forEach((b) =>
        b.setAttribute("aria-pressed", b.dataset.view === state.view),
      );

      syncControls();
      paintContext();
      writeUrl();
    }
    const update = () => {
      state.page = 1;
      render();
    };

    /* ---------- compare ---------- */
    let compare = store
      .get("compare", [])
      .filter((id) => PRODUCTS.some((p) => p.id === id))
      .slice(0, COMPARE_MAX);
    const find = (id) => PRODUCTS.find((p) => p.id === id);
    const bar = $("#compareBar"),
      compareDialog = $("#compareDialog"),
      quick = $("#quickDialog");

    function setCompare(next) {
      compare = next;
      store.set("compare", compare);
      $$("[data-compare]").forEach(
        (c) => (c.checked = compare.includes(c.dataset.compare)),
      );
      paintBar();
    }
    function paintBar() {
      bar.hidden = !compare.length;
      document.body.classList.toggle("has-compare", !!compare.length);
      bar.innerHTML = `<div class="wrap">
        <ul>${compare
          .map((id) => {
            const p = find(id);
            return `<li><img src="${url(p.images[0])}" alt="" data-fallback><span>${esc(p.model)}</span><button type="button" data-uncompare="${id}" aria-label="Remove ${esc(p.model)}"><i class="fa-solid fa-xmark"></i></button></li>`;
          })
          .join("")}</ul>
        <div><small>${compare.length}/${COMPARE_MAX} selected</small><button type="button" class="sx-text-btn" id="compareClear">Clear</button>
        <button type="button" class="btn btn-primary" id="compareGo" ${compare.length < 2 ? "disabled" : ""}>Compare</button></div></div>`;
    }
    function openCompare() {
      const items = compare.map(find);
      const rows = [
        ["Price", (p) => inr(p.price)],
        ["MRP", (p) => inr(p.mrp)],
        ["Rating", (p) => `${p.rating}★ (demo)`],
        ["Processor", (p) => p.processor],
        ["RAM", (p) => p.ram && `${p.ram}GB`],
        ["Storage", (p) => p.storage && driveLabel(p)],
        ["Graphics", (p) => p.graphics],
        ["Display", (p) => `${p.size}″, ${p.panel}`],
        ["Operating system", (p) => p.os],
        ["Battery", (p) => p.battery],
        ["Weight", (p) => p.weight && `${p.weight} kg`],
      ];
      compareDialog.innerHTML = `<div class="sx-dialog-head"><h2>Compare laptops</h2><button type="button" data-shut aria-label="Close"><i class="fa-solid fa-xmark"></i></button></div>
        <div class="sx-table"><table><thead><tr><td></td>${items.map((p) => `<th><img src="${url(p.images[0])}" alt="" data-fallback><a href="${url("pages/product.html?id=" + p.id)}">${esc(p.brand + " " + p.model)}</a><button type="button" class="sx-add" data-add="${p.id}" ${p.stock ? "" : "disabled"}>${p.stock ? "Add to Cart" : "Out of Stock"}</button></th>`).join("")}</tr></thead>
        <tbody>${rows.map(([label, get]) => `<tr><th scope="row">${label}</th>${items.map((p) => `<td>${esc(get(p) || "Not available")}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
      if (!compareDialog.open) compareDialog.showModal();
    }
    function openQuick(id) {
      const p = find(id),
        wished = getWish().includes(id);
      quick.innerHTML = `<div class="sx-dialog-head"><h2>${esc(p.brand + " " + p.model)}</h2><button type="button" data-shut aria-label="Close"><i class="fa-solid fa-xmark"></i></button></div>
        <div class="sx-media"><img src="${url(p.images[0])}" alt="${esc(p.model)}" data-fallback></div>
        <p class="sx-price"><b>${inr(p.price)}</b><s>${inr(p.mrp)}</s><em>${p.discount}% off</em></p>
        <dl>${[
          ["Processor", p.processor],
          ["Memory", `${p.ram}GB RAM`],
          ["Storage", driveLabel(p)],
          ["Graphics", p.graphics],
          ["Display", `${p.size}″ ${p.panel}`],
          ["Battery", p.battery],
        ]
          .map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`)
          .join("")}</dl>
        <div class="flex gap-2 mt-4"><button type="button" class="sx-add" data-add="${p.id}" ${p.stock ? "" : "disabled"}>${p.stock ? "Add to Cart" : "Out of Stock"}</button>
        <button type="button" class="sx-heart static" data-wish="${p.id}" aria-pressed="${wished}" aria-label="Wishlist"><i class="${wished ? "fa-solid" : "fa-regular"} fa-heart"></i></button>
        <a class="btn btn-ghost" href="${url("pages/product.html?id=" + p.id)}">Full details</a></div>`;
      quick.showModal();
    }
    /* Toasts must sit inside an open dialog to be visible above it. */
    [quick, compareDialog].forEach((d) =>
      d.addEventListener("click", (e) => {
        if (e.target === d || e.target.closest("[data-shut]")) d.close();
        else if (e.target.closest("[data-add],[data-wish]"))
          setTimeout(() => {
            const box = $("#toasts");
            if (box && d.open) d.appendChild(box);
          });
      }),
    );
    [quick, compareDialog].forEach((d) =>
      d.addEventListener("close", () => {
        const box = $("#toasts");
        if (box) document.body.appendChild(box);
      }),
    );

    /* ---------- mobile drawer: changes are kept on Apply, undone on close ---------- */
    const panel = $("#filterPanel"),
      backdrop = $("#backdrop"),
      opener = $("#openFilters");
    let snapshot = null;
    const copy = () => ({
      ...state,
      sel: Object.fromEntries(
        Object.entries(state.sel).map(([k, v]) => [k, new Set(v)]),
      ),
    });
    function drawer(open, keep) {
      if (open) snapshot = copy();
      else if (!keep && snapshot) {
        Object.assign(state, snapshot);
        render();
      }
      panel.classList.toggle("open", open);
      backdrop.classList.toggle("open", open);
      document.body.style.overflow = open ? "hidden" : "";
      (open ? $("#closeFilters") : opener).focus();
    }
    opener.addEventListener("click", () => drawer(true));
    $("#closeFilters").addEventListener("click", () => drawer(false));
    backdrop.addEventListener("click", () => drawer(false));
    $("#applyFilters").addEventListener("click", () => {
      drawer(false, true);
      $("#listing").scrollIntoView();
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && panel.classList.contains("open")) drawer(false);
    });
    matchMedia("(min-width:1024px)").addEventListener("change", (e) => {
      if (e.matches && panel.classList.contains("open")) drawer(false, true);
    });

    /* ---------- events ---------- */
    form.addEventListener("submit", (e) => e.preventDefault());
    form.addEventListener("change", (e) => {
      const box = e.target;
      if (box.type !== "checkbox") return;
      state.sel[box.name][box.checked ? "add" : "delete"](box.value);
      update();
    });
    form.addEventListener("input", (e) => {
      if (e.target.id === "minRange")
        state.min = Math.min(+e.target.value, state.max);
      else if (e.target.id === "maxRange")
        state.max = Math.max(+e.target.value, state.min);
      else return;
      update();
    });
    [sort, $("#sortMobile")].forEach((s) =>
      s.addEventListener("change", () => {
        state.sort = s.value;
        update();
      }),
    );

    $("#main").addEventListener("click", (e) => {
      const t = (sel) => e.target.closest(sel);
      let el;
      if (t("[data-clear]")) clearAll();
      else if ((el = t("[data-chip]"))) {
        removeFilter(el.dataset.chip, el.dataset.value);
        update();
      } else if ((el = t("[data-cat]"))) {
        state.sel.category = new Set(el.dataset.cat ? [el.dataset.cat] : []);
        state.deals = false;
        update();
      } else if ((el = t("#pager [data-page]"))) {
        state.page = +el.dataset.page;
        render();
        $("#listing").scrollIntoView();
      } else if ((el = t("[data-view]"))) {
        state.view = el.dataset.view;
        store.set("shopView", state.view);
        render();
      } else if ((el = t("[data-quick]"))) openQuick(el.dataset.quick);
      else if ((el = t("[data-uncompare]")))
        setCompare(compare.filter((id) => id !== el.dataset.uncompare));
      else if (t("#compareClear")) setCompare([]);
      else if (t("#compareGo")) openCompare();
      else if ((el = t("[data-brand]"))) {
        activeFilters().forEach(([k, v]) => removeFilter(k, v));
        state.sel.brand.add(el.dataset.brand);
        update();
        $("#listing").scrollIntoView();
      }
    });
    $("#main").addEventListener("change", (e) => {
      const box = e.target.closest("[data-compare]");
      if (!box) return;
      const id = box.dataset.compare;
      if (box.checked && compare.length >= COMPARE_MAX) {
        box.checked = false;
        toast(`You can compare up to ${COMPARE_MAX} laptops.`);
        return;
      }
      setCompare(
        box.checked ? [...compare, id] : compare.filter((x) => x !== id),
      );
    });

    /* Broken product photo: show a neutral icon instead. */
    const FALLBACK =
      "data:image/svg+xml," +
      encodeURIComponent(
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 150"><g fill="none" stroke="#9aabc8" stroke-width="5" stroke-linejoin="round"><rect x="50" y="35" width="100" height="65" rx="7"/><path d="M32 112h136"/></g><text x="100" y="138" text-anchor="middle" font-family="sans-serif" font-size="12" fill="#71809a">Image coming soon</text></svg>',
      );
    $("#main").addEventListener(
      "error",
      (e) => {
        const i = e.target;
        if (i.matches?.("img[data-fallback]") && i.src !== FALLBACK)
          i.src = FALLBACK;
      },
      true,
    );

    /* Brand showcase: logo from Simple Icons (as on your home page), name always shown. */
    const SLUG = {
      HP: "hp",
      ASUS: "asus",
      Apple: "apple",
      Lenovo: "lenovo",
      Dell: "dell",
      Acer: "acer",
      MSI: "msi",
    };
    $("#brandShowcase").innerHTML = Object.entries(SLUG)
      .filter(([b]) => PRODUCTS.some((p) => p.brand === b))
      .map(
        ([b, slug]) =>
          `<button type="button" data-brand="${b}"><img src="https://cdn.simpleicons.org/${slug}/101c3a" alt="" loading="lazy" onerror="this.style.visibility='hidden'"><span>${b}</span></button>`,
      )
      .join("");

    /* Keep the sticky sidebar just below your sticky header. */
    const setTop = () => {
      const h = $("#site-header");
      document.documentElement.style.setProperty(
        "--sx-top",
        Math.max(
          0,
          h.offsetHeight + (parseFloat(getComputedStyle(h).top) || 0),
        ) +
          12 +
          "px",
      );
    };
    document.addEventListener("layout:ready", setTop);
    window.addEventListener("resize", setTop);

    paintBar();
    render();
  }

  pages.shop = shopPage;
})();

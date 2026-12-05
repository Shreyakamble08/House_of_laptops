
/* ==========================================
   NORTHBIT PREMIUM HEADER - JAVASCRIPT
========================================== */

(() => {
  const head = document.getElementById('site-header');

  if (!head || head.dataset.initialized === 'true') return;

  head.dataset.initialized = 'true';

  const drawer = document.getElementById('drawer');
  const scrim = document.getElementById('scrim');

  const opener = head.querySelector('#menuOpen');
  const closer = drawer?.querySelector('#menuClose');

  const searchToggle = head.querySelector('#searchToggle');
  const searchPanel = head.querySelector('#searchPanel');
  const searchInput = searchPanel?.querySelector('input');

  const mobileSearchForm =
    drawer?.querySelector('#mobileSearchForm');

  /* ======================================
     URL HELPER
  ====================================== */

  const makeUrl = path => {
    return typeof url === 'function' ? url(path) : path;
  };

  /* ======================================
     APPLY DATA-HREF LINKS
  ====================================== */

  document.querySelectorAll('[data-href]').forEach(link => {
    link.href = makeUrl(link.dataset.href);
  });

  /* ======================================
     POPULATE BRANDS
  ====================================== */

  const brands =
    typeof BRANDS !== 'undefined' ? BRANDS : [];

  const categories =
    typeof CATEGORIES !== 'undefined' ? CATEGORIES : {};

  document.querySelectorAll('[data-menu="brands"]').forEach(box => {

    box.innerHTML = brands.map(brand => {
      const target =
        makeUrl('pages/shop.html?brand=' + encodeURIComponent(brand));

      return `<a href="${target}">${brand}</a>`;
    }).join('');

  });

  /* ======================================
     POPULATE CATEGORIES
  ====================================== */

  document.querySelectorAll('[data-menu="categories"]').forEach(box => {

    box.innerHTML = Object.entries(categories).map(([key, category]) => {

      const target =
        makeUrl('pages/shop.html?category=' + encodeURIComponent(key));

      return `<a href="${target}">${category.name}</a>`;

    }).join('');

  });

  /* ======================================
     MOBILE DRAWER
  ====================================== */

  const setMenu = open => {

    if (!drawer || !scrim || !opener) return;

    drawer.classList.toggle('open', open);
    scrim.classList.toggle('open', open);

    drawer.inert = !open;

    opener.setAttribute('aria-expanded', String(open));

    document.body.style.overflow = open ? 'hidden' : '';

    if (open) closer?.focus();

  };

  opener?.addEventListener('click', () => setMenu(true));

  closer?.addEventListener('click', () => {
    setMenu(false);
    opener.focus();
  });

  scrim?.addEventListener('click', () => setMenu(false));

  drawer?.querySelectorAll('a').forEach(link => {
    link.addEventListener('click', () => setMenu(false));
  });

  /* ======================================
     DESKTOP DROPDOWNS
  ====================================== */

  const dropdowns = head.querySelectorAll('.nb-nav-dropdown');

  dropdowns.forEach(dropdown => {

    const button = dropdown.querySelector('.nb-dropdown-toggle');

    button?.addEventListener('click', e => {

      e.preventDefault();
      e.stopPropagation();

      const opening = !dropdown.classList.contains('open');

      dropdowns.forEach(item => {
        item.classList.remove('open');
        item.querySelector('.nb-dropdown-toggle')
          ?.setAttribute('aria-expanded', 'false');
      });

      if (opening) {
        dropdown.classList.add('open');
        button.setAttribute('aria-expanded', 'true');
      }

    });

  });

  /* ======================================
     SEARCH PANEL
  ====================================== */

  const closeSearch = () => {

    if (!searchPanel) return;

    searchPanel.hidden = true;

    searchToggle?.setAttribute('aria-expanded', 'false');

  };

  searchToggle?.addEventListener('click', e => {

    e.stopPropagation();

    const opening = searchPanel.hidden;

    searchPanel.hidden = !opening;

    searchToggle.setAttribute(
      'aria-expanded',
      String(opening)
    );

    if (opening) searchInput?.focus();

  });

  searchPanel?.addEventListener('click', e => {
    e.stopPropagation();
  });

  /* ======================================
     SEARCH SUBMISSION
  ====================================== */

  const submitSearch = query => {

    const cleanQuery = query.trim();

    const target = cleanQuery
      ? 'pages/shop.html?q=' + encodeURIComponent(cleanQuery)
      : 'pages/shop.html';

    location.href = makeUrl(target);

  };

  const searchForm = head.querySelector('#searchForm');

  searchForm?.addEventListener('submit', e => {
    e.preventDefault();
    submitSearch(searchForm.elements.q.value);
  });

  mobileSearchForm?.addEventListener('submit', e => {
    e.preventDefault();
    submitSearch(mobileSearchForm.elements.q.value);
  });

  /* Restore search query */
  const params = new URLSearchParams(location.search);

  if (searchForm?.elements.q) {
    searchForm.elements.q.value = params.get('q') || '';
  }

  if (mobileSearchForm?.elements.q) {
    mobileSearchForm.elements.q.value = params.get('q') || '';
  }

  /* ======================================
     ACTIVE NAVIGATION
  ====================================== */

  const currentPath =
    location.pathname.split('/').pop() || 'index.html';

  head.querySelectorAll('.nb-nav-list > li > a, .nb-nav-link-group > a')
    .forEach(link => {

      const linkUrl = new URL(link.href, location.href);

      const isActive =
        linkUrl.pathname.split('/').pop() === currentPath &&
        linkUrl.search === location.search;

      if (isActive) {
        link.classList.add('active');
      }

    });

  /* ======================================
     OUTSIDE CLICK
  ====================================== */

  document.addEventListener('click', e => {

    dropdowns.forEach(dropdown => {

      if (!dropdown.contains(e.target)) {

        dropdown.classList.remove('open');

        dropdown.querySelector('.nb-dropdown-toggle')
          ?.setAttribute('aria-expanded', 'false');

      }

    });

    if (
      searchPanel &&
      !searchPanel.hidden &&
      !head.querySelector('.nb-search-container').contains(e.target)
    ) {
      closeSearch();
    }

  });

  /* ======================================
     ESCAPE KEY
  ====================================== */

  document.addEventListener('keydown', e => {

    if (e.key !== 'Escape') return;

    const menuWasOpen = drawer?.classList.contains('open');

    setMenu(false);
    closeSearch();

    dropdowns.forEach(dropdown => {
      dropdown.classList.remove('open');
      dropdown.querySelector('.nb-dropdown-toggle')
        ?.setAttribute('aria-expanded', 'false');
    });

    if (menuWasOpen) opener?.focus();

  });

})();

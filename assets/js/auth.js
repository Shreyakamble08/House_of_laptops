/*
 * Northbit authentication: FRONTEND DEMO ONLY.
 * There is no server, so anyone with browser developer tools can bypass this.
 * Passwords are never stored in plain text (only a salted PBKDF2 hash), but this is NOT production security.
 *
 * Used by every page (loaded by app.js) and by pages/auth.html.
 * localStorage keys: nb_accounts, nb_session, nb_user (existing), nb_remember (existing).
 */
window.Auth = (() => {
  const root = document.documentElement.dataset.root || '';
  const HOURS = 3600000;

  const read = (key, fallback) => { try { return JSON.parse(localStorage.getItem('nb_' + key)) ?? fallback; } catch { return fallback; } };
  const write = (key, value) => localStorage.setItem('nb_' + key, JSON.stringify(value));
  const remove = key => { try { localStorage.removeItem('nb_' + key); } catch { /* storage blocked */ } };
  const clean = email => String(email || '').trim().toLowerCase();

  async function hashPassword(password, salt) {
    if (!window.crypto?.subtle) throw new Error('Open the site on localhost (Live Server) or HTTPS to sign in.');
    const bytes = text => new TextEncoder().encode(text);
    const key = await crypto.subtle.importKey('raw', bytes(password), 'PBKDF2', false, ['deriveBits']);
    const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', salt: bytes(salt), iterations: 150000, hash: 'SHA-256' }, key, 256);
    return [...new Uint8Array(bits)].map(b => b.toString(16).padStart(2, '0')).join('');
  }

  function startSession(account, remember) {
    const user = { name: account.name, email: account.email, mobile: account.mobile };
    write('session', { ...user, expires: Date.now() + (remember ? 30 * 24 : 12) * HOURS });
    write('user', user);   // existing key: checkout uses it to pre-fill details
  }

  function getCurrentUser() {
    const s = read('session', null);
    if (!s) return null;
    if (!s.expires || s.expires < Date.now()) { logout(); return null; }
    return { name: s.name, email: s.email, mobile: s.mobile };
  }
  const isLoggedIn = () => !!getCurrentUser();

  /* Returns true when signed in. Otherwise sends the visitor to the sign-in form and returns false. */
  function requireLogin({ replace = false } = {}) {
    if (isLoggedIn()) return true;
    location[replace ? 'replace' : 'assign'](root + 'pages/auth.html?reason=protected');
    return false;
  }

  async function login({ email, password, remember }) {
    const account = read('accounts', []).find(a => a.email === clean(email));
    if (!account || await hashPassword(password, account.salt) !== account.hash) throw new Error('Email or password is incorrect.');
    startSession(account, remember);
  }

  async function signup({ fullName, email, mobile, password }) {
    const accounts = read('accounts', []);
    if (accounts.some(a => a.email === clean(email))) throw new Error('An account with this email already exists. Sign in instead.');
    const salt = [...crypto.getRandomValues(new Uint8Array(16))].join('-');
    const account = { name: fullName.trim(), email: clean(email), mobile: mobile.trim(), salt, hash: await hashPassword(password, salt) };
    write('accounts', [...accounts, account]);
    startSession(account, false);
  }

  function logout() { remove('session'); remove('user'); }

  return { isLoggedIn, getCurrentUser, requireLogin, login, signup, logout, read, write };
})();

/* ---------- pages/auth.html only ---------- */
(() => {
  if (document.body?.dataset.page !== 'auth') return;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const params = new URLSearchParams(location.search);
  const panels = { login: $('#loginPanel'), signup: $('#signupPanel') };
  const message = $('#authMessage');
  const goHome = () => location.assign('../index.html');

  function notify(text, isError) {
    message.textContent = text;
    message.classList.toggle('error', !!isError);
    message.hidden = !text;
  }

  /* Only the visible form is enabled, so the hidden one can never be submitted. */
  function show(name, focus = true) {
    Object.entries(panels).forEach(([key, panel]) => {
      panel.hidden = key !== name;
      $('fieldset', panel).disabled = key !== name;
    });
    clearErrors(document);
    document.title = `${name === 'login' ? 'Sign in' : 'Create account'} | Northbit`;
    if (focus) { notify(''); $('h1', panels[name]).focus(); }
  }
  const showLogin = () => show('login');
  const showSignup = () => show('signup');

  function clearErrors(scope) {
    $$('.auth-error', scope).forEach(e => e.remove());
    $$('.invalid', scope).forEach(e => e.classList.remove('invalid'));
    $$('[aria-invalid]', scope).forEach(e => { e.removeAttribute('aria-invalid'); e.removeAttribute('aria-describedby'); });
  }

  /* Same rules and attributes as validate() in app.js. */
  function validate(form) {
    clearErrors(form);
    let first;
    $$('input', form).forEach(f => {
      const v = f.type === 'checkbox' ? f.checked : f.value.trim();
      let msg = '';
      if (f.required && !v) msg = f.type === 'checkbox' ? 'Tick this box to continue.' : 'This field is required.';
      else if (v && (f.name === 'email' || f.name === 'identity') && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v)) msg = 'Enter an email like name@example.com.';
      else if (v && f.dataset.type === 'mobile' && !/^(\+91[\s-]?)?[6-9]\d{9}$/.test(v)) msg = 'Enter a 10-digit Indian mobile number.';
      else if (v && f.minLength > 0 && f.value.length < f.minLength) msg = `Use at least ${f.minLength} characters.`;
      else if (f.dataset.match && f.value !== form.elements[f.dataset.match].value) msg = 'Passwords do not match.';
      if (!msg) return;
      const error = document.createElement('span');
      error.className = 'auth-error';
      error.id = `${f.name}-${form.id}-error`;
      error.textContent = msg;
      f.closest('.auth-field, .auth-row').append(error);
      f.closest('.auth-input')?.classList.add('invalid');
      f.setAttribute('aria-invalid', 'true');
      f.setAttribute('aria-describedby', error.id);
      first = first || f;
    });
    first?.focus();
    return !first;
  }

  function handle(form, action) {
    form.addEventListener('submit', async e => {
      e.preventDefault();
      notify('');
      if (!validate(form)) return;
      const button = $('[type=submit]', form), label = button.textContent;
      button.disabled = true;
      button.textContent = 'Please wait…';
      try {
        await action(new FormData(form));
        goHome();
      } catch (error) {
        notify(error.name === 'QuotaExceededError' || error.name === 'SecurityError' ? 'Your browser is blocking storage, so you cannot sign in.' : error.message, true);
        button.disabled = false;
        button.textContent = label;
      }
    });
  }

  handle($('#loginForm'), async data => {
    const email = data.get('identity').trim(), remember = data.has('remember');
    await Auth.login({ email, password: data.get('password'), remember });
    Auth.write('remember', remember ? email : '');
  });
  handle($('#signupForm'), data => Auth.signup(Object.fromEntries(data)));

  $$('[data-show]').forEach(b => b.addEventListener('click', () => b.dataset.show === 'signup' ? showSignup() : showLogin()));

  $$('[data-eye]').forEach(button => button.addEventListener('click', () => {
    const input = button.previousElementSibling;
    const reveal = input.type === 'password';
    input.type = reveal ? 'text' : 'password';
    button.textContent = reveal ? 'HIDE' : 'SHOW';
    button.setAttribute('aria-label', reveal ? 'Hide password' : 'Show password');
  }));

  $('#forgotOpen').addEventListener('click', () => $('#forgot').showModal());
  $('#forgotClose').addEventListener('click', () => $('#forgot').close());

  $('#signOut').addEventListener('click', () => {
    Auth.logout();
    $('#accountPanel').hidden = true;
    $('.auth-demo').hidden = false;
    show('login', false);
    notify('You are signed out.');
  });

  const remembered = Auth.read('remember', '');
  if (remembered) { $('#identity').value = remembered; $('#loginForm').elements.remember.checked = true; }

  const user = Auth.getCurrentUser();
  if (user) {
    Object.values(panels).forEach(p => { p.hidden = true; $('fieldset', p).disabled = true; });
    $('#accountPanel').hidden = false;
    $('#who').textContent = `${user.name} (${user.email})`;
    $('.auth-demo').hidden = true;
    document.title = 'Your account | Northbit';
  } else {
    show(params.get('mode') === 'signup' ? 'signup' : 'login', false);
    if (params.get('reason') === 'protected') notify('Please sign in to continue.');
  }
})();
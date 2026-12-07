/* home.js - Vendlio home page
   Starts empty. Featured businesses come from the api block below. */
(function () {
  'use strict';

  /* ---------- storage / backend swap-point ---------- */
  var KEY = 'vendlio_featured';
  function read(k, fb) { try { var v = JSON.parse(localStorage.getItem(k)); return v == null ? fb : v; } catch (e) { return fb; } }

  var api = {
    // Replace with: return fetch('/api/featured').then(r => r.json());
    load: function () { return Promise.resolve(read(KEY, [])); },
    // Replace these with real calls to your server. Passwords must be checked on the server, never in the browser.
    signup: function (u) {
      var users = read('vendlio_users', []);
      if (users.some(function (x) { return x.email === u.email; })) return Promise.reject(new Error('An account with this email already exists. Please login.'));
      var user = { name: u.name, email: u.email, phone: u.phone };
      users.push(user);
      try { localStorage.setItem('vendlio_users', JSON.stringify(users)); localStorage.setItem('vendlio_user', JSON.stringify(user)); } catch (e) {}
      return Promise.resolve(user);
    },
    login: function (u) {
      var user = read('vendlio_users', []).filter(function (x) { return x.email === u.email; })[0];
      if (!user) return Promise.reject(new Error('No account found for this email. Please sign up first.'));
      try { localStorage.setItem('vendlio_user', JSON.stringify(user)); } catch (e) {}
      return Promise.resolve(user);
    },
    save: function (list) { try { localStorage.setItem(KEY, JSON.stringify(list)); } catch (e) {} return Promise.resolve(list); }
  };

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function $(id) { return document.getElementById(id); }

  /* ---------- navbar ---------- */
  var menu = $('menu'), burger = $('burger');
  burger.addEventListener('click', function () {
    var open = menu.classList.toggle('open');
    burger.setAttribute('aria-expanded', open);
  });

  var dd = $('helpDd'), ddBtn = dd.querySelector('button'), ddPop = dd.querySelector('.dd-pop');
  function setDd(open) { dd.classList.toggle('open', open); ddPop.hidden = !open; ddBtn.setAttribute('aria-expanded', open); }
  ddBtn.addEventListener('click', function (e) { e.stopPropagation(); setDd(ddPop.hidden); });
  document.addEventListener('click', function (e) { if (!dd.contains(e.target)) setDd(false); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') setDd(false); });

  // cart badge
  var cart = read('vendlio_cart', []);
  var count = Array.isArray(cart) ? cart.reduce(function (n, i) { return n + (Number(i && i.qty) || 1); }, 0) : 0;
  $('cartN').textContent = count > 0 ? (count > 99 ? '99+' : count) : '';

  // logged-in state
  function showAuthState() {
    if (read('vendlio_user', null)) {
      $('authBtns').innerHTML = '<a class="btn solid" href="dashboard.html">Dashboard</a>';
    }
  }
  showAuthState();

  /* ---------- login / sign up popup ---------- */
  var modal = $('authModal'), forms = { login: $('loginForm'), signup: $('signupForm') };
  var copy = {
    login: ['Welcome back', 'Login to continue to Vendlio.'],
    signup: ['Create your account', 'Join Vendlio to shop, sell and grow.']
  };
  var lastFocus = null;
  function tab(name) {
    Object.keys(forms).forEach(function (k) {
      forms[k].hidden = k !== name;
      forms[k].querySelector('.err').hidden = true;
      forms[k].querySelectorAll('input').forEach(function (i) { i.classList.remove('bad'); });
    });
    modal.querySelectorAll('.auth-tabs button').forEach(function (b) {
      var on = b.dataset.tab === name; b.classList.toggle('on', on); b.setAttribute('aria-selected', on);
    });
    $('authTitle').textContent = copy[name][0];
    $('authSub').textContent = copy[name][1];
    var f = forms[name].querySelector('input'); if (f) setTimeout(function () { f.focus(); }, 30);
  }
  var afterLogin = null;
  function openAuth(name, next) {
    afterLogin = next || null;
    lastFocus = document.activeElement;
    modal.hidden = false; document.body.classList.add('lock'); tab(name);
  }
  function closeAuth() {
    modal.hidden = true; document.body.classList.remove('lock');
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }
  document.addEventListener('click', function (e) {
    var t = e.target.closest('[data-auth]');
    if (t) { e.preventDefault(); openAuth(t.dataset.auth); return; }
    var g = e.target.closest('[data-gate]');
    if (g && !read('vendlio_user', null)) { e.preventDefault(); openAuth('login', g.getAttribute('href')); }
  });
  modal.addEventListener('click', function (e) {
    if (e.target === modal) { afterLogin = null; return closeAuth(); }
    var s = e.target.closest('[data-tab]'); if (s) tab(s.dataset.tab);
  });
  $('authClose').addEventListener('click', function () { afterLogin = null; closeAuth(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !modal.hidden) { afterLogin = null; closeAuth(); } });
  modal.querySelectorAll('.eye').forEach(function (b) {
    b.addEventListener('click', function () {
      var i = b.parentNode.querySelector('input'), show = i.type === 'password';
      i.type = show ? 'text' : 'password'; b.textContent = show ? 'Hide' : 'Show';
    });
  });

  function fail(form, msg, field) {
    var er = form.querySelector('.err'); er.textContent = msg; er.hidden = false;
    form.querySelectorAll('input').forEach(function (i) { i.classList.toggle('bad', i.name === field); });
    if (field) form.elements[field].focus();
  }
  function values(form) {
    var o = {}; Array.prototype.forEach.call(form.elements, function (el) { if (el.name) o[el.name] = el.value.trim(); }); return o;
  }
  var emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  function done() {
    var next = afterLogin; closeAuth(); showAuthState();
    if (next) location.href = next;
  }

  forms.login.addEventListener('submit', function (e) {
    e.preventDefault(); var v = values(forms.login);
    if (!emailRe.test(v.email)) return fail(forms.login, 'Enter a valid email address.', 'email');
    if (!forms.login.elements.password.value) return fail(forms.login, 'Enter your password.', 'password');
    api.login({ email: v.email.toLowerCase(), password: forms.login.elements.password.value })
      .then(done).catch(function (err) { fail(forms.login, err.message, 'email'); });
  });
  forms.signup.addEventListener('submit', function (e) {
    e.preventDefault(); var v = values(forms.signup), f = forms.signup.elements;
    if (v.name.length < 2) return fail(forms.signup, 'Enter your full name.', 'name');
    if (!emailRe.test(v.email)) return fail(forms.signup, 'Enter a valid email address.', 'email');
    if (v.phone.replace(/\D/g, '').length < 10) return fail(forms.signup, 'Enter a valid phone number.', 'phone');
    if (f.password.value.length < 8) return fail(forms.signup, 'Password must be at least 8 characters.', 'password');
    if (f.password.value !== f.confirm.value) return fail(forms.signup, 'Passwords do not match.', 'confirm');
    api.signup({ name: v.name, email: v.email.toLowerCase(), phone: v.phone, password: f.password.value })
      .then(done).catch(function (err) { fail(forms.signup, err.message, 'email'); });
  });

  /* ---------- search ---------- */
  var q = $('q');
  function go(term) {
    term = (term || '').trim();
    location.href = 'businesses.html' + (term ? '?q=' + encodeURIComponent(term) : '');
  }
  $('searchForm').addEventListener('submit', function (e) { e.preventDefault(); go(q.value); });
  $('popular').addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    q.value = b.textContent; go(b.textContent);
  });

  /* ---------- featured businesses ---------- */
  var feat = $('feat');
  function fmtReviews(n) {
    n = Number(n) || 0;
    return n >= 1000 ? (n / 1000).toFixed(1).replace(/\.0$/, '') + 'k' : String(n);
  }
  function card(b) {
    var badge = b.badge === 'verified'
      ? '<span class="tag verified">&#10003; Verified</span>'
      : b.badge === 'sponsored' ? '<span class="tag sponsored">Sponsored</span>' : '';
    var pic = b.image ? '<img src="' + esc(b.image) + '" alt="" onerror="this.remove()">' : '';
    var initial = esc((b.name || '?').charAt(0).toUpperCase());
    return '<article class="biz">' +
      '<div class="pic">' + initial + pic + badge + '</div>' +
      '<div class="body">' +
        '<h3>' + esc(b.name) + '</h3>' +
        '<div class="cat-line">' + esc(b.category) + '</div>' +
        '<div class="rate"><span>&#9733;</span> ' + (Number(b.rating) || 0).toFixed(1) + ' <small>(' + fmtReviews(b.reviews) + ')</small></div>' +
        '<div class="loc">&#128205; ' + esc(b.location) + '</div>' +
        '<a class="go" href="' + esc(b.url || ('business.html?id=' + encodeURIComponent(b.id || ''))) + '">Visit Store</a>' +
      '</div></article>';
  }
  function renderFeatured(list) {
    list = Array.isArray(list) ? list.slice(0, 3) : [];
    feat.innerHTML = list.length ? list.map(card).join('') :
      '<div class="feat-empty"><b>No featured businesses yet</b>Businesses that get featured will show up here.</div>';
  }
  window.setFeaturedBusinesses = function (list) { api.save(list).then(renderFeatured); };
  api.load().then(renderFeatured);
  window.addEventListener('storage', function (e) { if (e.key === KEY) api.load().then(renderFeatured); });

  /* ---------- advertise carousel ---------- */
  var slides = [
    { h: 'Advertise Your Business Today!', p: 'Reach thousands of customers and grow your business with Vendlio.', b: 'Start Advertising' },
    { h: 'Get Featured on the Home Page', p: 'Put your store in front of shoppers the moment they arrive.', b: 'See Plans' },
    { h: 'Reach Customers Near You', p: 'Promote to buyers in your city and across Nigeria.', b: 'Promote Now' }
  ];
  var horn = '<svg class="horn" viewBox="0 0 120 120" fill="none" stroke="#fbbf24" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"><path d="M18 52h18l44-24v64L36 68H18z" fill="#fbbf24" fill-opacity=".2"/><path d="M36 68l6 24h12l-5-22M92 46a14 14 0 0 1 0 28M100 36a28 28 0 0 1 0 48"/></svg>';
  var ad = $('ad'), cur = 0, timer = null;
  ad.innerHTML = slides.map(function (s, i) {
    return '<div class="slide' + (i ? '' : ' on') + '">' + horn + '<h3>' + esc(s.h) + '</h3><p>' + esc(s.p) +
      '</p><a class="btn" href="advertise.html">' + esc(s.b) + ' &rarr;</a></div>';
  }).join('') +
  '<div class="dots">' + slides.map(function (s, i) {
    return '<button type="button" aria-label="Slide ' + (i + 1) + '"' + (i ? '' : ' class="on"') + '></button>';
  }).join('') + '</div>';

  var slideEls = ad.querySelectorAll('.slide'), dotEls = ad.querySelectorAll('.dots button');
  function show(i) {
    cur = (i + slides.length) % slides.length;
    slideEls.forEach(function (s, n) { s.classList.toggle('on', n === cur); });
    dotEls.forEach(function (d, n) { d.classList.toggle('on', n === cur); });
  }
  function start() {
    stop();
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    timer = setInterval(function () { show(cur + 1); }, 6000);
  }
  function stop() { if (timer) { clearInterval(timer); timer = null; } }
  dotEls.forEach(function (d, n) { d.addEventListener('click', function () { show(n); start(); }); });
  ad.addEventListener('mouseenter', stop);
  ad.addEventListener('mouseleave', start);
  start();
})();

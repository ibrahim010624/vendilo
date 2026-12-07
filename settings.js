/* =========================================================
   settings.js  -  Vendlio "Settings"
   Link on settings.html AFTER sidebar.js.

   - Starts empty: no name, email, photo or card until the user adds them.
   - Edit Profile and the camera button save the user's details.
   - The notification switches use the same saved choices as the
     Notifications page.
   - Payment methods: only the card type, the LAST 4 digits and the
     expiry are kept. Never store a full card number or CVV yourself.
     Real payments go through a provider such as Paystack or Flutterwave.
   - Everything is kept in localStorage for now. Later replace the
     `api` block with calls to your database / server.
       Password and two-factor changes need a server to be real:
       the two functions marked "SERVER" below only record the result.
   - Other pages can read the saved profile with getProfile().
   ========================================================= */
(function () {
  'use strict';

  const K = {
    profile: 'vendlio_profile',
    security: 'vendlio_security',
    cards: 'vendlio_cards',
    prefs: 'vendlio_notification_prefs'
  };
  const $ = id => document.getElementById(id);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  /* ---------- storage (swap for a backend later) ---------- */
  const api = {
    get(key, fallback) {
      try { const v = JSON.parse(localStorage.getItem(key)); if (v !== null && v !== undefined) return v; } catch (e) {}
      return fallback;
    },
    set(key, value) { try { localStorage.setItem(key, JSON.stringify(value)); return true; } catch (e) { return false; } },
    /* SERVER: check the current password and set the new one */
    changePassword(current, next) { return Promise.resolve({ ok: true }); },
    /* SERVER: turn two-factor authentication on or off */
    setTwoFactor(on) { return Promise.resolve({ ok: true }); }
  };

  let profile = api.get(K.profile, {});
  let security = api.get(K.security, { pwChanged: null, twofa: false });
  let cards = api.get(K.cards, []);
  let prefs = api.get(K.prefs, {});

  window.getProfile = function () { return api.get(K.profile, {}); };

  const ICON = {
    order:   '<svg viewBox="0 0 24 24"><path d="M7 18a2 2 0 1 0 0 4 2 2 0 0 0 0-4zm10 0a2 2 0 1 0 0 4 2 2 0 0 0 0-4zM1 2v2h2l3.6 7.6-1.4 2.4A2 2 0 0 0 7 17h12v-2H7.4l1.1-2h7.5a2 2 0 0 0 1.7-1l3.6-6.5A1 1 0 0 0 20.4 4H5.2L4.3 2H1z"/></svg>',
    message: '<svg viewBox="0 0 24 24"><path d="M4 3h16a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H9l-5 4v-4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zm4 7.5a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3zm4 0a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3zm4 0a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3z"/></svg>',
    promo:   '<svg viewBox="0 0 24 24"><path d="M21.4 11.6 12.4 2.6A2 2 0 0 0 11 2H4a2 2 0 0 0-2 2v7a2 2 0 0 0 .6 1.4l9 9a2 2 0 0 0 2.8 0l7-7a2 2 0 0 0 0-2.8zM7 8.5A1.5 1.5 0 1 1 7 5.5a1.5 1.5 0 0 1 0 3z"/></svg>',
    review:  '<svg viewBox="0 0 24 24"><path d="M12 2l2.9 6.3 6.9.8-5.1 4.7 1.4 6.8L12 17.2 5.9 20.6l1.4-6.8L2.2 9.1l6.9-.8L12 2z"/></svg>',
    lock:    '<svg viewBox="0 0 24 24"><path d="M17 9h-1V7a4 4 0 0 0-8 0v2H7a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-9a2 2 0 0 0-2-2zM9.5 7a2.5 2.5 0 0 1 5 0v2h-5V7z"/></svg>',
    mobile:  '<svg viewBox="0 0 24 24"><path d="M7 2h10a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2zm0 3v12h10V5H7zm5 15a1 1 0 1 0 0-2 1 1 0 0 0 0 2z"/></svg>',
    shield:  '<svg viewBox="0 0 24 24"><path d="M12 2 4 5v6c0 5 3.4 9.4 8 11 4.6-1.6 8-6 8-11V5l-8-3zm-1.5 14.5-3.5-3.5 1.4-1.4 2.1 2.1 5.1-5.1 1.4 1.4-6.5 6.5z"/></svg>',
    plus:    '<svg viewBox="0 0 24 24"><path d="M11 4h2v7h7v2h-7v7h-2v-7H4v-2h7V4z"/></svg>',
    person:  '<svg viewBox="0 0 24 24"><path d="M12 12a5 5 0 1 0 0-10 5 5 0 0 0 0 10zm0 2c-4 0-9 2-9 6v2h18v-2c0-4-5-6-9-6z"/></svg>'
  };

  function toast(msg) {
    let t = $('stToast');
    if (!t) { t = document.createElement('div'); t.id = 'stToast'; t.className = 'st-toast'; document.body.appendChild(t); }
    t.textContent = msg; t.classList.add('show');
    clearTimeout(t._t); t._t = setTimeout(() => t.classList.remove('show'), 2200);
  }
  const fmtDate = ts => new Date(ts).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

  /* =========================================================
     Popup form helper
     ========================================================= */
  function popup(title, sub, bodyHTML, okText, onSubmit) {
    const old = $('stOverlay'); if (old) old.remove();
    const ov = document.createElement('div');
    ov.className = 'st-overlay'; ov.id = 'stOverlay';
    ov.innerHTML = '<form class="st-modal" role="dialog" aria-modal="true" aria-labelledby="stModalT" novalidate>' +
      '<h2 id="stModalT">' + esc(title) + '</h2>' + (sub ? '<p class="sub">' + esc(sub) + '</p>' : '') +
      bodyHTML + '<div class="st-err" id="stErr" role="alert"></div>' +
      '<div class="st-actions"><button type="button" class="st-btn" id="stCancel">' + (okText ? 'Cancel' : 'Close') + '</button>' +
      (okText ? '<button type="submit" class="st-btn solid">' + esc(okText) + '</button>' : '') + '</div></form>';
    document.body.appendChild(ov);
    const close = () => { ov.remove(); document.removeEventListener('keydown', onKey); };
    const onKey = e => { if (e.key === 'Escape') close(); };
    document.addEventListener('keydown', onKey);
    $('stCancel').addEventListener('click', close);
    ov.addEventListener('mousedown', e => { if (e.target === ov) close(); });
    const form = ov.querySelector('form');
    const fail = m => { $('stErr').textContent = m; };
    form.addEventListener('submit', e => { e.preventDefault(); if (onSubmit) onSubmit(form.elements, close, fail); });
    const first = form.querySelector('input,select'); if (first) first.focus();
    return close;
  }

  /* =========================================================
     Account information
     ========================================================= */
  function setText(id, value) {
    const el = $(id);
    el.textContent = value || 'Not set';
    el.classList.toggle('none', !value);
  }
  function renderAccount() {
    setText('fName', profile.name); setText('fEmail', profile.email); setText('fPhone', profile.phone);
    $('avatarPic').innerHTML = profile.avatar ? '<img src="' + esc(profile.avatar) + '" alt="Your photo">' : ICON.person;
    syncHeader();
  }
  /* show the saved name / photo in the top bar of this page */
  function syncHeader() {
    const p = document.querySelector('.profile p');
    if (p && profile.name) p.textContent = profile.name.split(/\s+/)[0];
    if (profile.avatar) {
      const old = document.querySelector('.profile > svg.lucide-circle-user-round');
      if (old) {
        const img = document.createElement('img');
        img.src = profile.avatar; img.alt = ''; img.id = 'hdrAvatar';
        img.style.cssText = 'width:38px;height:38px;border-radius:50%;object-fit:cover';
        old.replaceWith(img);
      } else if ($('hdrAvatar')) $('hdrAvatar').src = profile.avatar;
    }
  }

  $('editProfile').addEventListener('click', () => {
    popup('Edit Profile', 'These details are used on your orders and messages.',
      '<label>Full name<input type="text" name="name" autocomplete="name" value="' + esc(profile.name || '') + '"></label>' +
      '<label>Email address<input type="email" name="email" autocomplete="email" value="' + esc(profile.email || '') + '"></label>' +
      '<label>Phone number<input type="tel" name="phone" autocomplete="tel" value="' + esc(profile.phone || '') + '" placeholder="e.g. 0803 123 4567"></label>',
      'Save changes', (f, close, fail) => {
        const name = f.name.value.trim(), email = f.email.value.trim(), phone = f.phone.value.trim();
        if (!name) return fail('Enter your full name.');
        if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return fail('Enter a valid email address.');
        if (phone && !/^[0-9+\s()-]{7,}$/.test(phone)) return fail('Enter a valid phone number.');
        profile = Object.assign({}, profile, { name: name, email: email, phone: phone });
        api.set(K.profile, profile); renderAccount(); close(); toast('Profile updated');
      });
  });

  /* profile photo: shrink it first so it stays small in storage */
  $('avatarFile').addEventListener('change', e => {
    const file = e.target.files && e.target.files[0]; if (!file) return;
    if (!/^image\//.test(file.type)) return toast('Please choose an image file');
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const size = 256, c = document.createElement('canvas'); c.width = c.height = size;
        const s = Math.min(img.width, img.height);
        c.getContext('2d').drawImage(img, (img.width - s) / 2, (img.height - s) / 2, s, s, 0, 0, size, size);
        profile = Object.assign({}, profile, { avatar: c.toDataURL('image/jpeg', 0.85) });
        api.set(K.profile, profile); renderAccount(); toast('Photo updated');
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  });
  $('avatarBtn').addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); $('avatarFile').click(); } });

  /* =========================================================
     Notification switches (same saved choices as notifications.js)
     ========================================================= */
  const PREFS = [['order', 'Order Updates'], ['message', 'Messages'], ['promo', 'Promotions & Offers'], ['review', 'Reviews & Ratings']];
  function renderPrefs() {
    $('prefGrid').innerHTML = PREFS.map(p =>
      '<div class="st-mini"><span class="st-ic ' + p[0] + '">' + ICON[p[0]] + '</span><span class="t">' + esc(p[1]) + '</span>' +
      '<label class="sw"><input type="checkbox" data-k="' + p[0] + '"' + (prefs[p[0]] !== false ? ' checked' : '') + ' aria-label="' + esc(p[1]) + '"><i></i></label></div>').join('');
  }
  $('prefGrid').addEventListener('change', e => {
    const k = e.target.dataset.k; if (!k) return;
    prefs = api.get(K.prefs, {}); prefs[k] = e.target.checked; api.set(K.prefs, prefs);
  });

  /* =========================================================
     Privacy & security
     ========================================================= */
  function renderSecurity() {
    $('secGrid').innerHTML =
      '<div class="st-mini">' + ICON.lock + '<span class="t">Password<small>' + (security.pwChanged ? 'Last changed: ' + fmtDate(security.pwChanged) : 'Not changed yet') + '</small></span></div>' +
      '<div class="st-mini">' + ICON.mobile + '<span class="t">Two-Factor Authentication<small class="' + (security.twofa ? 'on' : 'off') + '">' + (security.twofa ? 'Enabled' : 'Disabled') + '</small>' +
        '<button type="button" class="st-link" id="tfBtn">' + (security.twofa ? 'Turn off' : 'Turn on') + '</button></span></div>' +
      '<div class="st-mini">' + ICON.shield + '<span class="t">Login Activity<small><button type="button" class="st-link" id="actBtn">View Activity →</button></small></span></div>';
  }
  $('secGrid').addEventListener('click', e => {
    if (e.target.id === 'tfBtn') {
      const next = !security.twofa;
      api.setTwoFactor(next).then(r => {
        if (!r || !r.ok) return toast('Could not change two-factor. Try again.');
        security.twofa = next; api.set(K.security, security); renderSecurity();
        toast('Two-factor ' + (next ? 'turned on' : 'turned off'));
      });
    }
    if (e.target.id === 'actBtn') {
      popup('Login Activity', '', '<p class="st-note">Your recent sign-ins will be listed here once your account is connected to a server.</p>', '', null);
    }
  });

  $('changePw').addEventListener('click', () => {
    popup('Change Password', 'Use at least 8 characters.',
      '<label>Current password<input type="password" name="cur" autocomplete="current-password"></label>' +
      '<label>New password<input type="password" name="pw" autocomplete="new-password"></label>' +
      '<label>Confirm new password<input type="password" name="pw2" autocomplete="new-password"></label>',
      'Update password', (f, close, fail) => {
        if (!f.cur.value) return fail('Enter your current password.');
        if (f.pw.value.length < 8) return fail('Your new password must be at least 8 characters.');
        if (f.pw.value === f.cur.value) return fail('Choose a password you have not used before.');
        if (f.pw.value !== f.pw2.value) return fail('The two new passwords do not match.');
        api.changePassword(f.cur.value, f.pw.value).then(r => {
          if (!r || !r.ok) return fail((r && r.message) || 'Could not change your password.');
          security.pwChanged = Date.now(); api.set(K.security, security);   // the password itself is never stored
          renderSecurity(); close(); toast('Password updated');
        });
      });
  });

  /* =========================================================
     Payment methods
     ========================================================= */
  const BRANDS = { mastercard: 'Mastercard', visa: 'Visa', verve: 'Verve' };
  function brandHTML(b) {
    if (b === 'mastercard') return '<span class="mc"><i></i><i></i></span>';
    if (b === 'visa') return '<span class="vs">VISA</span>';
    return '<span class="vv">Verve</span>';
  }
  function renderPayments() {
    $('payList').innerHTML = cards.map(c =>
      '<div class="st-pay" data-id="' + esc(c.id) + '"><span class="st-brand">' + brandHTML(c.brand) + '</span>' +
      '<span class="t">**** ' + esc(c.last4) + '<small>' + esc(BRANDS[c.brand] || '') + ' · expires ' + esc(c.exp) + '</small></span>' +
      (c.isDefault ? '<span class="st-tag">Default</span>' : '<button type="button" data-a="def">Make default</button>') +
      '<button type="button" class="del" data-a="del" aria-label="Remove card ending ' + esc(c.last4) + '">Remove</button></div>').join('') +
      '<button type="button" class="st-add" id="addCard">' + ICON.plus + 'Add Payment Method</button>' +
      (cards.length ? '' : '<p class="st-empty-note">No payment methods yet. Add one to check out faster.</p>');
  }
  $('payList').addEventListener('click', e => {
    if (e.target.closest('#addCard')) return openCardForm();
    const b = e.target.closest('button[data-a]'); if (!b) return;
    const id = b.closest('.st-pay').dataset.id;
    if (b.dataset.a === 'def') cards.forEach(c => { c.isDefault = c.id === id; });
    if (b.dataset.a === 'del') {
      const was = (cards.find(c => c.id === id) || {}).isDefault;
      cards = cards.filter(c => c.id !== id);
      if (was && cards.length) cards[0].isDefault = true;
      toast('Payment method removed');
    }
    api.set(K.cards, cards); renderPayments();
  });
  function openCardForm() {
    popup('Add Payment Method', 'We only keep the card type, the last 4 digits and the expiry date.',
      '<label>Card type<select name="brand"><option value="mastercard">Mastercard</option><option value="visa">Visa</option><option value="verve">Verve</option></select></label>' +
      '<div class="row"><label>Last 4 digits<input type="text" name="last4" inputmode="numeric" maxlength="4" placeholder="1234" autocomplete="off"></label>' +
      '<label>Expiry (MM/YY)<input type="text" name="exp" maxlength="5" placeholder="08/28" autocomplete="off"></label></div>' +
      '<label class="chk"><input type="checkbox" name="def"' + (cards.length ? '' : ' checked') + '> Make this my default card</label>' +
      '<p class="st-note">Never type your full card number or CVV here. Real payments happen on a secure payment page.</p>',
      'Save card', (f, close, fail) => {
        const last4 = f.last4.value.trim(), exp = f.exp.value.trim();
        if (!/^\d{4}$/.test(last4)) return fail('Enter the last 4 digits of the card.');
        const m = /^(\d{2})\/(\d{2})$/.exec(exp);
        if (!m || +m[1] < 1 || +m[1] > 12) return fail('Enter the expiry as MM/YY, for example 08/28.');
        const end = new Date(2000 + +m[2], +m[1], 1);            // first day after the expiry month
        if (end <= new Date()) return fail('That card has expired.');
        const isDef = f.def.checked || !cards.length;
        if (isDef) cards.forEach(c => { c.isDefault = false; });
        cards.push({ id: 'c' + Date.now().toString(36), brand: f.brand.value, last4: last4, exp: exp, isDefault: isDef });
        api.set(K.cards, cards); renderPayments(); close(); toast('Payment method added');
      });
  }

  /* =========================================================
     Left menu: jump to a section and follow the scroll
     ========================================================= */
  const links = Array.prototype.slice.call(document.querySelectorAll('#stMenu a[data-s]'));
  function setActive(key) { links.forEach(a => a.classList.toggle('on', a.dataset.s === key)); }
  links.forEach(a => a.addEventListener('click', e => {
    e.preventDefault();
    const sec = $('s-' + a.dataset.s);
    if (sec) sec.scrollIntoView({ behavior: 'smooth', block: 'start' });
    setActive(a.dataset.s);
  }));
  if ('IntersectionObserver' in window) {
    const seen = {};
    const io = new IntersectionObserver(entries => {
      entries.forEach(en => { seen[en.target.id] = en.isIntersecting; });
      const first = links.find(a => seen['s-' + a.dataset.s]);
      if (first) setActive(first.dataset.s);
    }, { rootMargin: '-10% 0px -60% 0px' });
    links.forEach(a => { const s = $('s-' + a.dataset.s); if (s) io.observe(s); });
  }

  window.addEventListener('storage', e => {
    if (e.key === K.prefs) { prefs = api.get(K.prefs, {}); renderPrefs(); }
  });

  renderAccount(); renderPrefs(); renderSecurity(); renderPayments();
})();

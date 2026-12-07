/* =========================================================
   address.js  -  Vendlio "My Address"
   Link on address.html AFTER sidebar.js.

   - Starts empty ("No addresses yet") until the user adds one.
   - "Add New Address" opens your form. Saved cards appear in the grid.
   - Click a card (or its radio) to make it the default address.
   - Edit / Delete work on each card.
   - Addresses are kept in localStorage for now. Later replace `api`
     with calls to your database.
   - Other pages can read the default address with getDefaultAddress().
   ========================================================= */
(function () {
  'use strict';

  const KEY = 'vendlio_addresses';
  const $ = id => document.getElementById(id);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  /* ---------- storage (swap for a backend later) ---------- */
  const api = {
    load() {
      try { const s = JSON.parse(localStorage.getItem(KEY)); if (Array.isArray(s)) return s; } catch (e) {}
      return [];
    },
    save(list) {
      try { localStorage.setItem(KEY, JSON.stringify(list)); } catch (e) {}
    }
  };

  let addresses = api.load();
  let editingId = null;

  window.getDefaultAddress = function () {
    const list = api.load();
    return list.find(a => a.isDefault) || list[0] || null;
  };

  /* ---------- icons ---------- */
  const ICON = {
    home:   '<svg viewBox="0 0 24 24"><path d="M12 3 2 12h3v8h5v-5h4v5h5v-8h3L12 3z"/></svg>',
    office: '<svg viewBox="0 0 24 24"><path d="M4 21V3h11v6h5v12h-6v-4h-2v4H4zm3-15v2h2V6H7zm4 0v2h2V6h-2zM7 11v2h2v-2H7zm4 0v2h2v-2h-2zM7 16v2h2v-2H7zm9-3v2h2v-2h-2z"/></svg>',
    shop:   '<svg viewBox="0 0 24 24"><path d="M3 9 5 3h14l2 6v2a3 3 0 0 1-3 1 3 3 0 0 1-3 0 3 3 0 0 1-3 0 3 3 0 0 1-3 0 3 3 0 0 1-3 0 3 3 0 0 1-1-1V9zm2 5a5 5 0 0 0 1 0V21h12v-7a5 5 0 0 0 1 0v9H5v-9z"/></svg>',
    pin:    '<svg viewBox="0 0 24 24"><path d="M12 2a7 7 0 0 0-7 7c0 5 7 13 7 13s7-8 7-13a7 7 0 0 0-7-7zm0 9.5A2.5 2.5 0 1 1 12 6.5a2.5 2.5 0 0 1 0 5z"/></svg>',
    phone:  '<svg viewBox="0 0 24 24"><path d="M6.62 10.79c1.44 2.83 3.76 5.14 6.59 6.59l2.2-2.2c.27-.27.67-.36 1.02-.24 1.12.37 2.33.57 3.57.57.55 0 1 .45 1 1V20c0 .55-.45 1-1 1-9.39 0-17-7.61-17-17 0-.55.45-1 1-1h3.5c.55 0 1 .45 1 1 0 1.25.2 2.45.57 3.57.11.35.03.74-.25 1.02l-2.2 2.2z"/></svg>',
    edit:   '<svg viewBox="0 0 24 24"><path d="M3 17.25V21h3.75L17.8 9.94l-3.75-3.75L3 17.25zM20.7 7.04a1 1 0 0 0 0-1.41l-2.34-2.34a1 1 0 0 0-1.41 0l-1.83 1.83 3.75 3.75 1.83-1.83z"/></svg>',
    trash:  '<svg viewBox="0 0 24 24"><path d="M6 19a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2V7H6v12zM19 4h-3.5l-1-1h-5l-1 1H5v2h14V4z"/></svg>'
  };

  /* ---------- drawing the cards ---------- */
  function cardHTML(a) {
    return '<article class="address-card' + (a.isDefault ? ' selected' : '') + '" data-id="' + esc(a.id) + '" tabindex="0" role="radio" aria-checked="' + !!a.isDefault + '">' +
      '<span class="default-tag">Default</span>' +
      '<div class="addr-actions">' +
        '<button type="button" class="btn-edit" data-a="edit">' + ICON.edit + 'Edit</button>' +
        '<button type="button" class="btn-delete" data-a="delete">' + ICON.trash + 'Delete</button>' +
      '</div>' +
      '<div class="addr-icon">' + (ICON[a.type] || ICON.home) + '</div>' +
      '<div class="addr-info">' +
        '<h3>' + esc(a.name) + '</h3>' +
        '<p class="street">' + esc(a.street) + ',<br>' + esc(a.area) + ', ' + esc(a.city) + ', ' + esc(a.state) + ', Nigeria.</p>' +
        '<div class="addr-meta">' + ICON.pin + '<span>' + esc(a.city) + ', ' + esc(a.state) + '</span></div>' +
        '<div class="addr-meta">' + ICON.phone + '<span>' + esc(a.phone) + '</span></div>' +
      '</div>' +
      '<span class="addr-radio" aria-hidden="true"></span>' +
    '</article>';
  }

  function render() {
    const has = addresses.length > 0;
    $('emptyState').hidden = has;
    $('addressGrid').hidden = !has;
    // default address first
    const sorted = addresses.slice().sort((x, y) => (y.isDefault ? 1 : 0) - (x.isDefault ? 1 : 0));
    $('addressGrid').innerHTML = sorted.map(cardHTML).join('');
  }

  function persist() { api.save(addresses); }

  function makeDefault(id) {
    addresses.forEach(a => { a.isDefault = a.id === id; });
    persist(); render();
  }

  /* ---------- form ---------- */
  function openForm(addr) {
    const f = $('addressForm');
    editingId = addr ? addr.id : null;
    f.reset();
    $('formError').hidden = true;
    $('modalTitle').textContent = addr ? 'Edit Address' : 'Add New Address';
    if (addr) {
      ['name', 'type', 'street', 'area', 'city', 'state', 'phone'].forEach(k => { f.elements[k].value = addr[k] || ''; });
      f.elements.isDefault.checked = !!addr.isDefault;
    } else if (!addresses.length) {
      f.elements.isDefault.checked = true;       // the first address is the default
    }
    $('modal').hidden = false;
    f.elements.name.focus();
  }
  function closeForm() { $('modal').hidden = true; editingId = null; }

  $('addBtn').addEventListener('click', () => openForm());
  $('emptyAddBtn').addEventListener('click', () => openForm());
  $('cancelBtn').addEventListener('click', closeForm);
  $('modal').addEventListener('mousedown', e => { if (e.target === $('modal')) closeForm(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !$('modal').hidden) closeForm(); });

  $('addressForm').addEventListener('submit', e => {
    e.preventDefault();
    const f = e.target.elements;
    const data = {
      name: f.name.value.trim(), type: f.type.value, street: f.street.value.trim(), area: f.area.value.trim(),
      city: f.city.value.trim(), state: f.state.value.trim(), phone: f.phone.value.trim()
    };
    const missing = ['name', 'street', 'area', 'city', 'state', 'phone'].filter(k => !data[k]);
    if (missing.length) {
      $('formError').textContent = 'Please fill in every field.';
      $('formError').hidden = false;
      f[missing[0]].focus();
      return;
    }
    if (!/^[0-9+\s()-]{7,}$/.test(data.phone)) {
      $('formError').textContent = 'Enter a valid phone number.';
      $('formError').hidden = false;
      f.phone.focus();
      return;
    }
    if (editingId) {
      const a = addresses.find(x => x.id === editingId);
      if (a) Object.assign(a, data);
      if (f.isDefault.checked) addresses.forEach(x => { x.isDefault = x.id === editingId; });
    } else {
      const a = Object.assign({ id: 'a' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), isDefault: false }, data);
      addresses.push(a);
      if (f.isDefault.checked || addresses.length === 1) addresses.forEach(x => { x.isDefault = x.id === a.id; });
    }
    if (!addresses.some(x => x.isDefault) && addresses.length) addresses[0].isDefault = true;
    persist(); render(); closeForm();
  });

  /* ---------- clicks on the cards ---------- */
  $('addressGrid').addEventListener('click', e => {
    const card = e.target.closest('.address-card'); if (!card) return;
    const id = card.dataset.id;
    const btn = e.target.closest('[data-a]');
    if (btn && btn.dataset.a === 'edit') { openForm(addresses.find(a => a.id === id)); return; }
    if (btn && btn.dataset.a === 'delete') {
      if (!window.confirm('Delete this address?')) return;
      const wasDefault = (addresses.find(a => a.id === id) || {}).isDefault;
      addresses = addresses.filter(a => a.id !== id);
      if (wasDefault && addresses.length) addresses[0].isDefault = true;
      persist(); render(); return;
    }
    makeDefault(id);
  });
  $('addressGrid').addEventListener('keydown', e => {
    if ((e.key === 'Enter' || e.key === ' ') && e.target.classList.contains('address-card')) {
      e.preventDefault(); makeDefault(e.target.dataset.id);
    }
  });

  /* another tab changed the list */
  window.addEventListener('storage', e => { if (e.key === KEY) { addresses = api.load(); render(); } });

  render();
})();
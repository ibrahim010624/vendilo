/* =========================================================
   notifications.js  -  Vendlio "Notifications"
   Link on notifications.html AFTER sidebar.js.

   - Starts empty ("No notifications yet").
   - When something happens, call addNotification() and it shows up
     in this list in the layout from your design:
         addNotification({
           type: 'order',                 // order | message | promo | review | system
           title: 'Order Update: Your order #VDL1001 is on the way!',
           text:  'Your package is out for delivery and will arrive soon.',
           link:  'order.html'            // optional: where a click goes
         });
   - The number on the sidebar "Notifications" link and the red number
     on the bell update by themselves. To get that on other pages,
     load this file there too:  <script src="notifications.js"></script>
   - The switches in "Notification Preferences" really work: a type that
     is switched off is not added.
   - Everything is kept in localStorage for now. Later replace `api`
     with calls to your database.
   ========================================================= */
(function () {
  'use strict';

  const KEY = 'vendlio_notifications';
  const PREF_KEY = 'vendlio_notification_prefs';
  const PER_PAGE = 7;
  const $ = id => document.getElementById(id);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  /* ---------- storage (swap for a backend later) ---------- */
  const api = {
    load() {
      try { const s = JSON.parse(localStorage.getItem(KEY)); if (Array.isArray(s)) return s; } catch (e) {}
      return [];
    },
    save(list) { try { localStorage.setItem(KEY, JSON.stringify(list)); } catch (e) {} },
    loadPrefs() {
      try { const p = JSON.parse(localStorage.getItem(PREF_KEY)); if (p && typeof p === 'object') return p; } catch (e) {}
      return {};
    },
    savePrefs(p) { try { localStorage.setItem(PREF_KEY, JSON.stringify(p)); } catch (e) {} }
  };

  /* ---------- notification types ---------- */
  const TYPES = {
    order:   { label: 'Order Updates',        tab: 'order',   icon: '<svg viewBox="0 0 24 24"><path d="M7 18a2 2 0 1 0 0 4 2 2 0 0 0 0-4zm10 0a2 2 0 1 0 0 4 2 2 0 0 0 0-4zM1 2v2h2l3.6 7.6-1.4 2.4A2 2 0 0 0 7 17h12v-2H7.4l1.1-2h7.5a2 2 0 0 0 1.7-1l3.6-6.5A1 1 0 0 0 20.4 4H5.2L4.3 2H1z"/></svg>' },
    message: { label: 'Messages',             tab: 'message', icon: '<svg viewBox="0 0 24 24"><path d="M4 3h16a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H9l-5 4v-4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zm4 7.5a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3zm4 0a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3zm4 0a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3z"/></svg>' },
    promo:   { label: 'Promotions & Offers',  tab: 'promo',   icon: '<svg viewBox="0 0 24 24"><path d="M21.4 11.6 12.4 2.6A2 2 0 0 0 11 2H4a2 2 0 0 0-2 2v7a2 2 0 0 0 .6 1.4l9 9a2 2 0 0 0 2.8 0l7-7a2 2 0 0 0 0-2.8zM7 8.5A1.5 1.5 0 1 1 7 5.5a1.5 1.5 0 0 1 0 3zM9 15l6-6 1 1-6 6-1-1zm1-5.500a1 1 0 1 1 0 2 1 1 0 0 1 0-2zm5 5a1 1 0 1 1 0 2 1 1 0 0 1 0-2z"/></svg>' },
    review:  { label: 'Reviews & Ratings',    tab: null,      icon: '<svg viewBox="0 0 24 24"><path d="M12 2l2.9 6.3 6.9.8-5.1 4.7 1.4 6.8L12 17.200 5.900 20.600l1.400-6.800L2.200 9.100l6.900-.8L12 2z"/></svg>' },
    system:  { label: 'System Notifications', tab: 'system',  icon: '<svg viewBox="0 0 24 24"><path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm-1.500 14.500-4-4 1.400-1.400 2.600 2.600 5.600-5.600 1.400 1.400-7 7z"/></svg>' }
  };
  const TYPE_KEYS = Object.keys(TYPES);
  const CHEVRON = '<svg class="nt-go" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg>';

  let items = api.load();
  let prefs = api.loadPrefs();
  let tab = 'all';
  let page = 1;
  let redraw = null;               // set once the page's list exists

  const wants = type => prefs[type] !== false;
  const unreadCount = () => items.filter(n => !n.read).length;

  /* ---------- sidebar number + bell number (every page that loads this file) ---------- */
  function updateBadges() {
    const n = unreadCount();
    const text = n ? (n > 99 ? '99+' : String(n)) : '';
    document.querySelectorAll('.nav a').forEach(a => {
      if (a.textContent.trim().toLowerCase().indexOf('notifications') === 0) {
        const b = a.querySelector('.badge'); if (b) b.textContent = text;
      }
    });
    const bell = document.querySelector('.profile .lucide-bell');
    if (bell) {
      let wrap = bell.parentElement;
      if (!wrap.classList.contains('bell-wrap')) {
        wrap = document.createElement('span');
        wrap.className = 'bell-wrap';
        bell.parentNode.insertBefore(wrap, bell);
        wrap.appendChild(bell);
        wrap.appendChild(document.createElement('span')).className = 'bell-badge';
      }
      wrap.querySelector('.bell-badge').textContent = text;
    }
  }

  /* ---------- adding a notification (works on every page) ---------- */
  window.addNotification = function (n) {
    items = api.load();
    prefs = api.loadPrefs();
    const type = TYPES[n.type] ? n.type : 'system';
    if (!wants(type)) return null;                      // switched off in the preferences
    const item = {
      id: 'n' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
      type: type,
      title: n.title || 'Notification',
      text: n.text || '',
      link: n.link || '',
      read: false,
      ts: Date.now()
    };
    items.unshift(item);
    api.save(items);
    updateBadges();
    if (redraw) redraw();
    return item.id;
  };
  window.clearNotifications = function () { items = []; api.save(items); updateBadges(); if (redraw) redraw(); };

  /* ---------- if the page is missing the tabs / list / preferences, build them ---------- */
  function ensureLayout() {
    const host = document.querySelector('.saved');
    if (!host || $('ntTabs')) return;
    if (!$('markAll')) {
      const slot = host.querySelector('.saved-btn');
      if (slot) slot.innerHTML = '<button id="markAll" type="button">\u2713 Mark All as Read</button>';
    }
    const wrap = document.createElement('div');
    wrap.className = 'nt-layout';
    wrap.innerHTML =
      '<section aria-label="Notifications">' +
        '<div class="nt-tabs" id="ntTabs" role="group" aria-label="Filter notifications"></div>' +
        '<div class="nt-list" id="ntList"></div>' +
        '<div class="nt-foot" id="ntFoot" hidden><div class="nt-showing" id="ntShowing"></div><div class="nt-pager" id="ntPager"></div></div>' +
      '</section>' +
      '<aside class="nt-side">' +
        '<section class="nt-prefs" aria-labelledby="prefT">' +
          '<h2 id="prefT"><svg viewBox="0 0 24 24" fill="currentColor"><path d="M19.4 13a7.6 7.6 0 0 0 0-2l2.1-1.6-2-3.5-2.5 1a7.4 7.4 0 0 0-1.7-1L15 3.3h-4L10.7 6a7.4 7.4 0 0 0-1.7 1l-2.5-1-2 3.5L6.6 11a7.6 7.6 0 0 0 0 2l-2.1 1.6 2 3.5 2.5-1c.5.4 1.1.8 1.7 1l.3 2.7h4l.3-2.7c.6-.2 1.2-.6 1.7-1l2.5 1 2-3.5L19.4 13zM12 15.5a3.5 3.5 0 1 1 0-7 3.5 3.5 0 0 1 0 7z"/></svg>Notification Preferences</h2>' +
          '<p>Choose what notifications you want to receive.</p><div id="ntPrefs"></div>' +
        '</section>' +
        '<section class="nt-promo">' +
          '<svg class="nt-promo-art" viewBox="0 0 120 120" aria-hidden="true"><path d="M18 52l62-30v76L18 68z" fill="#fff"/><path d="M80 22l14 6v64l-14 6z" fill="#cfe0ff"/><rect x="8" y="50" width="16" height="20" rx="5" fill="#3b82f6"/><path d="M28 72l10 32h12l-6-28z" fill="#e8f0ff"/><path d="M100 40q10 14 0 28" fill="none" stroke="#fbbf24" stroke-width="5" stroke-linecap="round"/></svg>' +
          '<div class="nt-promo-body"><h3>Never Miss an Update!</h3><p>Stay connected with Vendlio for the latest deals, offers and more.</p></div>' +
          '<button type="button">Explore More \u2192</button>' +
        '</section>' +
      '</aside>';
    const anchor = host.parentElement;
    anchor.parentElement.insertBefore(wrap, anchor.nextSibling);
  }

  /* runs once the page has loaded, wherever the script tag is */
  function boot() {
    updateBadges();
    ensureLayout();
    if (!$('ntList')) return;      // other pages only need addNotification() and the badges
    startPage();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();

  function startPage() {

  /* ---------- helpers ---------- */
  function timeLabel(ts) {
    const d = new Date(ts), now = new Date();
    const day = x => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
    const diff = Math.round((day(now) - day(d)) / 86400000);
    if (diff <= 0) return d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
    if (diff === 1) return 'Yesterday';
    return d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
  }
  function inTab(n) { return tab === 'all' || n.type === tab; }
  function filtered() { return items.filter(inTab).sort((a, b) => b.ts - a.ts); }

  /* ---------- drawing ---------- */
  function renderTabs() {
    const count = t => t === 'all' ? items.length : items.filter(n => n.type === t).length;
    const tabs = [['all', 'All'], ['order', 'Orders'], ['message', 'Messages'], ['promo', 'Promotions'], ['system', 'System']];
    $('ntTabs').innerHTML = tabs.map(t =>
      '<button type="button" class="nt-tab" data-t="' + t[0] + '" aria-pressed="' + (tab === t[0]) + '">' + t[1] + ' (' + count(t[0]) + ')</button>').join('');
  }

  function itemHTML(n) {
    const T = TYPES[n.type] || TYPES.system;
    return '<div class="nt-item' + (n.read ? '' : ' unread') + '" data-id="' + esc(n.id) + '" role="button" tabindex="0">' +
      '<span class="nt-dot" aria-label="' + (n.read ? '' : 'Unread') + '"></span>' +
      '<span class="nt-ic ' + esc(n.type) + '">' + T.icon + '</span>' +
      '<div class="nt-main"><b>' + esc(n.title) + '</b><span>' + esc(n.text) + '</span></div>' +
      '<span class="nt-time">' + esc(timeLabel(n.ts)) + '</span>' + CHEVRON +
    '</div>';
  }

  function renderList() {
    const list = filtered();
    const pages = Math.max(1, Math.ceil(list.length / PER_PAGE));
    if (page > pages) page = pages;

    if (!list.length) {
      const none = !items.length;
      $('ntList').innerHTML = '<div class="nt-empty"><span class="nt-ic order">' + TYPES.order.icon.replace(/<svg[^>]*>.*<\/svg>/, '<svg viewBox="0 0 24 24"><path d="M12 22a2.5 2.5 0 0 0 2.5-2.5h-5A2.5 2.5 0 0 0 12 22zm7-6V11a7 7 0 0 0-5-6.7V3.5a2 2 0 0 0-4 0v.8A7 7 0 0 0 5 11v5l-2 2v1h18v-1l-2-2z"/></svg>') + '</span>' +
        '<h2>' + (none ? 'No notifications yet' : 'Nothing in this tab') + '</h2>' +
        '<p>' + (none ? 'When something happens, like an order update, a new message or an offer, it will show up here.' : 'Notifications of this kind will show up here.') + '</p></div>';
      $('ntFoot').hidden = true;
      return;
    }

    const start = (page - 1) * PER_PAGE;
    const slice = list.slice(start, start + PER_PAGE);
    $('ntList').innerHTML = slice.map(itemHTML).join('');

    $('ntFoot').hidden = false;
    $('ntShowing').textContent = 'Showing ' + (start + 1) + '–' + (start + slice.length) + ' of ' + list.length + ' notification' + (list.length === 1 ? '' : 's');

    const nums = [];
    for (let p = 1; p <= pages; p++) {
      if (pages <= 7 || p === 1 || p === pages || Math.abs(p - page) <= 1) nums.push(p);
      else if (nums[nums.length - 1] !== '…') nums.push('…');
    }
    const arrow = d => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' + (d < 0 ? 'm15 6-6 6 6 6' : 'm9 6 6 6-6 6') + '"/></svg>';
    $('ntPager').innerHTML =
      '<button type="button" class="nt-pg" data-p="' + (page - 1) + '" aria-label="Previous page"' + (page === 1 ? ' disabled' : '') + '>' + arrow(-1) + '</button>' +
      nums.map(p => p === '…' ? '<span class="nt-gap">…</span>' : '<button type="button" class="nt-pg' + (p === page ? ' on' : '') + '" data-p="' + p + '">' + p + '</button>').join('') +
      '<button type="button" class="nt-pg" data-p="' + (page + 1) + '" aria-label="Next page"' + (page === pages ? ' disabled' : '') + '>' + arrow(1) + '</button>';
  }

  function renderPrefs() {
    $('ntPrefs').innerHTML = TYPE_KEYS.map(k =>
      '<div class="nt-pref"><span class="nt-ic ' + k + '">' + TYPES[k].icon + '</span>' +
      '<span class="nt-pref-name">' + esc(TYPES[k].label) + '</span>' +
      '<label class="sw"><input type="checkbox" data-k="' + k + '"' + (wants(k) ? ' checked' : '') + ' aria-label="' + esc(TYPES[k].label) + '"><i></i></label></div>').join('');
  }

  function render() {
    renderTabs();
    renderList();
    if ($('markAll')) $('markAll').disabled = unreadCount() === 0;
    updateBadges();
  }

  /* ---------- clicks ---------- */
  $('ntTabs').addEventListener('click', e => {
    const b = e.target.closest('.nt-tab'); if (!b) return;
    tab = b.dataset.t; page = 1; render();
  });

  $('ntPager').addEventListener('click', e => {
    const b = e.target.closest('.nt-pg'); if (!b || b.disabled) return;
    page = Number(b.dataset.p); render();
  });

  function open(id) {
    const n = items.find(x => x.id === id); if (!n) return;
    if (!n.read) { n.read = true; api.save(items); }
    render();
    if (n.link) window.location.href = n.link;
  }
  $('ntList').addEventListener('click', e => {
    const row = e.target.closest('.nt-item'); if (row) open(row.dataset.id);
  });
  $('ntList').addEventListener('keydown', e => {
    if ((e.key === 'Enter' || e.key === ' ') && e.target.classList.contains('nt-item')) { e.preventDefault(); open(e.target.dataset.id); }
  });

  if ($('markAll')) $('markAll').addEventListener('click', () => {
    items.forEach(n => { n.read = true; });
    api.save(items); render();
  });

  $('ntPrefs').addEventListener('change', e => {
    const k = e.target.dataset.k; if (!k) return;
    prefs[k] = e.target.checked;
    api.savePrefs(prefs);
  });

  /* another tab changed something */
  window.addEventListener('storage', e => {
    if (e.key === KEY) { items = api.load(); render(); }
    if (e.key === PREF_KEY) { prefs = api.loadPrefs(); renderPrefs(); }
  });

  redraw = render;
  renderPrefs();
  render();
  }
})();


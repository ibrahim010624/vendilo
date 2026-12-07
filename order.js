/* =========================================================
   order.js  -  Vendlio "My Orders"

   Works on two kinds of pages:
   - My Orders page: draws the tabs, the order cards and the empty message
   - any other page (checkout, product): just gives you placeOrder()

   Two functions you can call from anywhere:
     placeOrder({ product, price, qty, image })      -> a customer places an order
     updateOrderStatus(id, 'shipped' | 'delivered' | 'cancelled' | 'processing')

   Everything is wrapped in (function () { ... })() so its names can never
   clash with the names in your other JS files (like sidebar.js).
   ========================================================= */
(function () {
  'use strict';

  /* ---------- 1. Settings ---------- */

  const KEY = 'vendlio_orders';          // where orders are kept in the browser

  // Where the buttons should take the customer. Leave null until those pages exist.
  // Example: details: 'order-details.html'  ->  opens order-details.html?id=VDL1001
  const GO = { details: null, track: null, cancellation: null };

  // The steps shown for each status: [label, state, icon]
  // states: done | current | good | bad | pending
  const FLOWS = {
    processing: [['Order Placed', 'done'], ['Processing', 'current', 'box'],  ['Shipped', 'pending'],              ['Delivered', 'pending', 'check']],
    shipped:    [['Order Placed', 'done'], ['Processing', 'done'],            ['Shipped', 'current', 'truck'],    ['Delivered', 'pending', 'check']],
    delivered:  [['Order Placed', 'done'], ['Processing', 'done'],            ['Delivered', 'current', 'box'],    ['Completed', 'good']],
    cancelled:  [['Order Placed', 'done'], ['Cancelled', 'bad'],              ['Refund Processed', 'pending', 'minus'], ['Refunded', 'pending', 'minus']],
  };

  // Which filter tab each status belongs to
  const GROUP = { processing: 'processing', shipped: 'processing', delivered: 'delivered', cancelled: 'cancelled' };

  // Your four tab buttons, in the order they appear in the HTML
  const TAB_KEYS = ['all', 'processing', 'delivered', 'cancelled'];


  /* ---------- 2. Icons (drawn here, so no extra HTML is needed) ---------- */

  const PATHS = {
    check:  '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
    x:      '<path d="M6 6l12 12M18 6L6 18"/>',
    minus:  '<path d="M7 12h10"/>',
    truck:  '<path d="M2 6h11v10H2zM13 9h4l4 4v3h-8z"/><circle cx="7" cy="18" r="2"/><circle cx="17" cy="18" r="2"/>',
    box:    '<path d="M21 8l-9-5-9 5v8l9 5 9-5z"/><path d="M3 8l9 5 9-5M12 13v8"/>',
    alert:  '<circle cx="12" cy="12" r="9"/><path d="M12 7.5v5.5M12 16.5v.01"/>',
    done:   '<circle cx="12" cy="12" r="9"/><path d="M8 12.5l3 3 5-6"/>',
    again:  '<path d="M20 12a8 8 0 1 1-2.5-5.8"/><path d="M20 4v5h-5"/>',
    arrow:  '<path d="M5 12h14M13 6l6 6-6 6"/>',
    clip:   '<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4V3h6v1M9 11h6M9 15h6"/>',
  };
  const icon = name =>
    `<svg class="o-ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${PATHS[name]}</svg>`;

  const TRUCK_SOLID = '<svg class="o-ic o-ic-lg" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M2 5h12v11H2zM14 8h4l4 4v4h-8z"/><circle cx="7" cy="18" r="2.2"/><circle cx="17" cy="18" r="2.2"/></svg>';
  const STAR = '<svg class="o-ic o-ic-star" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2.5l3 6.2 6.8 1-4.9 4.8 1.2 6.8L12 18l-6.1 3.3 1.2-6.8L2.2 9.7l6.8-1z"/></svg>';


  /* ---------- 3. Storage ---------- */

  const load = () => {
    try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch (e) { return []; }
  };
  const save = () => {
    try { localStorage.setItem(KEY, JSON.stringify(orders)); } catch (e) {}
  };

  let orders = load();      // starts empty, so nothing shows until someone places an order
  let filter = 'all';


  /* ---------- 4. Helpers ---------- */

  const esc = s => String(s).replace(/[&<>"']/g, c => (
    { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
  ));
  const naira    = n => '₦' + Number(n).toLocaleString('en-NG');
  const fmtDate  = d => d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  const fmtTime  = d => d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });

  function nextId() {
    const nums = orders
      .map(o => parseInt(String(o.id).replace(/\D/g, ''), 10))
      .filter(n => !isNaN(n));
    return 'VDL' + (nums.length ? Math.max(...nums) + 1 : 1001);
  }


  /* ---------- 5. The two functions you call ---------- */

  // A customer places an order. It starts as "processing" and goes to the top of the list.
  // price is for ONE item; the card shows price x qty.
  function placeOrder({ product, price, qty = 1, image = '' }) {
    orders = load();                       // pick up orders made on other pages
    const now = new Date();
    const order = {
      id: nextId(),
      placed: fmtDate(now) + ' • ' + fmtTime(now),
      product, price, qty, image,
      total: price * qty,
      status: 'processing',
      note: "We're preparing your order",
      sub: 'You will be notified when it ships',
    };
    orders.unshift(order);
    save();
    render();
    return order;
  }

  // Move an order to a new status. This is what a seller or admin would trigger.
  // Optional extras: { tracking: 'TRK123', sub: 'Arriving Nov 5 - 7', date: 'Oct 31, 2026' }
  function updateOrderStatus(id, status, extra = {}) {
    orders = load();
    const o = orders.find(x => x.id === id);
    if (!o || !FLOWS[status]) return null;

    const today = fmtDate(new Date());
    o.status = status;

    if (status === 'shipped') {
      o.tracking = extra.tracking || o.tracking || 'TRK' + Math.floor(100000000 + Math.random() * 900000000);
      o.note = 'Your order is on the way!';
      o.sub  = extra.sub || 'Arriving in 2 – 3 days';
    } else if (status === 'delivered') {
      o.note = 'Delivered on ' + (extra.date || today);
      o.sub  = '';
      o.rating = o.rating || 0;
    } else if (status === 'cancelled') {
      o.note = 'This order was cancelled';
      o.sub  = 'on ' + (extra.date || today);
    } else {
      o.note = "We're preparing your order";
      o.sub  = 'You will be notified when it ships';
    }

    save();
    render();
    return o;
  }

  window.placeOrder = placeOrder;
  window.updateOrderStatus = updateOrderStatus;


  /* ---------- 6. Pieces of an order card ---------- */

  // The row of steps
  function stepperHTML(o) {
    return '<div class="o-steps">' + FLOWS[o.status].map(([label, state, ic], i) => {
      const line  = i === 0 ? '' : state === 'bad' ? 'bad' : state === 'pending' ? 'off' : 'on';
      const inner = state === 'bad'     ? icon('x')
                  : state === 'current' ? icon(ic || 'check')
                  : state === 'pending' ? (ic ? icon(ic) : '')
                  : icon('check');
      return `<div class="o-step ${state}" data-line="${line}">
                <span class="o-dot">${inner}</span>
                <span class="o-label">${esc(label).replace(' ', '<br>')}</span>
              </div>`;
    }).join('') + '</div>';
  }

  // The coloured message under the steps
  function noteHTML(o) {
    const kind = { processing: 'info', shipped: 'info', delivered: 'good', cancelled: 'bad' }[o.status];
    const ic   = { processing: 'box',  shipped: 'truck', delivered: 'done', cancelled: 'alert' }[o.status];
    return `<div class="o-note ${kind}">
              ${icon(ic)}
              <div><b>${esc(o.note)}</b>${o.sub ? `<small>${esc(o.sub)}</small>` : ''}</div>
            </div>`;
  }

  // The buttons on the right (different for each status)
  function actionsHTML(o) {
    const id = esc(o.id);

    if (o.status === 'processing') {
      return `<button class="o-btn" type="button" data-action="cancel" data-id="${id}">Cancel Order</button>
              <button class="o-btn solid" type="button" data-action="details" data-id="${id}">View Order Details</button>`;
    }

    if (o.status === 'shipped') {
      return `<div class="o-track">${TRUCK_SOLID}<div>Tracking Number<b>${esc(o.tracking || '')}</b></div></div>
              <button class="o-btn" type="button" data-action="track" data-id="${id}">Track Order ${icon('arrow')}</button>
              <button class="o-btn solid" type="button" data-action="details" data-id="${id}">View Order Details</button>`;
    }

    if (o.status === 'delivered') {
      const stars = [1, 2, 3, 4, 5].map(n =>
        `<button class="o-star${n <= (o.rating || 0) ? ' on' : ''}" type="button" data-id="${id}" data-n="${n}"
                 aria-label="Rate ${n} star${n > 1 ? 's' : ''}">${STAR}</button>`
      ).join('');
      return `<div class="o-rate">Rate this order<div class="o-stars">${stars}</div></div>
              <button class="o-btn" type="button" data-action="again" data-id="${id}">${icon('again')}Buy Again</button>
              <button class="o-btn solid" type="button" data-action="details" data-id="${id}">View Details</button>`;
    }

    return `<button class="o-btn soft" type="button" data-action="cancellation" data-id="${id}">View Cancellation Details ${icon('arrow')}</button>`;
  }

  // One whole order card
  function orderHTML(o) {
    const thumb = o.image
      ? `<img src="${esc(o.image)}" alt="${esc(o.product)}">`
      : icon('box');
    return `
      <article class="order">
        <div class="o-col">
          <div class="o-id">Order #${esc(o.id)}</div>
          <div class="o-placed">Placed on: ${esc(o.placed)}</div>
          <div class="o-product">
            <div class="o-thumb">${thumb}</div>
            <div>
              <div class="o-name">${esc(o.product)}</div>
              <div class="o-qty">Qty: ${o.qty}</div>
              <div class="o-price">${naira(o.total)}</div>
            </div>
          </div>
        </div>

        <div class="o-col">
          <div class="o-title">Order Status</div>
          ${stepperHTML(o)}
          ${noteHTML(o)}
        </div>

        <div class="o-col o-actions">${actionsHTML(o)}</div>
      </article>`;
  }


  /* ---------- 7. Drawing the page ---------- */

  let tabBtns = [];
  let listEl = null;
  let emptyEl = null;

  function render() {
    if (!listEl) return;                   // not on the My Orders page

    const shown = orders.filter(o => filter === 'all' || GROUP[o.status] === filter);
    listEl.innerHTML = shown.map(orderHTML).join('');

    // tab labels with counts, and which tab is selected
    tabBtns.forEach(b => {
      const key = b.dataset.f;
      const n = key === 'all' ? orders.length : orders.filter(o => GROUP[o.status] === key).length;
      b.textContent = b.dataset.label + ' (' + n + ')';
      b.setAttribute('aria-pressed', String(filter === key));
    });

    // the "No orders yet" message
    if (emptyEl) {
      const none = shown.length === 0;
      const noOrdersAtAll = orders.length === 0;
      emptyEl.hidden = !none;
      if (none) {
        const t = document.getElementById('emptyTitle');
        const p = document.getElementById('emptyText');
        const b = document.getElementById('emptyBtn');
        if (t) t.textContent = noOrdersAtAll ? 'No orders yet' : 'No orders in this category';
        if (p) p.textContent = noOrdersAtAll ? 'When you place an order, you can track it here.' : 'Try another filter above.';
        if (b) b.hidden = !noOrdersAtAll;
      }
    }
  }


  /* ---------- 8. Start (only on the My Orders page) ---------- */

  function init() {
    const bar = document.querySelector('.saved-btn');
    const head = document.querySelector('.savedH');
    if (!bar || !head) return;             // other pages: only placeOrder() is available

    // use your existing four tab buttons
    tabBtns = Array.from(bar.querySelectorAll('button'));
    tabBtns.forEach((b, i) => {
      b.type = 'button';
      b.dataset.f = TAB_KEYS[i] || 'all';
      b.dataset.label = b.textContent.trim();
    });

    // the place where the order cards go (created here, right under your header)
    listEl = document.createElement('section');
    listEl.className = 'orders';
    listEl.id = 'orders';
    listEl.setAttribute('aria-live', 'polite');
    head.insertAdjacentElement('afterend', listEl);

    // your "No orders yet" block, with its icon drawn
    emptyEl = document.getElementById('empty');
    if (emptyEl) {
      const ic = emptyEl.querySelector('.empty-ic');
      if (ic) ic.innerHTML = icon('clip');
    }

    // clicking a tab
    bar.addEventListener('click', e => {
      const b = e.target.closest('button');
      if (!b || !b.dataset.f) return;
      filter = b.dataset.f;
      render();
    });

    // clicking things inside an order card
    listEl.addEventListener('click', e => {
      // star rating
      const star = e.target.closest('.o-star');
      if (star) {
        const o = orders.find(x => x.id === star.dataset.id);
        if (o) { o.rating = Number(star.dataset.n); save(); render(); }
        return;
      }

      const btn = e.target.closest('[data-action]');
      if (!btn) return;
      const id = btn.dataset.id;
      const action = btn.dataset.action;

      if (action === 'cancel') {           // asks twice so it is not cancelled by accident
        if (btn.dataset.sure !== '1') {
          btn.dataset.sure = '1';
          btn.textContent = 'Click again to confirm';
          setTimeout(() => {
            if (btn.isConnected) { btn.dataset.sure = ''; btn.textContent = 'Cancel Order'; }
          }, 3000);
          return;
        }
        updateOrderStatus(id, 'cancelled');
        return;
      }

      if (action === 'again') {            // order the same product again
        const o = orders.find(x => x.id === id);
        if (o) { filter = 'all'; placeOrder({ product: o.product, price: o.price, qty: o.qty, image: o.image }); }
        return;
      }

      const target = GO[action];           // details | track | cancellation
      if (target) location.href = target + '?id=' + encodeURIComponent(id);
    });

    // if an order is placed in another tab or page, show it here too
    window.addEventListener('storage', e => {
      if (e.key === KEY) { orders = load(); render(); }
    });

    render();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
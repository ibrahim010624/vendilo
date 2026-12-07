/* =========================================================
   reviews.js  -  Vendlio "My Reviews"
   Link on reviews.html AFTER sidebar.js:
       <script src="sidebar.js"></script>
       <script src="reviews.js"></script>

   - Starts empty. Nothing shows until someone rates a business.
   - When a review is saved it appears in the list, and the numbers
     at the top (rating, reviews given, positive %, helpful votes) update.
   - Rate a business from ANY page that loads this file:
         rateBusiness({ name: 'TechWorld NG', mark: 'TW', color: '#2f6bff', purchased: true });
   - Or save one directly (no form):
         addReview({ name: 'TechWorld NG', rating: 5, text: 'Great service!' });
   - Reviews other people wrote about YOUR business:
         addReview({ type: 'received', name: 'Ada O.', rating: 4, text: '...' });
   - Reviews live in localStorage for now. Later replace `api` with
     calls to your database (Firebase / Supabase / your own server).
   ========================================================= */
(function () {
  'use strict';

  const KEY = 'vendlio_reviews';
  const $ = id => document.getElementById(id);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const uid = () => Math.random().toString(36).slice(2, 9);

  /* ---------- storage (swap these for a backend later) ---------- */
  const api = {
    load() {
      try { const s = JSON.parse(localStorage.getItem(KEY)); if (Array.isArray(s)) return s; } catch (e) {}
      return [];
    },
    save(list) {
      try { localStorage.setItem(KEY, JSON.stringify(list)); } catch (e) {}
    }
  };

  let reviews = api.load();
  let tab = 'all';
  const all = () => reviews;
  const persist = () => api.save(reviews);

  /* ---------- icons ---------- */
  const STAR = '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M11.525 2.295a.53.53 0 0 1 .95 0l2.31 4.679a2.123 2.123 0 0 0 1.595 1.16l5.166.756a.53.53 0 0 1 .294.904l-3.736 3.638a2.123 2.123 0 0 0-.611 1.878l.882 5.14a.53.53 0 0 1-.771.56l-4.618-2.428a2.122 2.122 0 0 0-1.973 0L6.396 21.01a.53.53 0 0 1-.77-.56l.881-5.139a2.122 2.122 0 0 0-.611-1.879L2.16 9.795a.53.53 0 0 1 .294-.906l5.165-.755a2.122 2.122 0 0 0 1.597-1.16z"/></svg>';
  const ICON = {
    bag:    '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M6 8V7a6 6 0 0 1 12 0v1h2l1 14H3L4 8h2zm2 0h8V7a4 4 0 0 0-8 0v1zm4 5a1.5 1.5 0 0 0-1.5 1.5L12 17l1.5-2.5A1.5 1.5 0 0 0 12 13z"/></svg>',
    up:     '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M2 10h4v11H2V10zm6 11V10l4-8a2 2 0 0 1 2 2v4h6a2 2 0 0 1 2 2.3l-1.4 8A2 2 0 0 1 18.6 21H8z"/></svg>',
    reply:  '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M10 9V5l-8 7 8 7v-4.1c5 0 8.5 1.6 11 5.1-1-5-4-10-11-11z"/></svg>',
    check:  '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm-1.5 14.5-4-4 1.4-1.4 2.6 2.6 5.6-5.6 1.4 1.4-7 7z"/></svg>',
    cart:   '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M7 18a2 2 0 1 0 0 4 2 2 0 0 0 0-4zm10 0a2 2 0 1 0 0 4 2 2 0 0 0 0-4zM1 2v2h2l3.6 7.6-1.4 2.4A2 2 0 0 0 7 17h12v-2H7.4l1.1-2h7.5a2 2 0 0 0 1.7-1l3.6-6.5A1 1 0 0 0 20.4 4H5.2L4.3 2H1z"/></svg>',
    person: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 12a5 5 0 1 0 0-10 5 5 0 0 0 0 10zm0 2c-4 0-9 2-9 6v2h18v-2c0-4-5-6-9-6z"/></svg>',
    dots:   '<svg viewBox="0 0 24 24" fill="currentColor"><circle cx="12" cy="5" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="12" cy="19" r="2"/></svg>'
  };

  /* ---------- helpers ---------- */
  function stars(rating) {
    let out = '<span class="rv-stars" role="img" aria-label="' + rating + ' out of 5 stars">';
    for (let i = 1; i <= 5; i++) {
      const pct = Math.max(0, Math.min(1, rating - (i - 1))) * 100;
      out += '<span class="rv-star">' + STAR + '<span class="fill" style="width:' + pct + '%">' + STAR + '</span></span>';
    }
    return out + '</span>';
  }
  function fmtDate(ts) {
    return new Date(ts).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }).replace(/^(\d+) (\w+) /, '$2 $1, ');
  }
  function initials(name) {
    const w = String(name).trim().split(/\s+/);
    return ((w[0] || '?')[0] + (w[1] ? w[1][0] : '')).toUpperCase();
  }
  function toast(msg) {
    let t = $('rvToast');
    if (!t) { t = document.createElement('div'); t.id = 'rvToast'; t.className = 'rv-toast'; document.body.appendChild(t); }
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(t._t);
    t._t = setTimeout(() => t.classList.remove('show'), 2200);
  }

  /* =========================================================
     Saving a review (works on every page that loads this file)
     ========================================================= */
  window.addReview = function (r) {
    reviews = api.load();
    const rating = Math.max(1, Math.min(5, Number(r.rating) || 5));
    const item = {
      id: 'r' + uid(),
      type: r.type === 'received' ? 'received' : 'mine',
      name: r.name || 'Business',
      mark: r.mark || '',
      color: r.color || '#2f6bff',
      logo: r.logo || '',
      verified: r.verified !== false,
      rating: rating,
      text: r.text || '',
      purchased: !!r.purchased,
      helpful: 0,
      voted: false,
      reply: '',
      ts: Date.now()
    };
    reviews.unshift(item);
    persist();
    if ($('rvList')) render();
    return item.id;
  };

  /* =========================================================
     The "rate this business" form
     ========================================================= */
  window.rateBusiness = function (biz, existing) {
    biz = biz || {};
    const old = $('rvOverlay'); if (old) old.remove();
    let chosen = existing ? existing.rating : 0;
    const HINT = ['', 'Poor', 'Fair', 'Good', 'Very good', 'Excellent'];

    const ov = document.createElement('div');
    ov.className = 'rv-overlay';
    ov.id = 'rvOverlay';
    ov.innerHTML =
      '<form class="rv-modal" role="dialog" aria-modal="true" aria-labelledby="rvFormT">' +
        '<h2 id="rvFormT">' + (existing ? 'Edit your review' : 'Rate ' + esc(biz.name || 'this business')) + '</h2>' +
        '<p class="sub">' + (existing ? esc(existing.name) : 'Tell others what it was like.') + '</p>' +
        '<div class="rv-pick" id="rvPick">' + [1, 2, 3, 4, 5].map(n => '<button type="button" data-n="' + n + '" aria-label="' + n + ' star' + (n > 1 ? 's' : '') + '">' + STAR + '</button>').join('') + '</div>' +
        '<div class="rv-pickhint" id="rvHint"></div>' +
        '<textarea id="rvText" placeholder="Write your review (optional)" maxlength="500"></textarea>' +
        (existing ? '' : '<label class="rv-check"><input type="checkbox" id="rvBought"' + (biz.purchased ? ' checked' : '') + '> I bought from this business</label>') +
        '<div class="rv-err" id="rvErr"></div>' +
        '<div class="rv-btns"><button type="button" id="rvCancel">Cancel</button><button type="submit" class="solid">' + (existing ? 'Save changes' : 'Submit review') + '</button></div>' +
      '</form>';
    document.body.appendChild(ov);

    const paint = n => {
      ov.querySelectorAll('#rvPick button').forEach(b => b.classList.toggle('on', Number(b.dataset.n) <= n));
      $('rvHint').textContent = HINT[n] || '';
    };
    paint(chosen);
    if (existing) $('rvText').value = existing.text;

    const pick = $('rvPick');
    pick.addEventListener('mouseover', e => { const b = e.target.closest('button'); if (b) paint(Number(b.dataset.n)); });
    pick.addEventListener('mouseleave', () => paint(chosen));
    pick.addEventListener('click', e => { const b = e.target.closest('button'); if (b) { chosen = Number(b.dataset.n); paint(chosen); $('rvErr').textContent = ''; } });

    const close = () => ov.remove();
    $('rvCancel').addEventListener('click', close);
    ov.addEventListener('mousedown', e => { if (e.target === ov) close(); });
    document.addEventListener('keydown', function esc_(e) {
      if (!$('rvOverlay')) return document.removeEventListener('keydown', esc_);
      if (e.key === 'Escape') { close(); document.removeEventListener('keydown', esc_); }
    });

    ov.querySelector('form').addEventListener('submit', e => {
      e.preventDefault();
      if (!chosen) { $('rvErr').textContent = 'Pick a star rating first.'; return; }
      const text = $('rvText').value.trim();
      if (existing) {
        reviews = api.load();
        const r = reviews.find(x => x.id === existing.id);
        if (r) { r.rating = chosen; r.text = text; persist(); }
        render();
        toast('Review updated');
      } else {
        addReview({ name: biz.name, mark: biz.mark, color: biz.color, logo: biz.logo, verified: biz.verified, rating: chosen, text: text, purchased: $('rvBought').checked });
        toast('Thanks! Your review was posted');
      }
      close();
    });
    setTimeout(() => { const b = pick.querySelector('button'); if (b) b.focus(); }, 30);
  };

  /* Pages that only need rateBusiness()/addReview() stop here. */
  const host = document.querySelector('.saved');
  if (!host) return;

  /* =========================================================
     Build the stats row, tabs and list under your page title
     ========================================================= */
  const anchor = host.parentElement;
  const wrap = document.createElement('div');
  wrap.innerHTML =
    '<div class="rv-stats" id="rvStats"></div>' +
    '<div class="rv-tabs" id="rvTabs" role="group" aria-label="Filter reviews"></div>' +
    '<div class="rv-list" id="rvList"></div>';
  while (wrap.firstChild) anchor.appendChild(wrap.firstChild);

  function renderStats() {
    const a = all();
    const mine = a.filter(r => r.type === 'mine');
    const yr = new Date().getFullYear();
    const given = mine.filter(r => new Date(r.ts).getFullYear() === yr).length;
    const avg = a.length ? a.reduce((s, r) => s + r.rating, 0) / a.length : 0;
    const pos = a.length ? Math.round(a.filter(r => r.rating >= 4).length / a.length * 100) : 0;
    const votes = mine.reduce((s, r) => s + (r.helpful || 0), 0);
    $('rvStats').innerHTML =
      '<div class="rv-stat"><div style="min-width:0">' +
        '<div style="display:flex;align-items:center;gap:16px"><div class="rv-ic blue">' + STAR + '</div><div><div class="rv-num">' + (a.length ? avg.toFixed(1) : '0.0') + '</div><div class="rv-lbl">Overall Rating</div></div></div>' +
        '<div style="margin-top:8px">' + stars(avg) + ' <span class="rv-lbl" style="margin-left:6px">(' + a.length + ' review' + (a.length === 1 ? '' : 's') + ')</span></div>' +
      '</div></div>' +
      '<div class="rv-stat"><div class="rv-ic blue">' + ICON.bag + '</div><div><div class="rv-num">' + given + '</div><div class="rv-lbl">Reviews Given<br>(this year)</div></div></div>' +
      '<div class="rv-stat"><div class="rv-ic green">' + ICON.up + '</div><div><div class="rv-num">' + pos + '%</div><div class="rv-lbl">Positive Reviews</div></div></div>' +
      '<div class="rv-stat"><div class="rv-ic purple">' + STAR + '</div><div><div class="rv-num">' + votes + '</div><div class="rv-lbl">Helpful Votes</div></div></div>';
  }

  function renderTabs() {
    const a = all();
    const n = { all: a.length, mine: a.filter(r => r.type === 'mine').length, received: a.filter(r => r.type === 'received').length };
    $('rvTabs').innerHTML = [['all', 'All Reviews'], ['mine', 'My Reviews'], ['received', 'Received Reviews']]
      .map(t => '<button type="button" class="rv-tab" data-t="' + t[0] + '" aria-pressed="' + (tab === t[0]) + '">' + t[1] + ' (' + n[t[0]] + ')</button>').join('');
  }

  function itemHTML(r) {
    const mine = r.type === 'mine';
    const av = r.logo ? '<img src="' + esc(r.logo) + '" alt="">' : esc(r.mark || initials(r.name));
    const tag = mine && !r.purchased ? '<span class="rv-tag mine">' + ICON.check + 'Your review</span>'
      : mine ? '<span class="rv-tag buy">' + ICON.cart + 'Purchased Item</span>'
      : '<span class="rv-tag recv">' + ICON.person + 'Received</span>';
    return '<article class="rv-item" data-id="' + esc(r.id) + '">' +
      '<div class="rv-av" style="background:' + esc(r.color || '#2f6bff') + '">' + av + (r.verified ? '<span class="v">' + ICON.check + '</span>' : '') + '</div>' +
      '<div class="rv-body">' +
        '<div class="rv-top"><span class="rv-name">' + esc(r.name) + '</span>' + stars(r.rating) + '<span class="rv-score">' + Number(r.rating).toFixed(1) + '</span></div>' +
        '<div class="rv-date">Reviewed on ' + fmtDate(r.ts) + '</div>' +
        (r.text ? '<p class="rv-text">' + esc(r.text) + '</p>' : '') +
        '<div class="rv-acts">' +
          '<button type="button" class="rv-act' + (r.voted ? ' on' : '') + '" data-a="helpful">' + ICON.up + 'Helpful (' + (r.helpful || 0) + ')</button>' +
          '<button type="button" class="rv-act" data-a="reply">' + ICON.reply + 'Reply</button>' +
        '</div>' +
        (r.reply ? '<div class="rv-reply"><b>Your reply</b>' + esc(r.reply) + '</div>' : '') +
        '<div class="rv-replybox" hidden><input type="text" maxlength="300" placeholder="Write a reply..." aria-label="Reply"><button type="button" class="rv-act" data-a="postreply"><b>Post</b></button></div>' +
      '</div>' +
      '<div class="rv-side">' + tag +
        '<div class="rv-menu"><button type="button" class="rv-dots" data-a="menu" aria-label="More options">' + ICON.dots + '</button>' +
          '<div class="rv-pop" hidden>' + (mine ? '<button type="button" data-a="edit">Edit review</button>' : '') + '<button type="button" class="danger" data-a="delete">Delete</button></div>' +
        '</div>' +
      '</div>' +
    '</article>';
  }

  function renderList() {
    const a = all().filter(r => tab === 'all' || r.type === tab).sort((x, y) => y.ts - x.ts);
    if (!a.length) {
      const msg = all().length
        ? 'Nothing in this tab yet.'
        : 'When you rate a business, your review will show up here.';
      $('rvList').innerHTML = '<div class="rv-empty"><div class="rv-ic blue">' + STAR + '</div><h2>No reviews yet</h2><p>' + msg + '</p></div>';
      return;
    }
    $('rvList').innerHTML = a.map(itemHTML).join('');
  }

  function render() { renderStats(); renderTabs(); renderList(); }

  /* ---------- clicks ---------- */
  $('rvTabs').addEventListener('click', e => {
    const b = e.target.closest('.rv-tab'); if (!b) return;
    tab = b.dataset.t; renderTabs(); renderList();
  });

  $('rvList').addEventListener('click', e => {
    const btn = e.target.closest('[data-a]'); if (!btn) return;
    const row = btn.closest('.rv-item');
    const r = all().find(x => x.id === row.dataset.id); if (!r) return;
    const a = btn.dataset.a;

    if (a === 'menu') {
      const pop = row.querySelector('.rv-pop'); const was = pop.hidden;
      document.querySelectorAll('.rv-pop').forEach(p => p.hidden = true);
      pop.hidden = !was; return;
    }
    if (a === 'helpful') {
      r.voted = !r.voted; r.helpful = Math.max(0, (r.helpful || 0) + (r.voted ? 1 : -1));
      persist(); render(); return;
    }
    if (a === 'reply') {
      const box = row.querySelector('.rv-replybox'); box.hidden = !box.hidden;
      if (!box.hidden) box.querySelector('input').focus(); return;
    }
    if (a === 'postreply') {
      const v = row.querySelector('.rv-replybox input').value.trim(); if (!v) return;
      r.reply = v; persist(); render(); return;
    }
    if (a === 'edit') { rateBusiness({}, r); return; }
    if (a === 'delete') {
      reviews = reviews.filter(x => x.id !== r.id); persist();
      render(); toast('Review deleted');
    }
  });

  $('rvList').addEventListener('keydown', e => {
    if (e.key === 'Enter' && e.target.matches('.rv-replybox input')) {
      e.preventDefault(); e.target.closest('.rv-replybox').querySelector('[data-a="postreply"]').click();
    }
  });
  document.addEventListener('click', e => {
    if (!e.target.closest('.rv-menu')) document.querySelectorAll('.rv-pop').forEach(p => p.hidden = true);
  });

  /* other tabs/pages that save a review update this page too */
  window.addEventListener('storage', e => { if (e.key === KEY) { reviews = api.load(); render(); } });

  render();
})();
/* =========================================================
   messages.js  -  Vendlio "Messages"

   This file runs the whole chat screen:
   - the list of conversations (All Chats / Unread / Starred)
   - opening a conversation and sending messages
   - unread counts (also shown on the sidebar "Messages" link)
   - the "New Message" button, the star / mark unread / delete menu

   WHERE THE DATA COMES FROM
   Right now there is no backend, so conversations are kept in the browser
   (localStorage). The screen starts empty; a conversation appears when
   someone starts one (New Message, or startChat() from a business's Message button).
   When you add a backend (Firebase, Supabase, your own server), only the
   functions inside the "api" object need to change.
   ========================================================= */
(function () {
  'use strict';

  /* ---------- 1. Settings ---------- */

  // (a new name, so any sample chats saved in your browser by the earlier version are ignored)
  const KEY = 'vendlio_conversations';

  // Set to true only to test: the business "replies" a moment after you send a message.
  // Leave it false for real use (with no backend, nobody can really reply).
  const DEMO_REPLIES = false;

  // Businesses you can start a new conversation with (the "New Message" button).
  // Later this list comes from your database.
  const DIRECTORY = [];

  const DEMO_REPLY_TEXTS = [
    'Thanks for your message! We will get back to you shortly.',
    'Got it. Let me check that for you.',
    'Sure, we can help with that.',
  ];

  const EMOJIS = ['😀', '😂', '😊', '😍', '👍', '🙏', '🎉', '🔥', '❤️', '😢', '😮', '👋'];


  /* ---------- 2. Sample conversations (delete these once you have a backend) ---------- */

  function sampleChats() {
    const now = Date.now();
    const ago = minutes => now - minutes * 60000;       // "minutes ago"
    const at = (daysAgo, h, m) => {                      // "N days ago at h:m"
      const d = new Date();
      d.setDate(d.getDate() - daysAgo);
      d.setHours(h, m, 0, 0);
      return d.getTime();
    };
    return [
      {
        sample: true, id: 'c1', name: 'TechWorld NG', mark: 'TW', color: '#2f6bff', cat: 'Electronics & Gadgets',
        verified: true, online: true, starred: false, unread: 0,
        messages: [
          { id: 'm1', from: 'them', type: 'text', text: 'Hello! How can we help you today?', ts: ago(48) },
          { id: 'm2', from: 'me', type: 'text', text: "I'm interested in the wireless earbuds. Do you have them in stock?", ts: ago(45), status: 'read' },
          { id: 'm3', from: 'them', type: 'text', text: 'Yes! We have the latest Wireless Earbuds Pro in stock. Would you like to place an order now or get more details?', ts: ago(43) },
          { id: 'm4', from: 'me', type: 'text', text: 'Please send me more details and the price.', ts: ago(41), status: 'read' },
          { id: 'm5', from: 'them', type: 'product', product: { name: 'Wireless Earbuds Pro', price: 25000, image: '' /*IMG_EARBUDS*/ }, ts: ago(40) },
        ],
      },
      { sample: true, id: 'c2', name: 'StyleHub Fashion', mark: 'SH', color: '#a8997f', cat: 'Fashion & Lifestyle', verified: true, online: true, starred: false, unread: 1,
        messages: [{ id: 'm6', from: 'them', type: 'text', text: 'Thank you for your order! 🙏', ts: ago(130) }] },
      { sample: true, id: 'c3', name: 'GreenCart Foods', mark: 'GC', color: '#2a9d5c', cat: 'Food & Beverages', verified: true, online: true, starred: false, unread: 1,
        messages: [{ id: 'm7', from: 'them', type: 'text', text: 'We have a special discount this week!', ts: at(1, 16, 10) }] },
      { sample: true, id: 'c4', name: 'Innova Tech Solutions', mark: 'IT', color: '#5b3fd1', cat: 'Technology Solutions', verified: true, online: true, starred: false, unread: 1,
        messages: [{ id: 'm8', from: 'them', type: 'text', text: "Let's discuss your project idea.", ts: at(2, 11, 5) }] },
      { sample: true, id: 'c5', name: 'BuildRight Construction', mark: 'BR', color: '#d98e0b', cat: 'Construction & Real Estate', verified: true, online: true, starred: false, unread: 1,
        messages: [{ id: 'm9', from: 'them', type: 'text', text: 'Can we schedule a site visit?', ts: at(3, 14, 20) }] },
      { sample: true, id: 'c6', name: 'BellaGlow Beauty', mark: 'BG', color: '#d9578f', cat: 'Beauty & Personal Care', verified: true, online: false, starred: false, unread: 0,
        messages: [{ id: 'm10', from: 'them', type: 'text', text: 'Thanks for contacting us!', ts: at(4, 13, 0) }] },
    ];
  }


  /* ---------- 3. The "api": the only part that changes when you add a backend ---------- */

  const api = {
    // Get all conversations. Backend version: fetch('/api/chats') and return the list.
    load() {
      try {
        const saved = JSON.parse(localStorage.getItem(KEY));
        if (Array.isArray(saved)) return saved.filter(c => !c.sample);   // sample chats are for testing only
      } catch (e) {}
      return [];                                                         // no conversations until someone starts one
    },
    // Save conversations. Backend version: send only what changed (e.g. POST a new message).
    save(chats) {
      try { localStorage.setItem(KEY, JSON.stringify(chats)); } catch (e) {}
    },
  };


  /* ---------- 4. State ---------- */

  let chats = api.load();
  let activeId = null;
  let filter = 'all';          // all | unread | starred
  const desktop = window.matchMedia('(min-width: 1181px)');


  /* ---------- 5. Helpers ---------- */

  const $ = id => document.getElementById(id);
  const esc = s => String(s).replace(/[&<>"']/g, c => (
    { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
  ));
  const uid = () => 'm' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  const naira = n => '₦' + Number(n).toLocaleString('en-NG');
  const byId = id => chats.find(c => c.id === id);
  const active = () => byId(activeId);
  const lastTs = c => c.messages.length ? c.messages[c.messages.length - 1].ts : (c.created || 0);
  const sorted = () => chats.slice().sort((a, b) => lastTs(b) - lastTs(a));
  const save = () => api.save(chats);

  const fmtTime = ts => new Date(ts).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
  function listTime(ts) {
    const d = new Date(ts), now = new Date();
    const day = x => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
    const diff = Math.round((day(now) - day(d)) / 86400000);
    if (diff <= 0) return fmtTime(ts);
    if (diff === 1) return 'Yesterday';
    return d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
  }


  /* ---------- 6. Icons ---------- */

  const P = {
    edit:   '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>',
    phone:  '<path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2z"/>',
    video:  '<path d="M16 10l5-3v10l-5-3z"/><rect x="2" y="6" width="14" height="12" rx="2"/>',
    dots:   '<circle cx="5" cy="12" r="1.4"/><circle cx="12" cy="12" r="1.4"/><circle cx="19" cy="12" r="1.4"/>',
    clip:   '<path d="M21 11.5l-8.5 8.5a5.5 5.5 0 0 1-7.8-7.8l9-9a3.7 3.7 0 0 1 5.2 5.2l-9 9a1.8 1.8 0 0 1-2.6-2.6L15 6.5"/>',
    smile:  '<circle cx="12" cy="12" r="9"/><path d="M8 14s1.5 2 4 2 4-2 4-2M9 9.5v.01M15 9.5v.01"/>',
    send:   '<path d="M22 2L11 13"/><path d="M22 2l-7 20-4-9-9-4z"/>',
    check:  '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
    ticks:  '<path d="M2 12.5l4.5 4.5L16 7.5"/><path d="M12 15.5l1.5 1.5L22 7.5"/>',
    back:   '<path d="M15 5l-7 7 7 7"/>',
    star:   '<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/>',
    trash:  '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
    mail:   '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/>',
    box:    '<path d="M21 8l-9-5-9 5v8l9 5 9-5z"/><path d="M3 8l9 5 9-5M12 13v8"/>',
    arrow:  '<path d="M5 12h14M13 6l6 6-6 6"/>',
    chat:   '<path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z"/>',
  };
  const icon = (name, cls) =>
    `<svg class="ic ${cls || ''}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[name]}</svg>`;
  const VERIFIED = '<svg class="vt" viewBox="0 0 24 24" role="img" aria-label="Verified"><circle cx="12" cy="12" r="10" fill="currentColor"/><path d="M7.5 12.5l3 3 6-6.5" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const STAR_FILLED = '<svg class="st" viewBox="0 0 24 24" aria-label="Starred"><path fill="currentColor" d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/></svg>';

  const avatar = (c, size) =>
    `<span class="av${c.online ? ' online' : ''}" style="--c:${esc(c.color)};--s:${size}px" aria-hidden="true">${esc(c.mark)}</span>`;


  /* ---------- Start a conversation from any page ----------
     Use this on a business's "Message" button (load messages.js on that page too):

       const id = startChat({ name: 'TechWorld NG', mark: 'TW', color: '#2f6bff', cat: 'Electronics & Gadgets' });
       location.href = 'messages.html#' + id;

     If a conversation with that business already exists it is reused. */
  window.startChat = function (biz) {
    chats = api.load();
    let c = chats.find(x => x.name === biz.name);
    if (!c) {
      c = {
        id: 'c' + uid(), name: biz.name,
        mark: biz.mark || biz.name.slice(0, 2).toUpperCase(),
        color: biz.color || '#2f6bff', cat: biz.cat || '',
        verified: biz.verified !== false, online: !!biz.online,
        starred: false, unread: 0, created: Date.now(), messages: [],
      };
      chats.push(c);
      save();
      if ($('msgApp')) renderAll();
    }
    return c.id;
  };

  // Pages without the chat screen only get startChat() above
  if (!$('msgApp')) return;


  /* ---------- 7. Drawing the conversation list ---------- */

  function previewText(c) {
    const m = c.messages[c.messages.length - 1];
    if (!m) return 'No messages yet';
    const t = m.type === 'product' ? 'Product: ' + m.product.name : m.text;
    return (m.from === 'me' ? 'You: ' : '') + t;
  }

  function renderTabs() {
    const unreadChats = chats.filter(c => c.unread > 0).length;
    const counts = { all: chats.length, unread: unreadChats, starred: chats.filter(c => c.starred).length };
    const labels = { all: 'All Chats (' + counts.all + ')', unread: 'Unread (' + counts.unread + ')', starred: 'Starred' };
    document.querySelectorAll('#chatTabs button').forEach(b => {
      const k = b.dataset.f;
      b.setAttribute('aria-pressed', String(filter === k));
      b.innerHTML = labels[k] + (k === 'unread' && unreadChats > 0 ? '<span class="dot" aria-hidden="true"></span>' : '');
    });
  }

  function renderList() {
    renderTabs();
    const list = sorted().filter(c =>
      filter === 'all' || (filter === 'unread' && c.unread > 0) || (filter === 'starred' && c.starred));

    $('chatList').innerHTML = list.length ? list.map(c => `
      <li>
        <button class="chat-item${c.id === activeId ? ' sel' : ''}${c.unread ? ' unread' : ''}" type="button" data-id="${esc(c.id)}">
          ${avatar(c, 52)}
          <span class="ci-main">
            <span class="ci-top">
              <span class="ci-name"><span class="ci-nm">${esc(c.name)}</span>${c.verified ? VERIFIED : ''}${c.starred ? STAR_FILLED : ''}</span>
              <span class="ci-time">${listTime(lastTs(c))}</span>
            </span>
            <span class="ci-bottom">
              <span class="ci-prev">${esc(previewText(c))}</span>
              ${c.unread ? `<span class="ci-badge">${c.unread}</span>` : ''}
            </span>
          </span>
        </button>
      </li>`).join('')
      : `<li class="list-empty">${filter === 'unread' ? 'No unread chats.' : filter === 'starred' ? 'No starred chats yet.' : 'No conversations yet. When you message a business, it will appear here.'}</li>`;

    // the number on the sidebar "Messages" link
    const badge = $('msgBadge');
    if (badge) {
      const total = chats.reduce((n, c) => n + (c.unread || 0), 0);
      badge.textContent = total > 0 ? total : '';
    }
  }


  /* ---------- 8. Drawing the open conversation ---------- */

  function msgHTML(c, m) {
    if (m.type === 'product') {
      const img = m.product.image ? `<img src="${esc(m.product.image)}" alt="${esc(m.product.name)}">` : icon('box');
      return `
        <div class="m them">
          ${avatar({ mark: c.mark, color: c.color, online: false }, 40)}
          <div class="m-col">
            <div class="pcard">
              <div class="pc-img">${img}</div>
              <div class="pc-info">
                <div class="pc-name">${esc(m.product.name)}</div>
                <div class="pc-price">${naira(m.product.price)}</div>
                <button class="pc-btn" type="button" data-act="product">View Product ${icon('arrow')}</button>
              </div>
            </div>
            <div class="m-time">${fmtTime(m.ts)}</div>
          </div>
        </div>`;
    }
    if (m.from === 'me') {
      return `
        <div class="m me">
          <div class="m-col">
            <div class="bubble">${esc(m.text)}</div>
            <div class="m-time">${fmtTime(m.ts)} <span class="ticks ${m.status === 'read' ? 'read' : ''}" aria-label="${m.status === 'read' ? 'Read' : 'Sent'}">${icon(m.status === 'read' ? 'ticks' : 'check')}</span></div>
          </div>
          <span class="av me-av" style="--c:#e0831a;--s:40px" aria-hidden="true">I</span>
        </div>`;
    }
    return `
      <div class="m them">
        ${avatar({ mark: c.mark, color: c.color, online: false }, 40)}
        <div class="m-col">
          <div class="bubble">${esc(m.text)}</div>
          <div class="m-time">${fmtTime(m.ts)}</div>
        </div>
      </div>`;
  }

  let menuOpen = false;

  function renderThread(scrollDown) {
    const c = active();
    $('threadBody').hidden = !c;
    $('threadEmpty').hidden = !!c;
    $('msgApp').classList.toggle('chat-open', !!c);
    if (!c) {
      const none = chats.length === 0;
      $('threadEmpty').querySelector('h3').textContent = none ? 'No messages yet' : 'Select a conversation';
      $('threadEmpty').querySelector('p').textContent = none
        ? 'When you message a business, your conversation will appear here.'
        : 'Choose a chat from the list, or start a new one.';
      return;
    }

    $('threadHead').innerHTML = `
      <button class="ic-btn back" type="button" data-act="back" aria-label="Back to conversations">${icon('back')}</button>
      ${avatar(c, 56)}
      <div class="th-info">
        <div class="th-name">${esc(c.name)}${c.verified ? VERIFIED : ''}</div>
        <div class="th-cat">${esc(c.cat)}</div>
      </div>
      <div class="th-actions">
        <button class="ic-btn" type="button" data-act="call" aria-label="Voice call">${icon('phone')}</button>
        <button class="ic-btn" type="button" data-act="video" aria-label="Video call">${icon('video')}</button>
        <div class="menu-wrap">
          <button class="ic-btn" type="button" data-act="more" aria-haspopup="menu" aria-expanded="${menuOpen}" aria-label="More options">${icon('dots')}</button>
          <div class="menu" role="menu" ${menuOpen ? '' : 'hidden'}>
            <button type="button" role="menuitem" data-act="star">${icon('star')}${c.starred ? 'Unstar chat' : 'Star chat'}</button>
            <button type="button" role="menuitem" data-act="unread">${icon('mail')}Mark as unread</button>
            <button type="button" role="menuitem" data-act="delete" class="danger">${icon('trash')}Delete chat</button>
          </div>
        </div>
      </div>`;

    $('messages').innerHTML = c.messages.length
      ? c.messages.map(m => msgHTML(c, m)).join('')
      : `<p class="no-msgs">Say hello to ${esc(c.name)} 👋</p>`;

    if (scrollDown) $('messages').scrollTop = $('messages').scrollHeight;
  }

  function renderAll(scrollDown) { renderList(); renderThread(scrollDown); }


  /* ---------- 9. Actions ---------- */

  function openChat(id) {
    activeId = id;
    menuOpen = false;
    const c = active();
    if (c) c.unread = 0;
    save();
    renderAll(true);
    if (c && desktop.matches) $('msgInput').focus();
  }

  // Send a message. Backend version: POST the text to the server, then add what it returns.
  function send(text) {
    const c = active();
    text = text.trim();
    if (!c || !text) return;
    c.messages.push({ id: uid(), from: 'me', type: 'text', text, ts: Date.now(), status: 'sent' });
    save();
    renderAll(true);
    if (DEMO_REPLIES) demoReply(c.id);
  }

  function demoReply(id) {
    setTimeout(() => {
      const c = byId(id);
      if (!c) return;
      c.messages.forEach(m => { if (m.from === 'me') m.status = 'read'; });
      c.messages.push({
        id: uid(), from: 'them', type: 'text', ts: Date.now(),
        text: DEMO_REPLY_TEXTS[Math.floor(Math.random() * DEMO_REPLY_TEXTS.length)],
      });
      if (id !== activeId) c.unread = (c.unread || 0) + 1;
      save();
      renderList();
      if (id === activeId) renderThread(true);
    }, 1400);
  }

  function startChat(biz) {
    const c = {
      id: 'c' + uid(), name: biz.name, mark: biz.mark, color: biz.color, cat: biz.cat,
      verified: true, online: true, starred: false, unread: 0, created: Date.now(), messages: [],
    };
    chats.push(c);
    filter = 'all';
    closePops();
    openChat(c.id);
  }

  function toast(text) {
    const t = $('toast');
    t.textContent = text;
    t.hidden = false;
    clearTimeout(toast.timer);
    toast.timer = setTimeout(() => { t.hidden = true; }, 2200);
  }

  function closePops() {
    menuOpen = false;
    $('emojiPop').hidden = true;
    $('newPop').hidden = true;
    const m = document.querySelector('.menu');
    if (m) m.hidden = true;
  }


  /* ---------- 10. Clicks and typing ---------- */

  // filter tabs
  $('chatTabs').addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b) return;
    filter = b.dataset.f;
    renderList();
  });

  // opening a conversation
  $('chatList').addEventListener('click', e => {
    const b = e.target.closest('.chat-item');
    if (b) openChat(b.dataset.id);
  });

  // buttons in the chat header and inside messages
  $('thread').addEventListener('click', e => {
    const b = e.target.closest('[data-act]');
    if (!b) return;
    const c = active();
    switch (b.dataset.act) {
      case 'back':    activeId = null; closePops(); renderAll(); break;
      case 'call':    toast('Voice calls are not available yet.'); break;
      case 'video':   toast('Video calls are not available yet.'); break;
      case 'product': toast('Link this button to the product page.'); break;
      case 'more':    menuOpen = !menuOpen; renderThread(); break;
      case 'star':    if (c) { c.starred = !c.starred; save(); menuOpen = false; renderAll(); } break;
      case 'unread':  if (c) { c.unread = 1; save(); menuOpen = false; renderAll(); } break;
      case 'delete':
        if (c) {
          chats = chats.filter(x => x.id !== c.id);
          save();
          menuOpen = false;
          activeId = desktop.matches && chats.length ? sorted()[0].id : null;
          renderAll(true);
        }
        break;
    }
  });

  // sending (Enter or the send button)
  $('composer').addEventListener('submit', e => {
    e.preventDefault();
    send($('msgInput').value);
    $('msgInput').value = '';
    $('emojiPop').hidden = true;
  });

  // attach
  $('attachBtn').addEventListener('click', () => toast('Attachments are not available yet.'));

  // emoji picker
  $('emojiPop').innerHTML = EMOJIS.map(e => `<button type="button" aria-label="Insert ${e}">${e}</button>`).join('');
  $('emojiBtn').addEventListener('click', e => {
    e.stopPropagation();
    const open = $('emojiPop').hidden;
    closePops();
    $('emojiPop').hidden = !open;
  });
  $('emojiPop').addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b) return;
    const input = $('msgInput');
    const s = input.selectionStart == null ? input.value.length : input.selectionStart;
    input.value = input.value.slice(0, s) + b.textContent + input.value.slice(input.selectionEnd == null ? s : input.selectionEnd);
    input.focus();
    input.setSelectionRange(s + b.textContent.length, s + b.textContent.length);
  });

  // New Message
  $('newMsg').addEventListener('click', e => {
    e.stopPropagation();
    const open = $('newPop').hidden;
    closePops();
    if (!open) return;
    const have = chats.map(c => c.name);
    const free = DIRECTORY.filter(b => have.indexOf(b.name) === -1);
    $('newList').innerHTML = free.length
      ? free.map((b, i) => `<li><button type="button" data-i="${DIRECTORY.indexOf(b)}">${avatar({ mark: b.mark, color: b.color }, 36)}<span><b>${esc(b.name)}</b><small>${esc(b.cat)}</small></span></button></li>`).join('')
      : '<li class="list-empty">You already have a chat with every business.</li>';
    $('newPop').hidden = false;
  });
  $('newList').addEventListener('click', e => {
    const b = e.target.closest('button');
    if (b) startChat(DIRECTORY[Number(b.dataset.i)]);
  });

  // clicking anywhere else closes the pop-ups
  document.addEventListener('click', e => {
    if (!e.target.closest('.menu-wrap') && !e.target.closest('#emojiPop') && !e.target.closest('#newPop')) {
      const wasOpen = menuOpen;
      closePops();
      if (wasOpen) renderThread();
    }
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') { const wasOpen = menuOpen; closePops(); if (wasOpen) renderThread(); }
  });

  // a message arriving in another tab or window
  window.addEventListener('storage', e => {
    if (e.key === KEY) { chats = api.load(); if (activeId && !byId(activeId)) activeId = null; renderAll(); }
  });


  /* ---------- 11. Start ---------- */

  // For testing, from the browser console:
  //   resetChats()       removes every conversation (back to the empty screen)
  //   loadSampleChats()  fills the screen with sample conversations (gone again after a refresh)
  window.resetChats = function () {
    try { localStorage.removeItem(KEY); } catch (e) {}
    chats = [];
    activeId = null;
    filter = 'all';
    renderAll();
  };
  window.loadSampleChats = function () {
    chats = sampleChats();
    save();
    filter = 'all';
    activeId = null;
    if (desktop.matches) openChat(sorted()[0].id); else renderAll();
  };

  const fromHash = location.hash.slice(1);                         // messages.html#c123 opens that chat
  if (fromHash && byId(fromHash)) openChat(fromHash);
  else if (desktop.matches && chats.length) openChat(sorted()[0].id);   // wide screens open the newest chat
  else renderAll();
})();
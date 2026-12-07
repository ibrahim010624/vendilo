/* =========================================================
   help.js  -  Vendlio "Help & Support"
   Link on help.html AFTER sidebar.js.

   - The FAQ list below is the only text you need to edit.
     Each question has a topic: orders | business | payments |
     account | promos | tech
   - The search box filters the FAQs as you type.
   - Clicking a topic card shows only the FAQs for that topic.
   - "View All FAQs" shows every question (5 are shown at first).
   - Click a question to open or close its answer.
   ========================================================= */
(function () {
  'use strict';

  /* ---------- your FAQs: edit, add or remove freely ---------- */
  const FAQS = [
    { topic: 'orders',   q: 'How do I place an order on Vendlio?',
      a: 'Open a business, choose the product and tap Order. After you confirm, the order appears in My Orders where you can follow every step.' },
    { topic: 'orders',   q: 'How can I track my order?',
      a: 'Go to My Orders. Each order shows its progress, from Placed to Delivered, and updates as the business moves it along.' },
    { topic: 'payments', q: 'What payment methods are accepted?',
      a: 'The payment options depend on the business you buy from. You will see what is available before you confirm your order.' },
    { topic: 'orders',   q: 'How do I return or get a refund?',
      a: 'Open the order in My Orders and message the business from there. If you cannot agree, contact our support team and we will help.' },
    { topic: 'business', q: 'How do I contact a business?',
      a: 'Tap Message on the business page. Your conversation is saved in Messages so you can come back to it any time.' },
    { topic: 'business', q: 'How do I save a business to come back to later?',
      a: 'Tap the save icon on any business. Everything you save is listed under Saved Businesses.' },
    { topic: 'account',  q: 'How do I change my delivery address?',
      a: 'Open Addresses, then choose Edit on the address you want to change, or add a new one and make it your default.' },
    { topic: 'account',  q: 'How do I change my password?',
      a: 'Go to Settings, open Account & Security and choose Change password. You will be asked for your current password first.' },
    { topic: 'promos',   q: 'How do I promote my business?',
      a: 'Upgrade to Premium from the sidebar to get more visibility. You can then run ads and manage your campaigns.' },
    { topic: 'tech',     q: 'How do I report a bug or an app error?',
      a: 'Use Live Chat or email support@vendlio.com. Tell us what you were doing and what you saw, and attach a screenshot if you can.' }
  ];
  const TOPIC_NAMES = {
    orders: 'Orders & Delivery', business: 'Businesses on Vendlio', payments: 'Payments & Billing',
    account: 'Account & Security', promos: 'Promotions & Ads', tech: 'App & Technical Issues'
  };
  const FIRST = 5;

  const $ = id => document.getElementById(id);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const CHEV = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>';

  let topic = '';
  let query = '';
  let showAll = false;
  let openIndex = -1;

  function matches() {
    const words = query.toLowerCase().split(/\s+/).filter(Boolean);
    return FAQS.map((f, i) => Object.assign({ i: i }, f)).filter(f => {
      if (topic && f.topic !== topic) return false;
      const hay = (f.q + ' ' + f.a + ' ' + (TOPIC_NAMES[f.topic] || '')).toLowerCase();
      return words.every(w => hay.indexOf(w) !== -1);
    });
  }

  function render() {
    const list = matches();
    const filtering = !!(topic || query.trim());
    const shown = (showAll || filtering) ? list : list.slice(0, FIRST);

    $('faqList').innerHTML = shown.length
      ? shown.map(f =>
          '<div class="hp-q' + (openIndex === f.i ? ' open' : '') + '">' +
            '<button type="button" data-i="' + f.i + '" aria-expanded="' + (openIndex === f.i) + '"><span>' + esc(f.q) + '</span>' + CHEV + '</button>' +
            (openIndex === f.i ? '<div class="hp-a">' + esc(f.a) + '</div>' : '') +
          '</div>').join('')
      : '<div class="hp-none"><b>No answers found</b>Try different words, or contact our support team.</div>';

    // "View All FAQs" only matters when there is more to show
    const more = $('faqMore');
    more.hidden = filtering || list.length <= FIRST;
    more.textContent = showAll ? 'Show fewer ↑' : 'View All FAQs →';

    // the chip that says which topic is selected
    const chip = $('faqChip');
    if (topic) {
      chip.hidden = false;
      chip.innerHTML = '<span class="hp-chip">' + esc(TOPIC_NAMES[topic]) + '<button type="button" id="chipX" aria-label="Show all topics">×</button></span>';
    } else { chip.hidden = true; chip.innerHTML = ''; }

    document.querySelectorAll('.hp-topic').forEach(a => a.classList.toggle('on', a.dataset.topic === topic));
  }

  /* open / close an answer */
  $('faqList').addEventListener('click', e => {
    const b = e.target.closest('button[data-i]'); if (!b) return;
    const i = Number(b.dataset.i);
    openIndex = openIndex === i ? -1 : i;
    render();
  });

  $('faqMore').addEventListener('click', () => { showAll = !showAll; render(); });

  /* topic cards */
  $('topics').addEventListener('click', e => {
    const a = e.target.closest('.hp-topic'); if (!a) return;
    e.preventDefault();
    topic = topic === a.dataset.topic ? '' : a.dataset.topic;
    openIndex = -1;
    render();
    $('faq').scrollIntoView({ behavior: 'smooth', block: 'start' });
  });
  $('faqChip').addEventListener('click', e => {
    if (e.target.id === 'chipX') { topic = ''; render(); }
  });

  /* search: filters while you type */
  $('helpInput').addEventListener('input', e => { query = e.target.value; openIndex = -1; render(); });
  $('helpSearch').addEventListener('submit', e => {
    e.preventDefault();
    query = $('helpInput').value; openIndex = -1; render();
    $('faq').scrollIntoView({ behavior: 'smooth', block: 'start' });
  });

  render();
})();
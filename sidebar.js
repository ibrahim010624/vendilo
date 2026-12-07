// ===== Sidebar activation =====
const pages = {
  'Dashboard':        'index.html',
  'My Orders':        'order.html',
  'Saved Businesses': 'saved.html',
  'Favourites':       'favourites.html',
  'Messages':         'message.html',
  'My Reviews':       'reviews.html',
  'Addresses':        'address.html',
  'Notifications':    'notification.html',
  'Help & Support':   'help.html',
  'Settings':         'settings.html',
};

const current = location.pathname.split('/').pop() || 'dashboard.html';

document.querySelectorAll('.nav a').forEach(link => {
  // the item's text, without badge numbers like the 2 on My Orders
  const label = link.textContent.replace(/\d+\s*$/, '').trim();
  const url = pages[label];
  if (!url) return;

  link.href = url;                          // makes it a real link, so clicking opens that page
  if (url === current) link.classList.add('active');   // makes the current page blue
});
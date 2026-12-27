// Kochi Team · Service Worker：只负责接收手机推送、点通知打开 App。不缓存任何页面或数据。
// v329：点推送 = 直接到那件事。通知的 tag 就是地址：App 开着 → 告诉它；没开 → 打开时写在 #go= 里；App 没收到就自己来问（ask）。旧网页不认识这些，照旧只是打开。
let last = null;   // 最近点的那一条，只记在内存里
self.addEventListener('message', e => {
  const d = e.data || {}; if (!last) return;
  if (d.got >= last.at) last = null;   // 网页收到了
  else if (d.ask === 'go' && Date.now() - last.at < 60000 && e.source) e.source.postMessage(last);
});
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('push', e => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch (x) { d = { body: e.data ? e.data.text() : '' }; }
  e.waitUntil(self.registration.showNotification(d.title || 'Kochi Team', {
    body: d.body || '', icon: 'icons/icon-192.png', badge: 'icons/icon-192.png', tag: d.tag || 'kochi', data: { url: d.url || './', to: d.to || '', tags: Array.isArray(d.tags) ? d.tags : [] }
  }));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const n = e.notification, x = n.data || {}, go = last = { go: n.tag || '', to: x.to || '', tags: x.tags || [], at: Date.now() };
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(list => {
    for (const c of list) if ('focus' in c){ const p = c.focus(); c.postMessage(go); return p; }
    // v300（数据安全检查 2026-12-17）：只打开自己网站的地址（推送里带的别的网址一律当成首页）
    let url = './';
    try { const u = new URL((e.notification.data && e.notification.data.url) || './', self.registration.scope); if (u.origin === self.location.origin) url = u.href; } catch(_){}
    if (go.go && !url.includes('#')) url += '#go=' + encodeURIComponent(go.go) + '&at=' + go.at + (go.to ? '&to=' + go.to : '') + (go.tags.length ? '&t=' + encodeURIComponent(go.tags.join(',')) : '');
    return self.clients.openWindow(url);
  }));
});

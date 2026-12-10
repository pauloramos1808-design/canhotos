/* Rotas & Entregas — service worker do app off-line (v1.6.0).
   Guarda a tela do app no celular para abrir sem internet.
   Os dados (notas e baixas) ficam no próprio app; aqui só o "esqueleto". */
const VERSAO = 're-v1.6.0';
const ARQUIVOS = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png'];
const CDN = 'https://cdn.jsdelivr.net/npm/chart.js@4.4.1/dist/chart.umd.min.js';

self.addEventListener('install', ev => {
  ev.waitUntil(caches.open(VERSAO).then(c => c.addAll(ARQUIVOS).then(() => c.add(new Request(CDN, { mode: 'no-cors' })).catch(() => {}))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', ev => {
  ev.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSAO).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', ev => {
  const req = ev.request;
  if (req.method !== 'GET') return;                       // chamadas ao servidor (POST) nunca passam pelo cache
  const url = new URL(req.url);
  if (url.hostname.indexOf('google') >= 0) return;
  if (req.mode === 'navigate') {
    // Só a tela principal do app é guardada (outros endereços seguem normais)
    const telaApp = url.origin === location.origin && (url.pathname.endsWith('/') || url.pathname.endsWith('/index.html'));
    if (!telaApp) return;
    // Tenta a rede (versão nova) e cai no cache quando não há sinal
    ev.respondWith(fetch(req).then(r => {
      if (r.ok && (r.headers.get('content-type') || '').indexOf('text/html') >= 0) { const cp = r.clone(); caches.open(VERSAO).then(c => c.put('./index.html', cp)); }
      return r;
    }).catch(() => caches.match('./index.html')));
    return;
  }
  // Demais arquivos: cache primeiro
  ev.respondWith(caches.match(req).then(r => r || fetch(req).then(resp => {
    if (resp && (resp.ok || resp.type === 'opaque')) { const cp = resp.clone(); caches.open(VERSAO).then(c => c.put(req, cp)); }
    return resp;
  })));
});

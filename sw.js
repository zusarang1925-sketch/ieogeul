/* 이어글 v2.0 — 오프라인 캐싱 Service Worker
   캐시 버전: ieogeul-v2.2
   같은 폴더의 앱 껍데기(index.html·manifest·아이콘)를 캐시해 오프라인에서도 동작합니다.
   index.html을 고쳐 새 버전을 배포할 때는 이 CACHE_NAME의 버전을 올려 주세요. */
'use strict';

var CACHE_NAME = 'ieogeul-v2.2';
var APP_SHELL = [
  './',
  './index.html',
  './manifest.json',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/apple-touch-icon.png'
];

self.addEventListener('install', function(e){
  e.waitUntil(
    caches.open(CACHE_NAME)
      .then(function(cache){ return cache.addAll(APP_SHELL); })
      .then(function(){ return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function(e){
  e.waitUntil(
    caches.keys().then(function(keys){
      return Promise.all(keys.filter(function(k){
        return k.indexOf('ieogeul-') === 0 && k !== CACHE_NAME;
      }).map(function(k){ return caches.delete(k); }));
    }).then(function(){ return self.clients.claim(); })
  );
});

self.addEventListener('fetch', function(e){
  var req = e.request;
  if(req.method !== 'GET') return;
  var url;
  try{ url = new URL(req.url); }catch(err){ return; }
  if(url.origin !== self.location.origin) return;

  e.respondWith(
    caches.match(req, { ignoreSearch: true }).then(function(cached){
      var network = fetch(req).then(function(res){
        if(res && res.ok && res.type === 'basic'){
          var copy = res.clone();
          caches.open(CACHE_NAME).then(function(cache){ cache.put(req, copy); });
        }
        return res;
      }).catch(function(){
        if(cached) return cached;
        if(req.mode === 'navigate'){
          return caches.match('./index.html').then(function(fallback){
            return fallback || caches.match('./');
          });
        }
        return new Response('오프라인 상태입니다. 인터넷 연결 후 다시 열어 주세요.', {
          status: 503,
          headers: { 'Content-Type': 'text/plain; charset=utf-8' }
        });
      });
      return cached || network;
    })
  );
});

self.addEventListener('message', function(e){
  if(e.data && e.data.type === 'SKIP_WAITING') self.skipWaiting();
});

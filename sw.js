/* Eco - Protocolo Kraken · Service Worker mínimo.
   CACHE_VERSION se sube a mano cuando cambie el shell o los assets.
   Estrategia: red primero para mismo origen y caché de respaldo sin conexión.
   No intercepta otros orígenes, ni POST, ni peticiones fuera del alcance. */
'use strict';

const CACHE_VERSION = 'v4';
const CACHE_NAME = 'eco-kraken-' + CACHE_VERSION;
const CACHE_PREFIX = 'eco-kraken-';
const CORE_ASSETS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './css/game.css',
  './js/rng.js',
  './js/weekly.js',
  './js/config.js',
  './js/narrative-data.js',
  './js/scenes-data.js',
  './js/core.js',
  './js/save.js',
  './js/abyss-lore.js',
  './js/abyss-narrative-abismo.js',
  './js/memory-lines.js',
  './js/narrative.js',
  './js/scenes.js',
  './js/relics.js',
  './js/run-mods.js',
  './js/abyss-mods.js',
  './js/assets.js',
  './js/ship-fx.js',
  './js/danmaku-core.js',
  './js/entities.js',
  './js/bosses.js',
  './js/director.js',
  './js/bg-reactive.js',
  './js/interface.js',
  './js/hangar3d.js',
  './js/multiplayer.js',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(CORE_ASSETS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys.filter((key) => key.startsWith(CACHE_PREFIX) && key !== CACHE_NAME)
          .map((key) => caches.delete(key))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  event.respondWith(
    fetch(request)
      .then((response) => {
        if (response && response.ok && response.type === 'basic') {
          const copy = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(request, copy)).catch(() => {});
        }
        return response;
      })
      .catch(() => caches.match(request).then((cached) => {
        if (cached) return cached;
        if (request.mode === 'navigate') return caches.match('./index.html');
        return Response.error();
      }))
  );
});

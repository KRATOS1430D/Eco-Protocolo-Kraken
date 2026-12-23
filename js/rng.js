/* ============================================================
   Eco - Protocolo Kraken
   RNG con semilla (Mulberry32) para partidas y pruebas reproducibles.

   Uso:
     NK.rng.setSeed(12345);
     NK.rng.random();       // [0, 1)
     NK.rng.range(2, 5);    // [2, 5)
     NK.rng.int(1, 3);      // 1, 2 o 3
     NK.rng.pick(lista);    // un elemento de la lista
     NK.rng.chance(0.25);   // true el 25 % de las veces

   La semilla se puede fijar desde la URL con ?seed=12345.
   Las decisiones de juego usan este flujo. El ruido de audio y algunos
   efectos visuales directos conservan Math.random para no alterar la
   secuencia jugable; las llamadas visuales que usan U.rand comparten el
   flujo, asi que el replay exacto de una run completa requiere separar un
   flujo visual en una fase posterior.
   ============================================================ */
(function (NK) {
  'use strict';

  const DEFAULT_SEED = 0x4B52414B; // "KRAK"
  let initialSeed = DEFAULT_SEED >>> 0;
  let next = null;

  function hashSeed(value) {
    if (typeof value === 'number' && Number.isFinite(value)) return value >>> 0;
    const text = String(value == null ? '' : value);
    // Una semilla numerica en la URL debe dar la misma secuencia que setSeed(numero).
    if (/^-?\d+$/.test(text)) return Number(text) >>> 0;
    let h = 2166136261 >>> 0;
    for (let i = 0; i < text.length; i++) {
      h ^= text.charCodeAt(i);
      h = Math.imul(h, 16777619) >>> 0;
    }
    return h >>> 0;
  }

  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function setSeed(value) {
    initialSeed = hashSeed(value);
    next = mulberry32(initialSeed);
    return initialSeed;
  }

  function getSeed() {
    return initialSeed >>> 0;
  }

  function random() {
    return next();
  }

  function range(a, b) {
    return a + next() * (b - a);
  }

  function int(a, b) {
    const lo = Math.ceil(Math.min(a, b));
    const hi = Math.floor(Math.max(a, b));
    if (hi < lo) return lo;
    return lo + Math.floor(next() * (hi - lo + 1));
  }

  function pick(list) {
    if (!list || !list.length) return undefined;
    return list[Math.floor(next() * list.length)];
  }

  function chance(p) {
    return next() < p;
  }

  function entropySeed() {
    try {
      if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
        const buf = new Uint32Array(1);
        crypto.getRandomValues(buf);
        return (buf[0] ^ (Date.now() >>> 0)) >>> 0;
      }
    } catch (e) { /* sin crypto */ }
    return (Date.now() ^ (Math.random() * 0xffffffff)) >>> 0;
  }

  // Semilla por URL (?seed=...) para repetir una partida concreta.
  let urlSeed = null;
  try {
    if (typeof location !== 'undefined' && location.search) {
      const match = /[?&]seed=([^&]+)/.exec(location.search);
      if (match) urlSeed = decodeURIComponent(match[1]);
    }
  } catch (e) { /* sin location */ }

  setSeed(urlSeed !== null ? urlSeed : entropySeed());

  /* Unica clave de fecha del juego (hora LOCAL, sin ceros: 'YYYY-M-D').
     La usan los records diarios, la racha y la semilla diaria. No usar
     toISOString(): da la fecha UTC y desfasa hasta un dia cerca de medianoche. */
  function dateKey(date) {
    const d = date instanceof Date ? date : new Date();
    return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate();
  }

  function dailySeed() {
    return hashSeed('ECO-DAILY-' + dateKey());
  }

  NK.dateKey = dateKey;

  NK.rng = {
    random,
    range,
    int,
    pick,
    chance,
    setSeed,
    getSeed,
    hashSeed,
    dailySeed,
  };
})(window.NK = window.NK || {});

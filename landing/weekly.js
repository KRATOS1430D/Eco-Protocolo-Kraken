/* ============================================================
   Eco - Protocolo Kraken
   Invasión semanal: semana ISO local (lunes a domingo), semilla
   fija y Nodo rotatorio. Sin cuentas ni backend.
   landing/weekly.js es una copia literal; tools/qa-weekly.js
   comprueba que las dos copias den el mismo resultado.
   ============================================================ */
(function (root) {
  'use strict';
  var NK = root.NK = root.NK || {};

  function pad2(value) { return String(value).padStart(2, '0'); }

  function dateOnly(date) {
    var d = date instanceof Date ? date : new Date();
    return new Date(d.getFullYear(), d.getMonth(), d.getDate());
  }

  // Lunes de la semana local a las 00:00.
  function mondayOf(date) {
    var d = dateOnly(date);
    d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); // lunes = 0
    return d;
  }

  // Semana ISO 8601 en hora local: 'YYYY-Www'.
  function weekKey(date) {
    var d = dateOnly(date);
    var day = (d.getDay() + 6) % 7;
    var thursday = new Date(d.getFullYear(), d.getMonth(), d.getDate() - day + 3);
    var year = thursday.getFullYear();
    var firstThursday = new Date(year, 0, 4);
    firstThursday.setDate(firstThursday.getDate() - ((firstThursday.getDay() + 6) % 7) + 3);
    var days = Math.round((
      Date.UTC(thursday.getFullYear(), thursday.getMonth(), thursday.getDate())
      - Date.UTC(firstThursday.getFullYear(), firstThursday.getMonth(), firstThursday.getDate())
    ) / 86400000);
    return year + '-W' + pad2(1 + Math.floor(days / 7));
  }

  // Lunes de una clave 'YYYY-Www' válida; null si esa semana no existe.
  function mondayForKey(key) {
    var m = /^(\d{4})-W(\d{2})$/.exec(key);
    if (!m) return null;
    var year = Number(m[1]);
    var jan4 = new Date(year, 0, 4);
    var monday = new Date(year, 0, 4 - ((jan4.getDay() + 6) % 7) + (Number(m[2]) - 1) * 7);
    return weekKey(monday) === key ? monday : null;
  }

  // Datos de la semana: clave, semilla visible, Nodo (1..10) y fechas.
  // Sin argumento usa la semana actual; acepta fecha o clave 'YYYY-Www'.
  function info(input) {
    var byKey = typeof input === 'string';
    var key = byKey ? input : weekKey(input);
    var monday = byKey ? mondayForKey(key) : mondayOf(input);
    if (!monday) { key = weekKey(); monday = mondayOf(); }
    var sunday = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + 6);
    var dateKey = NK.dateKey || function (value) {
      var d = dateOnly(value);
      return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate();
    };
    return {
      key: key,
      seedLabel: 'ECO-' + key,
      node: ((Number(key.slice(6)) - 1) % 10) + 1,
      monday: dateKey(monday),
      sunday: dateKey(sunday),
    };
  }

  // Código corto para compartir la mejor marca de una semana: ECO-2026-W52-12450.
  function codeFor(weekKeyValue, score) {
    var key = String(weekKeyValue || '');
    if (!mondayForKey(key)) return '';
    return 'ECO-' + key + '-' + Math.max(0, Math.floor(Number(score) || 0));
  }

  // Lee un código semanal pegado. Devuelve null si no es válido.
  function parseCode(raw) {
    var text = String(raw == null ? '' : raw).trim().toUpperCase().replace(/\s+/g, '');
    var m = /^ECO-(\d{4}-W\d{2})-(\d{1,9})$/.exec(text);
    if (!m || !mondayForKey(m[1])) return null;
    var week = info(m[1]);
    return { weekKey: week.key, seedLabel: week.seedLabel, node: week.node, score: Number(m[2]) };
  }

  NK.weekly = { weekKey: weekKey, info: info, codeFor: codeFor, parseCode: parseCode };
})(typeof window !== 'undefined' ? window : globalThis);

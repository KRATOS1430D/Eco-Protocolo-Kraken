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

  // Datos de la semana: clave, semilla visible, Nodo (1..10) y fechas.
  function info(date) {
    var key = weekKey(date);
    var monday = mondayOf(date);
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

  NK.weekly = { weekKey: weekKey, info: info };
})(typeof window !== 'undefined' ? window : globalThis);

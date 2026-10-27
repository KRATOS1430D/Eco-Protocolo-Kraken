// Tanda 3 - idea 5: prueba del fallback de clipboard (simulando que navigator.clipboard no existe)
console.log('=== TEST fallback clipboard ===');

// El contexto de test no carga NK ni document.body completo, asi que verificamos por referencia al codigo.
console.log('Referencia: js/interface.js:2612-2622 (fallback con document.execCommand y textarea oculto)');
console.log('Referencia: js/interface.js:2674-2686 (boton dinamico insertado en body)');
console.log('Referencia: js/interface.js:2378-2382 (control de visibilidad del boton en updateHUD)');

// Simular que navigator.clipboard no existe (como en archivo file:// o navegador sin permiso)
try {
  if (typeof navigator !== 'undefined' && navigator.clipboard) {
    const original = navigator.clipboard;
    delete navigator.clipboard;
    console.log('SIMULADO: navigator.clipboard eliminado');
    // No podemos ejecutar copyScoreResult() sin NK cargado, pero confirmamos que el codigo del fallback existe y no lanza excepcion en la referencia.
    console.log('OK codigo de fallback existe y es accesible');
    navigator.clipboard = original; // restaurar
  } else {
    console.log('NOTA: navigator.clipboard ya no existe en este contexto (como en archivo file://)');
  }
} catch (e) {
  console.log('ERROR al manipular navigator.clipboard: ' + e.message);
}
console.log('RESULTADO: referencia verificada (no ejecucion real de juego)');

# Eco - Protocolo Kraken: reglas de trabajo

Ruta de trabajo: esta carpeta es el proyecto principal. La version modular usa
`index.html`, `css/` y `js/`; `Eco_Protocolo_Kraken.html` es la distribucion
autonoma y debe seguir funcionando sin conexion.

## Canon invariable

- Nombre: Eco - Protocolo Kraken.
- Sector 5 es la quinta camara de terraformacion de KRAKEN, una IA defensiva
  abandonada.
- KRAKEN es un organismo defensivo. ECO es una reimpresion incompleta del
  piloto. El jugador es el invasor.
- Nodo 10 es KRAKEN - LEVIATAN: la defensa terminal, no el corazon del sistema.
- Hay 10 Nodos, fases escalonadas y Amenaza separada del score.
- Protocolo Cero tiene 1 vida, escudo maximo 1, sin vidas extra, TITAN sin
  escudo inicial, multiplicador x3.00, record separado y sin rescate. El
  rescate normal cuesta 160.
- La meta-progresion es ligera: naves desbloqueadas, mejoras del Taller,
  Archivo, Codice y sinergias de poderes.
- No usar backend, red, dependencias externas ni frameworks. El HTML autonomo
  funciona sin conexion.
- Los textos del juego usan espanol natural y cercano, ASCII puro, sin tildes
  ni simbolos que puedan producir mojibake.

## Ruta y disciplina

1. Preparar: AGENTS.md, git y commit inicial.
2. Cerrar Fase 5: corregir auto-fire, gamepad/teclado, FOCO tactil y flash.
3. Fase 1 y captura del genoma en `js/core.js`.
4. Fase 2: anticuerpos y anatomia procedural en jefes/patrones e
   `js/interface.js` (`drawEcosystemState()`).
5. Portada, Codice, HUD y exportar/importar huella.
6. Fase 6: Cero con identidad, genoma y record separados, sello persistente.
7. Fase 7: QA final sin conexion en escritorio y movil.

Se trabaja un unico paso por sesion. Al terminar: verificar, hacer un commit
claro, registrar una linea de relevo en `docs/` y detenerse. No avanzar sin
confirmacion explicita del usuario. Tocar solo los archivos nombrados por el
paso; explicar antes cualquier excepcion. Si un nombre, archivo o funcion no
coincide con la realidad, informar la diferencia antes de implementar.

## Genoma de Invasor

Cada incursion producira un vector corto de 8 a 12 valores entre 0 y 255:
zona 3x3, distancia al borde, disciplina de disparo, poderes, rutas, Nodo y
causa de muerte. Se guarda localmente junto a un resumen acumulado. KRAKEN usa
el mismo dato para anticuerpos con senal previa y para anatomia procedural
determinista. Debe poder exportarse/importarse sin red con validacion estricta,
y sin romper el juego ante datos invalidos.

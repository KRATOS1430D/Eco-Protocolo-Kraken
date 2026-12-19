# Canon - Eco · Protocolo Kraken

Fuente de autoridad: `AGENTS.md` en el repositorio. Este documento es una copia
legible para el cuaderno; si hay diferencia, gana `AGENTS.md`.

## Identidad

- Nombre: **Eco - Protocolo Kraken**.
- Género: bullet hell vertical en HTML/JS autónomo.
- El enemigo es **KRAKEN**, una IA orgánica defensiva que lee al jugador, lo
  recuerda y evoluciona.
- **ECO** es una reimpresión incompleta del piloto; no es una asistente.
- El jugador es el **invasor** desde la perspectiva de KRAKEN.

## Mundo

- **Sector 5** = quinta cámara de terraformación de KRAKEN (IA defensiva
  abandonada). El número indica el orden de la cámara dentro del organismo, no
  un sistema solar ni una región exterior.
- KRAKEN es un organismo defensivo.
- **Nodo 10 = KRAKEN - LEVIATÁN**: defensa terminal, **no** el corazón del
  sistema.
- Hay **10 Nodos**, con fases escalonadas. La **Amenaza** es un medidor separado
  del **score**.
- Las seis naves de la flota son cascos de la flota invasora; no son órganos de
  KRAKEN ni cuerpos creados por ECO.

## Protocolos

- **PROTOCOLO CERO:** 1 vida y escudo máximo 1. Al iniciar, todas las naves
  salvo TITÁN tienen 1 escudo; TITÁN empieza con 0/1. Sin vidas extra, sin
  rescate, sin Taller, multiplicador x3.00, récord separado (`records.cero`).
  Regla de KRAKEN RELEE: la primera muerte en un Nodo no cierra la incursión;
  KRAKEN lee el patrón que te mató y reabre el Nodo con ese patrón al frente.
  Una segunda muerte en el mismo Nodo cierra la incursión.
- **PROTOCOLO ABISMO:** cuarta dificultad. 2 vidas, escudo máximo 2, rescate
  normal 160, récord separado (`records.maximo`), puerta `maxProtocolUnlocked`.
  En el lore: KRAKEN abre su archivo de invasores y usa todo lo que ha leído de
  ti. El nombre interno `maximo` se conserva; el texto visible dice ABISMO.
- **Rescate normal** (CONTENCIÓN y CERCO): 160 de chatarra.

## Otros hechos invariables

- **Meta-progresión:** naves desbloqueadas, mejoras del Taller, Archivo, Codex,
  sinergias de poderes. Su profundidad es decisión de producto revisable (ya no
  se limita a "ligera").
- **SELLO:** estado de integridad de la incursión, no un modo. Toda incursión
  empieza SELLADA; el primer impacto, aunque lo absorba el escudo, rompe el
  sello; el juego sigue con las reglas normales. Los logros de no-hit exigen
  terminar con el sello intacto.
- **Textos:** español natural y cercano. Sin mojibake. Si el pipeline no es
  UTF-8 de punta a punta, se escribe en ASCII.
- **Política técnica (2026-12-14):** se permite backend, red, dependencias
  externas y frameworks. El build autónomo offline sigue soportado, pero no es
  obligatorio que toda función nueva funcione sin conexión. Toda dependencia o
  servicio externo se declara en el paso (coste, hosting, licencia y plan de
  caída).

## Reglas para quien escriba contenido

1. No cambiar el canon sin permiso explícito del propietario.
2. No inventar biografías de pilotos ni convertir a ECO en una persona.
3. No convertir al LEVIATÁN en el corazón del sistema.
4. No añadir Nodos: son 10 (el Nodo 0 es un prólogo opcional fuera del índice).
5. Lo nuevo se marca como **propuesta**, no como hecho.

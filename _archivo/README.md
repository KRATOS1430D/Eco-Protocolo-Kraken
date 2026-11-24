# Archivo historico (no usado por el juego)

Esta carpeta contiene material que NO se usa en runtime ni en el build del HTML autonomo. Se movio aqui para dejar la raiz y assets/ limpias, sin borrar trabajo original.

Contenido:
- proposals/ - propuestas de sprites (bosses-v2, bosses-v3, cover-effects-v2, achievements-v1, etc.). antes en assets/sprites/proposals.
- nuevos sprits por lotes/ - importaciones manuales por lotes. antes en la raiz.
- landing/ - prototipo viejo de portada web. antes en la raiz.
- portada-propuesta-v2.png - portada alternativa. antes en assets/.
- portada.jpg.backup - respaldo de portada. antes en assets/.

El build (tools/build-standalone.ps1) solo incrusta sprites de assets/sprites/{atlases,buttons,cover,effects,hud,ui} y assets/portada.webp o portada.jpg. Nada de lo de aqui arriba se incrusta.

Para restaurar cualquier elemento, moverlo de vuelta a su ruta original indicada arriba.
Los PNG originales en assets/sprites/source/ NO se movieron: sprite-lab y herramientas de prosesamiento los usan.

- sprite-frames/ - 251 PNG de fotogramas sueltos (boss-*-r#c#.png). Sin referencias en codigo. Antes en assets/sprites/frames.
- bosses-duplicado/ - vigia_atlas.png duplicado de assets/sprites/source/ y README. Antes en assets/bosses.
- legacy-navecitas/ - index.html del juego anterior Navecitas. Antes en legacy/.
- portada.jpg - portada vieja 2,5 MB. El build usa portada.webp. Antes en assets/.
- proyecto-obsoleto/ - espejo manual desactualizado (7 de 8 JS distintos, atlas en PNG). Antes en proyecto/.

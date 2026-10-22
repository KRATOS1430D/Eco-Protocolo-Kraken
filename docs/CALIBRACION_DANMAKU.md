# CALIBRACION DEL DANMAKU

La regla del proyecto: **la dificultad es ocupacion de espacio, no vida**. Este
documento mide esa ocupacion para que el rebalance se decida con numeros y no
con la sensacion de una partida.

## Como se mide

`tools/calibracion.js` se carga dentro del juego (consola o MCP) y simula cada
patron de ataque de los diez Nodos durante 5 s, sin render. La pantalla se divide
en celdas de 32 px y en cada cuadro se cuentan las balas.

| Metrica | Que significa |
|---|---|
| **pico** | maxima de balas en una celda de 32 px en el peor momento. Una celda con 16 balas de radio 6 esta cubierta al 80 %: eso es un muro, no un patron. |
| **cobertura** | % de la pantalla con alguna bala. Detecta los ataques de area (la escoria de TALADRO, la singularidad). |
| **hueco** | el corredor libre mas estrecho que deja el patron en la franja baja, donde esta el piloto. Es la medida de la dificultad real: cuanto wider, mas hay donde estar. |
| **denso** | segundos que el patron mantiene 2 o mas balas por celda. Mide la presion sostenida, no la instantanea. |
| **ttK** | segundos que tarda el piloto en matar al organo con la cadencia media de las seis naves (164 dps). |

Uso:

```js
// en la consola del juego
const code = await (await fetch('/tools/calibracion.js')).text();
(0, eval)(code);
NK.calibrar({ segundos: 5 });        // los diez Nodos
NK.calibrar({ segundos: 5, solo: 'ring' });  // solo un tipo de patron
```

## ANTES de la calibracion

Las tres medidas Marcaron a los organos:

- **El anillo era un muro.** Las 22-28 balas de un anillo salian todas del
  mismo punto: 12 a 18 balas en la misma celda de 32 px. La pared de balas
  aparecia de golpe, sin aviso y sin hueco.
- **El abanico cerraba el corredor.** El abanico de CARRONERO (15-19 balas
  convergiendo al piloto) dejaba un hueco de **704 px**, el mas estrecho del
  juego, la mitad del ancho util.
- **El perseguidor mantenia la presion.** Las balas teledirigidas perseguan al
  piloto 3,2-3,4 s: 4,2 s seguidos con 2+ balas por celda, la mayor presion
  sostenida de todo el juego.

## DESPUES de la calibracion

| Nodo | pico | cobertura | hueco | denso | ttK |
|---|---|---|---|---|---|
| VIGIA | 7 | 2 % | 1056 px | 2,5 s | 7,3 s |
| COLMENA | 3 | 3 % | 1056 px | 1,7 s | 12,9 s |
| TALADRO | 5 | 11 % | 1056 px | 3,0 s | 15,5 s |
| ESPIRAL | 3 | 4 % | 1056 px | 1,6 s | 18,2 s |
| CARRONERO | 5 | 4 % | 1056 px | 4,2 s | 21,0 s |
| GEMINIS | 3 | 3 % | 1056 px | 3,4 s | 24,4 s |
| FORJA | 5 | 5 % | 1056 px | 2,9 s | 28,1 s |
| CANCERBERO | 4 | 5 % | 1024 px | 4,1 s | 30,9 s |
| ORACULO | 6 | 3 % | 1056 px | 2,4 s | 34,7 s |
| LEVIATHAN | 4 | 10 % | 1056 px | 4,0 s | 46,1 s |

| | Antes | Despues |
|---|---|---|
| pico maximo | 18 | **7** |
| hueco minimo | 704 px | **1024 px** |
| anillo (pico) | 12-18 | **2-4** |
| curva de ttK | — | 7,3 → 46,1 s, monotona |

## Que se cambio (y por que)

Todo vive en `NK.DANMAKU` (`js/config.js`), para poder afinarlo sin tocar el
diseno de los patrones:

```js
NK.DANMAKU = {
  ringRadius: 42,   // el anillo nace abierto: se lee como anillo desde el primer cuadro
  fanAim: 0.26,     // el abanico conserva su anchura y deja corredor
  homingTime: 0.72, // el perseguidor suelta antes y se vuelve legible
  homingCount: 0.8, // y sale con menos armas: la presion se sostiene menos
};
```

- **El anillo nace con radio** (42 px). No se quitan balas: el patron conserva
  su identidad, pero deja de ser un punto que se abre. Ademas se lee mejor: un
  anillo de verdad desde el primer cuadro.
- **El abanico apunta menos al piloto** (0,35 → 0,26). Deja de converger sobre
  la columna del jugador y conserva su anchura.
- **El perseguidor suelta antes** (3,2-3,4 s → 2,3-2,4 s de seguimiento) y sale
  con un 20 % menos de armas. Deja de ser la presion mas larga del juego.

## Lo que NO se toco

La curva de tiempo hasta matar (ttK) es la que se diseño: 7 s para el primer
Nodo y 46 s para el terminal. Bajar la vida de los jefes seria cambiar el
diseno, no calibrarlo.

La velocidad de los proyectiles se mantiene: con el mundo dibujado a escala
1:1 (la camara lo recorre en vez de comprimirlo) los proyectiles ya vuelan a
su velocidad original. Si tras esta calibracion siguen siendo duros, el
siguiente escalon seria la velocidad, y se mediria igual: no a ojo.

## Nota sobre las medidas por organo

Un organo tiene varios patrones y la tabla muestra el peor caso de cada uno.
Los patrones sin balas propias (rayos, marcas, quistes, muros) salen con pico 0:
no son danmaku, son avisos de area, y su dificultad se mide por la
cobertura que dejan, no por la densidad.

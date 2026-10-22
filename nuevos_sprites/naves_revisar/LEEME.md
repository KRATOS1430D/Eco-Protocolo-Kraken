# REDISEÑO DE LAS NAVES - CARPETA DE REVISION

Estos sprites **no estan en el juego**. Son la propuesta para que puedas
apreciarlas antes de integrarlas.

## Que hay aqui

| Archivo | Que es |
|---|---|
| `nave_vega.png` ... `nave_nova.png` | los seis sprites, 32x32 px, fondo transparente |
| `_contacto_naves.png` | los seis juntos, ampliados x8 (para ver el detalle) |
| `_en_juego_1x.png` | los seis al **tamano real en pantalla** (1:1) |
| `_en_juego_3x.png` | los mismos a tamano real, ampliados x3 (nearest) |

## Como se han hecho

Con el MCP **Sprite Lab** (`tools/sprite-lab`), usando la herramienta
`dibujar_nave`. Esa herramienta **lee la silueta y la librea del propio juego**
(`js/interface.js` y `js/config.js`), asi que el sprite no puede separarse de
la nave que representa.

Cada nave tiene su receta: donde va el nucleo, cuanto mide, donde estan los
motores y cuantos nervios de cobre lleva. El estilo es comun a las seis:

- casco con volumen (luz desde arriba a la izquierda, sombra abajo),
- espina de cobre central,
- cabina en hueso,
- nucleo de cian (ranura en todas; en AURORA es redondo, porque es su dron),
- toberas de cian con el Nucleo blanco.

## Lo que hay que saber antes de decir que si

**El arte actual** (`assets/sprites/atlases/ships.png`) son sprites de **160 px**
de mucho detalle, dibujados a mano. En pantalla se dibujan a **45 px**, o sea
que se reescalan a menos de un tercio y **pierden pixeles** (el juego los dibuja
con `imageSmoothingEnabled = false`).

**Estos sprites** son de **32 px** y en pantalla se ven a **45 px** casi 1:1.
Se ven **nitidos**, pero son **mas simples**: menos placa, menos detalle.

O sea: no es "mejor arte", es **otro estilo**. Las dos rutas son validas:

- **A**: integrarlos tal cual (pixel art limpio, estilo mas arcade, 32 px).
- **B**: mantener el arte actual y subir el detalle de estos (haria falta
  redibujarlos a 160 px, que es un trabajo de dentro y fuera del MCP).

## Que se puede cambiar en una linea

En `tools/sprite-lab/server.py`, la tabla `RECETAS`:

```python
RECETAS = {
    "vega":    {"nucleo": (0.00, -0.30, 0.26), "motores": [(-0.20, 0.58), (0.20, 0.58)]},
    "titan":   {"nucleo": (0.00, -0.36, 0.19), "motores": [(-0.44, 0.50), (0.44, 0.50)]},
    "specter": {"nucleo": (0.00, -0.42, 0.15), "motores": [(-0.13, 0.52), (0.13, 0.52)]},
    "aurora":  {"nucleo": (0.00, -0.26, 0.30), "motores": [(-0.20, 0.30), (0.20, 0.30)]},
    "quasar":  {"nucleo": (0.00, -0.44, 0.17), "motores": [(-0.26, 0.46), (0.26, 0.46)]},
    "nova":    {"nucleo": (0.00, -0.40, 0.16), "motores": [(-0.16, 0.56), (0.16, 0.56)]},
}
```

- `nucleo`: (x, y, radio) en unidades del radio del casco. La y es negativa
  hacia el morro.
- `motores`: la lista de (x, y) de las toberas.
- El `tamano` (32 por defecto) y el radio (0,30 del lienzo) se ajustan en
  `_dibujar_nave`.

Y las siluetas estan en `js/interface.js` (`const silhouettes = {...}`): si
cambia una silueta alli, el sprite cambia aqui.

## Cuando haya visto bueno

1. Se copian a `assets/sprites/source/`.
2. Se empaquetan con `exportar_atlas` (celda de 160 px, 3 columnas, 2 filas,
   el mismo diseno que `ships.png`).
3. Se regenera el HTML standalone y se prueba en el juego.

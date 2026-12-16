# Despliegue reproducible F3 — Relay Co-op (`server/`)

Esta guia cubre las dos rutas reproducibles para publicar el relay WebSocket de **Eco - Protocolo Kraken** sin tocar el cliente estatico offline. El proveedor, el plan y el dominio los decide el usuario antes de desplegar.

## Variables de entorno del servidor (`server/index.js`)

| Variable | Por defecto | Uso |
| --- | --- | --- |
| `HOST` | `127.0.0.1` | Usar `0.0.0.0` en Render o contenedores Docker. |
| `PORT` | `8787` | Puerto HTTP/WS (Render lo inyecta automaticamente). |
| `MP_MAX_ROOMS` | `200` | Limite simultaneo de salas en memoria. |
| `MP_LOG` | `1` | `0` desactiva logs JSON de sala. |
| `TLS_CERT` / `TLS_KEY` | *(vacio)* | Rutas a certificado y llave PEM si el proceso termina TLS directamente (`wss://`). |

Endpoints de operacion:
- `GET /healthz` -> `{ ok, rooms, connections, tick }` (`200 OK`).
- `GET /metrics` -> contadores de conexiones, mensajes, terminaciones por heartbeat, `shutdowns` y `lastTickDurationMs`.

---

## Opcion A — Render (`render.yaml`)

1. Conecta el repositorio en Render como **Blueprint** apuntando a `render.yaml` (o Web Service con `Root Directory: server`).
2. `render.yaml` configura `HOST=0.0.0.0`, `healthCheckPath: /healthz`, `npm ci --omit=dev` y `node index.js`.
3. Render termina TLS automaticamente y expone `wss://<tu-servicio>.onrender.com`.
4. Conecta el juego pasando `?mp=host&mpServer=wss://<tu-servicio>.onrender.com` (y el invitado `?mp=join&code=XXXXXX&mpServer=wss://<tu-servicio>.onrender.com`).

*(Coste/plan: el `plan: starter` en `render.yaml` es referencia; el usuario elige el plan o servicio final. El plan gratuito suspende el proceso por inactividad).*

---

## Opcion B — Contenedor Docker + Dominio propio y TLS

### 1. Construir y arrancar el contenedor

```bash
cd server
docker build -t eco-kraken-relay .
docker run -d --name kraken-relay --restart unless-stopped \
  -p 127.0.0.1:8787:8787 \
  -e HOST=0.0.0.0 \
  eco-kraken-relay
```

### 2. Proxy inverso con TLS automatico (Caddy recomendado)

Ejemplo de `Caddyfile` para terminar TLS (Let's Encrypt) y reenviar WebSocket al contenedor:

```caddyfile
coop.tudominio.com {
  reverse_proxy 127.0.0.1:8787
}
```

Caddy gestiona el certificado y las cabeceras `Upgrade: websocket` automaticamente.

### 3. Alternativa sin proxy: TLS directo en Node

Si prefieres exponer Node directamente con certificados propios (p. ej. Certbot):

```bash
HOST=0.0.0.0 PORT=443 \
TLS_CERT=/etc/letsencrypt/live/coop.tudominio.com/fullchain.pem \
TLS_KEY=/etc/letsencrypt/live/coop.tudominio.com/privkey.pem \
node server/index.js
```

---

## Verificacion post-despliegue y plan de caida

1. Comprobar salud: `curl https://coop.tudominio.com/healthz` -> `{"ok":true,...}`.
2. Ejecutar soak test contra local antes de publicar: `cd server && node test/soak-f3.test.js --hours=1`.
3. **Plan de caida**: si el relay cae o no hay red, el cliente de Eco - Protocolo Kraken sigue funcionando 100% offline en `index.html` y en el build autonomo de `dist/`.

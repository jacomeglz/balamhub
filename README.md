# Balam Hub — balamhub.com

Landing estática de Balam Hub y punto de entrada del dominio. Corre en **Cloudflare Workers** (plan gratuito) con archivos estáticos.

| Dirección | Qué pasa |
|---|---|
| `balamhub.com/` | Landing (`public/index.html`) |
| `balamhub.com/python/…` | Python Hyper Cheat Sheet, servida por el Worker `python-hyper-cheatsheet` (service binding `PHCS`) |
| `balamhub.com/python` | 301 a `/python/` |
| `python.balamhub.com/…` | 301 a `balamhub.com/python/…` |
| `www.balamhub.com/…` | 301 a `balamhub.com/…` |

Toda la lógica está en `src/worker.js` (unas 40 líneas). No hay build: lo que está en `public/` es lo que se publica.

## Editar la landing

- Texto y tarjetas de proyectos: `public/index.html`. Cada tarjeta lleva **estado** (Exploración, Prototipo, En uso, Archivado) y **fecha de actualización**, como pide el manual. Actualízalas a mano al publicar cambios.
- Logo: SVG calcados del PNG del manual de identidad, en `brand/` (isotipo, horizontal y horizontal para fondo oscuro; el texto "Balam Hub" está en Montserrat Bold convertida a trazos). En la landing el isotipo va en línea dentro de `public/index.html` y toma sus colores de las variables CSS, así cambia solo entre modo claro y oscuro. `public/favicon.svg` es el isotipo blanco sobre #171717.

## Aviso de privacidad

- Aviso integral: `public/privacidad/index.html` (cubre la landing y las utilidades bajo el dominio, como `/python/`). Página sobria: una sola fuente y sin negritas.
- Aviso simplificado (banner discreto abajo): `public/aviso.css` + `public/aviso.js`, y el bloque `#bh-aviso` en `public/index.html`. La PHCS carga los mismos archivos desde `/aviso.css` y `/aviso.js`, y comparte la marca de "visto" (`balamhub-aviso-visto-v1`), así que cerrarlo en un lado lo cierra en los dos.
- **Datos del responsable fuera del repo:** el Worker rellena los elementos `data-resp="nombre|domicilio|correo"` con las variables `RESPONSABLE_NOMBRE`, `RESPONSABLE_DOMICILIO` y `RESPONSABLE_CORREO`. Captúralas en Cloudflare → Workers & Pages → `balamhub` → Settings → Variables and Secrets (tipo *Secret*, para que ningún deploy las borre). Si faltan, la página muestra `[pendiente]`. Para local, copia `.dev.vars.example` como `.dev.vars`.
- Si el aviso cambia de forma importante: actualiza la fecha en la página y sube la versión de la clave en `aviso.js` para que el banner se vuelva a mostrar.

## Imágenes para compartir (og:image)

Vista previa de 1200×630 que muestran WhatsApp, LinkedIn, X y Facebook al compartir un enlace. Los PNG viven en `public/og/` y se generan a partir de plantillas HTML en `og/` (fuentes Montserrat y JetBrains Mono de Google Fonts, logo de `brand/`).

| Imagen | Páginas |
|---|---|
| `og/balamhub.png` | `/` y `/privacidad/` |
| `og/servicios-es.png` | `/servicios-ingenieria/` |
| `og/servicios-en.png` | `/en/engineering-services/` |

Para regenerarlas después de cambiar una plantilla (Playwright no es dependencia del sitio; se usa solo aquí):

```bash
npx -y playwright@1 install chromium   # una sola vez
NODE_PATH=$(npm root -g) node og/generar.mjs   # o con playwright instalado en el proyecto
```

Después de publicar, si una red social sigue mostrando la vista previa vieja, se refresca con su depurador (Facebook Sharing Debugger o LinkedIn Post Inspector).

## Probar en local

```bash
npm install
# Las dos apps juntas (requiere el repo python-hyper-cheatsheet al lado y `npm run build` en él):
npx wrangler dev -c wrangler.jsonc -c ../python-hyper-cheatsheet/wrangler.jsonc
```

## Costo

Cero con el plan gratuito de Workers: 100,000 peticiones al día. Como el Worker corre primero en cada petición (`run_worker_first`), cada archivo cuenta como una. Si algún día se acerca al límite, se puede quitar `run_worker_first` y mover las redirecciones de subdominio a Redirect Rules.

---

## Puesta en marcha en Cloudflare (una sola vez)

Orden importante: **primero la PHCS, luego Balam Hub**, porque el Worker de Balam Hub se conecta al de la PHCS y falla si este no existe.

### 1. Mover el dominio a Cloudflare

1. En dash.cloudflare.com → **Add a domain** → `balamhub.com` → plan **Free**.
2. Cloudflare importa los registros DNS actuales. Revisa la lista.
3. Copia los dos *nameservers* que te da y cámbialos en el registrador donde compraste el dominio. Espera el correo de "active" (de minutos a unas horas).
4. Ya activo, en **DNS → Records** borra los registros `A`/`AAAA`/`CNAME` de `balamhub.com`, `www` y `python` que apuntan a Vercel. Los creará Cloudflare solo en el paso 3. **No borres** registros `MX` ni `TXT` si ya usas correo con el dominio.

### 2. Publicar la Python Hyper Cheat Sheet

1. Fusiona el PR del repo `python-hyper-cheatsheet` que pone `base: '/python/'` y agrega `wrangler.jsonc`.
2. Cloudflare → **Workers & Pages → Create → Import a repository** → conecta GitHub → elige `python-hyper-cheatsheet`.
3. Configuración:
   - Project name: `python-hyper-cheatsheet` (tiene que ser exactamente este nombre)
   - Build command: `npm run build`
   - Deploy command: `npx wrangler deploy`
4. **Deploy**. Desde ahí, cada push a `main` se publica solo, y cada rama tiene versión de vista previa.

> Su URL `*.workers.dev` muestra la página en blanco: es normal, porque la app espera vivir en `/python/`. Se ve completa en `balamhub.com/python/`.

### 3. Publicar Balam Hub

1. Cloudflare → **Workers & Pages → Create → Import a repository** → elige `balamhub`.
2. Configuración:
   - Project name: `balamhub`
   - Build command: *(vacío)*
   - Deploy command: `npx wrangler deploy`
3. **Deploy**. `wrangler.jsonc` ya declara los dominios `balamhub.com`, `www.balamhub.com` y `python.balamhub.com`, así que Cloudflare crea los DNS y los certificados solo.
4. Revisa en **Settings → Domains & Routes** del Worker `balamhub` que aparezcan los tres dominios como *Active*.

### 4. Correo de contacto (gratis)

1. Cloudflare → `balamhub.com` → **Email → Email Routing** → activar (agrega los registros MX que pida).
2. Crea la dirección `hola@balamhub.com` y reenvíala a tu correo personal. Confirma desde el correo que te llega.

### 5. Comprobar

- `https://balamhub.com` muestra la landing.
- `https://balamhub.com/python/` muestra la PHCS (y al recargar en cualquier sección sigue cargando).
- `https://python.balamhub.com` te lleva a `balamhub.com/python/`.
- `https://www.balamhub.com` te lleva a `balamhub.com`.

### 6. Apagar Vercel

Cuando todo lo anterior funcione: en Vercel quita el dominio del proyecto y después borra o pausa el proyecto.

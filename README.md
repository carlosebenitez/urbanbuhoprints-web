# Urban Buho Prints — Catálogo

Sitio estático del catálogo de **Urban Buho Prints** (bolsos rígidos en PETG, charms, pines y
figuras articuladas impresas en 3D en Medellín), construido con [Astro](https://astro.build) y
desplegado automáticamente en GitHub Pages con dominio propio.

- **Producción:** https://urbanbuhoprints.com
- **Repositorio:** https://github.com/carlosebenitez/urbanbuhoprints-web
- **Rama de deploy:** `main`
- **Salida del build:** `dist/` (no se commitea)
- **Administración:** `https://urbanbuhoprints.com/admin/`

> [!WARNING]
> ### ⚠️ HAY DOS DESPLIEGUES INDEPENDIENTES
> **`git push` a GitHub NO publica el Worker de Cloudflare.** El sitio Astro se despliega solo con
> GitHub Actions, pero el Worker OAuth (`cloudflare/urban-buho-admin-auth.js`) solo cambia cuando
> entras a Cloudflare → **Edit code** → **Deploy** en **Production**. Si el login vuelve al inicio,
> lo primero que debes revisar es que el Worker activo sea la versión nueva.

---

## Administración de catálogo

El panel privado vive en `/admin/` y usa:

- **Decap CMS** para editar productos y categorías.
- **GitHub** para guardar los cambios en `main`.
- **Cloudinary** (`dgfmwanp`) para imágenes y videos multimedia.
- **Cloudflare Worker** para el inicio de sesión OAuth:
  `https://urban-buho-admin-auth.carlosebenitez.workers.dev`.

El Worker se publica desde `cloudflare/urban-buho-admin-auth.js`. Sus variables secretas deben
configurarse en Cloudflare, nunca en este repositorio:

```text
GITHUB_CLIENT_ID
GITHUB_CLIENT_SECRET
ALLOWED_ORIGIN=https://urbanbuhoprints.com
```

La aplicación OAuth de GitHub debe usar como callback:

```text
https://urban-buho-admin-auth.carlosebenitez.workers.dev/callback
```

El catálogo vive en `src/data/productos/`, con **un archivo JSON por producto**. El nombre del
archivo y la URL pública se derivan del campo `nombre`, y el workflow de publicación los mantiene
sincronizados automáticamente. Decap CMS lo administra como colección de carpeta, así que la lista
del panel se puede buscar y filtrar por categoría, y al abrir una ficha solo se edita ese producto.
Las categorías editables viven en `src/data/categorias/`.

### 0.1 Configuración completa del panel administrativo

#### Paso 1: crear la OAuth App en GitHub

En GitHub ve a **Settings → Developer settings → OAuth Apps → New OAuth App** y usa:

```text
Application name: urban-buho-prints
Homepage URL: https://urbanbuhoprints.com
Authorization callback URL:
https://urban-buho-admin-auth.carlosebenitez.workers.dev/callback
```

No uses una GitHub App ni cambies la callback por la URL de `/admin/`. La callback debe coincidir
exactamente, incluyendo `https` y `/callback`.

Después de crearla:

1. Copia el **Client ID**.
2. Genera un **Client Secret** nuevo.
3. No guardes el secreto en Git ni lo compartas en capturas o mensajes.

#### Paso 2: configurar el Worker en Cloudflare

Abre **Workers & Pages → urban-buho-admin-auth → Settings → Variables and Secrets**. En el
entorno **Production**, crea:

| Nombre | Valor | Tipo |
| --- | --- | --- |
| `GITHUB_CLIENT_ID` | Client ID de GitHub | Text |
| `GITHUB_CLIENT_SECRET` | Client Secret de GitHub | Secret/Encrypted |
| `ALLOWED_ORIGIN` | `https://urbanbuhoprints.com` | Text |

No escribas comillas, espacios ni `=` en los nombres. Guarda las variables y pulsa **Save and
deploy**.

#### Paso 3: publicar el código del Worker

El código fuente está en `cloudflare/urban-buho-admin-auth.js`. Si se edita desde Cloudflare:

1. Abre **Edit code**.
2. Reemplaza todo el contenido por la versión de ese archivo.
3. Pulsa **Deploy** o **Save and deploy**, según la interfaz.
4. Confirma el despliegue si Cloudflare lo solicita.
5. Comprueba que el selector de Cloudflare muestre una nueva versión **Production / Active / Latest**.

> [!WARNING]
> ### ⚠️ GITHUB NO DESPLIEGA EL WORKER
> **Actualizar o hacer `push` de `cloudflare/urban-buho-admin-auth.js` en GitHub NO actualiza
> automáticamente el Worker activo.** Son dos despliegues separados: GitHub guarda el código y
> Cloudflare ejecuta lo que se publicó con **Deploy**.
>
> Para publicar un cambio del Worker:
>
> 1. Abre Cloudflare → **Workers & Pages → urban-buho-admin-auth → Edit code**.
> 2. Reemplaza todo el contenido con la versión del repositorio.
> 3. Pulsa **Deploy** / **Save and deploy** en el entorno **Production**.
> 4. Confirma que la versión quede **Active / Latest**.
>
> **Prueba rápida:** si `https://urban-buho-admin-auth.carlosebenitez.workers.dev/auth` responde con
> una redirección `302` directa a GitHub, Cloudflare sigue ejecutando una versión antigua y el login
> de Decap fallará.


La versión activa debe contener el handshake de Decap:

```js
const handshakeTimer = setInterval(sendHandshake, 250);
```

También debe usar `allowedOrigin` como destino del mensaje inicial y del mensaje final:

```js
window.opener.postMessage('authorizing:github', allowedOrigin);
```

El Worker debe leer las variables directamente desde `env`:

```js
const clientId = env.GITHUB_CLIENT_ID;
const clientSecret = env.GITHUB_CLIENT_SECRET;
const allowedOrigin = env.ALLOWED_ORIGIN;
```

#### Paso 4: comprobar el flujo OAuth

Primero abre esta URL en una pestaña nueva:

```text
https://urban-buho-admin-auth.carlosebenitez.workers.dev/auth
```

Primero debe mostrar brevemente `Conectando con GitHub...` cuando se abre desde Decap. Luego debe
redirigir a GitHub y la URL debe contener `client_id=`, `redirect_uri=` y `state=`. GitHub debe
mostrar autorización para **urban-buho-prints**.

Tras autorizar, el callback debe mostrar:

```text
Autorización completada. Esta ventana se cerrará.
```

No abras manualmente `/callback` ni reutilices un código OAuth: cada código es de un solo uso.

#### Paso 5: entrar y editar el catálogo

1. Abre `https://urbanbuhoprints.com/admin/`.
2. Pulsa **Login with GitHub**.
3. Autoriza una sola vez en la ventana emergente.
4. Espera a que la ventana se cierre y aparezca Decap CMS.
5. Edita productos o categorías.
6. Selecciona **Publish** y confirma el commit en la rama `main`.
7. Espera a que GitHub Actions publique el sitio.

Cada producto se guarda en su propio archivo dentro de `src/data/productos/` y las categorías en
`src/data/categorias/`. Las imágenes y videos se gestionan con Cloudinary; no se deben subir
secretos ni archivos multimedia pesados al repositorio.

En **Productos**, la vista de la colección funciona como un administrador de fichas:

- **Buscar** por nombre, categoría, material o cualquier texto guardado en la ficha.
- **Filtrar** con los botones de categoría (Bolsos PETG, Charms, Figuras, Calcas, Mecatrónica,
  Aesthetic Fidgets, Artesania Urbana).
- **Ordenar** por orden del catálogo, nombre o precio.
- **Paginar** el listado con **10**, **20** o **Todos**; el tamaño se recuerda en el navegador y
  debajo se muestran el rango visible, los números de página y las flechas anterior/siguiente.
- **Vista de tarjetas**: el botón de cuadrícula muestra cada producto con su **foto principal**
  (`photo`). La vista de lista sigue siendo la más compacta.
- Abrir una ficha: el editor de la derecha muestra **solo ese producto**.

La paginación del listado es una mejora del panel (`public/admin/pagination.js`, cargada desde
`public/admin/index.html`), porque Decap CMS no expone esta opción en `config.yml`. Solo actúa en
`#/collections/productos` y se oculta en las demás colecciones.

El campo **Orden en el catálogo** define la posición en la web (menor primero). Si agregas una
categoría nueva y quieres su botón de filtro en el panel, añade una línea en `view_filters` de
`public/admin/config.yml`; la búsqueda ya encuentra las fichas aunque la categoría no tenga botón.

#### URL pública, redirecciones y controles

La URL pública de cada producto se genera a partir del campo **Nombre** (`/productos/<slug>/`,
en minúsculas, sin tildes ni signos y con guiones). Por eso, si corriges o cambias el nombre de una
ficha existente, la web publica la nueva URL y las tarjetas apuntan automáticamente a ella.

Decap CMS usa el nombre del archivo JSON como identificador de la ficha en el panel
(`/admin/#/collections/productos/entries/<slug>`). Por eso el archivo también debe llamarse igual
que el slug público:

- Antes del build, el workflow ejecuta `scripts/sincronizar-productos.mjs`. Si el campo **Nombre**
  no coincide con el nombre del archivo, lo renombra a `src/data/productos/<slug>.json` y hace
  commit del cambio. Así la dirección de la ficha en el panel y la URL pública siempre coinciden.
- Cada nombre anterior queda como alias en `src/data/redirecciones-productos.json`
  (`"url-anterior": "slug-actual"`). Las URLs antiguas redirigen a la URL canónica y no aparecen en
  el sitemap.
- Si una pestaña antigua del panel vuelve a crear el archivo con un nombre anterior, el
  sincronizador lo reconoce porque ese nombre ya es un alias: conserva la versión modificada más
  recientemente en el archivo canónico, elimina el duplicado y publica todo en el mismo despliegue.
  Aun así, después de cambiar el nombre de un producto conviene recargar `/admin/` con **Ctrl + F5**.
- Si dos productos **distintos** usan el mismo nombre, el sincronizador no adivina: detiene el
  proceso con un mensaje claro. En ese caso deja una sola ficha para ese producto.
- Las redirecciones son páginas estáticas con `meta refresh` y `canonical` que Astro genera desde
  `astro.config.mjs`.
- Para crear una pieza nueva usa siempre **+ Producto** (o **Nuevo producto**) en el panel. No
  reemplaces ni dupliques una ficha existente con el mismo nombre.
- La configuración global `slug` de Decap usa `encoding: ascii`, `clean_accents: true` y
  `sanitize_replacement: '-'` para que los archivos nuevos se creen con el mismo formato canónico.

El flujo de publicación incluye tres controles automáticos:

1. `scripts/sincronizar-productos.mjs` (primer paso del workflow): renombra archivos cuyo nombre no
   coincide con el slug del producto, actualiza alias y consolida una pestaña antigua que haya
   recreado un alias.
2. `scripts/validar-catalogo.mjs` (antes del build y en `npm run check`): valida el JSON, los campos
   obligatorios, que las categorías existan y que no haya nombres, URLs ni redirecciones duplicadas.
3. `scripts/verificar-build.mjs` (después del build): comprueba que todas las páginas canónicas
   existan, que cada redirección apunte a su destino y que no queden enlaces internos rotos.

> [!IMPORTANT]
> **Subir foto o video en `/admin/` no edita el código del sitio.** Decap crea un commit con la URL
> de Cloudinary y GitHub Actions reconstruye la página. Si el panel confirma el guardado pero la web sigue
> igual, abre la pestaña **Actions** del repositorio: casi siempre el job **Build** falló y la página
> que ves sigue siendo la última versión publicada correctamente.

La configuración de Cloudinary debe mantener `multiple: false`: la imagen principal acepta un solo
archivo. Con `multiple: true`, Decap puede guardar `["url"]`; `src/lib/catalogo.ts` normaliza arrays
y arrays anidados, pero la configuración correcta evita selecciones múltiples accidentales.

#### Tamaños y recorte 4:5

El sitio sirve las imágenes con la plantilla de Cloudinary `recorte_4_5_cb1cf8_644668`
(`t_recorte_4_5_cb1cf8_644668,f_auto,q_auto`), que entrega todo en **4:5** y elimina las bandas. Los videos
usan `c_fill,ar_4:5,w_1080,du_20`, salida **1080 × 1350 px**, **máximo 20 segundos** con `du_20`
(recorte automático), logo **Urban Buho Prints** y `f_auto,q_auto`. El logo remoto `public/logo.png`
se sirve en `https://urbanbuhoprints.com/logo.png`; su URL en base64 se pasa con `l_fetch`, y la capa
usa `w_204` (logo **1.7×** respecto al `w_120` anterior), `fl_layer_apply`, `g_north_east`, `x_24`,
`y_24`. Si se cambia la plantilla, actualizar `PLANTILLA_IMAGEN` / `PLANTILLA_VIDEO` en
`src/lib/catalogo.ts`.

| Medio | Proporción | Tamaño recomendado |
| --- | --- | --- |
| Fotos | 4:5 | 1600 × 2000 px (mínimo 1000 × 1250) |
| Videos | 4:5 | 1080 × 1350 px, MP4 H.264, máx. 20 s en salida; Cloudinary recorta automáticamente, ≤ 30 MB |

Las tarjetas del catálogo y del lookbook conservan la lámina editorial sobre la foto: franjas,
número de pieza, categoría, material y precio. Ese tratamiento vive en
`src/components/ProductMedia.astro` y se aplica también a las fotos reales.

#### Categorías administrables y múltiples

Las categorías se editan en la colección **Categorías** del panel. Cada categoría es un archivo
independiente en `src/data/categorias/<slug>.json` con `nombre`, `orden` y `descripcion`. El nombre
del archivo es solo el slug del archivo; los productos se relacionan por el valor `nombre`. El panel
permite crear categorías, buscar por nombre, ordenar y editar una ficha sin tocar las demás.
**Orden** define su posición en el catálogo (menor primero).

En cada producto, el campo **Categorías** es una selección múltiple que toma los nombres disponibles:
no permite escribir texto libre y una misma pieza puede pertenecer a varias categorías. Los productos
guardan `categorias: ["Bolsos PETG", "Charms"]`. Si renombras una categoría, actualiza también los
productos que la usaban. `src/lib/catalogo.ts` sigue aceptando el formato antiguo `categoria: "..."`
para no romper datos previos. Una categoría nueva se puede elegir en los productos después de
recargar `/admin/` (`Ctrl + F5`), porque el panel carga las categorías al abrirse. Para añadir su
chip de filtro en la lista de **Productos**, inclúyela también en `view_filters` de
`public/admin/config.yml`.

### 0.2 Base de conocimiento: errores frecuentes

> [!CAUTION]
> **El error más común del panel es este:** el código nuevo está en GitHub pero Cloudflare sigue
> ejecutando un Worker antiguo. Antes de tocar OAuth, Decap o GitHub, confirma que el Worker en
> **Production** sea la última versión desplegada con **Deploy**.

| Mensaje o síntoma | Causa probable | Solución |
| --- | --- | --- |
| Pantalla blanca en `/admin/` | CDN incorrecto o fallo de carga de Decap | Revisar `public/admin/index.html`, usar el CDN publicado de Decap y hacer recarga fuerte (`Ctrl + F5`). |
| GitHub vuelve a pedir login | El Worker no envía `postMessage` al popup | Publicar la versión actual de `cloudflare/urban-buho-admin-auth.js`. |
| El popup queda en `Conectando con GitHub...` | El Worker activo no tiene el handshake de Decap o usa destinos `postMessage` incorrectos | Verificar `handshakeTimer`, `event.origin === allowedOrigin` y `postMessage(..., allowedOrigin)`. Después hacer **Deploy** en Production. |
| El código de GitHub está actualizado pero la web no cambia | GitHub y Cloudflare tienen versiones independientes | Actualizar y desplegar manualmente el Worker en Cloudflare; comprobar la versión **Active / Latest**. |
| `Faltan variables GITHUB_CLIENT_ID...` | Las variables no están en Production o no se desplegaron | Revisar **Variables and Secrets → Production** y pulsar **Save and deploy**. |
| `No fue posible autenticar... bad_verification_code` | Código OAuth expirado o reutilizado | Cerrar ventanas, volver a `/admin/` y comenzar un login nuevo. |
| `respuesta inválida` | El Worker está ejecutando una versión antigua o GitHub respondió algo inesperado | Volver a publicar el Worker y revisar el mensaje HTTP completo. |
| `HTTP 429` / `Access to this site has been restricted` | GitHub limitó temporalmente los intentos | Esperar 10–15 minutos sin reintentar y luego hacer un único login nuevo. |
| GitHub muestra `Oops` o 404 en `/login/oauth/authorize` | La autorización se abrió sin parámetros | Probar directamente `/auth`; la redirección debe incluir `client_id`, `redirect_uri` y `state`. |
| `Respuesta no JSON de GitHub` | Endpoint, Client ID o solicitud OAuth incorrectos | Confirmar el Client ID, el secreto de la misma OAuth App y la callback exacta. |
| Callback no cierra la ventana | `ALLOWED_ORIGIN` no coincide | Debe ser exactamente `https://urbanbuhoprints.com`, sin `/` final. |
| El panel guarda pero el sitio no cambia | GitHub Actions todavía está compilando | Revisar la acción de deploy y esperar a que termine; después limpiar caché con `Ctrl + F5`. |
| El panel confirma el guardado con foto/video nuevo pero la web no cambia y Actions muestra rojo | Build fallido por una forma de datos inesperada (por ejemplo `photo: ["url"]` o `galeria` con arrays anidados) | Abrir el job fallido, corregir el archivo del producto en `src/data/productos/` a `photo: "url"` y `galeria: ["url"]`, y mantener `multiple: false` en `config.yml`. |
| `The "path" argument must be of type string. Received an instance of Array` | Decap guardó la imagen principal como array | Es el error anterior: revisar `media_library.config.multiple` y normalizar el producto afectado. |
| Cloudinary no aparece | Configuración incorrecta en `public/admin/config.yml` | Verificar `cloud_name: dgfmwanp`, `api_key` y que el preset/biblioteca estén habilitados en Cloudinary. |

#### Reglas de diagnóstico

- No compartir nunca `GITHUB_CLIENT_SECRET`.
- No probar repetidamente el mismo callback: los códigos expiran y son de un solo uso.
- **Regla de oro: `git push` no publica el Worker.** Después de cada cambio en
  `cloudflare/urban-buho-admin-auth.js` hay que hacer **Deploy** en Cloudflare **Production**.
- Antes de cambiar código, comprobar si el Worker está en **Production / Latest**.
- Para verificar el despliegue real, abrir `/auth`: la respuesta activa debe mostrar `Conectando con
  GitHub...`; una respuesta `302` directa indica código antiguo.
- Si GitHub muestra un error, copiar solo la URL y el mensaje visible; no publicar tokens ni secretos.
- Los cambios en el repositorio no se deben publicar con `git push` sin confirmación explícita del
  propietario.

## 1. Requisitos

| Herramienta | Versión mínima | Para qué |
| --- | --- | --- |
| Node.js | 24 LTS (Astro 7 exige ≥ 22.23.4) | compilar el sitio |
| npm | incluido con Node | instalar dependencias |
| Git | cualquiera reciente | versionar y hacer push |

### 1.1 Instalar Node en Windows (esta máquina)

En esta máquina ya está instalado **Node v26.14.0 / npm 11.21.3**, que cumple el mínimo de Astro 7.
Si hay que reinstalarlo o montarlo en otro equipo, en PowerShell:

```powershell
winget install --id OpenJS.NodeJS.LTS -e --source winget --accept-source-agreements --accept-package-agreements
```

- Acepta el aviso de UAC si aparece.
- `--accept-source-agreements` evita el prompt de términos/región que rompe a winget en modo no interactivo.
- Con un Node anterior a **22.23.4**, `astro build` falla aunque `npm install` termine bien.

Luego **cierra todas las terminales** (y la ventana del editor si ejecutas ahí dentro) y abre una
nueva. El PATH recién queda disponible en procesos nuevos. Verifica:

```powershell
node -v
npm -v
```

Si siguen sin aparecer, refresca el PATH solo para esa sesión:

```powershell
$env:Path = [Environment]::GetEnvironmentVariable("Path","Machine") + ";" + [Environment]::GetEnvironmentVariable("Path","User")
node -v
```

**Alternativa sin winget:** descargar el instalador **LTS Windows Installer (64-bit)** desde
https://nodejs.org y ejecutarlo con las opciones por defecto.

**macOS / Linux:** instalar con `brew install node` o el gestor de la distro. No aplican los pasos
de PowerShell de abajo.

### 1.2 Desbloquear npm en PowerShell

Windows suele traer la política de ejecución en `Restricted`, y PowerShell intenta correr
`npm.ps1`, que es un script. Error típico:

```text
npm : No se puede cargar el archivo ...\npm.ps1 porque la ejecución de scripts está deshabilitada
```

Solución (una sola vez, **no requiere admin**):

```powershell
Set-ExecutionPolicy -Scope CurrentUser -ExecutionPolicy RemoteSigned
```

Si prefieres no tocar la política, usa siempre `npm.cmd` en lugar de `npm`:

```powershell
npm.cmd install
npm.cmd run build
```

---

## 2. Poner el proyecto a andar

```powershell
cd E:\urbanbuhoprints-web\urbanbuhoprints-web
npm install
npm run dev
```

- `npm install` tarda la primera vez y genera **`package-lock.json`**. Ese archivo **debe
  commitearse**: es lo que permite que el workflow use `npm ci` y builds reproducibles.
- `npm run dev` levanta `http://localhost:4321` con recarga en caliente.

### Scripts disponibles

| Comando | Qué hace |
| --- | --- |
| `npm run dev` | servidor de desarrollo en `localhost:4321` |
| `npm run build` | valida el catálogo, genera `dist/` y verifica enlaces/redirecciones |
| `npm run preview` | sirve `dist/` tal como quedará publicado |
| `npm run check` | validación del catálogo + chequeo de tipos/errores de Astro |
| `npm run astro -- <cmd>` | CLI de Astro (`astro add`, `astro info`, etc.) |

Antes de cada push conviene:

```powershell
npm run check
npm run build
npm run preview
```

---

## 3. Estructura del proyecto

```text
astro.config.mjs                  configuración de Astro (site, sitemap, redirecciones)
package.json                      dependencias y scripts
tsconfig.json                     TypeScript en modo strictest
README.md                         este archivo

scripts/
  sincronizar-productos.mjs       sincroniza nombre de archivo y slug público; consolida alias
  validar-catalogo.mjs            control previo al build (datos, slugs, redirecciones)
  verificar-build.mjs             control posterior al build (páginas y enlaces)

src/
  data/productos/*.json           una ficha por producto (FUENTE DE VERDAD)
  data/categorias/*.json          una ficha por categoría editable
  data/redirecciones-productos.json  alias de URLs anteriores -> slug canónico actual
  lib/catalogo.ts                 tipos, precios COP, WhatsApp, rutas
  lib/slug-producto.mjs           regla única para derivar la URL del nombre
  layouts/BaseLayout.astro        head, SEO, Open Graph, header y footer
  components/ProductCard.astro    tarjeta reutilizable de producto
  pages/
    index.astro                   home + catálogo con filtro por categoría
    productos/index.astro         listado completo agrupado por categoría
    productos/[slug].astro        ficha de producto generada con getStaticPaths
    404.astro                     página no encontrada

public/
  CNAME                           urbanbuhoprints.com (se copia a dist/ en cada build)
  .nojekyll                       evita el procesado Jekyll de GitHub Pages
  robots.txt                      allow + referencia al sitemap
  favicon.svg                     respaldo del logo en el header (ya no es el icono de pestaña)
  favicon.ico                     icono de pestaña 32×32 generado desde el logo
  logo.png                        logo original de la compañía (1600×1194, master)
  logo-512.png                    recorte cuadrado para apple-touch-icon / og:image
  logo-192.png                    recorte para header y footer
  logo-32.png                     favicon PNG
  productos/                      imágenes de producto + placeholder.svg

.github/workflows/deploy.yml      build + deploy a GitHub Pages
```

---

## 4. Configuración de Astro

`astro.config.mjs`:

```js
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

export default defineConfig({
  site: 'https://urbanbuhoprints.com',
  output: 'static',
  trailingSlash: 'ignore',
  integrations: [sitemap()],
});
```

Puntos importantes:

- **`site`** debe ser el dominio final. Se usa para canonical, Open Graph, sitemap y JSON-LD.
- **Sin `base`**: el sitio vive en la raíz del dominio (`https://urbanbuhoprints.com/`). Si algún
  día se publica en `usuario.github.io/repo/`, habría que añadir `base: '/repo'` y prefijar las
  rutas de assets.
- **`output: 'static'`**: todo se prerenderiza; el filtro del catálogo corre en el navegador con
  un `<script>` normal, sin framework de cliente.
- **`trailingSlash: 'ignore'`**: los enlaces internos usan `/productos/slug/`, que es lo que genera
  GitHub Pages por defecto (`build.format: 'directory'`).
- **`@astrojs/sitemap`** genera `sitemap-index.xml` a partir de `site`; `robots.txt` lo referencia.

### 4.1 Estilo, paleta y tipografía

El sitio sigue un lenguaje **editorial / brutalista** inspirado en `loftme.co`: tipografía
condensada en mayúsculas, retícula visible, separadores `//`, bordes rectos, imágenes a sangre
y bloques de papel claro sobre fondo oscuro. La diferencia es que aquí el neón nace del propio
logo (anillo cian, "PRINTS" magenta), no de una paleta importada.

| Token | Hex | Uso |
| --- | --- | --- |
| `--bg` | `#0A0A0A` | fondo base |
| `--bg-2` | `#111110` | superficies y tarjetas |
| `--paper` | `#EFECE4` | bloque claro del taller y hover de botones |
| `--text` | `#F2F0EA` | texto principal |
| `--muted` | `#9B968D` | texto secundario |
| `--line` | `rgba(242,240,234,.16)` | retícula, bordes y separadores |
| `--line-strong` | `rgba(242,240,234,.42)` | contornos de énfasis y títulos huecos |
| `--cyan` | `#35E7F2` | respaldo gráfico (posters, resplandores) |
| `--magenta` | `#FF2E9A` | acento primario: CTAs, `//`, índices, precios |
| `--violet` | `#8B5CF6` | profundidad en posters y detalles |
| `--lime` | `#C6FF3D` | micro-acento puntual |

Reglas de aplicación:

- **Monocromo primero**: el sitio es casi blanco y negro; el color entra en dosis pequeñas
  (índices, `//`, un borde, un resplandor), nunca en párrafos ni fondos grandes.
- **Magenta = acción**: botón de WhatsApp, pestaña activa, flechas y numeración.
- **Títulos huecos** (`-webkit-text-stroke`) para la segunda línea del hero y del 404.
- **Sin sombras suaves ni píldoras**: esquinas rectas, bordes de 1 px y mucho aire.
- **Tipografía**: **Barlow Condensed** (400–700) para títulos, botones, etiquetas y metadatos;
  **Inter** para párrafos y descripciones.
- **Marquesinas**: cinta superior con datos del taller y banda tipográfica bajo el hero; ambas
  se detienen con `prefers-reduced-motion`.

### 4.2 Logo y favicon

- El logo original vive en **`public/logo.png`** (1600×1194). De ahí se generaron versiones
  cuadradas recortando el emblema al centro:
  - `public/logo-192.png` → header y footer (77 KB)
  - `public/logo-512.png` → `apple-touch-icon` y `og:image` por defecto
  - `public/logo-32.png` → favicon PNG de respaldo
- El header y el footer lo muestran en un círculo con anillo cian; si falta algún archivo, hacen
  fallback a `/favicon.svg`.
- `public/favicon.ico` (32×32) y los PNG son los iconos declarados en el `<head>`; el `.ico` cubre
  la petición automática de `/favicon.ico` de algunos navegadores. Las URLs llevan `?v=2` para
  romper la caché de favicons, que es muy agresiva.
- `public/favicon.svg` ya no se declara como icono (el navegador prefería el SVG y mostraba la
  marca mínima en vez del logo); queda solo como respaldo del `<img>` del header.
- Si cambias el logo: reemplaza `public/logo.png` y vuelve a generar los tamaños (recorte cuadrado
  centrado + `HighQualityBicubic`); no uses el original de 2.4 MB en el header.

### 4.3 Responsive y navegación móvil

| Rango | Comportamiento |
| --- | --- |
| ≥ 961 px | navegación horizontal completa |
| 401–960 px | marca + `MENÚ` (desplegable) + WhatsApp |
| ≤ 400 px | header de 60 px, marca y botón compactos para caber en 320 px |
| ≤ 900 px | ficha de producto en una columna, media limitada a 62vh |
| ≤ 560 px | footer en una columna |

Detalles de la navegación:

- El menú es un `<details>` nativo: funciona sin JavaScript y expone su estado al lector de pantalla.
  Un script lo cierra al tocar fuera, con `Escape` (devolviendo el foco al `summary`) y al elegir un
  enlace.
- Objetivos táctiles de **44 px** como mínimo en botones y enlaces del menú (`@media (pointer: coarse)`
  y header compacto).
- El header es sticky, así que todo destino con `id` usa `scroll-margin-top` (~80 px) para no quedar
  oculto debajo.
- `viewport-fit=cover` + `env(safe-area-inset-*)` en topbar, header y footer para muescas y esquinas
  redondeadas.
- Se respetan `prefers-reduced-motion` y `:focus-visible` (anillo cian) para navegación con teclado.
- Verificado sin desbordamiento horizontal en 320, 360, 390, 414, 480, 600, 768, 834, 1024 y 1280 px.

Compatibilidad de compilación: `astro.config.mjs` fija `vite.build.target` / `cssTarget` en
Safari 15, Chrome 100 y Firefox 100. Sin eso el minificador reescribe los `@media` a la sintaxis
moderna `(width<=400px)`, que **no** existe en iOS 15, y el layout móvil se rompe en esos teléfonos.
No quites esa configuración.

### 4.4 Imagen para compartir (OG)

`public/og-default.jpg` es la tarjeta de 1200×630 que aparece en WhatsApp, Instagram y X cuando se
comparte una página sin foto propia. Está construida con la misma tipografía, retícula y logo del
sitio. `BaseLayout.astro` la usa por defecto (`image = '/og-default.jpg'`) y cada ficha la reemplaza
por su primera foto disponible.

Si hay que regenerarla: mantén las medidas exactas 1200×630, menos de 300 KB (límite cómodo de
WhatsApp) y el texto principal dentro de los 100 px centrales de cada borde.

Regla de diseño del lookbook (`#lookbook` en la home): tres piezas de tres categorías distintas,
en retícula de 3 columnas con desplazamiento vertical escalonado; en tablet pasa a 2 columnas y en
móvil a 1, sin desplazamiento.

---

## 5. Catálogo: `src/data/productos/`

Cada producto es un archivo independiente: `src/data/productos/<slug>.json`. El nombre del archivo
se sincroniza con el campo `nombre` y define tanto la URL `/productos/<slug>/` como la dirección de
la ficha en el panel. Toda la tienda se administra desde el panel; no hay que tocar componentes para
agregar piezas.

### 5.1 Arquitectura comercial

Urban Buho Prints no se presenta únicamente como un servicio de impresión 3D. La oferta se
organiza en tres líneas, con públicos y llamadas a la acción diferentes:

1. **Accesorios 3D personalizados** — línea principal: lujos para motocicleta, bolsos 3D,
   charms, llaveros, pines y objetos personalizados.
2. **Calcas 3D en resina** — personalización visual para motocicletas, con fotos instaladas,
   compatibilidad y acabado confirmados antes de fabricar.
3. **Servicio técnico para mecatrónica** — prototipos, carcasas, soportes, repuestos y partes
   bajo especificación para estudiantes, makers, técnicos y pequeños proyectos.

Posicionamiento recomendado:

> **Accesorios 3D personalizados, calcas para moto y piezas técnicas hechas bajo pedido.**

La tecnología (`impresión 3D`) explica cómo se fabrica; el mensaje principal debe explicar para
quién es el producto y qué resuelve. En la comunicación local se pueden usar ambos términos:
**accesorios personalizados para motocicletas** y **lujos para moto**.

Reglas de experiencia:

- No mezclar la conversión B2C de accesorios con la cotización técnica B2B/maker.
- Usar WhatsApp con mensajes distintos por línea: accesorio/color, modelo de moto/medida o
  archivo/material/cantidad.
- No publicar precios técnicos inventados: las piezas de mecatrónica deben solicitar cotización.
- El fondo blanco documenta el producto; el fondo oscuro editorial conserva la identidad de marca.

Roadmap de esta arquitectura:

- [x] Presentar las tres líneas en la portada.
- [x] Separar el CTA de calcas: `Preguntar por mis Calcas`.
- [ ] Crear `/accesorios/`, `/calcas-resina/` y `/servicio-tecnico/`.
- [ ] Añadir `linea`, `subcategoria`, `personalizable` y `cotizable` al modelo de producto.
- [ ] Reemplazar conceptos por productos reales con precio, compatibilidad, medidas y fotos.

```json
{
  "nombre": "Bolso Buho One",
  "categorias": ["Bolsos PETG", "Charms"],
  "orden": 1,
  "material": "PETG",
  "produccion": "Bajo pedido · 3 a 7 días",
  "precioCop": 145000,
  "photo": "https://res.cloudinary.com/dgfmwanp/image/upload/c_limit,f_auto,q_auto,w_1600/v1796940974/buhobagOne.jpg",
  "galeria": ["https://res.cloudinary.com/dgfmwanp/image/upload/c_limit,f_auto,q_auto,w_1600/v1796941159/BuhoOne.webp"],
  "descripcion": "Estructura rígida impresa en PETG con acabado texturizado y herrajes reforzados."
}
```

| Campo | Tipo | Reglas |
| --- | --- | --- |
| `slug` | nombre del archivo | define la URL `/productos/<slug>/` y la ruta de la ficha en `/admin/`. Se deriva de `nombre` (minúsculas, sin tildes, con guiones) y el workflow lo mantiene sincronizado; no se edita en el panel. |
| `nombre` | string | título visible y usado en el mensaje de WhatsApp. |
| `categorias` | string[] | una o varias categorías administradas. Cada una crea su botón de filtro y su bloque en `/productos/`. |
| `orden` | number *(opcional)* | posición en el catálogo; menor aparece primero. Sin valor, va al final ordenado por nombre. |
| `material` | string | texto libre (`PETG`, `PLA`, `PLA / PETG`...). |
| `produccion` | string | texto editable por producto en **Producción**; valor inicial `Bajo pedido · 3 a 7 días`. |
| `precioCop` | number | entero sin puntos ni símbolos; se formatea a COP en pantalla. Con `0` se muestra «Precio a convenir». |
| `photo` | string | URL de Cloudinary o ruta absoluta en `public/`, por ejemplo `/productos/bolso-01.webp`. La clave se llama `photo` (no `imagen`) porque Decap solo usa como miniatura de tarjeta un campo con nombre reconocido: `image`, `photo`, `thumbnail`, `cover`, `picture`, etc. En el panel la etiqueta sigue siendo **Imagen principal**. |
| `galeria` | string[] *(opcional)* | fotos o videos adicionales de la ficha, en orden. Solo se muestran los medios disponibles. |
| `descripcion` | string | se usa en la tarjeta y en la ficha; también alimenta el JSON-LD. |

### Imágenes

- En el panel se suben a Cloudinary. También se pueden usar URLs remotas o archivos en
  `public/productos/` referenciados como `/productos/archivo.webp`.
- Formatos recomendados: **WebP** o JPG, verticales (4:5), ~1000×1250 px, < 200 KB.
- Si no hay fotos disponibles, la ficha muestra automáticamente **tres láminas tipográficas
  dummy** navegables (CSS puro, sin imágenes reales); el catálogo nunca queda con huecos rotos.
- `photo` cuenta como la primera foto. Para agregar una segunda o tercera agrega
  `"galeria": ["/productos/bolso-01-b.webp", "/productos/bolso-01-c.webp"]`.
  La ficha muestra un carrusel con flechas, contador, miniaturas, teclado y swipe táctil.
- También puedes agregar videos `.mp4`, `.webm` u `.ogg` en la misma galería:
  `"galeria": ["/productos/charm-buho-detalle.mp4"]`. El slider muestra controles de
  reproducción, autoplay, una miniatura identificada como video; permanece reproduciendo hasta pausa
  explícita o cambio a otra multimedia, sin pausar por scroll.
- Con una sola foto real se muestra una imagen fija, sin controles de carrusel. Las rutas locales
  que no existan en `public/` se ignoran automáticamente; las URLs remotas se muestran.
- La comprobación de archivos se hace con `process.cwd() + '/public'` en `src/lib/catalogo.ts`.
  **No** la cambies a `import.meta.url`: en build, Astro mueve el módulo y la ruta relativa
  apunta fuera del proyecto, así que las fotos se verían en `dev` pero no en producción.

### Recomendaciones para fotografía de producto

- El fondo blanco se usa para la **foto documental del producto**; el fondo negro editorial se
  conserva en el hero, el lookbook y el taller para no perder la identidad de Urban Buho Prints.
- Usa formato vertical **4:5** o cuadrado, con el producto centrado y margen visible alrededor.
- Mantén un blanco neutro, sin dominante azul, y una sombra de contacto suave que conserve el
  volumen de la pieza sin distraer.
- Para cada producto, intenta registrar tres vistas: frontal, detalle/lateral y una foto en uso.
  La primera funciona como imagen principal; las siguientes alimentan el carrusel.
- Mantén iluminación, distancia, encuadre y proporciones constantes entre productos.
- Exporta en **WebP o JPG optimizado**, idealmente por debajo de **200 KB** por imagen.
- El visor usa `object-fit: contain` sobre una superficie clara para mostrar la pieza completa sin
  recortarla. Las láminas dummy mantienen el tratamiento oscuro mientras no haya fotos.

### Categorías

La lista se administra en **Categorías** (`src/data/categorias/`). En cada producto, `categorias` guarda los nombres elegidos con el
selector múltiple del panel: no se escribe texto libre y un producto puede estar en varias
categorías a la vez. Si falta una categoría, créala primero en la colección **Categorías** y luego
márcala en los productos.

### WhatsApp

En `src/lib/catalogo.ts`:

```ts
export const WHATSAPP = '573162421063'; // formato internacional, sin + ni espacios
```

Cada tarjeta y ficha genera un enlace `wa.me` con el nombre y el precio ya escritos en el mensaje.

---

## 6. Rutas generadas

| Ruta | Archivo | Contenido |
| --- | --- | --- |
| `/` | `src/pages/index.astro` | hero, catálogo filtrable, lookbook, taller, cómo comprar |
| `/taller/` | `src/pages/taller.astro` | proceso, materiales, compromisos y ficha técnica |
| `/productos/` | `src/pages/productos/index.astro` | listado completo por categoría |
| `/productos/<slug>/` | `src/pages/productos/[slug].astro` | ficha con `getStaticPaths` y galería opcional |
| `/404.html` | `src/pages/404.astro` | página no encontrada |
| `/sitemap-index.xml` | integración sitemap | mapa del sitio |

`[slug].astro` genera una página estática por cada archivo de `src/data/productos/`; al guardar un
producto desde el panel, su URL se publica sin configuración adicional.

---

## 7. Workflow de GitHub Actions

Archivo: **`.github/workflows/deploy.yml`**

```yaml
name: Deploy Urban Buho Prints Catalog to GitHub Pages

on:
  push:
    branches: ["main"]
  workflow_dispatch:

permissions:
  contents: write
  pages: write
  id-token: write

concurrency:
  group: "pages"
  cancel-in-progress: false

jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - name: Checkout repository
        uses: actions/checkout@v7
        with:
          fetch-depth: 0

      # Astro 7 exige Node >= 22.23.4. Node 24 es la LTS actual.
      - name: Setup Node.js
        uses: actions/setup-node@v7
        with:
          node-version: "24"
          cache: "npm"

      # Mantiene el nombre de archivo igual al slug público y consolida una
      # pestaña antigua del panel si vuelve a crear un archivo ya renombrado.
      - name: Normalize product filenames
        shell: bash
        run: |
          set -euo pipefail
          for attempt in 1 2 3; do
            node scripts/sincronizar-productos.mjs
            if git diff --quiet -- src/data/productos src/data/redirecciones-productos.json \
              && [ -z "$(git ls-files --others --exclude-standard src/data/productos)" ]; then
              echo "Product files already normalized."
              exit 0
            fi
            git config user.name "github-actions[bot]"
            git config user.email "41898282+github-actions[bot]@users.noreply.github.com"
            git add -A src/data/productos src/data/redirecciones-productos.json
            git commit -m "Normaliza nombres de archivo de productos"
            if git push origin HEAD:main; then
              echo "Normalization commit pushed."
              exit 0
            fi
            echo "Push rejected; rebasing and retrying..."
            git fetch origin main
            git rebase origin/main
          done
          echo "Could not push normalized product files." >&2
          exit 1

      - name: Install dependencies
        run: npm ci

      - name: Build Astro catalog
        run: npm run build

      - name: Verify custom domain file
        run: test -f dist/CNAME && cat dist/CNAME

      - name: Upload artifact
        uses: actions/upload-pages-artifact@v5
        with:
          path: ./dist

  deploy:
    environment:
      name: github-pages
      url: ${{ steps.deployment.outputs.page_url }}
    runs-on: ubuntu-latest
    needs: build
    steps:
      - name: Deploy to GitHub Pages
        id: deployment
        uses: actions/deploy-pages@v5
```

Qué hace cada parte:

- **Triggers:** cada push a `main` y ejecución manual desde **Actions → Run workflow**.
- **Permisos:** `contents: write` permite al workflow hacer el commit de normalización de nombres de archivo; `pages: write` e `id-token: write` son obligatorios para el deploy oficial de Pages.
- **`Normalize product filenames`:** ejecuta `scripts/sincronizar-productos.mjs`. Si hay archivos por renombrar o un alias recreado por una pestaña antigua, hace commit y push a `main`. Si otro push llegó antes, se coloca sobre el último `main` y repite la normalización. El build usa ya los archivos normalizados. El push con `GITHUB_TOKEN` no dispara otro workflow.
- **Concurrency:** agrupa los deploys en `pages` y no cancela uno en curso, para no dejar el sitio a medias.
- **`Setup Node.js` con `node-version: "24"`:** Astro 7 exige Node ≥ 22.23.4. Con Node 20 el
  `npm install` pasa pero `astro build` falla. `cache: "npm"` usa `package-lock.json`.
- **`npm ci`:** instalación reproducible desde el lockfile. Si `package.json` y el lock se
  desincronizan, el job falla y hay que correr `npm install` en local y commitear el lock.
- **`Verify custom domain file`:** falla el job si `dist/CNAME` no existe, para no publicar sin dominio propio.
- **Artefacto:** sube `./dist` y `deploy-pages@v5` lo publica.
- **Versiones de actions:** `checkout@v7`, `setup-node@v7`, `upload-pages-artifact@v5` y
  `deploy-pages@v5` corren sobre Node 24, lo que elimina el warning de deprecación de Node 20.

---

## 8. Activar GitHub Pages

1. Entra al repo: **Settings → Pages**.
2. En **Build and deployment → Source**, selecciona **GitHub Actions** (no "Deploy from a branch").
3. En **Custom domain** deja `urbanbuhoprints.com` y pulsa **Save**. GitHub leerá también el
   `CNAME` del artefacto.
4. Espera la emisión del certificado y activa **Enforce HTTPS** (puede tardar unos minutos tras el
   primer deploy).

El primer deploy corre al hacer push a `main`. Si hiciste push antes de activar Pages, entra a
**Actions → Deploy Urban Buho Prints Catalog to GitHub Pages → Run workflow**.

### 8.1 DNS del dominio propio

En el proveedor de `urbanbuhoprints.com`:

| Tipo | Nombre | Valor |
| --- | --- | --- |
| A | `@` | `185.199.108.153` |
| A | `@` | `185.199.109.153` |
| A | `@` | `185.199.110.153` |
| A | `@` | `185.199.111.153` |
| CNAME | `www` | `carlosebenitez.github.io` |

- No deben quedar registros `A` o `AAAA` viejos apuntando a otro hosting.
- La propagación puede tardar desde minutos hasta algunas horas.
- GitHub redirige `www` al dominio apex automáticamente una vez validado.

### 8.2 Verificación post-deploy

- [ ] El job **build** pasó y `dist/CNAME` contiene `urbanbuhoprints.com`.
- [ ] El job **deploy** terminó en verde.
- [ ] `https://urbanbuhoprints.com` carga sin `www` y con candado.
- [ ] `https://www.urbanbuhoprints.com` redirige al dominio principal.
- [ ] `/productos/`, una ficha y una URL inexistente (404) responden bien.
- [ ] Los enlaces de WhatsApp abren el chat con el mensaje correcto.

---

## 9. Dominio personalizado y `CNAME`

- El archivo que se publica es **`public/CNAME`** (Astro copia `public/` a `dist/`), por eso el
  dominio sobrevive a cada build.
- El `CNAME` de la raíz del repo quedó como respaldo histórico; el que manda en el deploy es el de
  `public/`.
- **No borres `public/CNAME`.** Si desaparece, el sitio se publica en `carlosebenitez.github.io/urbanbuhoprints-web/`
  y el dominio propio deja de resolver.
- Si cambias de dominio: actualiza `public/CNAME`, `site` en `astro.config.mjs`, el `Sitemap:` de
  `public/robots.txt` y el Custom domain en Settings → Pages.

---

## 10. Flujo diario (agregar un producto)

1. En `/admin/`, abre **Productos** y pulsa **+ Producto**. El archivo se crea como
   `src/data/productos/<slug>.json` a partir del nombre; si editas una ficha existente, el workflow
   renombra el archivo automáticamente cuando cambia el campo **Nombre**. No edites una ficha
   existente para intentar crear un producto nuevo ni repitas nombres de productos.
2. Completa categorías, orden, material, producción, precio y descripción; sube la imagen principal
   y la galería desde Cloudinary. Guarda con **Publish**.
3. Alternativa manual: crea el archivo JSON con la misma forma. `photo` debe contener una URL
   de Cloudinary o una ruta `/productos/<archivo>`; si es local, copia el medio a `public/productos/`.
4. Prueba en local:

   ```powershell
   npm run dev
   ```

5. Revisa la tarjeta en `/`, la ficha en `/productos/<slug>/` y el botón de WhatsApp.
6. Si editaste a mano, haz commit y push:

   ```powershell
   git add .
   git commit -m "Agrega producto: <nombre>"
   git push origin main
   ```

7. Sigue el deploy en la pestaña **Actions** y valida en producción.

---

## 11. Problemas comunes

| Síntoma | Causa | Solución |
| --- | --- | --- |
| `npm : no se reconoce como nombre de un cmdlet...` | Node no está instalado o la terminal no tiene el PATH nuevo | instalar Node con winget/MSI y **abrir una terminal nueva**; refrescar PATH con el comando de §1.1 |
| `No se puede cargar el archivo ...npm.ps1 porque la ejecución de scripts está deshabilitada` | política de ejecución `Restricted` | `Set-ExecutionPolicy -Scope CurrentUser -ExecutionPolicy RemoteSigned` o usar `npm.cmd` |
| `npm ci can only install packages when your package.json and package-lock.json are in sync` | lockfile ausente o desactualizado | correr `npm install` en local y commitear `package-lock.json` |
| `npm install` pasa pero `astro build` falla con error de versión de Node | Astro 7 exige Node ≥ 22.23.4 y el runner usa Node 20 | en el workflow poner `node-version: "24"` (o ≥ 22.23.4) |
| Deploy falla en `Verify custom domain file` | falta `public/CNAME` en el build | restaurar `public/CNAME` con `urbanbuhoprints.com` |
| El sitio abre en `carlosebenitez.github.io/...` en vez del dominio | Pages sin Custom domain o CNAME ausente del artefacto | revisar Settings → Pages y `public/CNAME` |
| Imágenes rotas | `photo` no contiene una URL remota ni una ruta local existente en `public/`; las imágenes `photo: ["url"]` antiguas se normalizan | corregir la URL o la ruta y verificar que una ruta local exista con el mismo nombre |
| 404 al entrar directo a `/productos/<slug>/` | se publicó con otro `base` o desde una rama | confirmar `site` sin `base`, Source = GitHub Actions y rama `main` |
| Cambié el nombre de un producto y la URL antigua no tiene contenido | la URL se deriva del nombre; falta el alias de la URL histórica | ejecutar `node scripts/sincronizar-productos.mjs` y confirmar que el nombre anterior esté en `src/data/redirecciones-productos.json` apuntando al slug actual |
| Los cambios de un producto no aparecen en la web y Actions falla por URL duplicada | dos productos distintos tienen el mismo nombre, o una pestaña antigua recreó un alias que necesita revisión | revisar el mensaje del paso `Normalize product filenames`; cerrar y recargar `/admin/` con **Ctrl + F5** y dejar una sola ficha por producto. Si el archivo recreado es un nombre anterior ya registrado como alias, el workflow lo consolida automáticamente |
| CSS no carga tras el deploy | rutas absolutas con `base` mal configurado | dejar `base` sin definir para dominio propio en la raíz |
| El certificado HTTPS no aparece | DNS aún propagando | esperar y volver a **Enforce HTTPS** en Settings → Pages |
| El workflow no se dispara | push a otra rama o Pages sin activar | push a `main` o **Run workflow** manual |

---

## 12. Notas del repo

- `node_modules/`, `dist/`, `.astro/` y `.env*` están en `.gitignore`.
- El antiguo `index.html` de la raíz quedó como versión previa y **ya no se publica**: Pages sirve
  solo lo generado en `dist/`. Se puede eliminar con `git rm index.html` cuando quieras.
- El número de WhatsApp y la marca están centralizados en `src/lib/catalogo.ts`.
- `npm run check` usa `@astrojs/check` + TypeScript en modo `strictest`.

---

## Checklist de puesta en marcha

- [ ] Node ≥ 22.23.4 instalado y `node -v` / `npm -v` responden
- [ ] `Set-ExecutionPolicy` aplicado (o uso de `npm.cmd`)
- [ ] `npm install` ejecutado y `package-lock.json` commiteado
- [ ] `npm run build` y `npm run preview` sin errores
- [ ] Logo en `public/logo.png` + derivados `logo-192/512/32.png`
- [ ] `git push origin main`
- [ ] Settings → Pages → Source = **GitHub Actions**
- [ ] Custom domain `urbanbuhoprints.com` + **Enforce HTTPS**
- [ ] DNS (4 registros `A` + `CNAME www`) correcto
- [ ] Deploy en verde y sitio validado en producción

# Urban Buho Prints — Catálogo

Sitio estático del catálogo de **Urban Buho Prints** (bolsos rígidos en PETG, charms, pines y
figuras articuladas impresas en 3D en Medellín), construido con [Astro](https://astro.build) y
desplegado automáticamente en GitHub Pages con dominio propio.

- **Producción:** https://urbanbuhoprints.com
- **Repositorio:** https://github.com/carlosebenitez/urbanbuhoprints-web
- **Rama de deploy:** `main`
- **Salida del build:** `dist/` (no se commitea)

---

## 1. Requisitos

| Herramienta | Versión mínima | Para qué |
| --- | --- | --- |
| Node.js | 20 LTS (Astro 5 pide 18.17.1+ / 20.3+) | compilar el sitio |
| npm | incluido con Node | instalar dependencias |
| Git | cualquiera reciente | versionar y hacer push |

### 1.1 Instalar Node en Windows (esta máquina)

Node **no viene instalado** de fábrica y `npm` no existe sin Node. En PowerShell:

```powershell
winget install --id OpenJS.NodeJS.LTS -e --source winget --accept-source-agreements --accept-package-agreements
```

- Acepta el aviso de UAC si aparece.
- `--accept-source-agreements` evita el prompt de términos/región que rompe a winget en modo no interactivo.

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
| `npm run build` | genera el sitio estático en `dist/` |
| `npm run preview` | sirve `dist/` tal como quedará publicado |
| `npm run check` | chequeo de tipos/errores de Astro |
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
astro.config.mjs                  configuración de Astro (site, sitemap)
package.json                      dependencias y scripts
tsconfig.json                     TypeScript en modo strictest
README.md                         este archivo

src/
  data/productos.json             FUENTE DE VERDAD del catálogo
  lib/catalogo.ts                 tipos, precios COP, WhatsApp, rutas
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
  favicon.svg                     icono del sitio (marca mínima del logo)
  logo.png                        logo de la compañía (PENDIENTE: guardar la imagen aquí)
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

### 4.1 Paleta, tipografía y tendencia

La paleta sale del propio logo (búho biomecánico con anillo cian y "PRINTS" en magenta) y se
alinea con lo que hoy domina el diseño para público joven en Medellín y Colombia: estética
**streetwear / cyber**, alto contraste sobre negro, neón heredado del Y2K y acentos ácidos.

| Token | Hex | Uso |
| --- | --- | --- |
| `--bg` | `#07060C` | fondo casi negro con tinte violeta |
| `--bg-soft` | `#0D0A16` | secciones alternas y footer |
| `--card` | `#141020` | tarjetas y superficies |
| `--cyan` | `#35E7F2` | color primario: precios, tags, foco, enlaces |
| `--magenta` | `#FF2E9A` | CTA de WhatsApp, "Prints", degradados |
| `--violet` | `#8B5CF6` | profundidad, bordes y degradados |
| `--lime` | `#C6FF3D` | micro-acentos (badge, viñetas de categoría) |
| `--ember` | `#FF8A2B` | reservado a detalles de producto |
| `--text` | `#F5F2FF` | texto principal |
| `--muted` | `#A9A3C2` | texto secundario |

Reglas de aplicación:

- **60 / 30 / 10**: negro-violeta domina, cian estructura, magenta solo en acciones y acentos.
- El lima no se usa en botones ni párrafos: únicamente puntos, badges y detalles de 8 px.
- Los degradados van de cian a magenta pasando por violeta (títulos, línea del header, 404).
- Contraste alto pensado para pantallas OLED de celular, que es donde llega la mayoría del tráfico desde Instagram/TikTok.
- Tipografía: **Space Grotesk** para títulos y botones (geométrica, técnica) e **Inter** para texto.

### 4.2 Logo y favicon

- El logo se sirve desde **`public/logo.png`**. El header y el footer lo muestran en un círculo con
  anillo cian; si el archivo no existe, hacen fallback automático a `/favicon.svg`.
- **Pendiente:** guardar la imagen original del logo como `public/logo.png` (cuadrada o con el
  emblema centrado; ideal ≥ 512×512 px).
- `public/favicon.svg` es una marca mínima derivada del logo (ojos cian, pupilas magenta, pico
  lima) para que la pestaña se lea bien a 16 px. Si prefieres el logo literal en la pestaña,
  guarda un recorte cuadrado como `public/favicon.png` y cambia en `BaseLayout.astro`:
  `<link rel="icon" href="/favicon.png" type="image/png" />`.
- `apple-touch-icon` ya apunta a `/logo.png`.

---

## 5. Catálogo: `src/data/productos.json`

Toda la tienda se administra desde este archivo; no hay que tocar componentes para agregar piezas.

```json
[
  {
    "slug": "bolso-rigido-petg-01",
    "nombre": "Bolso Rígido Biomecánico v1",
    "categoria": "Bolsos PETG",
    "material": "PETG",
    "precioCop": 145000,
    "imagen": "/productos/bolso-01.webp",
    "descripcion": "Estructura rígida impresa en PETG con acabado texturizado y herrajes reforzados."
  }
]
```

| Campo | Tipo | Reglas |
| --- | --- | --- |
| `slug` | string | define la URL `/productos/<slug>/`. Único y sin espacios ni tildes. No cambiarlo después de compartir el enlace. |
| `nombre` | string | título visible y usado en el mensaje de WhatsApp. |
| `categoria` | string | crea automáticamente el botón de filtro y la sección en `/productos/`. |
| `material` | string | texto libre (`PETG`, `PLA`, `PLA / PETG`...). |
| `precioCop` | number | entero sin puntos ni símbolos; se formatea a COP en pantalla. |
| `imagen` | string | ruta absoluta en `public/`, por ejemplo `/productos/bolso-01.webp`. |
| `descripcion` | string | se usa en la tarjeta y en la ficha; también alimenta el JSON-LD. |

### Imágenes

- Van en `public/productos/` y se referencian como `/productos/archivo.webp`.
- Formatos recomendados: **WebP** o JPG, cuadradas (1:1), ~800×800 px, < 200 KB.
- Si el archivo no existe, la tarjeta y la ficha muestran automáticamente
  `/productos/placeholder.svg`, así que el catálogo no se rompe mientras subes fotos.

### Categorías

No hay lista aparte: se derivan con `new Set(...)` en `src/lib/catalogo.ts`. Al escribir una
categoría nueva en el JSON aparece su botón de filtro y su bloque en `/productos/`.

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
| `/` | `src/pages/index.astro` | hero, catálogo filtrable, cómo comprar |
| `/productos/` | `src/pages/productos/index.astro` | listado completo por categoría |
| `/productos/<slug>/` | `src/pages/productos/[slug].astro` | ficha con `getStaticPaths` |
| `/404.html` | `src/pages/404.astro` | página no encontrada |
| `/sitemap-index.xml` | integración sitemap | mapa del sitio |

`[slug].astro` genera una página estática por cada elemento de `productos.json`; al agregar un
producto y hacer push, su URL existe sin configuración adicional.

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
  contents: read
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
        uses: actions/checkout@v4

      - name: Setup Node.js
        uses: actions/setup-node@v4
        with:
          node-version: "20"

      - name: Install dependencies
        run: |
          if [ -f package-lock.json ]; then
            npm ci
          else
            npm install --no-audit --no-fund
          fi

      - name: Build Astro catalog
        run: npm run build

      - name: Verify custom domain file
        run: test -f dist/CNAME && cat dist/CNAME

      - name: Upload artifact
        uses: actions/upload-pages-artifact@v3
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
        uses: actions/deploy-pages@v4
```

Qué hace cada parte:

- **Triggers:** cada push a `main` y ejecución manual desde **Actions → Run workflow**.
- **Permisos:** `pages: write` e `id-token: write` son obligatorios para el deploy oficial de Pages.
- **Concurrency:** agrupa los deploys en `pages` y no cancela uno en curso, para no dejar el sitio a medias.
- **`npm ci` condicional:** `npm ci` exige `package-lock.json`; si aún no existe, cae a `npm install`.
  Cuando commitees el lockfile, el build pasa a ser reproducible.
- **`Verify custom domain file`:** falla el job si `dist/CNAME` no existe, para no publicar sin dominio propio.
- **Artefacto:** sube `./dist` y `deploy-pages@v4` lo publica.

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

1. Agrega el objeto en `src/data/productos.json` con un `slug` nuevo.
2. Copia la foto a `public/productos/` con el nombre exacto del campo `imagen`.
3. Prueba en local:

   ```powershell
   npm run dev
   ```

4. Revisa la tarjeta en `/`, la ficha en `/productos/<slug>/` y el botón de WhatsApp.
5. Commit y push:

   ```powershell
   git add .
   git commit -m "Agrega producto: <nombre>"
   git push origin main
   ```

6. Sigue el deploy en la pestaña **Actions** y valida en producción.

---

## 11. Problemas comunes

| Síntoma | Causa | Solución |
| --- | --- | --- |
| `npm : no se reconoce como nombre de un cmdlet...` | Node no está instalado o la terminal no tiene el PATH nuevo | instalar Node con winget/MSI y **abrir una terminal nueva**; refrescar PATH con el comando de §1.1 |
| `No se puede cargar el archivo ...npm.ps1 porque la ejecución de scripts está deshabilitada` | política de ejecución `Restricted` | `Set-ExecutionPolicy -Scope CurrentUser -ExecutionPolicy RemoteSigned` o usar `npm.cmd` |
| `npm ci can only install packages when your package.json and package-lock.json are in sync` | lockfile ausente o desactualizado | correr `npm install` en local y commitear `package-lock.json` |
| Deploy falla en `Verify custom domain file` | falta `public/CNAME` en el build | restaurar `public/CNAME` con `urbanbuhoprints.com` |
| El sitio abre en `carlosebenitez.github.io/...` en vez del dominio | Pages sin Custom domain o CNAME ausente del artefacto | revisar Settings → Pages y `public/CNAME` |
| Imágenes rotas | archivo no está en `public/productos/` o el nombre no coincide | subir la imagen con el nombre exacto del JSON (o dejar que use `placeholder.svg`) |
| 404 al entrar directo a `/productos/<slug>/` | se publicó con otro `base` o desde una rama | confirmar `site` sin `base`, Source = GitHub Actions y rama `main` |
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

- [ ] Node instalado y `node -v` / `npm -v` responden
- [ ] `Set-ExecutionPolicy` aplicado (o uso de `npm.cmd`)
- [ ] `npm install` ejecutado y `package-lock.json` commiteado
- [ ] `npm run build` y `npm run preview` sin errores
- [ ] Logo guardado en `public/logo.png` (header, footer y apple-touch-icon)
- [ ] `git push origin main`
- [ ] Settings → Pages → Source = **GitHub Actions**
- [ ] Custom domain `urbanbuhoprints.com` + **Enforce HTTPS**
- [ ] DNS (4 registros `A` + `CNAME www`) correcto
- [ ] Deploy en verde y sitio validado en producción

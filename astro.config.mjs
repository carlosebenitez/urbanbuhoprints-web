// @ts-check
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import { slugProducto } from './src/lib/slug-producto.mjs';

const raiz = path.dirname(fileURLToPath(import.meta.url));
const carpetaProductos = path.join(raiz, 'src/data/productos');

const productos = fs
  .readdirSync(carpetaProductos)
  .filter((archivo) => archivo.endsWith('.json'))
  .map((archivo) => {
    const slugArchivo = archivo.replace(/\.json$/i, '');
    const datos = JSON.parse(fs.readFileSync(path.join(carpetaProductos, archivo), 'utf8'));
    return { slugArchivo, slug: slugProducto(datos.nombre) || slugArchivo };
  });

const urlsVigentes = new Set(productos.map((producto) => producto.slug));
const porArchivo = new Map(productos.map((producto) => [producto.slugArchivo, producto]));
/** @type {Record<string, string>} */
const redirects = {};

// Si el archivo conserva un slug viejo, su URL anterior redirige a la URL
// canónica actual (derivada del nombre del producto).
for (const producto of productos) {
  if (producto.slugArchivo !== producto.slug && !urlsVigentes.has(producto.slugArchivo)) {
    redirects[`/productos/${producto.slugArchivo}`] = `/productos/${producto.slug}/`;
  }
}

// Alias históricos para archivos que ya fueron renombrados.
const alias = /** @type {Record<string, string>} */ (
  JSON.parse(fs.readFileSync(path.join(raiz, 'src/data/redirecciones-productos.json'), 'utf8'))
);
for (const [origen, archivoDestino] of Object.entries(alias)) {
  const producto = porArchivo.get(archivoDestino);
  if (!producto) {
    throw new Error(
      `La redirección "${origen}" apunta al archivo "${archivoDestino}.json", que no existe en src/data/productos.`,
    );
  }
  if (urlsVigentes.has(origen) || origen === producto.slug) continue;
  const destino = `/productos/${producto.slug}/`;
  if (redirects[`/productos/${origen}`] && redirects[`/productos/${origen}`] !== destino) {
    throw new Error(`La URL "${origen}" tiene dos destinos de redirección distintos.`);
  }
  redirects[`/productos/${origen}`] = destino;
}

const rutasRedirigidas = new Set(
  Object.keys(redirects).map((ruta) => `${ruta.replace(/\/$/, '')}/`),
);

// Dominio propio en la raíz (https://urbanbuhoprints.com/),
// por eso no se usa `base`. Si algun dia se publica en
// usuario.github.io/repo/, habria que anadir base: '/repo'.
export default defineConfig({
  site: 'https://urbanbuhoprints.com',
  output: 'static',
  trailingSlash: 'ignore',
  redirects,
  integrations: [
    sitemap({
      filter: (pagina) => !rutasRedirigidas.has(new URL(pagina).pathname),
    }),
  ],
  vite: {
    build: {
      // Telefonos de gama media en Colombia: iOS 15 y Android antiguos.
      // Sin esto el minificador moderniza los @media y rompe el layout en iOS 15.
      target: ['safari15', 'chrome100', 'firefox100'],
      cssTarget: ['safari15', 'chrome100', 'firefox100'],
    },
  },
});

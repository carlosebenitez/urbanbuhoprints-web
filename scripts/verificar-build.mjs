import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { slugProducto } from '../src/lib/slug-producto.mjs';

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dist = path.join(raiz, 'dist');
const carpetaProductos = path.join(raiz, 'src/data/productos');
const archivoRedirecciones = path.join(raiz, 'src/data/redirecciones-productos.json');
const errores = [];

if (!fs.existsSync(dist)) {
  console.error('No existe dist/. Ejecuta primero astro build.');
  process.exit(1);
}

function recorrer(carpeta) {
  const archivos = [];
  for (const entrada of fs.readdirSync(carpeta, { withFileTypes: true })) {
    const ruta = path.join(carpeta, entrada.name);
    if (entrada.isDirectory()) archivos.push(...recorrer(ruta));
    else if (entrada.name.endsWith('.html')) archivos.push(ruta);
  }
  return archivos;
}

function archivoDeRuta(urlPath) {
  let decodificada;
  try {
    decodificada = decodeURIComponent(urlPath);
  } catch {
    decodificada = urlPath;
  }
  const relativa = decodificada.replace(/^\/+/, '');
  if (!relativa) return path.join(dist, 'index.html');
  if (decodificada.endsWith('/')) return path.join(dist, relativa, 'index.html');
  return path.join(dist, relativa);
}

const paginas = recorrer(dist);
const enlacesRotos = new Set();

for (const archivo of paginas) {
  const html = fs.readFileSync(archivo, 'utf8');
  for (const coincidencia of html.matchAll(/<a\b[^>]*\bhref="([^"]+)"/gi)) {
    const href = coincidencia[1];
    if (!href.startsWith('/') || href.startsWith('//')) continue;
    const ruta = href.split('#')[0].split('?')[0];
    if (!ruta) continue;
    const destino = archivoDeRuta(ruta);
    if (!fs.existsSync(destino)) {
      enlacesRotos.add(`${path.relative(dist, archivo)} -> ${href}`);
    }
  }
}
for (const roto of enlacesRotos) errores.push(`Enlace interno roto: ${roto}`);

const productos = fs
  .readdirSync(carpetaProductos)
  .filter((archivo) => archivo.endsWith('.json'))
  .map((archivo) => {
    const datos = JSON.parse(fs.readFileSync(path.join(carpetaProductos, archivo), 'utf8'));
    return {
      slugArchivo: archivo.replace(/\.json$/i, ''),
      slug: slugProducto(datos.nombre) || archivo.replace(/\.json$/i, ''),
    };
  });

for (const producto of productos) {
  const pagina = path.join(dist, 'productos', producto.slug, 'index.html');
  if (!fs.existsSync(pagina)) {
    errores.push(`Falta la página canónica /productos/${producto.slug}/`);
  }
}

const alias = JSON.parse(fs.readFileSync(archivoRedirecciones, 'utf8'));
const porArchivo = new Map(productos.map((producto) => [producto.slugArchivo, producto]));
const urlsVigentes = new Set(productos.map((producto) => producto.slug));
const redirecciones = new Map();

for (const producto of productos) {
  if (producto.slugArchivo !== producto.slug && !urlsVigentes.has(producto.slugArchivo)) {
    redirecciones.set(producto.slugArchivo, producto.slug);
  }
}
for (const [origen, archivoDestino] of Object.entries(alias)) {
  const producto = porArchivo.get(archivoDestino);
  if (producto && !urlsVigentes.has(origen) && origen !== producto.slug) {
    redirecciones.set(origen, producto.slug);
  }
}

for (const [origen, destino] of redirecciones) {
  const pagina = path.join(dist, 'productos', origen, 'index.html');
  if (!fs.existsSync(pagina)) {
    errores.push(`Falta la redirección /productos/${origen}/ -> /productos/${destino}/`);
    continue;
  }
  const html = fs.readFileSync(pagina, 'utf8');
  if (!html.includes(`/productos/${destino}/`)) {
    errores.push(`La redirección /productos/${origen}/ no apunta a /productos/${destino}/`);
  }
}

if (errores.length > 0) {
  console.error('Build con errores de catálogo:');
  for (const error of errores) console.error(`- ${error}`);
  process.exit(1);
}

console.log(
  `Build verificado: ${productos.length} páginas de producto, ${redirecciones.size} redirecciones, ${paginas.length} páginas HTML sin enlaces internos rotos.`,
);

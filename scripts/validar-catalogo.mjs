import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { slugProducto } from '../src/lib/slug-producto.mjs';

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const carpetaProductos = path.join(raiz, 'src/data/productos');
const carpetaCategorias = path.join(raiz, 'src/data/categorias');
const archivoRedirecciones = path.join(raiz, 'src/data/redirecciones-productos.json');

const errores = [];
const fallo = (mensaje) => errores.push(mensaje);

function leerJson(archivo, etiqueta) {
  try {
    return JSON.parse(fs.readFileSync(archivo, 'utf8'));
  } catch (error) {
    fallo(`${etiqueta}: JSON inválido (${error.message})`);
    return null;
  }
}

const categorias = new Set();
for (const archivo of fs.readdirSync(carpetaCategorias).filter((f) => f.endsWith('.json'))) {
  const datos = leerJson(path.join(carpetaCategorias, archivo), `categorias/${archivo}`);
  if (!datos) continue;
  if (typeof datos.nombre !== 'string' || !datos.nombre.trim()) {
    fallo(`categorias/${archivo}: falta "nombre"`);
    continue;
  }
  categorias.add(datos.nombre.trim());
}

const productos = [];
const slugs = new Map();
const nombres = new Map();

for (const archivo of fs.readdirSync(carpetaProductos).filter((f) => f.endsWith('.json')).sort()) {
  const datos = leerJson(path.join(carpetaProductos, archivo), `productos/${archivo}`);
  if (!datos) continue;
  const slugArchivo = archivo.replace(/\.json$/i, '');
  const nombre = typeof datos.nombre === 'string' ? datos.nombre.trim() : '';

  if (!nombre) fallo(`productos/${archivo}: falta "nombre"`);
  if (typeof datos.descripcion !== 'string' || !datos.descripcion.trim()) {
    fallo(`productos/${archivo}: falta "descripcion"`);
  }
  if (typeof datos.material !== 'string' || !datos.material.trim()) {
    fallo(`productos/${archivo}: falta "material"`);
  }
  if (typeof datos.precioCop !== 'number' || !Number.isFinite(datos.precioCop) || datos.precioCop < 0) {
    fallo(`productos/${archivo}: "precioCop" debe ser un número mayor o igual a 0`);
  }
  if (!datos.photo || (typeof datos.photo !== 'string' && !Array.isArray(datos.photo))) {
    fallo(`productos/${archivo}: falta "photo" (imagen principal)`);
  }
  const categoriasProducto = Array.isArray(datos.categorias)
    ? datos.categorias
    : datos.categoria
      ? [datos.categoria]
      : [];
  if (categoriasProducto.length === 0) {
    fallo(`productos/${archivo}: debe tener al menos una categoría`);
  }
  for (const categoria of categoriasProducto) {
    if (!categorias.has(categoria)) {
      fallo(`productos/${archivo}: la categoría "${categoria}" no existe en src/data/categorias`);
    }
  }

  const slug = slugProducto(nombre);
  if (!slug) fallo(`productos/${archivo}: el nombre "${nombre}" no genera una URL válida`);
  if (slug) {
    const otro = slugs.get(slug);
    if (otro && otro !== archivo) {
      fallo(`URL duplicada "/productos/${slug}/" entre "${otro}" y "${archivo}"`);
    }
    slugs.set(slug, archivo);
  }
  if (nombre) {
    const otroNombre = nombres.get(nombre.toLowerCase());
    if (otroNombre && otroNombre !== archivo) {
      fallo(`Nombre duplicado "${nombre}" entre "${otroNombre}" y "${archivo}"`);
    }
    nombres.set(nombre.toLowerCase(), archivo);
  }

  productos.push({ archivo, slugArchivo, slug, nombre });
}

const urlsVigentes = new Set(productos.map((producto) => producto.slug).filter(Boolean));
const porArchivo = new Map(productos.map((producto) => [producto.slugArchivo, producto]));
const alias = leerJson(archivoRedirecciones, 'redirecciones-productos.json') ?? {};
const destinos = new Map();

for (const producto of productos) {
  if (producto.slugArchivo !== producto.slug && !urlsVigentes.has(producto.slugArchivo)) {
    destinos.set(producto.slugArchivo, producto.slug);
  }
}

if (typeof alias !== 'object' || Array.isArray(alias)) {
  fallo('redirecciones-productos.json: debe ser un objeto { "url-anterior": "archivo-producto" }');
} else {
  for (const [origen, archivoDestino] of Object.entries(alias)) {
    const producto = porArchivo.get(archivoDestino);
    if (!producto) {
      fallo(
        `redirecciones-productos.json: "${origen}" apunta a "${archivoDestino}.json", que no existe`,
      );
      continue;
    }
    if (urlsVigentes.has(origen)) {
      fallo(
        `redirecciones-productos.json: "${origen}" ya es la URL vigente de un producto y no puede redirigir`,
      );
      continue;
    }
    if (origen === producto.slug) continue;
    const anterior = destinos.get(origen);
    if (anterior && anterior !== producto.slug) {
      fallo(`Redirección ambigua para "${origen}": "${anterior}" y "${producto.slug}"`);
      continue;
    }
    destinos.set(origen, producto.slug);
  }
}

if (errores.length > 0) {
  console.error('Catálogo con errores:');
  for (const error of errores) console.error(`- ${error}`);
  process.exit(1);
}

console.log(
  `Catálogo válido: ${productos.length} productos, ${categorias.size} categorías, ${destinos.size} redirecciones.`,
);

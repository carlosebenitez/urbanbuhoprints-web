/**
 * Mantiene sincronizados el nombre del archivo de cada producto y su URL pública.
 *
 * - La URL pública y el nombre canónico del archivo se derivan del campo `nombre`.
 * - Si un producto cambió de nombre, el archivo se renombra al slug canónico y el
 *   nombre anterior queda como alias de redirección en `redirecciones-productos.json`.
 * - Si una pestaña antigua del panel vuelve a crear un archivo con un nombre que ya
 *   es alias de un producto, se conserva la versión modificada más recientemente
 *   (la de esa pestaña) en el archivo canónico y se elimina el duplicado.
 * - Ante una colisión entre productos distintos no se toca ningún archivo: se
 *   informa el error para revisarlo manualmente.
 *
 * Uso: node scripts/sincronizar-productos.mjs [raíz-del-proyecto]
 */
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { slugProducto } from '../src/lib/slug-producto.mjs';

const raiz = process.argv[2]
  ? path.resolve(process.argv[2])
  : path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const carpetaProductos = path.join(raiz, 'src/data/productos');
const archivoAlias = path.join(raiz, 'src/data/redirecciones-productos.json');
const prefijoRelativo = 'src/data/productos/';

const errores = [];
const acciones = [];

function fallo(mensaje) {
  errores.push(mensaje);
}

function leerJson(archivo, etiqueta) {
  try {
    return JSON.parse(fs.readFileSync(archivo, 'utf8'));
  } catch (error) {
    fallo(`${etiqueta}: JSON inválido (${error.message})`);
    return null;
  }
}

function cambiosGit() {
  const cambiados = new Set();
  const ejecutar = (argumentos) => {
    try {
      return execFileSync('git', ['-C', raiz, ...argumentos], {
        encoding: 'utf8',
        stdio: ['ignore', 'pipe', 'ignore'],
      });
    } catch {
      return '';
    }
  };

  for (const linea of ejecutar(['show', '--pretty=format:', '--name-only', 'HEAD']).split(/\r?\n/)) {
    if (linea.trim()) cambiados.add(linea.trim());
  }

  for (const linea of ejecutar(['status', '--porcelain']).split(/\r?\n/)) {
    if (!linea.trim()) continue;
    let relativo = linea.slice(3).trim();
    if (relativo.includes(' -> ')) relativo = relativo.split(' -> ').pop() ?? relativo;
    relativo = relativo.replace(/^"|"$/g, '');
    if (relativo) cambiados.add(relativo);
  }

  return cambiados;
}

if (!fs.existsSync(carpetaProductos)) {
  console.error(`No existe ${carpetaProductos}`);
  process.exit(1);
}

const aliasLeido = leerJson(archivoAlias, 'redirecciones-productos.json');
if (aliasLeido && (typeof aliasLeido !== 'object' || Array.isArray(aliasLeido))) {
  fallo('redirecciones-productos.json: debe ser un objeto { "url-anterior": "slug-producto" }');
}
const aliasOriginal = aliasLeido && typeof aliasLeido === 'object' && !Array.isArray(aliasLeido)
  ? aliasLeido
  : {};

const archivos = fs.readdirSync(carpetaProductos).filter((archivo) => archivo.endsWith('.json')).sort();
const productos = [];

for (const archivo of archivos) {
  const ruta = path.join(carpetaProductos, archivo);
  const raw = fs.readFileSync(ruta, 'utf8');
  let datos;
  try {
    datos = JSON.parse(raw);
  } catch (error) {
    fallo(`productos/${archivo}: JSON inválido (${error.message})`);
    continue;
  }
  const slugArchivo = archivo.replace(/\.json$/i, '');
  const nombre = typeof datos.nombre === 'string' ? datos.nombre.trim() : '';
  if (!nombre) {
    fallo(`productos/${archivo}: falta "nombre"`);
    continue;
  }
  productos.push({
    archivo,
    slugArchivo,
    slug: slugProducto(nombre) || slugArchivo,
    raw,
  });
}

const porSlug = new Map();
for (const producto of productos) {
  const grupo = porSlug.get(producto.slug) ?? [];
  grupo.push(producto);
  porSlug.set(producto.slug, grupo);
}

const cambiados = cambiosGit();
const planes = [];
const renombres = new Map();
const aliasAgregados = {};

for (const slug of [...porSlug.keys()].sort()) {
  const grupo = porSlug.get(slug);

  if (grupo.length === 1) {
    const producto = grupo[0];
    planes.push({
      slug,
      raw: producto.raw,
      origen: producto.slugArchivo,
      eliminados: [],
    });
    if (producto.slugArchivo !== slug) {
      renombres.set(producto.slugArchivo, slug);
      aliasAgregados[producto.slugArchivo] = slug;
      acciones.push(`Renombrado: productos/${producto.archivo} -> productos/${slug}.json`);
    }
    continue;
  }

  const canonico = grupo.find((producto) => producto.slugArchivo === slug);
  const aliasDelProducto = grupo.filter(
    (producto) => producto !== canonico && aliasOriginal[producto.slugArchivo] === slug,
  );
  const ajenos = grupo.filter(
    (producto) => producto !== canonico && !aliasDelProducto.includes(producto),
  );

  if (!canonico || ajenos.length > 0) {
    const nombres = grupo.map((producto) => producto.archivo).join(', ');
    fallo(
      `El nombre "${slug}" está repetido en varios archivos (${nombres}) y no se puede resolver automáticamente. ` +
        'Deja una sola ficha para ese producto.',
    );
    continue;
  }

  const aliasCambiados = aliasDelProducto.filter((producto) =>
    cambiados.has(`${prefijoRelativo}${producto.archivo}`),
  );
  const canonicoCambiado = cambiados.has(`${prefijoRelativo}${canonico.archivo}`);

  let ganador;
  if (aliasCambiados.length === 1 && !canonicoCambiado) {
    ganador = aliasCambiados[0];
  } else if (canonicoCambiado && aliasCambiados.length === 0) {
    ganador = canonico;
  } else {
    const nombres = grupo.map((producto) => producto.archivo).join(', ');
    fallo(
      `No se puede decidir qué versión conservar para "${slug}" entre ${nombres}. ` +
        'Revisa los archivos y deja una sola ficha con la información correcta.',
    );
    continue;
  }

  for (const producto of aliasDelProducto) {
    aliasAgregados[producto.slugArchivo] = slug;
  }

  planes.push({
    slug,
    raw: ganador.raw,
    origen: slug,
    eliminados: aliasDelProducto.map((producto) => producto.archivo),
  });
  acciones.push(
    `Consolidado: ${aliasDelProducto.map((producto) => `productos/${producto.archivo}`).join(', ')} ` +
      `-> productos/${slug}.json (se conservó la versión más reciente)`,
  );
}

if (errores.length > 0) {
  console.error('No se modificaron archivos:');
  for (const error of errores) console.error(`- ${error}`);
  process.exit(1);
}

const vigentes = new Set(planes.map((plan) => plan.slug));

function resolverDestino(destino) {
  let actual = String(destino);
  const visitados = new Set();
  while (renombres.has(actual) && !visitados.has(actual)) {
    visitados.add(actual);
    actual = renombres.get(actual);
  }
  return actual;
}

const aliasFinal = {};

// Los alias existentes apuntaban a nombres de archivo anteriores: se resuelven
// siguiendo la cadena de renombrados hasta el slug canónico actual.
for (const [origen, destino] of Object.entries(aliasOriginal)) {
  const actual = resolverDestino(destino);
  if (!vigentes.has(actual)) {
    acciones.push(`Alias eliminado: ${origen} (su producto ya no existe)`);
    continue;
  }
  if (vigentes.has(origen)) {
    // El nombre anterior pasó a ser la URL vigente de otro producto.
    continue;
  }
  if (origen === actual) continue;
  aliasFinal[origen] = actual;
}

// Los alias nuevos ya apuntan directamente al slug canónico final.
for (const [origen, destino] of Object.entries(aliasAgregados)) {
  if (!vigentes.has(destino)) continue;
  if (vigentes.has(origen)) {
    // El nombre anterior pasó a ser la URL vigente de otro producto.
    continue;
  }
  if (origen === destino) continue;
  aliasFinal[origen] = destino;
}

const aliasOrdenado = Object.fromEntries(
  Object.entries(aliasFinal).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)),
);

const deseado = new Map(planes.map((plan) => [`${plan.slug}.json`, plan.raw]));
const existentes = new Set(archivos);

for (const archivo of existentes) {
  if (!deseado.has(archivo)) {
    fs.rmSync(path.join(carpetaProductos, archivo));
  }
}

for (const [archivo, raw] of deseado) {
  const ruta = path.join(carpetaProductos, archivo);
  if (existentes.has(archivo) && fs.readFileSync(ruta, 'utf8') === raw) continue;
  fs.writeFileSync(ruta, raw);
}

const aliasActual = JSON.stringify(aliasOriginal);
const aliasNuevo = JSON.stringify(aliasOrdenado);
if (aliasActual !== aliasNuevo) {
  fs.writeFileSync(archivoAlias, `${JSON.stringify(aliasOrdenado, null, 2)}\n`);
  acciones.push(
    `Alias de redirección actualizados (${Object.keys(aliasOrdenado).length} en total)`,
  );
}

if (acciones.length === 0) {
  console.log(`Productos sincronizados: ${productos.length} archivos con slug canónico.`);
} else {
  console.log('Sincronización de productos:');
  for (const accion of acciones) console.log(`- ${accion}`);
}

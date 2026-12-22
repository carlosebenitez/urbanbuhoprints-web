import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { slugProducto } from './slug-producto.mjs';

export interface Producto {
  /** URL pública canónica, derivada del nombre del producto. */
  slug: string;
  /** Nombre del archivo JSON; sirve como alias histórico si difiere del slug público. */
  slugArchivo: string;
  nombre: string;
  /** Un producto puede pertenecer a una o varias categorías administradas. */
  categorias: string[];
  /** Posición en el catálogo; menor aparece primero. */
  orden?: number;
  material: string;
  /** Condición o plazo de producción mostrado en la ficha. */
  produccion: string;
  precioCop: number;
  imagen: string;
  /** Fotos o videos adicionales; pueden ser rutas locales en public/ o URLs de Cloudinary. */
  galeria?: string[];
  descripcion: string;
}

/** Forma cruda que puede dejar Decap CMS al guardar un producto. */
type ProductoCrudo = Omit<Producto, 'slug' | 'slugArchivo' | 'imagen' | 'galeria' | 'categorias'> & {
  slugArchivo: string;
  /** Clave actual: es sinónimo de imagen para Decap y permite la miniatura en las tarjetas. */
  photo?: unknown;
  /** Compatibilidad con fichas antiguas guardadas como `imagen`. */
  imagen?: unknown;
  galeria?: unknown;
  categorias?: unknown;
  /** Compatibilidad con datos antiguos guardados con una sola categoría. */
  categoria?: unknown;
};

/**
 * Cada producto vive en su propio archivo (`src/data/productos/<slug>.json`) para que el
 * panel de Decap lo edite como una ficha independiente. El nombre del archivo es el slug
 * público de la página.
 */
const modulosProductos = import.meta.glob<Record<string, unknown>>('../data/productos/*.json', {
  eager: true,
  import: 'default',
});

const productosCrudos: ProductoCrudo[] = Object.entries(modulosProductos).map(([ruta, datos]) => ({
  ...datos,
  slugArchivo: ruta.split('/').pop()?.replace(/\.json$/i, '') ?? '',
})) as ProductoCrudo[];

/**
 * Decap + Cloudinary a veces guarda un solo archivo como array (`["url"]`) o incluso
 * arrays anidados (`[["url"]]`). Se aplana todo a una lista de textos limpios.
 */
function aplanarTextos(valor: unknown, salida: string[] = []): string[] {
  if (Array.isArray(valor)) {
    for (const item of valor) aplanarTextos(item, salida);
  } else if (typeof valor === 'string') {
    const texto = valor.trim();
    if (texto) salida.push(texto);
  }
  return salida;
}

/**
 * Transformación de Cloudinary para recortar a 4:5 sin bandas.
 * - Imágenes: plantilla creada en Cloudinary (`recorte_4_5_cb1cf8`).
 * - Videos: 4:5, 1080 px, máximo 20 s y logo Urban Buho Prints.
 */
const PLANTILLA_IMAGEN = 't_recorte_4_5_cb1cf8_644668,f_auto,q_auto';

/** Base64 URL de `https://urbanbuhoprints.com/logo.png` para la capa remota `l_fetch`. */
const LOGO_URBAN_BUHO_FETCH = 'aHR0cHM6Ly91cmJhbmJ1aG9wcmludHMuY29tL2xvZ28ucG5n';

const PLANTILLA_VIDEO = [
  'c_fill,ar_4:5,w_1080,du_20',
  `l_fetch:${LOGO_URBAN_BUHO_FETCH}/w_204`,
  'fl_layer_apply,g_north_east,x_24,y_24',
  'f_auto,q_auto',
].join('/');
const CLOUDINARY_URL =
  /^(https?:\/\/res\.cloudinary\.com\/[^/]+\/(image|video)\/upload\/)(?:[^/]+\/)?(v\d+\/.+)$/i;

/** Reemplaza la transformación guardada por el recorte 4:5 de Cloudinary. */
export function medioOptimizado(medio: string): string {
  const partes = medio.match(CLOUDINARY_URL);
  if (!partes) return medio;

  const [, base, tipo, ruta] = partes;
  const plantilla = tipo?.toLowerCase() === 'video' ? PLANTILLA_VIDEO : PLANTILLA_IMAGEN;

  return `${base}${plantilla}/${ruta}`;
}

function normalizarProducto(entrada: ProductoCrudo): Producto {
  const imagenes = aplanarTextos(entrada.photo ?? entrada.imagen).map(medioOptimizado);
  const galeria = aplanarTextos(entrada.galeria)
    .map(medioOptimizado)
    .filter((medio) => medio !== imagenes[0]);
  const categorias = [...new Set(aplanarTextos(entrada.categorias ?? entrada.categoria))];

  return {
    ...entrada,
    slug: slugProducto(entrada.nombre) || entrada.slugArchivo,
    categorias,
    imagen: imagenes[0] ?? '',
    galeria: [...new Set(galeria)],
  } as Producto;
}

export const WHATSAPP = '573162421063';
export const SITIO = 'https://urbanbuhoprints.com';
export const MARCA = 'Urban Buho Prints';

const productosNormalizados = productosCrudos.map(normalizarProducto);

// La URL pública se deriva del nombre. Si dos fichas producen la misma URL, el
// build debe detenerse antes de publicar enlaces ambiguos.
const slugsVistos = new Map<string, Producto>();
for (const producto of productosNormalizados) {
  const existente = slugsVistos.get(producto.slug);
  if (existente && existente.slugArchivo !== producto.slugArchivo) {
    throw new Error(
      `Slug duplicado "${producto.slug}" entre "${existente.slugArchivo}.json" y "${producto.slugArchivo}.json". Cambia el nombre de uno de los productos.`,
    );
  }
  slugsVistos.set(producto.slug, producto);
}

export const productos: Producto[] = productosNormalizados.sort(
  (a, b) => (a.orden ?? Number.MAX_SAFE_INTEGER) - (b.orden ?? Number.MAX_SAFE_INTEGER) ||
    a.nombre.localeCompare(b.nombre, 'es'),
);

interface Categoria {
  nombre: string;
  descripcion: string;
  /** Posición en el catálogo; menor aparece primero. */
  orden?: number;
}

/**
 * Cada categoría vive en su propio archivo (`src/data/categorias/<slug>.json`).
 * El nombre del archivo no es la clave de relación: los productos guardan `nombre`.
 */
const modulosCategorias = import.meta.glob<Categoria>('../data/categorias/*.json', {
  eager: true,
  import: 'default',
});

const listaCategorias: Categoria[] = Object.values(modulosCategorias).sort(
  (a, b) => (a.orden ?? Number.MAX_SAFE_INTEGER) - (b.orden ?? Number.MAX_SAFE_INTEGER) ||
    a.nombre.localeCompare(b.nombre, 'es'),
);

/** Categorías administradas, ordenadas por `orden` y luego por nombre. */
export const categorias: string[] = listaCategorias.map((categoria) => categoria.nombre);

export const descripcionesCategorias: Record<string, string> = Object.fromEntries(
  listaCategorias.map((categoria) => [categoria.nombre, categoria.descripcion]),
);

export function descripcionCategoria(categoria: string): string {
  return descripcionesCategorias[categoria] ?? 'Piezas diseñadas y fabricadas bajo pedido en nuestro taller.';
}

const PUBLIC_DIR = join(process.cwd(), 'public');

/** true para URLs absolutas (Cloudinary) o rutas que empiezan por //. */
function esRemoto(medio: string): boolean {
  return /^(https?:)?\/\//i.test(medio) || /^data:/i.test(medio);
}

/** true si el medio se puede usar: URL remota o archivo presente en public/. */
export function medioDisponible(medio: string): boolean {
  if (!medio) return false;
  if (esRemoto(medio)) return true;
  return existsSync(join(PUBLIC_DIR, medio.replace(/^\/+/, '')));
}

/** true si la foto existe en public/ o es una URL remota de Cloudinary. */
export function tieneImagen(imagen: string): boolean {
  return medioDisponible(imagen);
}

/** Medios disponibles en orden (imagen principal + galeria). */
export function mediosProducto(producto: Producto): string[] {
  const candidatas = [producto.imagen, ...(producto.galeria ?? [])];
  return [...new Set(candidatas.filter(Boolean))].filter(medioDisponible);
}

/** true para videos admitidos por la galería. */
export function esVideo(medio: string): boolean {
  return /\.(mp4|webm|ogg)(?:$|[?#])/i.test(medio);
}

/** Fotos disponibles para metadatos SEO e imagen social. */
export function fotosProducto(producto: Producto): string[] {
  return mediosProducto(producto).filter((medio) => !esVideo(medio));
}

/** Primera categoría del producto, para etiquetas compactas. */
export function categoriaPrincipal(producto: Producto): string {
  return producto.categorias[0] ?? 'Sin categoría';
}

/** Productos que pertenecen a una categoría, sin importar cuántas tengan. */
export function porCategoria(categoria: string): Producto[] {
  return productos.filter((producto) => producto.categorias.includes(categoria));
}

export function contarCategoria(categoria: string): number {
  return porCategoria(categoria).length;
}

export function formatearPrecio(valor: number): string {
  if (!Number.isFinite(valor) || valor <= 0) return 'Precio a convenir';
  return new Intl.NumberFormat('es-CO', {
    style: 'currency',
    currency: 'COP',
    maximumFractionDigits: 0,
  }).format(valor);
}

/** Enlace de WhatsApp con el mensaje ya codificado. */
export function whatsappUrl(mensaje: string): string {
  return `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(mensaje)}`;
}

export function rutaProducto(slug: string): string {
  return `/productos/${slug}/`;
}

/** Convierte "Bolsos PETG" en "bolsos-petg" para anclas y filtros. */
export function slugCategoria(categoria: string): string {
  return categoria
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

import productosJson from '../data/productos.json';

export interface Producto {
  slug: string;
  nombre: string;
  categoria: string;
  material: string;
  precioCop: number;
  imagen: string;
  descripcion: string;
}

export const WHATSAPP = '573162421063';
export const SITIO = 'https://urbanbuhoprints.com';
export const MARCA = 'Urban Buho Prints';

export const productos = productosJson satisfies Producto[];

/** Categorias unicas en el orden en que aparecen en productos.json. */
export const categorias: string[] = [...new Set(productos.map((producto) => producto.categoria))];

export function porCategoria(categoria: string): Producto[] {
  return productos.filter((producto) => producto.categoria === categoria);
}

export function formatearPrecio(valor: number): string {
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

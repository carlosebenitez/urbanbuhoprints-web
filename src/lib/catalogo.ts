import { existsSync } from 'node:fs';
import { join } from 'node:path';
import productosJson from '../data/productos.json';

export interface Producto {
  slug: string;
  nombre: string;
  categoria: string;
  material: string;
  precioCop: number;
  imagen: string;
  /** Fotos adicionales; se muestran solo si el archivo existe en public/. */
  galeria?: string[];
  descripcion: string;
}

export const WHATSAPP = '573162421063';
export const SITIO = 'https://urbanbuhoprints.com';
export const MARCA = 'Urban Buho Prints';

export const productos = productosJson satisfies Producto[];

/** Categorias unicas en el orden en que aparecen en productos.json. */
export const categorias: string[] = [...new Set(productos.map((producto) => producto.categoria))];

const PUBLIC_DIR = join(process.cwd(), 'public');

/** true si la foto existe en public/; si no, la UI usa un poster tipografico. */
export function tieneImagen(imagen: string): boolean {
  return existsSync(join(PUBLIC_DIR, imagen));
}

/** Fotos disponibles en orden (principal + galeria). Vacio = usar lamina tipografica. */
export function fotosProducto(producto: Producto): string[] {
  const candidatas = [producto.imagen, ...(producto.galeria ?? [])];
  return [...new Set(candidatas)].filter((foto) => Boolean(foto) && tieneImagen(foto));
}

export function porCategoria(categoria: string): Producto[] {
  return productos.filter((producto) => producto.categoria === categoria);
}

export function contarCategoria(categoria: string): number {
  return porCategoria(categoria).length;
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

/** Convierte "Bolsos PETG" en "bolsos-petg" para anclas y filtros. */
export function slugCategoria(categoria: string): string {
  return categoria
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

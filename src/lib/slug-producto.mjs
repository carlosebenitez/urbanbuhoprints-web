/**
 * Genera el slug público de un producto a partir de su nombre.
 * Se usa en el sitio, en la configuración de redirecciones de Astro y en la
 * validación previa al build para que todos compartan exactamente la misma regla.
 */
export function slugProducto(texto) {
  return String(texto ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

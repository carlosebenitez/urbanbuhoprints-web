// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

// Dominio propio en la raíz (https://urbanbuhoprints.com/),
// por eso no se usa `base`. Si algun dia se publica en
// usuario.github.io/repo/, habria que anadir base: '/repo'.
export default defineConfig({
  site: 'https://urbanbuhoprints.com',
  output: 'static',
  trailingSlash: 'ignore',
  integrations: [sitemap()],
  vite: {
    build: {
      // Telefonos de gama media en Colombia: iOS 15 y Android antiguos.
      // Sin esto el minificador moderniza los @media y rompe el layout en iOS 15.
      target: ['safari15', 'chrome100', 'firefox100'],
      cssTarget: ['safari15', 'chrome100', 'firefox100'],
    },
  },
});

/*
 * Paginación del listado de productos en Decap CMS.
 * Agrega un selector 10 / 20 / Todos y controles de página sobre el listado.
 * Decap no expone esta opción en config.yml; se aplica del lado del panel.
 */
(() => {
  'use strict';

  if (window.__ubpPaginationInstalled) return;
  window.__ubpPaginationInstalled = true;

  const config = window.UBP_ADMIN_PAGINATION || {};
  const collection = config.collection || 'productos';
  const label = config.label || 'producto';
  const plural = config.plural || `${label}s`;
  const storageKey = `ubp-admin-page-size:${collection}`;
  const collectionHash = `#/collections/${collection}`;
  const entriesHash = `${collectionHash}/entries/`;
  const defaultSize = '10';
  const allowedSizes = ['10', '20', 'all'];

  let page = 1;
  let firstEntryHref = '';
  let scheduled = false;
  let applying = false;

  const readSize = () => {
    try {
      const stored = window.localStorage.getItem(storageKey);
      return allowedSizes.includes(stored) ? stored : defaultSize;
    } catch {
      return defaultSize;
    }
  };

  let size = readSize();

  const saveSize = (value) => {
    try {
      window.localStorage.setItem(storageKey, value);
    } catch {
      // El panel sigue funcionando aunque el navegador bloquee localStorage.
    }
  };

  const isCollectionList = () => {
    const hash = window.location.hash || '';
    return hash === collectionHash || hash === `${collectionHash}/` || hash.startsWith(`${collectionHash}/?`);
  };

  const findGrid = () => {
    const link = document.querySelector(`main a[href^="${entriesHash}"]`);
    const grid = link ? link.closest('ul') : null;
    if (!grid || !grid.querySelector(':scope > li')) return null;
    return grid;
  };

  const removePager = () => {
    document.querySelectorAll('[data-ubp-pager]').forEach((pager) => pager.remove());
  };

  const ensureStyles = () => {
    if (document.getElementById('ubp-pager-style')) return;
    const style = document.createElement('style');
    style.id = 'ubp-pager-style';
    style.textContent = `
      [data-ubp-pager] {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px 20px;
        flex-wrap: wrap;
        margin: 16px 12px 0;
        padding: 10px 12px;
        border: 1px solid #dfe3e8;
        border-radius: 4px;
        background: #fafbfc;
        color: #4a5568;
        font-size: 13px;
        line-height: 1.35;
      }
      [data-ubp-pager] .ubp-pager__left,
      [data-ubp-pager] .ubp-pager__nav {
        display: flex;
        align-items: center;
        gap: 8px;
      }
      [data-ubp-pager] label {
        display: inline-flex;
        align-items: center;
        gap: 7px;
        margin: 0;
        font-weight: 600;
        color: #374151;
      }
      [data-ubp-pager] select {
        height: 30px;
        padding: 0 26px 0 9px;
        border: 1px solid #cbd2dc;
        border-radius: 4px;
        background: #fff;
        color: #374151;
        font: inherit;
        font-weight: 600;
        cursor: pointer;
      }
      [data-ubp-pager] .ubp-pager__summary {
        color: #6b7280;
      }
      [data-ubp-pager] .ubp-pager__nav[hidden] {
        display: none;
      }
      [data-ubp-pager] button {
        min-width: 32px;
        height: 30px;
        padding: 0 9px;
        border: 1px solid #cbd2dc;
        border-radius: 4px;
        background: #fff;
        color: #374151;
        font: inherit;
        font-weight: 600;
        cursor: pointer;
      }
      [data-ubp-pager] button:hover:not(:disabled) {
        border-color: #ff2e9a;
        color: #c2186f;
      }
      [data-ubp-pager] button[aria-current="page"] {
        border-color: #ff2e9a;
        background: #ff2e9a;
        color: #fff;
      }
      [data-ubp-pager] button:disabled {
        opacity: .45;
        cursor: not-allowed;
      }
      [data-ubp-pager] .ubp-pager__ellipsis {
        padding: 0 2px;
        color: #9aa3af;
      }
      @media (max-width: 640px) {
        [data-ubp-pager] {
          align-items: flex-start;
          flex-direction: column;
        }
        [data-ubp-pager] .ubp-pager__nav {
          flex-wrap: wrap;
        }
      }
    `;
    document.head.append(style);
  };

  const pageNumbers = (pageCount, current) => {
    if (pageCount <= 7) {
      return Array.from({ length: pageCount }, (_, index) => index + 1);
    }
    const numbers = new Set([1, pageCount, current - 1, current, current + 1]);
    const sorted = [...numbers].filter((value) => value >= 1 && value <= pageCount).sort((a, b) => a - b);
    const output = [];
    sorted.forEach((value, index) => {
      if (index > 0 && value - sorted[index - 1] > 1) output.push('ellipsis');
      output.push(value);
    });
    return output;
  };

  const createPager = () => {
    const pager = document.createElement('div');
    pager.dataset.ubpPager = 'true';
    pager.setAttribute('role', 'navigation');
    pager.setAttribute('aria-label', `Paginación de ${plural}`);
    pager.innerHTML = `
      <div class="ubp-pager__left">
        <label>Mostrar
          <select data-ubp-size aria-label="Productos por página">
            <option value="10">10</option>
            <option value="20">20</option>
            <option value="all">Todos</option>
          </select>
        </label>
        <span class="ubp-pager__summary" data-ubp-summary aria-live="polite"></span>
      </div>
      <div class="ubp-pager__nav" data-ubp-nav>
        <button type="button" data-ubp-page="prev" aria-label="Página anterior">←</button>
        <span data-ubp-pages></span>
        <button type="button" data-ubp-page="next" aria-label="Página siguiente">→</button>
      </div>
    `;

    pager.addEventListener('change', (event) => {
      const select = event.target.closest('select[data-ubp-size]');
      if (!select) return;
      size = allowedSizes.includes(select.value) ? select.value : defaultSize;
      page = 1;
      saveSize(size);
      apply();
      pager.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    });

    pager.addEventListener('click', (event) => {
      const button = event.target.closest('button[data-ubp-page]');
      if (!button || button.disabled) return;
      const value = button.dataset.ubpPage;
      if (value === 'prev') page -= 1;
      else if (value === 'next') page += 1;
      else page = Number(value);
      apply();
      pager.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    });

    return pager;
  };

  const renderPager = (pager, total, start, end, pageCount) => {
    const select = pager.querySelector('select[data-ubp-size]');
    if (select && select.value !== size) select.value = size;

    const summary = pager.querySelector('[data-ubp-summary]');
    const summaryText =
      size === 'all'
        ? `${total} ${total === 1 ? label : plural}`
        : `${start + 1}–${end} de ${total} ${total === 1 ? label : plural}`;
    if (summary && summary.textContent !== summaryText) summary.textContent = summaryText;

    const nav = pager.querySelector('[data-ubp-nav]');
    if (!nav) return;
    const showNav = size !== 'all' && pageCount > 1;
    if (nav.hidden === showNav) nav.hidden = !showNav;
    if (!showNav) return;

    const pages = pager.querySelector('[data-ubp-pages]');
    const signature = `${pageCount}|${page}`;
    if (pages && pages.dataset.ubpSignature !== signature) {
      pages.dataset.ubpSignature = signature;
      pages.innerHTML = '';
      pageNumbers(pageCount, page).forEach((value) => {
        if (value === 'ellipsis') {
          const ellipsis = document.createElement('span');
          ellipsis.className = 'ubp-pager__ellipsis';
          ellipsis.textContent = '…';
          pages.append(ellipsis);
          return;
        }
        const button = document.createElement('button');
        button.type = 'button';
        button.dataset.ubpPage = String(value);
        button.textContent = String(value);
        button.setAttribute('aria-label', `Página ${value}`);
        if (value === page) button.setAttribute('aria-current', 'page');
        pages.append(button);
      });
    }

    const prev = pager.querySelector('[data-ubp-page="prev"]');
    const next = pager.querySelector('[data-ubp-page="next"]');
    if (prev) prev.disabled = page <= 1;
    if (next) next.disabled = page >= pageCount;
  };

  const showPager = (grid, total, start, end, pageCount) => {
    ensureStyles();
    let pager = document.querySelector('[data-ubp-pager]');
    if (!pager) pager = createPager();

    const anchor = grid.parentElement || grid;
    if (pager.nextElementSibling !== anchor || pager.parentElement !== anchor.parentElement) {
      anchor.before(pager);
    }
    renderPager(pager, total, start, end, pageCount);
  };

  function apply() {
    if (applying) return;
    applying = true;
    try {
      const grid = isCollectionList() ? findGrid() : null;
      if (!grid) {
        removePager();
        firstEntryHref = '';
        return;
      }

      const items = [...grid.children].filter((child) => child.tagName === 'LI');
      if (items.length === 0) {
        removePager();
        return;
      }

      const currentFirstHref = items[0].querySelector('a')?.getAttribute('href') || '';
      if (firstEntryHref && currentFirstHref !== firstEntryHref) page = 1;
      firstEntryHref = currentFirstHref;

      const perPage = size === 'all' ? items.length : Number(size);
      const pageCount = size === 'all' ? 1 : Math.max(1, Math.ceil(items.length / perPage));
      page = Math.min(Math.max(1, page), pageCount);
      const start = size === 'all' ? 0 : (page - 1) * perPage;
      const end = size === 'all' ? items.length : Math.min(start + perPage, items.length);

      items.forEach((item, index) => {
        const shouldHide = index < start || index >= end;
        const hiddenByPager = item.dataset.ubpHidden === 'true';
        if (shouldHide && !hiddenByPager) {
          item.dataset.ubpHidden = 'true';
          item.style.display = 'none';
        } else if (!shouldHide && hiddenByPager) {
          delete item.dataset.ubpHidden;
          item.style.removeProperty('display');
        }
      });

      showPager(grid, items.length, start, end, pageCount);
    } finally {
      applying = false;
    }
  }

  const schedule = () => {
    if (scheduled) return;
    scheduled = true;
    window.requestAnimationFrame(() => {
      scheduled = false;
      apply();
    });
  };

  window.addEventListener('hashchange', () => {
    page = 1;
    firstEntryHref = '';
    schedule();
  });

  const root = document.getElementById('nc-root') || document.body;
  const observer = new MutationObserver((records) => {
    // Ignora los cambios que provienen del propio paginador para no realimentar el ciclo.
    const relevant = records.some((record) => {
      const target = record.target;
      if (!(target instanceof Element)) return true;
      return !target.closest('[data-ubp-pager]');
    });
    if (relevant) schedule();
  });
  observer.observe(root, { childList: true, subtree: true });

  schedule();
})();

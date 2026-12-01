'use strict';

/**
 * Trusted placeholder descriptions for each page until final copy is approved
 * in TASK-027. Rendered strictly via textContent.
 */
const PAGE_DESCRIPTIONS = Object.freeze({
  home: 'Placeholder summary: explore how simple local rules produce emergent cellular life, then launch the interactive simulator.',
  simulator: 'Placeholder summary: draw living cells, step through generations, resize the viewport, and pan across the simulation universe.'
});

const INTERACTIVE_SELECTOR =
  'a, button, input, select, textarea, label, summary, [tabindex]:not([tabindex="-1"])';

/**
 * Validate a page identifier against the trusted description dictionary.
 * @param {string | undefined} value
 * @returns {string | null}
 */
function resolvePageKey(value) {
  if (typeof value !== 'string') {
    return null;
  }
  return Object.hasOwn(PAGE_DESCRIPTIONS, value) ? value : null;
}

/**
 * Initialize expandable header state, toggle handling, and link previews.
 * @param {Document} [root=document]
 */
export function initHeader(root = document) {
  const header = root.querySelector('.site-header');
  if (!header) {
    return;
  }

  const nav = header.querySelector('.site-nav');
  const panel = header.querySelector('.header-panel');
  const descriptionEl = header.querySelector('[data-header-description]');
  const toggleButton = header.querySelector('.header-toggle');

  const currentPageKey = resolvePageKey(header.dataset.page) ?? 'home';
  let isCollapsed = header.classList.contains('is-collapsed');
  let hoveredKey = null;
  let focusedKey = null;

  function applyExpandedState(collapsed) {
    isCollapsed = Boolean(collapsed);
    header.classList.toggle('is-collapsed', isCollapsed);

    if (toggleButton) {
      toggleButton.setAttribute('aria-expanded', String(!isCollapsed));
      toggleButton.setAttribute(
        'aria-label',
        isCollapsed ? 'Expand page description' : 'Collapse page description'
      );
    }

    if (panel) {
      panel.setAttribute('aria-hidden', String(isCollapsed));
    }
  }

  function renderDescription() {
    if (!descriptionEl) {
      return;
    }
    const activeKey = hoveredKey ?? focusedKey ?? currentPageKey;
    const nextText = PAGE_DESCRIPTIONS[activeKey] ?? PAGE_DESCRIPTIONS[currentPageKey];
    if (descriptionEl.textContent !== nextText) {
      descriptionEl.textContent = nextText;
    }
  }

  // Synchronize initial ARIA state with the page's default collapsed/expanded class.
  applyExpandedState(isCollapsed);
  renderDescription();

  header.addEventListener('click', (event) => {
    const target = event.target;
    if (!(target instanceof Element)) {
      return;
    }

    if (toggleButton && toggleButton.contains(target)) {
      applyExpandedState(!isCollapsed);
      return;
    }

    if (target.closest(INTERACTIVE_SELECTOR)) {
      return;
    }

    const selection = root.defaultView?.getSelection?.();
    if (
      selection &&
      selection.type === 'Range' &&
      selection.anchorNode &&
      header.contains(selection.anchorNode)
    ) {
      return;
    }

    applyExpandedState(!isCollapsed);
  });

  if (nav) {
    nav.addEventListener('mouseover', (event) => {
      const target = event.target;
      if (!(target instanceof Element)) {
        return;
      }
      const link = target.closest('.site-nav__link[data-page-target]');
      if (!link || !nav.contains(link)) {
        return;
      }
      const nextKey = resolvePageKey(link.dataset.pageTarget);
      if (nextKey !== hoveredKey) {
        hoveredKey = nextKey;
        renderDescription();
      }
    });

    nav.addEventListener('mouseout', (event) => {
      const target = event.target;
      if (!(target instanceof Element)) {
        return;
      }
      const link = target.closest('.site-nav__link[data-page-target]');
      if (!link) {
        return;
      }
      const related = event.relatedTarget;
      if (related instanceof Node && link.contains(related)) {
        return;
      }
      hoveredKey = null;
      renderDescription();
    });

    nav.addEventListener('mouseleave', () => {
      if (hoveredKey !== null) {
        hoveredKey = null;
        renderDescription();
      }
    });

    nav.addEventListener('focusin', (event) => {
      const target = event.target;
      if (!(target instanceof Element)) {
        return;
      }
      const link = target.closest('.site-nav__link[data-page-target]');
      if (!link || !nav.contains(link)) {
        return;
      }
      const nextKey = resolvePageKey(link.dataset.pageTarget);
      if (nextKey !== focusedKey) {
        focusedKey = nextKey;
        renderDescription();
      }
    });

    nav.addEventListener('focusout', (event) => {
      const related = event.relatedTarget;
      if (related instanceof Node && nav.contains(related)) {
        return;
      }
      if (focusedKey !== null) {
        focusedKey = null;
        renderDescription();
      }
    });
  }
}

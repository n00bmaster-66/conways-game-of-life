'use strict';

import { initHeader } from './header.js';

function initHomePage() {
  initHeader(document);
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initHomePage, { once: true });
} else {
  initHomePage();
}

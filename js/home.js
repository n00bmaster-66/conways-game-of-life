'use strict';

import { initHeader } from './header.js';
import { initHomeDemo } from './home-demo.js';

function initHomePage() {
  initHeader(document);
  initHomeDemo(document);
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initHomePage, { once: true });
} else {
  initHomePage();
}

'use strict';

import { initHeader } from './header.js';

function initSimulatorPage() {
  initHeader(document);
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initSimulatorPage, { once: true });
} else {
  initSimulatorPage();
}

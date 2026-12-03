'use strict';

import { initHeader } from './header.js';
import { initHomeDemo } from './home-demo.js';

/**
 * Highlight the active section link in the homepage table of contents.
 * @param {Document} doc
 */
function initScrollSpy(doc = document) {
  const nav = doc.querySelector('.home-index');
  if (!nav || !('IntersectionObserver' in (doc.defaultView ?? {}))) {
    return;
  }

  const links = Array.from(nav.querySelectorAll('a[href^="#"]'));
  const linkBySectionId = new Map();
  const sections = [];

  for (const link of links) {
    const id = link.getAttribute('href')?.slice(1);
    if (!id) continue;
    const section = doc.getElementById(id);
    if (!section) continue;
    linkBySectionId.set(id, link);
    sections.push(section);
  }

  if (sections.length === 0) {
    return;
  }

  let activeId = sections[0].id;

  function setActive(id) {
    if (id === activeId) return;
    const prev = linkBySectionId.get(activeId);
    const next = linkBySectionId.get(id);
    if (prev) prev.removeAttribute('aria-current');
    if (next) next.setAttribute('aria-current', 'location');
    activeId = id;
  }

  const observer = new doc.defaultView.IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          setActive(entry.target.id);
        }
      }
    },
    { rootMargin: '-18% 0px -65% 0px', threshold: 0 }
  );

  for (const section of sections) {
    observer.observe(section);
  }
}

function initHomePage() {
  initHeader(document);
  initHomeDemo(document);
  initScrollSpy(document);
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initHomePage, { once: true });
} else {
  initHomePage();
}

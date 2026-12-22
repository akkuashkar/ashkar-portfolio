// Path-based section routing: /projects, /experience, ... instead of #projects.
// Nav clicks push the section path and smooth-scroll; direct loads of a
// section path (served index.html by vercel.json, or restored by 404.html on
// GitHub Pages) land on that section.
(() => {
  'use strict';
  if (location.protocol !== 'http:' && location.protocol !== 'https:') return;

  const SECTIONS = ['expertise', 'projects', 'experience', 'education', 'certifications', 'contact'];
  const TITLES = {
    expertise: 'Expertise',
    projects: 'Projects',
    experience: 'Experience',
    education: 'Education',
    certifications: 'Certifications',
    contact: 'Contact'
  };
  const HOME_TITLE = document.title;
  // GitHub Pages serves the site under /ashkar-portfolio/; the custom domain at /.
  const base =
    location.pathname === '/ashkar-portfolio' || location.pathname.startsWith('/ashkar-portfolio/')
      ? '/ashkar-portfolio'
      : '';
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let userNavigated = false;

  // The Education section has no id in index.html; give it one so /education
  // can land on it (and the section[id] scroll-margin applies).
  if (!document.getElementById('education')) {
    const education = [...document.querySelectorAll('section')].find((section) => {
      const eyebrow = section.querySelector('.eyebrow');
      return eyebrow && eyebrow.textContent.includes('Education');
    });
    if (education) education.id = 'education';
  }

  function pathFor(id) {
    return id === 'top' ? (base ? base + '/' : '/') : base + '/' + id;
  }

  function idFromPath(pathname) {
    let path = pathname;
    if (base && path.startsWith(base)) path = path.slice(base.length);
    path = path.replace(/^\/+|\/+$/g, '');
    if (path === '' || path === 'index.html') return 'top';
    return SECTIONS.includes(path) || path === 'top' ? path : null;
  }

  function setUrl(id, push) {
    try {
      history[push ? 'pushState' : 'replaceState']({ section: id }, '', pathFor(id));
    } catch (e) {
      /* URL update is best-effort; scrolling still works. */
    }
  }

  function show(id, smooth) {
    const behavior = smooth && !reducedMotion.matches ? 'smooth' : 'auto';
    if (id === 'top') {
      window.scrollTo({ top: 0, behavior });
    } else {
      const el = document.getElementById(id);
      if (!el) return;
      el.scrollIntoView({ behavior, block: 'start' });
    }
    document.title = TITLES[id] ? TITLES[id] + ' | ' + HOME_TITLE : HOME_TITLE;
  }

  // Point in-page links at their path route (hover / open-in-new-tab show /projects).
  document.querySelectorAll('a[href^="#"]').forEach((link) => {
    const id = link.getAttribute('href').slice(1);
    if (id === 'top' || SECTIONS.includes(id)) link.setAttribute('href', pathFor(id));
  });

  // Capture phase so this runs before the older hash-stripping click handler.
  document.addEventListener(
    'click',
    (event) => {
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const link = event.target.closest ? event.target.closest('a[href]') : null;
      if (!link || link.target === '_blank') return;
      const url = new URL(link.href, location.href);
      if (url.origin !== location.origin || url.hash) return;
      const id = idFromPath(url.pathname);
      if (!id) return;
      event.preventDefault();
      event.stopPropagation();
      userNavigated = true;
      if (location.pathname !== pathFor(id)) setUrl(id, true);
      show(id, true);
    },
    true
  );

  window.addEventListener('popstate', () => {
    userNavigated = true;
    show(idFromPath(location.pathname) || 'top', true);
  });

  // Initial route: direct load, refresh, legacy #hash, or a route restored
  // by 404.html (GitHub Pages has no rewrites, so it bounces through here).
  let initial = idFromPath(location.pathname);
  if (location.hash) {
    const hashId = location.hash.slice(1);
    if (hashId === 'top' || SECTIONS.includes(hashId)) initial = hashId;
  }
  try {
    const restored = sessionStorage.getItem('nav-path-route');
    if (restored) {
      sessionStorage.removeItem('nav-path-route');
      if (restored === 'top' || SECTIONS.includes(restored)) initial = restored;
    }
  } catch (e) {
    /* Storage unavailable; the path/hash route above still applies. */
  }

  if (!initial) return;
  if (location.pathname !== pathFor(initial) || location.hash) setUrl(initial, false);
  if (initial === 'top') {
    document.title = HOME_TITLE;
    return;
  }
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  show(initial, false);
  // Fonts/images can shift layout after first paint, so settle once loaded,
  // unless the visitor has already navigated to another section.
  window.addEventListener('load', () => {
    if (userNavigated) return;
    if (idFromPath(location.pathname) !== initial) setUrl(initial, false);
    show(initial, false);
  });
})();

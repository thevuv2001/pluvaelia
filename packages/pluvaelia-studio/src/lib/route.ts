import { useSyncExternalStore } from 'react';
import { docsPath } from './docs-pages';

const app = document.getElementById('app');

/** The address of the root of the site. Every page says how far away it is. */
export const root = new URL(app?.dataset.root ?? './', location.href).pathname;

const isDocs = app?.dataset.page === 'docs';

export const editorPage = `${root}studio/`;

/** A link to a page of the documentation, from the documentation itself or from the editor. */
export const docsLink = (name: string) => ({
  href: root + docsPath(name),
  target: isDocs ? undefined : '_blank',
});

export type Route =
  | { name: 'home' }
  | { name: 'themes' }
  | { name: 'skill' }
  | { name: 'api' }
  | { name: 'guide'; id: string };

function parse(path: string): Route {
  const id = decodeURIComponent(path.slice(`${root}docs/`.length).replace(/\/.*$/, ''));
  if (id === '') return { name: 'home' };
  if (id === 'themes' || id === 'skill' || id === 'api') return { name: id };
  return { name: 'guide', id };
}

/* The icon has a relative address, which would change its meaning with the address of the page. */
if (isDocs) {
  for (const link of document.querySelectorAll<HTMLLinkElement>('head link[href]')) {
    link.href = new URL(link.href).pathname;
  }
}

/* The pages used to be named after "#", and links to them are still around. */
if (isDocs && /^#(?:guide\/|themes$|skill$|api$)/.test(location.hash)) {
  const name = location.hash.replace(/^#guide\/(?:swimlane|lanes)$/, '#guide/activity');
  history.replaceState(null, '', root + docsPath(name));
}

let path = location.pathname;
let route = parse(path);
const listeners = new Set<() => void>();

function follow() {
  // The skip link and others with a "#" move inside a page, they do not open another one.
  if (location.pathname === path) return;
  path = location.pathname;
  route = parse(path);
  for (const listener of listeners) listener();
}

/** Opens another page of the documentation in place, so that the list beside it stays as it is. */
function open(event: MouseEvent) {
  const link = (event.target as Element).closest?.('a');
  if (
    !link ||
    event.defaultPrevented ||
    event.button !== 0 ||
    event.ctrlKey ||
    event.metaKey ||
    event.shiftKey ||
    event.altKey ||
    (link.target && link.target !== '_self') ||
    link.hasAttribute('download') ||
    link.origin !== location.origin ||
    !link.pathname.startsWith(`${root}docs/`) ||
    link.hash
  )
    return;
  event.preventDefault();
  if (link.pathname !== path) history.pushState(null, '', link.pathname);
  follow();
}

if (isDocs) {
  window.addEventListener('popstate', follow);
  document.addEventListener('click', open);
}

export const useRoute = () =>
  useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => route
  );

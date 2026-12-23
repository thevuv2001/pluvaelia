import { useSyncExternalStore } from 'react';
import { keys, read, write } from './store';

export type Look = 'light' | 'dark';

/* Names of the dark looks that earlier versions of the Studio could save. */
const savedDark = new Set(['dark', 'toi', 'muc', 'reu', 'silver-core', 'cyan-wave', 'violet-echo']);
const listeners = new Set<() => void>();
let look: Look = savedDark.has(read(keys.look) ?? '') ? 'dark' : 'light';

function apply(next: Look) {
  look = next;
  document.documentElement.classList.toggle('dark', next === 'dark');
  for (const listener of listeners) listener();
}
apply(look);

export const useLook = () =>
  useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => look
  );

/** Saves the look, then shows it as a circle that opens from the switch. */
export function pickLook(next: Look, origin: Element) {
  if (next === look) return;
  write(keys.look, next);
  const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!document.startViewTransition || still) {
    apply(next);
    return;
  }
  const box = origin.getBoundingClientRect();
  const x = box.left + box.width / 2;
  const y = box.top + box.height / 2;
  const radius = Math.hypot(
    Math.max(x, window.innerWidth - x),
    Math.max(y, window.innerHeight - y)
  );
  document
    .startViewTransition(() => apply(next))
    .ready.then(() => {
      document.documentElement.animate(
        { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
        {
          duration: 520,
          easing: 'cubic-bezier(.2,.75,.25,1)',
          pseudoElement: '::view-transition-new(root)',
        }
      );
    })
    .catch(() => {
      /* A skipped transition has already applied the look. */
    });
}

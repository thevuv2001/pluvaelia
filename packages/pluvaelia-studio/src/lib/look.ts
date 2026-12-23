import { useSyncExternalStore } from 'react';
import { openLook } from './look-circle';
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

/** Saves the look, then shows it. */
export function pickLook(next: Look, origin: Element) {
  if (next === look) return;
  write(keys.look, next);
  openLook(origin, () => apply(next));
}

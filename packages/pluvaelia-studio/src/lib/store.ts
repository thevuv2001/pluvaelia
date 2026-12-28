/* What Studio remembers in the browser. The names are older than Pluvaelia, so saved work is kept. */
export const keys = {
  code: 'pluvaelia-studio-code',
  title: 'pluvaelia-studio-title',
  look: 'pluvaelia-studio-web-theme',
  nav: 'pluvaelia-studio-nav',
  view: 'pluvaelia-studio-view',
  grid: 'pluvaelia-studio-grid',
  split: 'pluvaelia-studio-split',
  surface: 'pluvaelia-studio-editor-surface',
  ribbon: 'pluvaelia-studio-ribbon',
  ribbonFolded: 'pluvaelia-studio-ribbon-folded',
  dockRight: 'pluvaelia-studio-dock-right',
  example: 'pluvaelia-studio-example',
  svg: 'pluvaelia-studio-svg-3',
  saved: 'pluvaelia-studio-saved',
  diagrams: 'pluvaelia-studio-diagrams',
  marks: 'pluvaelia-studio-marks',
  pane: 'pluvaelia-studio-pane',
  message: 'pluvaelia-studio-message',
} as const;

export const read = (key: string) => localStorage.getItem(key);
/** Keeps a value, and tells whether the browser took it. */
export function write(key: string, value: string) {
  try {
    localStorage.setItem(key, value);
    return true;
  } catch {
    /* The browser is out of room: the page keeps working, only the copy is missing. */
    return false;
  }
}

/** An example on its way from the documentation to the editor, in the same tab. */
export interface Example {
  code: string;
  title: string;
}

export const sendExample = (example: Example) =>
  sessionStorage.setItem(keys.example, JSON.stringify(example));

/** Takes the example that waits for the editor, once. */
export function takeExample(): Example | undefined {
  const text = sessionStorage.getItem(keys.example);
  sessionStorage.removeItem(keys.example);
  return text ? (JSON.parse(text) as Example) : undefined;
}

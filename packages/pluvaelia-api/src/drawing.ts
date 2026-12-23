/* What the renderer and the page it draws in say to each other. */

export interface DrawOptions {
  /** Unique, so that several SVGs can share one web page. */
  id: string;
  code: string;
  theme?: string;
  background?: string;
  /** Whether the result is an SVG file, or a drawing left on the page to photograph. */
  file: boolean;
  /** Whether the image format has no transparency. */
  opaque: boolean;
}

export type DrawResult =
  | { error: string }
  | { width: number; height: number; background: string; svg?: string };

declare global {
  interface Window {
    pluvaelia: { ready: Promise<void>; draw: (options: DrawOptions) => DrawResult };
  }
}

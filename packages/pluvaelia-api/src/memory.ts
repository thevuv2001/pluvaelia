import type { Renderer } from './renderer.js';
import type { ImageRequest } from './request.js';

/** The parts of a request that change the picture. An SVG has no scale, for one. */
export const pictureKey = ({ code, format, scale, theme, background }: ImageRequest) =>
  JSON.stringify([code, format, format === 'svg' ? 0 : scale, theme, background]);

/**
 * Keeps the last pictures, so that the same request is drawn once. Requests for a picture that is
 * being drawn wait for it and draw nothing themselves.
 */
export function withMemory(renderer: Renderer, maxBytes: number): Renderer {
  // A Map keeps the order in which its keys were set: the first one has waited longest.
  const kept = new Map<string, Buffer>();
  const drawing = new Map<string, Promise<Buffer>>();
  let bytes = 0;

  function keep(key: string, picture: Buffer) {
    // One huge picture does not push out all the others.
    if (picture.length > maxBytes / 4) return;
    kept.set(key, picture);
    bytes += picture.length;
    for (const [oldest, { length }] of kept) {
      if (bytes <= maxBytes) break;
      kept.delete(oldest);
      bytes -= length;
    }
  }

  return {
    ...renderer,
    async render(request) {
      const key = pictureKey(request);
      const known = kept.get(key);
      if (known) {
        kept.delete(key);
        kept.set(key, known);
        return known;
      }
      let work = drawing.get(key);
      if (!work) {
        work = renderer.render(request).finally(() => drawing.delete(key));
        drawing.set(key, work);
        const picture = await work;
        keep(key, picture);
        return picture;
      }
      return work;
    },
  };
}

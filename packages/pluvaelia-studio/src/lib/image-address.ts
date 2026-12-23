import type { Example } from '@/lib/api-spec';
import { apiBase } from '@/lib/api-spec';

/** The address under which the API shows a diagram, with the code itself packed into it. */
export async function imageAddress({ code, format = 'png', ...rest }: Example): Promise<string> {
  const packed = new Blob([code]).stream().pipeThrough(new CompressionStream('deflate-raw'));
  const bytes = new Uint8Array(await new Response(packed).arrayBuffer());
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  const name = btoa(binary).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '');
  const url = new URL(`${apiBase}/images/${name}.${format}`, location.origin);
  for (const [key, value] of Object.entries(rest)) url.searchParams.set(key, String(value));
  return url.href;
}

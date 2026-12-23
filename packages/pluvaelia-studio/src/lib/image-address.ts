import type { Example } from '@/lib/api-spec';
import { apiBase } from '@/lib/api-spec';
import { pack } from '@/lib/pack';

/** The address under which the API shows a diagram, with the code itself packed into it. */
export async function imageAddress({ code, format = 'png', ...rest }: Example): Promise<string> {
  const url = new URL(`${apiBase}/images/${await pack(code)}.${format}`, location.origin);
  for (const [key, value] of Object.entries(rest)) url.searchParams.set(key, String(value));
  return url.href;
}

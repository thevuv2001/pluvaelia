import { texts } from '@/texts';
import type { Example } from '@/lib/api-spec';

/** The same request in the languages a caller is likely to use. */
export function requestSamples(address: string, request: Example, picture: string) {
  const json = JSON.stringify(request, null, 2);
  const file = `${texts.name.file}.${request.format === 'jpeg' ? 'jpg' : (request.format ?? 'png')}`;
  const text = (value: string) => JSON.stringify(value);
  const python = Object.entries(request)
    .map(([key, value]) => `    ${text(key)}: ${JSON.stringify(value)},`)
    .join('\n');
  const sharp = Object.entries(request)
    .map(([key, value]) => `    ${key} = ${JSON.stringify(value)},`)
    .join('\n');
  return [
    {
      id: 'curl',
      title: 'cURL',
      // A quote inside a single-quoted shell text closes it, is written on its own, and opens it again.
      code: `curl --fail-with-body ${address} \\
  -H 'Content-Type: application/json' \\
  -o ${file} \\
  -d '${json.replaceAll("'", `'\\''`)}'`,
    },
    {
      id: 'js',
      title: 'JavaScript',
      code: `import { writeFile } from 'node:fs/promises';

const response = await fetch('${address}', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(${json.replaceAll('\n', '\n  ')}),
});
if (!response.ok) throw new Error((await response.json()).detail);

await writeFile('${file}', Buffer.from(await response.arrayBuffer()));`,
    },
    {
      id: 'python',
      title: 'Python',
      code: `import requests

response = requests.post("${address}", json={
${python}
})
if not response.ok:
    raise RuntimeError(response.json().get("detail"))

with open("${file}", "wb") as file:
    file.write(response.content)`,
    },
    {
      id: 'csharp',
      title: 'C#',
      code: `using System.Net.Http.Json;

using var http = new HttpClient();
var response = await http.PostAsJsonAsync("${address}", new
{
${sharp}
});
if (!response.IsSuccessStatusCode)
    throw new Exception(await response.Content.ReadAsStringAsync());

await File.WriteAllBytesAsync("${file}", await response.Content.ReadAsByteArrayAsync());`,
    },
    { id: 'html', title: 'HTML', code: `<img src="${picture}" alt="">` },
    { id: 'markdown', title: 'Markdown', code: `![](${picture})` },
  ];
}

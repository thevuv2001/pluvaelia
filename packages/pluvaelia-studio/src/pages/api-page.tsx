import { DownloadIcon, PlayIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { useEffect, useRef, useState } from 'react';
import { Alert, AlertDescription, AlertTitle } from '@/components/reui/alert';
import { Badge } from '@/components/reui/badge';
import {
  CodeBlock,
  CodeBlockContent,
  CodeBlockCopyButton,
  CodeBlockHeader,
  CodeBlockTitle,
} from '@/components/reui/code-block/code-block';
import {
  Frame,
  FrameDescription,
  FrameHeader,
  FramePanel,
  FrameTitle,
} from '@/components/reui/frame';
import { Button } from '@/components/ui/button';
import { Field, FieldDescription, FieldGroup, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Spinner } from '@/components/ui/spinner';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Textarea } from '@/components/ui/textarea';
import { formatNumber, texts } from '@/texts';
import { requestSamples } from '@/lib/api-samples';
import type { Example, Field as SpecField, Spec } from '@/lib/api-spec';
import { apiBase, spec } from '@/lib/api-spec';
import { saveBlob } from '@/lib/export';
import { imageAddress } from '@/lib/image-address';
import { cn } from '@/lib/utils';
import { Page } from './page';

const imagesUrl = new URL(`${apiBase}/images`, location.origin).href;

/** Text of the OpenAPI document, where `code` is written between backticks. */
function Prose({ children }: { children: string }) {
  return children.split('`').map((part, index) =>
    index % 2 ? (
      <code key={index} className="rounded-md border bg-muted px-1 py-0.5 font-mono text-xs">
        {part}
      </code>
    ) : (
      part
    )
  );
}

function Section({ title, note, children }: { title: string; note?: string; children: ReactNode }) {
  return (
    <section className="flex min-w-0 flex-col gap-4">
      <div>
        <h2 className="text-lg font-semibold tracking-tight">{title}</h2>
        {note && (
          <p className="mt-1 max-w-3xl text-sm leading-relaxed text-muted-foreground">
            <Prose>{note}</Prose>
          </p>
        )}
      </div>
      {children}
    </section>
  );
}

function Code({ code, title }: { code: string; title: string }) {
  const { copyCode, copied } = texts.page;
  const lines = code
    .split('\n')
    .map((text, index) => ({ number: index + 1, text, tokens: [{ content: text }] }));
  return (
    <CodeBlock code={code} lines={lines} label={title}>
      <CodeBlockHeader>
        <CodeBlockTitle>{title}</CodeBlockTitle>
        <CodeBlockCopyButton className="ml-auto" labels={{ copy: copyCode, copied }} />
      </CodeBlockHeader>
      <div className="min-h-0 min-w-0 flex-1 overflow-auto">
        <CodeBlockContent />
      </div>
    </CodeBlock>
  );
}

function RequestCode({ request }: { request: Example }) {
  const [picture, setPicture] = useState('');
  const wanted = JSON.stringify(request);
  useEffect(() => {
    let here = true;
    void imageAddress(JSON.parse(wanted) as Example).then((address) => {
      if (here) setPicture(address);
    });
    return () => {
      here = false;
    };
  }, [wanted]);
  const samples = requestSamples(imagesUrl, request, picture);
  return (
    <Tabs defaultValue={samples[0].id} className="min-w-0">
      <TabsList>
        {samples.map((sample) => (
          <TabsTrigger key={sample.id} value={sample.id} className="px-3">
            {sample.title}
          </TabsTrigger>
        ))}
      </TabsList>
      {samples.map((sample) => (
        <TabsContent key={sample.id} value={sample.id} className="min-w-0">
          <Code code={sample.code} title={sample.title} />
        </TabsContent>
      ))}
    </Tabs>
  );
}

const themeOfCode = 'code';

interface Draft {
  code: string;
  format: string;
  theme: string;
  scale: string;
  background: string;
}

const draftOf = (example: Example, { formats, scale }: Spec): Draft => ({
  code: example.code,
  format: example.format ?? formats[0],
  theme: example.theme ?? themeOfCode,
  scale: String(example.scale ?? scale.default),
  background: example.background ?? '',
});

/** Only what differs from the defaults, so that the sample code stays short. */
const requestOf = (
  { code, format, theme, scale, background }: Draft,
  { scale: { default: usual } }: Spec
): Example => ({
  code,
  format,
  ...(theme !== themeOfCode && { theme }),
  ...(format !== 'svg' && Number(scale) !== usual && { scale: Number(scale) }),
  ...(background.trim() && { background: background.trim() }),
});

/* With neither an image nor a problem, no API answered. */
interface Answer {
  status?: number;
  seconds: number;
  image?: { url: string; blob: Blob };
  problem?: { title: string; detail?: string };
}

async function send(request: Example, key: string): Promise<Answer> {
  const start = performance.now();
  const seconds = () => (performance.now() - start) / 1000;
  try {
    const response = await fetch(imagesUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(key && { Authorization: `Bearer ${key}` }),
      },
      body: JSON.stringify(request),
    });
    const { status } = response;
    const type = response.headers.get('content-type') ?? '';
    if (response.ok && type.startsWith('image/')) {
      const blob = await response.blob();
      return { status, seconds: seconds(), image: { url: URL.createObjectURL(blob), blob } };
    }
    if (type.startsWith('application/problem+json')) {
      const problem = (await response.json()) as Answer['problem'];
      return { status, seconds: seconds(), problem };
    }
  } catch {
    // No connection: the same advice as for a server that has no API behind it.
  }
  return { seconds: seconds() };
}

function Choice({
  id,
  label,
  value,
  items,
  onChange,
}: {
  id: string;
  label: string;
  value: string;
  items: Record<string, string>;
  onChange: (value: string) => void;
}) {
  return (
    <Field>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <Select items={items} value={value} onValueChange={(next) => next && onChange(next)}>
        <SelectTrigger id={id} className="w-full">
          <SelectValue />
        </SelectTrigger>
        <SelectContent alignItemWithTrigger={false}>
          {Object.entries(items).map(([key, title]) => (
            <SelectItem key={key} value={key}>
              {title}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </Field>
  );
}

const same = (names: string[]) => Object.fromEntries(names.map((name) => [name, name]));

function Result({ answer, format }: { answer: Answer | null; format: string }) {
  const { api } = texts;
  if (!answer) {
    return <p className="m-auto text-center text-sm text-muted-foreground">{api.waiting}</p>;
  }
  if (!answer.image) {
    const { title, detail } = answer.problem ?? {
      title: api.unreachable,
      detail: api.unreachableNote(imagesUrl),
    };
    return (
      <Alert variant="destructive">
        <AlertTitle>{title}</AlertTitle>
        <AlertDescription className="font-mono text-xs break-words whitespace-pre-wrap">
          {detail}
        </AlertDescription>
      </Alert>
    );
  }
  return (
    <img
      src={answer.image.url}
      alt={api.imageAlt(format.toUpperCase())}
      className="m-auto max-h-[32rem] max-w-full"
    />
  );
}

function TryIt({
  draft,
  setDraft,
  example,
  setExample,
}: {
  draft: Draft;
  setDraft: (draft: Draft) => void;
  example: string;
  setExample: (id: string) => void;
}) {
  const { api, design, name } = texts;
  const [key, setKey] = useState('');
  const [busy, setBusy] = useState(false);
  const [answer, setAnswer] = useState<Answer | null>(null);
  const [sent, setSent] = useState(draft.format);
  const url = useRef<string>(undefined);
  useEffect(() => () => URL.revokeObjectURL(url.current ?? ''), []);
  const set = (change: Partial<Draft>) => setDraft({ ...draft, ...change });

  async function run() {
    setBusy(true);
    const next = await send(requestOf(draft, spec), key.trim());
    URL.revokeObjectURL(url.current ?? '');
    url.current = next.image?.url;
    setSent(draft.format);
    setAnswer(next);
    setBusy(false);
  }

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Frame spacing="sm" className="min-w-0">
        <FrameHeader>
          <FrameTitle>{api.request}</FrameTitle>
        </FrameHeader>
        <FramePanel>
          <form
            onSubmit={(event) => {
              event.preventDefault();
              void run();
            }}
          >
            <FieldGroup>
              <Choice
                id="api-example"
                label={api.example}
                value={example}
                items={Object.fromEntries(spec.examples.map(({ id, summary }) => [id, summary]))}
                onChange={setExample}
              />
              <Field>
                <FieldLabel htmlFor="api-code">{api.code}</FieldLabel>
                <Textarea
                  id="api-code"
                  value={draft.code}
                  spellCheck={false}
                  className="h-52 font-mono text-xs leading-relaxed"
                  onChange={(event) => set({ code: event.target.value })}
                />
              </Field>
              <div className="grid grid-cols-2 gap-4">
                <Choice
                  id="api-format"
                  label={api.format}
                  value={draft.format}
                  items={Object.fromEntries(spec.formats.map((name) => [name, name.toUpperCase()]))}
                  onChange={(format) => set({ format })}
                />
                <Choice
                  id="api-theme"
                  label={design.theme}
                  value={draft.theme}
                  items={{ [themeOfCode]: api.themeOfCode, ...same(spec.themes) }}
                  onChange={(theme) => set({ theme })}
                />
                <Field data-disabled={draft.format === 'svg' || undefined}>
                  <FieldLabel htmlFor="api-scale">{api.scale}</FieldLabel>
                  <Input
                    id="api-scale"
                    type="number"
                    min={spec.scale.minimum}
                    max={spec.scale.maximum}
                    step={0.5}
                    required
                    disabled={draft.format === 'svg'}
                    value={draft.scale}
                    onChange={(event) => set({ scale: event.target.value })}
                  />
                </Field>
                <Field>
                  <FieldLabel htmlFor="api-background">{api.background}</FieldLabel>
                  <Input
                    id="api-background"
                    placeholder={api.backgroundOfTheme}
                    value={draft.background}
                    onChange={(event) => set({ background: event.target.value })}
                  />
                </Field>
              </div>
              <Field>
                <FieldLabel htmlFor="api-key">{api.key}</FieldLabel>
                <Input
                  id="api-key"
                  type="password"
                  autoComplete="off"
                  value={key}
                  onChange={(event) => setKey(event.target.value)}
                />
                <FieldDescription>{api.keyNote}</FieldDescription>
              </Field>
              <Button type="submit" disabled={busy}>
                {busy ? <Spinner /> : <PlayIcon />} {api.send}
              </Button>
            </FieldGroup>
          </form>
        </FramePanel>
      </Frame>
      <Frame spacing="sm" className="min-w-0">
        <FrameHeader className="min-h-9 flex-row flex-wrap items-center gap-2">
          <FrameTitle>{api.response}</FrameTitle>
          {answer?.status && (
            <>
              <Badge variant={answer.image ? 'success-light' : 'destructive-light'}>
                {answer.status}
              </Badge>
              <span className="text-xs text-muted-foreground">
                {api.seconds(formatNumber(answer.seconds, { maximumFractionDigits: 2 }))}
                {answer.image && `, ${formatNumber(Math.ceil(answer.image.blob.size / 1024))} KB`}
              </span>
            </>
          )}
          {answer?.image && (
            <Button
              variant="ghost"
              size="sm"
              className="ml-auto"
              onClick={() =>
                saveBlob(answer.image!.blob, `${name.file}.${sent === 'jpeg' ? 'jpg' : sent}`)
              }
            >
              <DownloadIcon /> {api.saveImage}
            </Button>
          )}
        </FrameHeader>
        <FramePanel
          className={cn('flex min-h-72 flex-1 flex-col overflow-auto', answer?.image && 'dotted')}
        >
          <div aria-live="polite" className="flex flex-1 flex-col">
            <Result answer={answer} format={sent} />
          </div>
        </FramePanel>
      </Frame>
    </div>
  );
}

function FieldTable({ fields }: { fields: SpecField[] }) {
  const { api } = texts;
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>{api.field}</TableHead>
          <TableHead>{api.type}</TableHead>
          <TableHead className="w-full">{api.meaning}</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {fields.map((field) => (
          <TableRow key={field.name}>
            <TableCell className="align-top">
              <span className="font-mono text-xs font-medium">{field.name}</span>
              {field.required && (
                <Badge variant="warning-light" size="sm" className="ml-2">
                  {api.required}
                </Badge>
              )}
            </TableCell>
            <TableCell className="align-top font-mono text-xs text-muted-foreground">
              {field.type}
            </TableCell>
            <TableCell className="min-w-72 whitespace-normal">
              {field.description && <Prose>{field.description}</Prose>}
              {(field.limits ?? field.default) && (
                <p className="mt-1 text-xs text-muted-foreground">
                  {[
                    field.limits && api.values(field.limits),
                    field.default && api.fallback(field.default),
                  ]
                    .filter(Boolean)
                    .join(' ')}
                </p>
              )}
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

function Operation({ operation }: { operation: Spec['operations'][number] }) {
  const { api } = texts;
  return (
    <Frame spacing="sm" className="min-w-0">
      <FrameHeader>
        <FrameTitle className="flex flex-wrap items-center gap-2">
          <Badge variant={operation.method === 'GET' ? 'info-light' : 'success-light'}>
            {operation.method}
          </Badge>
          <code className="font-mono text-sm break-all">{operation.path}</code>
          <span className="font-normal text-muted-foreground">{operation.summary}</span>
        </FrameTitle>
        <FrameDescription className="max-w-3xl">
          <Prose>{operation.description}</Prose>
        </FrameDescription>
      </FrameHeader>
      {operation.fields.length > 0 && (
        <FramePanel>
          <h3 className="mb-1 text-sm font-medium">
            {operation.method === 'POST' ? api.body : api.parts}
          </h3>
          <FieldTable fields={operation.fields} />
        </FramePanel>
      )}
      <FramePanel>
        <h3 className="mb-1 text-sm font-medium">{api.response}</h3>
        <Table>
          <TableBody>
            {operation.replies.map((reply) => (
              <TableRow key={reply.status}>
                <TableCell className="w-16 align-top">
                  <Badge variant={reply.status < '400' ? 'success-light' : 'destructive-light'}>
                    {reply.status}
                  </Badge>
                </TableCell>
                <TableCell className="min-w-72 whitespace-normal">
                  <Prose>{reply.description}</Prose>
                  <p className="mt-1 font-mono text-xs text-muted-foreground">
                    {reply.types.join(', ')}
                  </p>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </FramePanel>
    </Frame>
  );
}

function downloadSpec({ document }: Spec) {
  const text = JSON.stringify(document, null, 2);
  saveBlob(new Blob([text], { type: 'application/json' }), 'pluvaelia-openapi.json');
}

export function ApiPage() {
  const { api, shell } = texts;
  const [example, setExample] = useState(spec.examples[0].id);
  const [changed, setChanged] = useState<Draft | null>(null);
  // An example nobody has changed is taken anew, so that it follows the language.
  const draft = changed ?? draftOf(spec.examples.find(({ id }) => id === example)!.value, spec);
  return (
    <Page group={shell.guides} title={shell.api} lead={spec.info.description}>
      <div className="-mt-4 flex flex-wrap items-center gap-2">
        <Badge variant="outline" size="lg">
          OpenAPI {spec.openapi}
        </Badge>
        <Badge variant="outline" size="lg">
          {api.version(spec.info.version)}
        </Badge>
        <Button variant="outline" size="sm" onClick={() => downloadSpec(spec)}>
          <DownloadIcon /> {api.download}
        </Button>
      </div>
      <Section title={api.try} note={api.tryNote}>
        <TryIt
          draft={draft}
          setDraft={setChanged}
          example={example}
          setExample={(id) => {
            setExample(id);
            setChanged(null);
          }}
        />
      </Section>
      <Section title={api.call} note={api.callNote}>
        <RequestCode request={requestOf(draft, spec)} />
      </Section>
      <Section title={api.addresses}>
        {spec.operations.map((operation) => (
          <Operation key={operation.id} operation={operation} />
        ))}
      </Section>
      <Section title={api.key} note={spec.security}>
        <Code title="Header" code={`Authorization: Bearer <${api.keySample}>`} />
      </Section>
      <Section title={api.errors} note={api.errorsNote}>
        <Frame spacing="sm" className="min-w-0">
          <FramePanel>
            <FieldTable fields={spec.problemFields} />
          </FramePanel>
        </Frame>
      </Section>
      <Section title={api.limits}>
        <ul className="flex max-w-3xl list-disc flex-col gap-2 pl-5 text-sm leading-relaxed marker:text-muted-foreground">
          {api.limitList.map((limit) => (
            <li key={limit}>{limit}</li>
          ))}
        </ul>
      </Section>
    </Page>
  );
}

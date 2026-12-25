import { ArrowRightIcon, CopyIcon, PencilIcon, TriangleAlertIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { buttonVariants } from '@/components/ui/button';
import { diagramThemes } from '@/lib/engine';
import { apiBase } from '@/lib/api-spec';
import { docsPath } from '@/lib/docs-pages';
import type { menuGroups } from '@/lib/guides';
import { highlightHtml } from '@/lib/highlight';
import { cn } from '@/lib/utils';
import { GitHubMark, NpmMark } from '@/shell/marks';
import { siteLink as link } from '@/shell/site-frame';
import { ThemeSwatches } from '@/shell/theme-swatches';
import { texts } from '@/texts';
import facts from './company.json';
import { covers, mistake, samples, ways } from './samples';
import type { Part } from './texts';
import { siteTexts } from './texts';

/* The front page as plain HTML. src/home.ts brings the example to life: what it needs to find has a
   `data-` name. Without the script the page still shows every text and a picture of the example. */

const t = siteTexts.home;

export const sectionTitle = 'text-2xl font-semibold tracking-tight text-balance sm:text-3xl';
const panel = 'rounded-2xl border bg-brand/6';

function Heading({ id, title, lead }: { id?: string; title: string; lead: string }) {
  return (
    <div id={id} className="scroll-mt-24">
      <h2 className={sectionTitle}>{title}</h2>
      <p className="mt-2 max-w-prose text-muted-foreground">{lead}</p>
    </div>
  );
}

const escapeHtml = (text: string) =>
  text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');

function Code({ html, className }: { html: string; className?: string }) {
  return (
    <pre
      className={cn('code-type overflow-x-auto rounded-xl border bg-card p-4', className)}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}

/** Tabs, code, picture and themes: a small Studio. */
function Playground({ up }: { up: string }) {
  const first = samples[0];
  const tab =
    'shrink-0 cursor-pointer rounded-full px-3.5 py-1.5 text-sm text-muted-foreground outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 aria-pressed:bg-primary aria-pressed:text-primary-foreground';
  return (
    <section data-play="" aria-label={t.play.label} className={cn(panel, 'mt-10 p-2 sm:p-4')}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          role="group"
          aria-label={t.play.examples}
          className="no-scrollbar flex max-w-full gap-1 overflow-x-auto rounded-full border bg-card p-1"
        >
          {samples.map(({ id, title }) => (
            <button
              key={id}
              type="button"
              data-sample={id}
              aria-pressed={id === first.id}
              className={tab}
            >
              {title}
            </button>
          ))}
        </div>
        <a
          href={`${up}studio/`}
          data-open=""
          className={cn(buttonVariants({ size: 'sm', variant: 'outline' }))}
        >
          {t.play.open}
          <ArrowRightIcon />
        </a>
      </div>

      <div className="mt-3 grid gap-3 lg:h-[30rem] lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        <div className="flex min-h-0 flex-col overflow-hidden rounded-xl border bg-card">
          <p className="flex h-10 shrink-0 items-center gap-2 border-b px-4 text-xs text-muted-foreground">
            <PencilIcon className="size-3.5" />
            {t.play.edit}
          </p>
          <div className="flex min-h-64 flex-1 overflow-auto py-3">
            <div
              data-numbers=""
              aria-hidden="true"
              className="code-type sticky left-0 z-10 w-11 shrink-0 bg-card pr-3 text-right text-muted-foreground/60 select-none"
            >
              {first.code.split('\n').map((_, index) => (
                <div key={index}>{index + 1}</div>
              ))}
            </div>
            <div className="relative min-w-0 flex-1 *:min-w-max">
              <pre
                data-under=""
                aria-hidden="true"
                className="code-type pr-4"
                dangerouslySetInnerHTML={{ __html: highlightHtml(first.code, 0, 0) }}
              />
              <textarea
                data-code=""
                defaultValue={first.code}
                spellCheck={false}
                autoCapitalize="off"
                autoComplete="off"
                aria-label={t.play.code}
                className="code-type code-input absolute inset-0 size-full resize-none overflow-hidden bg-transparent whitespace-pre outline-none"
              />
            </div>
          </div>
          <p
            data-status=""
            role="status"
            className="min-h-10 shrink-0 border-t px-4 py-2.5 text-xs text-muted-foreground data-error:text-destructive"
          >
            {t.play.ready}
          </p>
        </div>
        <div
          data-picture=""
          className="drawing drawing--card flex h-96 items-center justify-center overflow-hidden rounded-xl border bg-[var(--paper,#fff)] p-5 transition-opacity data-stale:opacity-40 lg:h-auto"
        >
          <img
            src={`${up}site/activity.png`}
            alt={t.cover}
            className="max-h-full max-w-full object-contain"
          />
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2">
        <h2 className="text-sm font-medium">{t.play.themes}</h2>
        <div className="flex flex-wrap gap-1.5">
          {diagramThemes.map((theme, index) => (
            <button
              key={theme.id}
              type="button"
              data-theme={theme.id}
              aria-pressed={index === 0}
              className="flex cursor-pointer items-center gap-2 rounded-lg border bg-card py-1 pr-2.5 pl-1 text-xs outline-none hover:border-foreground/30 focus-visible:ring-3 focus-visible:ring-ring/50 aria-pressed:border-brand aria-pressed:ring-1 aria-pressed:ring-brand"
            >
              <ThemeSwatches theme={theme} />
              {theme.id}
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}

type Groups = ReturnType<typeof menuGroups>;

/** A group of types: a real drawing, and every guide of the group. */
function GroupCard({ group, up }: { group: Groups[number]; up: string }) {
  const cover = covers[group.id];
  return (
    <li className="flex flex-col overflow-hidden rounded-2xl border bg-card">
      <a
        href={up + docsPath(cover)}
        tabIndex={-1}
        aria-hidden="true"
        className="flex h-44 items-center justify-center border-b bg-white p-4"
      >
        <img
          src={`${up}site/${cover}.png`}
          alt=""
          loading="lazy"
          className="max-h-full max-w-full object-contain"
        />
      </a>
      <div className="p-4">
        <h3 className="font-semibold">{texts.groups[group.id]}</h3>
        <ul className="mt-2 flex flex-wrap gap-x-3 gap-y-1.5 text-sm text-muted-foreground">
          {group.guides.map((guide) => (
            <li key={guide.id}>
              <a href={up + docsPath(guide.id)} className={cn(link, 'hover:text-brand')}>
                {guide.title}
              </a>
            </li>
          ))}
        </ul>
      </div>
    </li>
  );
}

/** What can be counted. Every number comes from the code itself. */
function Numbers({ groups }: { groups: Groups }) {
  const guides = groups.reduce((sum, group) => sum + group.guides.length, 0);
  const values = [guides, diagramThemes.length, 4, 0];
  return (
    <dl className="mt-20 grid overflow-hidden rounded-2xl border sm:grid-cols-2 lg:grid-cols-4">
      {t.numbers.map(({ title, text }, index) => (
        <div key={title} className="-mt-px -ml-px flex flex-col border-t border-l p-6">
          <dt className="order-2 mt-1 font-medium">{title}</dt>
          <dd className="order-1 text-4xl font-semibold tracking-tight text-brand tabular-nums">
            {values[index]}
          </dd>
          <dd className="order-3 mt-1 text-sm leading-relaxed text-muted-foreground">{text}</dd>
        </div>
      ))}
    </dl>
  );
}

function Feature({ part, children }: { part: Part; children: ReactNode }) {
  return (
    <section className={cn(panel, 'flex min-w-0 flex-col p-5 sm:p-7')}>
      <h2 className="text-xl font-semibold tracking-tight">{part.title}</h2>
      <p className="mt-2 mb-6 text-sm leading-relaxed text-muted-foreground">
        {part.body.join(' ')}
      </p>
      <div className="flex flex-1 flex-col gap-3">{children}</div>
    </section>
  );
}

const button =
  'inline-flex cursor-pointer items-center gap-1.5 rounded-md text-xs text-muted-foreground outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50';

/** Copies the text of the block above it. Shown once the script can do that. */
const Copy = () => (
  <button type="button" data-copy="" hidden className={cn(button, 'w-fit [&[hidden]]:hidden')}>
    <CopyIcon className="size-3.5" />
    <span>{t.copy}</span>
  </button>
);

const commands = (source: string) =>
  [
    `git clone ${source}`,
    `cd ${source.split('/').at(-1)}`,
    'pnpm install',
    'pnpm build:api',
    'pnpm start:api',
  ].join('\n');

/** What the package on npm is for, with code to copy. */
function Ways({ up }: { up: string }) {
  return (
    <div className="mt-24">
      <Heading id="use" title={t.waysTitle} lead={t.waysLead} />
      <div className="mt-8 grid gap-5 lg:grid-cols-2 lg:*:last:col-span-2">
        {(['code', 'page', 'terminal'] as const).map((way) => (
          <Feature key={way} part={t.ways[way]}>
            <Code html={escapeHtml(ways[way])} className="flex-1" />
            <Copy />
          </Feature>
        ))}
      </div>
      <a
        href={up + docsPath('install')}
        className={cn(buttonVariants({ size: 'lg', variant: 'outline' }), 'mt-6')}
      >
        {t.waysMore}
        <ArrowRightIcon />
      </a>
    </div>
  );
}

function Questions() {
  return (
    <section id="questions" className="mt-24 scroll-mt-24">
      <h2 className={sectionTitle}>{t.questionsTitle}</h2>
      <dl className="mt-8 grid gap-x-14 gap-y-8 md:grid-cols-2">
        {t.questions.map(({ title, body }) => (
          <div key={title}>
            <dt className="font-medium">{title}</dt>
            <dd className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
              {body.join(' ')}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

const install = 'npm install pluvaelia';

export function Home({
  up,
  groups,
  message,
  contact,
}: {
  up: string;
  groups: Groups;
  /** What the engine says about the mistake. */
  message: string;
  contact: ReactNode;
}) {
  const { errors, address, own } = t.features;
  return (
    <>
      <div className="grid gap-6 lg:grid-cols-[7fr_5fr] lg:items-end lg:gap-14">
        <h1 className="text-5xl leading-[1.05] font-semibold tracking-tight text-balance sm:text-6xl">
          {t.heading[0]} <span className="block text-brand">{t.heading[1]}</span>
        </h1>
        <div>
          <p className="max-w-prose leading-relaxed text-muted-foreground">{t.lead}</p>
          <div className="mt-5 flex flex-wrap gap-3">
            <a href={`${up}studio/`} className={buttonVariants({ size: 'lg' })}>
              {t.open}
            </a>
            <a
              href={`${up}docs/`}
              className={cn(buttonVariants({ size: 'lg', variant: 'outline' }))}
            >
              {t.guides}
            </a>
          </div>
          {facts.npm && (
            <div className="mt-5 flex items-center gap-3">
              <code className="rounded-lg border bg-card px-3 py-1.5 font-mono text-sm">
                {install}
              </code>
              <Copy />
            </div>
          )}
        </div>
      </div>

      <Playground up={up} />

      <div className="mt-24">
        <Heading id="types" title={t.typesTitle} lead={t.typesLead} />
        <ul className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {groups.map((group) => (
            <GroupCard key={group.id} group={group} up={up} />
          ))}
        </ul>
      </div>

      <Numbers groups={groups} />

      {facts.npm && <Ways up={up} />}

      <div className="mt-24 grid gap-5 lg:grid-cols-2">
        <Feature part={errors}>
          <Code html={highlightHtml(mistake, 0, 0)} className="flex-1" />
          <p className="flex items-start gap-2 rounded-xl border bg-card px-4 py-3 font-mono text-xs leading-relaxed text-destructive">
            <TriangleAlertIcon className="mt-0.5 size-3.5 shrink-0" />
            {message}
          </p>
        </Feature>
        <Feature part={address}>
          <div className="flex h-48 items-center justify-center rounded-xl border bg-white p-4">
            <img
              src={`${up}site/address.png`}
              alt=""
              loading="lazy"
              className="max-h-full max-w-full object-contain"
            />
          </div>
          <p
            data-address={apiBase}
            className="line-clamp-3 rounded-xl border bg-card px-4 py-3 font-mono text-xs leading-relaxed break-all"
          >
            {`![Release](https://…${apiBase}/images/….svg)`}
          </p>
          <Copy />
        </Feature>
      </div>

      <section className="mt-24 grid items-center gap-8 lg:grid-cols-2 lg:gap-14">
        <div>
          <h2 className={sectionTitle}>{own.title}</h2>
          {own.body.map((text) => (
            <p
              key={String(text)}
              className="mt-3 max-w-prose leading-relaxed text-muted-foreground"
            >
              {text}
            </p>
          ))}
          <div className="mt-6 flex flex-wrap gap-3">
            {[
              { name: t.source, href: facts.source, Icon: GitHubMark },
              { name: t.npm, href: facts.npm, Icon: NpmMark },
            ].map(
              ({ name, href, Icon }) =>
                href && (
                  <a
                    key={href}
                    href={href}
                    className={cn(buttonVariants({ size: 'lg', variant: 'outline' }))}
                  >
                    <Icon />
                    {name}
                  </a>
                )
            )}
          </div>
        </div>
        {facts.source && (
          <div className="flex min-w-0 flex-col gap-3">
            <Code html={commands(facts.source)} />
            <Copy />
          </div>
        )}
      </section>

      <Questions />

      {contact && <div className="mt-20 border-t pt-12">{contact}</div>}
    </>
  );
}

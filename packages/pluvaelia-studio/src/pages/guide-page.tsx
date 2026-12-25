import { ArrowRightIcon, InfoIcon, SearchXIcon } from 'lucide-react';
import { useRef } from 'react';
import { Alert, AlertDescription } from '@/components/reui/alert';
import { Button } from '@/components/ui/button';
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@/components/ui/empty';
import { Item, ItemActions, ItemContent, ItemDescription, ItemTitle } from '@/components/ui/item';
import { texts } from '@/texts';
import type { Guide, GuideSection } from '@/lib/guides';
import { guideById, menuGroups } from '@/lib/guides';
import { docsLink, editorPage } from '@/lib/route';
import { sendExample } from '@/lib/store';
import { cn } from '@/lib/utils';
import { GuideTable, GuideText } from './guide-text';
import { DiagramCode, Page, PlainCode, SampleDrawing } from './page';

function tryCode(code: string, title: string) {
  sendExample({ code, title });
  location.assign(editorPage);
}

/**
 * Shows a section at the top of the window. Drawings above it are made as they come near and push
 * it down, so it is put back until they are done or the reader scrolls.
 */
function jumpTo(section: Element | undefined) {
  if (!section?.parentElement) return;
  const stop = new AbortController();
  const show = () => section.scrollIntoView();
  const growth = new ResizeObserver(show);
  stop.signal.addEventListener('abort', () => growth.disconnect());
  for (const event of ['wheel', 'touchstart', 'pointerdown', 'keydown', 'popstate']) {
    window.addEventListener(event, () => stop.abort(), { signal: stop.signal, passive: true });
  }
  setTimeout(() => stop.abort(), 4000);
  growth.observe(section.parentElement);
  show();
}

function Section({ section, kind }: { section: GuideSection; kind: string }) {
  const { guide } = texts;
  return (
    <section className="flex flex-col gap-4">
      <div>
        <h2 className="text-xl font-semibold tracking-tight">{section.title}</h2>
        <GuideText
          text={section.text}
          className="mt-1.5 max-w-3xl gap-2 text-sm leading-relaxed text-muted-foreground"
        />
      </div>
      {section.code && (
        <div className={cn('grid items-stretch gap-4', !section.wide && 'xl:grid-cols-2')}>
          <DiagramCode code={section.code} className="min-w-0">
            <Button size="sm" onClick={() => tryCode(section.code!, kind)}>
              {guide.try}
            </Button>
          </DiagramCode>
          <SampleDrawing code={section.code} title={guide.result} />
        </div>
      )}
      {section.snippets?.map(({ title, code }) => (
        <PlainCode key={title} title={title} code={code} className="max-w-4xl min-w-0" />
      ))}
      {section.table && <GuideTable table={section.table} className="max-w-4xl" />}
      {section.note && (
        <Alert role="note" variant="info" className="max-w-3xl">
          <InfoIcon />
          <AlertDescription>
            <GuideText text={section.note} />
          </AlertDescription>
        </Alert>
      )}
    </section>
  );
}

/** Jumps by script, because the drawings above a section still push it down. */
function Contents({ guide, onPick }: { guide: Guide; onPick: (index: number) => void }) {
  const { contents } = texts.guide;
  return (
    <nav aria-label={contents}>
      <h2 className="text-sm font-medium">{contents}</h2>
      <ul className="mt-2 flex flex-wrap gap-2">
        {guide.sections.map((section, index) => (
          <li key={section.title}>
            <Button variant="outline" size="sm" onClick={() => onPick(index)}>
              {section.title}
            </Button>
          </li>
        ))}
      </ul>
    </nav>
  );
}

function Related({ guide }: { guide: Guide }) {
  const { related } = texts.guide;
  const next = guide.related.map(guideById).filter((item): item is Guide => Boolean(item));
  return (
    <section className="border-t pt-8">
      <h2 className="text-xl font-semibold tracking-tight">{related}</h2>
      <div className="mt-4 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {next.map((item) => (
          <Item key={item.id} variant="outline" render={<a {...docsLink(item.id)} />}>
            <ItemContent>
              <ItemTitle>{item.title}</ItemTitle>
              <ItemDescription>{item.blurb}</ItemDescription>
            </ItemContent>
            <ItemActions>
              <ArrowRightIcon className="size-4 text-muted-foreground" />
            </ItemActions>
          </Item>
        ))}
      </div>
    </section>
  );
}

function NotFound() {
  const { guide, shell } = texts;
  return (
    <Page group={shell.guides} title={guide.missing} lead={guide.missingLead}>
      <Empty className="border">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <SearchXIcon />
          </EmptyMedia>
          <EmptyTitle>{guide.missingTitle}</EmptyTitle>
          <EmptyDescription>{guide.missingNote}</EmptyDescription>
        </EmptyHeader>
        <EmptyContent>
          <Button nativeButton={false} render={<a {...docsLink('home')} />}>
            {guide.back}
          </Button>
        </EmptyContent>
      </Empty>
    </Page>
  );
}

export function GuidePage({ id }: { id: string }) {
  const sections = useRef<HTMLDivElement>(null);
  const t = texts;
  const guide = guideById(id);
  if (!guide) return <NotFound />;
  const group = menuGroups().find((item) => item.guides.includes(guide))?.id;
  return (
    <Page group={group ? t.groups[group] : t.shell.guides} title={guide.title} lead={guide.blurb}>
      <div className="grid gap-6 rounded-2xl border bg-brand/6 p-5 sm:p-6 lg:grid-cols-2">
        <div>
          <h2 className="text-sm font-medium">{t.guide.uses}</h2>
          <ul className="mt-2 flex list-disc flex-col gap-1 pl-5 text-sm leading-relaxed text-muted-foreground">
            {guide.uses.map((use) => (
              <li key={use}>{use}</li>
            ))}
          </ul>
        </div>
        {guide.sections.length > 1 && (
          <Contents guide={guide} onPick={(index) => jumpTo(sections.current?.children[index])} />
        )}
      </div>
      <div ref={sections} className="flex flex-col gap-12 *:scroll-mt-20">
        {guide.sections.map((section) => (
          <Section key={section.title} section={section} kind={guide.title} />
        ))}
      </div>
      <Related guide={guide} />
    </Page>
  );
}

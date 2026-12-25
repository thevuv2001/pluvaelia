import { ArrowRightIcon } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { Item, ItemActions, ItemContent, ItemDescription, ItemTitle } from '@/components/ui/item';
import { texts } from '@/texts';
import { drawDiagram, placeDrawing } from '@/lib/engine';
import type { Guide } from '@/lib/guides';
import { guideById } from '@/lib/guides';
import { docsLink } from '@/lib/route';
import { docsSections } from '@/shell/docs-sections';
import { Page } from './page';

/** The guides for somebody new. */
const first = ['start', 'install'];

/** The types that most people come for. They are shown with a picture. */
const common = ['activity', 'sequence', 'class', 'er', 'bpmn-workflow', 'gantt'];

/** A guide with its first example as a small picture. */
function GuideCard({ guide }: { guide: Guide }) {
  const host = useRef<HTMLSpanElement>(null);
  const { code } = guide.sections[0];
  useEffect(() => placeDrawing(host.current!, drawDiagram(code)), [code]);
  return (
    <a
      {...docsLink(guide.id)}
      className="group flex flex-col overflow-hidden rounded-2xl border bg-card outline-none hover:border-foreground/30 focus-visible:ring-3 focus-visible:ring-ring/50"
    >
      <span
        ref={host}
        aria-hidden="true"
        className="drawing drawing--card flex h-44 items-center justify-center bg-white p-4"
      />
      <span className="flex items-center justify-between border-t px-4 py-3 text-sm font-medium">
        {guide.title}
        <ArrowRightIcon className="size-4 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-brand" />
      </span>
    </a>
  );
}

/** The first page of the documentation: where to begin, the common types, then every page, one group to a row. */
export function DocsHome() {
  const t = texts;
  return (
    <Page title={t.shell.docs} lead={t.shell.docsLead}>
      <section>
        <h2 className="text-2xl font-semibold tracking-tight">{t.shell.begin}</h2>
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          {first.map((id) => {
            const guide = guideById(id)!;
            return (
              <Item key={id} variant="outline" render={<a {...docsLink(id)} />}>
                <ItemContent>
                  <ItemTitle>{guide.title}</ItemTitle>
                  <ItemDescription>{guide.blurb}</ItemDescription>
                </ItemContent>
                <ItemActions>
                  <ArrowRightIcon className="size-4 text-muted-foreground" />
                </ItemActions>
              </Item>
            );
          })}
        </div>
      </section>
      <section>
        <h2 className="text-2xl font-semibold tracking-tight">{t.shell.common}</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {common.map((id) => (
            <GuideCard key={id} guide={guideById(id)!} />
          ))}
        </div>
      </section>
      <section>
        <h2 className="text-2xl font-semibold tracking-tight">{t.shell.all}</h2>
        <dl className="mt-4 grid gap-4 md:grid-cols-2">
          {docsSections(t).map((section) => (
            <div
              key={section.id}
              className="rounded-2xl border bg-brand/6 p-5 md:last:odd:col-span-2"
            >
              <dt className="flex items-center gap-2 font-semibold">
                <section.icon className="size-4 shrink-0 text-brand" />
                {section.title}
              </dt>
              <dd className="mt-3">
                <ul className="flex flex-wrap gap-x-5 gap-y-2 text-sm text-muted-foreground">
                  {section.entries.map((entry) => (
                    <li key={entry.href}>
                      <a
                        {...docsLink(entry.href)}
                        className="rounded-sm underline-offset-4 outline-none hover:text-brand hover:underline focus-visible:ring-3 focus-visible:ring-ring/50"
                      >
                        {entry.title}
                      </a>
                    </li>
                  ))}
                </ul>
              </dd>
            </div>
          ))}
        </dl>
      </section>
    </Page>
  );
}

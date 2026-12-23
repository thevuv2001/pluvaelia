import type { ReactNode } from 'react';
import { buttonVariants } from '@/components/ui/button';
import type { menuGroups } from '@/lib/guides';
import { cn } from '@/lib/utils';
import { OutlineMark } from '@/shell/brand';
import { siteLink as link, SiteFooter, SiteHeader } from '@/shell/site-frame';
import { docsPath } from '@/lib/docs-pages';
import { texts } from '@/texts';
import facts from './company.json';
import type { Part, SiteTexts } from './texts';
import { siteTexts } from './texts';

/** What the company says about itself. The pages leave out what is empty. */
export interface Company {
  /** The address of the site, such as https://pluvaelia.example. Search engines and previews need it. */
  website: string;
  /** The page of the source code. */
  source: string;
  name: string;
  address: string;
  email: string;
  /** The country whose law the terms follow. */
  law: string;
  /** Addresses of pages of the company, such as LinkedIn. */
  profiles: string[];
}
export const company: Company = facts;

export const pageNames = ['home', 'privacy', 'terms'] as const;
export type PageName = (typeof pageNames)[number];

/** Guides whose first example is a picture on the front page, and the theme of each picture.
    "node scripts/build-site.mjs --pictures" draws them. */
export const pictures = [
  { id: 'bpmn-workflow', theme: 'cerulean' },
  { id: 'er', theme: 'plain' },
  { id: 'org', theme: 'materia' },
  { id: 'swot', theme: 'sandstone' },
];

export const pathOf = (page: PageName) => (page === 'home' ? '' : `${page}/`);

interface PageProps {
  /** The way from this page to the root of the site. */
  up: string;
}

const heading = 'text-lg font-semibold tracking-tight';
function Shell({ page, up, children }: PageProps & { page: PageName; children: ReactNode }) {
  return (
    <>
      <a
        href="#content"
        className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:bg-background focus:p-3"
      >
        {texts.shell.skip}
      </a>
      <SiteHeader here={page} up={up} />
      <main id="content" className="mx-auto w-full max-w-6xl px-4 py-12 lg:px-8 lg:py-16">
        {children}
      </main>
      <SiteFooter here={page} up={up} />
    </>
  );
}

function Body({ body }: { body: Part['body'] }) {
  return body.map((item, index) =>
    typeof item === 'string' ? (
      <p key={index}>{item}</p>
    ) : (
      <ul key={index} className="list-disc space-y-2 pl-5">
        {item.map((line) => (
          <li key={line}>{line}</li>
        ))}
      </ul>
    )
  );
}

/** A heading with a short text, on the front page. */
function Fact({ part }: { part: Part }) {
  return (
    <section>
      <h2 className={heading}>{part.title}</h2>
      <div className="mt-2 max-w-prose text-sm leading-relaxed text-muted-foreground">
        <Body body={part.body} />
      </div>
    </section>
  );
}

function Contact({ t }: { t: SiteTexts['home'] }) {
  const rows: [string, ReactNode][] = [
    [t.company, company.name],
    [t.address, company.address],
    [
      t.email,
      company.email && (
        <a href={`mailto:${company.email}`} className={link}>
          {company.email}
        </a>
      ),
    ],
    [
      t.profiles,
      company.profiles.length > 0 && (
        <ul>
          {company.profiles.map((address) => (
            <li key={address}>
              <a href={address} rel="me noopener" className={cn(link, 'break-all')}>
                {address.replace(/^https?:\/\/(www\.)?/, '')}
              </a>
            </li>
          ))}
        </ul>
      ),
    ],
  ];
  const known = rows.filter(([, value]) => Boolean(value));
  if (known.length === 0) return null;
  return (
    <section id="contact">
      <h2 className={heading}>{t.contact}</h2>
      <dl className="mt-3 space-y-3 text-sm leading-relaxed">
        {known.map(([name, value]) => (
          <div key={name}>
            <dt className="text-muted-foreground">{name}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

interface HomeProps extends PageProps {
  groups: ReturnType<typeof menuGroups>;
}

function Home({ up, groups }: HomeProps) {
  const t = siteTexts.home;
  const guides = groups.flatMap((group) => group.guides);
  return (
    <Shell page="home" up={up}>
      <div className="grid items-center gap-10 lg:grid-cols-[5fr_6fr] lg:gap-14">
        <div>
          <OutlineMark className="mb-6 -ml-1" />
          <h1 className="text-4xl font-semibold tracking-tight text-balance sm:text-5xl">
            {t.heading}
          </h1>
          <p className="mt-5 max-w-prose leading-relaxed text-muted-foreground">{t.lead}</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <a href={`${up}studio/`} className={buttonVariants({ size: 'lg' })}>
              {t.open}
            </a>
            <a href={`${up}docs/`} className={buttonVariants({ size: 'lg', variant: 'outline' })}>
              {t.guides}
            </a>
          </div>
        </div>
        <img
          src={`${up}site/activity.png`}
          alt={t.cover}
          className="mx-auto max-h-[34rem] max-w-full rounded-xl border bg-white p-4"
        />
      </div>

      <div className="mt-20 grid gap-x-14 gap-y-10 sm:grid-cols-2">
        {t.works.map((part) => (
          <Fact key={part.title} part={part} />
        ))}
      </div>

      <section className="mt-20">
        <h2 className="text-2xl font-semibold tracking-tight">{t.pictures.title}</h2>
        <p className="mt-2 text-sm text-muted-foreground">{t.pictures.lead}</p>
        <div className="mt-6 grid gap-6 md:grid-cols-2">
          {pictures.map(({ id }) => (
            <a key={id} href={`${up}${docsPath(id)}`} className="group rounded-xl border bg-card">
              <span className="flex h-80 items-center justify-center rounded-t-xl bg-white p-5">
                <img
                  src={`${up}site/${id}.png`}
                  alt=""
                  loading="lazy"
                  className="max-h-full max-w-full object-contain"
                />
              </span>
              <span className="block border-t px-4 py-3 text-sm font-medium group-hover:underline">
                {guides.find((guide) => guide.id === id)!.title}
              </span>
            </a>
          ))}
        </div>
      </section>

      <section className="mt-20">
        <h2 className="text-2xl font-semibold tracking-tight">{t.typesTitle}</h2>
        <p className="mt-2 text-sm text-muted-foreground">{t.typesLead}</p>
        <div className="mt-6 gap-x-10 sm:columns-2 lg:columns-4">
          {groups.map((group) => (
            <div key={group.id} className="mb-8 break-inside-avoid">
              <h3 className="text-sm font-semibold">{texts.groups[group.id]}</h3>
              <ul className="mt-2 space-y-1.5 text-sm text-muted-foreground">
                {group.guides.map((guide) => (
                  <li key={guide.id}>
                    <a href={`${up}${docsPath(guide.id)}`} className={link}>
                      {guide.title}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      <div className="mt-12 grid gap-x-14 gap-y-10 border-t pt-12 sm:grid-cols-2">
        {t.facts.map((part) => (
          <Fact key={part.title} part={part} />
        ))}
        <Contact t={t} />
      </div>
    </Shell>
  );
}

/** What is kept, why and for how long, at a glance. */
function DataTable({ table: { head, rows } }: { table: SiteTexts['privacy']['table'] }) {
  return (
    <div className="mt-8 overflow-x-auto rounded-lg border">
      <table className="w-full min-w-lg text-left text-sm">
        <thead className="bg-muted/50">
          <tr>
            {head.map((name) => (
              <th key={name} scope="col" className="px-4 py-2.5 font-medium">
                {name}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row[0]} className="border-t align-top">
              {row.map((cell) => (
                <td key={cell} className="px-4 py-2.5 leading-relaxed">
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Legal({ page, up }: PageProps & { page: 'privacy' | 'terms' }) {
  const t = siteTexts;
  const parts = [
    ...t[page].parts,
    ...(page === 'terms' && company.law ? [t.law(company.law)] : []),
    ...(company.email ? [t.ask(company.email)] : []),
  ];
  return (
    <Shell page={page} up={up}>
      <article className="mx-auto max-w-2xl">
        <h1 className="text-3xl font-semibold tracking-tight">{t[page].title}</h1>
        <p className="mt-2 text-sm text-muted-foreground">{t.dated}</p>
        <p className="mt-6 leading-relaxed">{t[page].lead}</p>
        {page === 'privacy' && <DataTable table={t.privacy.table} />}
        {parts.map((part) => (
          <section key={part.title} className="mt-10">
            <h2 className={heading}>{part.title}</h2>
            <div className="mt-2 space-y-3 text-sm leading-relaxed text-muted-foreground">
              <Body body={part.body} />
            </div>
          </section>
        ))}
      </article>
    </Shell>
  );
}

export const SitePage = ({ page, ...props }: HomeProps & { page: PageName }) =>
  page === 'home' ? <Home {...props} /> : <Legal page={page} {...props} />;

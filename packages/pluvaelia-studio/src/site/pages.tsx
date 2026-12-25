import type { ReactNode } from 'react';
import type { menuGroups } from '@/lib/guides';
import { cn } from '@/lib/utils';
import { siteLink as link, SiteFooter, SiteHeader } from '@/shell/site-frame';
import { texts } from '@/texts';
import facts from './company.json';
import { Home } from './home';
import type { Part, SiteTexts } from './texts';
import { siteTexts } from './texts';

/** What the person or company behind the site says about itself. The pages leave out what is empty. */
export interface Company {
  /** The address of the site, such as https://pluvaelia.example. Search engines and previews need it. */
  website: string;
  /** The page of the source code. */
  source: string;
  /** The page of the package on npm. */
  npm: string;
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
      <main id="content" className="mx-auto w-full max-w-6xl px-4 py-10 lg:px-8 lg:py-16">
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

/** Nothing, when company.json is empty. */
function contactOf(t: SiteTexts['home']): ReactNode {
  const rows: [string, ReactNode][] = [
    [t.maker, company.name],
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
      <dl className="mt-4 flex flex-wrap gap-x-14 gap-y-4 text-sm leading-relaxed">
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

interface SiteProps extends PageProps {
  groups: ReturnType<typeof menuGroups>;
  message: string;
}

/** What is kept, why and for how long, at a glance. */
function DataTable({ table: { head, rows } }: { table: SiteTexts['privacy']['table'] }) {
  return (
    <div className="overflow-x-auto rounded-2xl border">
      <table className="w-full min-w-lg text-left text-sm">
        <thead className="bg-brand/6">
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

const anchor = (title: string) => title.toLowerCase().replace(/[^a-z]+/g, '-');

/** A page to read: what is on it stays in sight on the left. */
function Legal({ page, up }: PageProps & { page: 'privacy' | 'terms' }) {
  const t = siteTexts;
  const parts = [
    ...t[page].parts,
    ...(page === 'terms' && company.law ? [t.law(company.law)] : []),
    ...(company.email ? [t.ask(company.email)] : []),
  ];
  return (
    <Shell page={page} up={up}>
      <h1 className="text-4xl font-semibold tracking-tight sm:text-5xl">{t[page].title}</h1>
      <p className="mt-4 max-w-2xl text-lg leading-relaxed text-muted-foreground">{t[page].lead}</p>
      <p className="mt-3 text-sm text-muted-foreground">{t.dated}</p>
      <div className="mt-12 grid gap-10 lg:grid-cols-[14rem_minmax(0,1fr)] lg:gap-14">
        <nav aria-label={t.contents} className="self-start lg:sticky lg:top-24">
          <h2 className="text-sm font-semibold">{t.contents}</h2>
          <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
            {parts.map(({ title }) => (
              <li key={title}>
                <a href={`#${anchor(title)}`} className={link}>
                  {title}
                </a>
              </li>
            ))}
          </ul>
        </nav>
        <article className="max-w-2xl space-y-10">
          {page === 'privacy' && <DataTable table={t.privacy.table} />}
          {parts.map((part) => (
            <section key={part.title} id={anchor(part.title)} className="scroll-mt-24">
              <h2 className={heading}>{part.title}</h2>
              <div className="mt-2 space-y-3 leading-relaxed text-muted-foreground">
                <Body body={part.body} />
              </div>
            </section>
          ))}
        </article>
      </div>
    </Shell>
  );
}

export const SitePage = ({ page, up, groups, message }: SiteProps & { page: PageName }) =>
  page === 'home' ? (
    <Shell page="home" up={up}>
      <Home up={up} groups={groups} message={message} contact={contactOf(siteTexts.home)} />
    </Shell>
  ) : (
    <Legal page={page} up={up} />
  );

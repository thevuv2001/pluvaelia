import { MenuIcon, MoonIcon, SunIcon } from 'lucide-react';
import { Button, buttonVariants } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import company from '@/site/company.json';
import { texts } from '@/texts';
import { Mark } from './brand';

/* The top and the bottom of the front page, the legal pages and the documentation. The first two are
   plain HTML without React, so nothing here may need more than a click handler. */

export type Place = 'home' | 'docs' | 'privacy' | 'terms';

interface FrameProps {
  /** The page that is open. */
  here: Place;
  /** The way from this page to the root of the site. */
  up?: string;
  /** Whether this is the documentation, which is wider. */
  inDocs?: boolean;
}

export const siteLink =
  'rounded-sm outline-none hover:text-foreground hover:underline underline-offset-4 focus-visible:ring-3 focus-visible:ring-ring/50';

/** Every link of the bar: its name, its address, and the place it stands for.
    The pages docs/api/ and docs/skill/ still open by address. They are not listed until they are redone. */
const links = ({ up = './' }: FrameProps): { name: string; href: string; place?: Place }[] => [
  { name: texts.site.docs, href: `${up}docs/`, place: 'docs' },
  { name: texts.site.types, href: `${up}#types` },
  { name: texts.shell.themes, href: `${up}docs/themes/` },
  ...(company.source ? [{ name: 'GitHub', href: company.source }] : []),
];

/** `onLook` changes the look. A page without React listens for clicks on `data-look` instead. */
export function SiteHeader({
  onLook,
  ...frame
}: FrameProps & { onLook?: (button: HTMLElement) => void }) {
  const { site, shell } = texts;
  const { here, up = './' } = frame;
  const items = links(frame).map(({ name, href, place }) => (
    <a
      key={href}
      href={href}
      aria-current={place === here ? 'page' : undefined}
      className={cn(
        siteLink,
        'aria-[current=page]:font-medium aria-[current=page]:text-foreground'
      )}
    >
      {name}
    </a>
  ));
  return (
    <header className="sticky top-0 z-30 h-14 w-full border-b bg-background">
      <div className="flex h-full items-center gap-2 px-4 lg:px-6">
        <a
          href={up}
          className="flex items-center gap-2 rounded-lg text-sm font-semibold outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          <Mark />
          Pluvaelia
        </a>
        <nav
          aria-label={site.main}
          className="ml-6 flex gap-6 text-sm text-muted-foreground max-md:hidden"
        >
          {items}
        </nav>
        <Button
          variant="ghost"
          size="icon-sm"
          className="ml-auto"
          data-look=""
          aria-label={shell.changeLook}
          title={shell.changeLook}
          onClick={(event) => onLook?.(event.currentTarget)}
        >
          <MoonIcon className="dark:hidden" />
          <SunIcon className="hidden dark:block" />
        </Button>
        <a href={`${up}studio/`} className={buttonVariants({ size: 'sm' })}>
          <span className="max-sm:hidden">{site.open}</span>
          <span className="sm:hidden">{site.openShort}</span>
        </a>
        <details className="md:hidden">
          <summary
            aria-label={site.menu}
            className={cn(
              buttonVariants({ variant: 'ghost', size: 'icon-sm' }),
              'list-none [&::-webkit-details-marker]:hidden'
            )}
          >
            <MenuIcon />
          </summary>
          <nav
            aria-label={site.main}
            onClick={(event) => event.currentTarget.closest('details')?.removeAttribute('open')}
            className="absolute inset-x-0 top-full flex flex-col gap-4 border-b bg-background px-4 py-5 text-sm text-muted-foreground shadow-sm"
          >
            {items}
          </nav>
        </details>
      </div>
    </header>
  );
}

function Column({ title, links }: { title: string; links: [string, string][] }) {
  return (
    <nav aria-label={title}>
      <h2 className="font-semibold">{title}</h2>
      <ul className="mt-3 space-y-2 text-muted-foreground">
        {links.map(([name, href]) => (
          <li key={href}>
            <a href={href} className={siteLink}>
              {name}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}

export function SiteFooter(frame: FrameProps) {
  const { site } = texts;
  const { up = './', inDocs } = frame;
  const width = cn('mx-auto px-4 lg:px-8', inDocs ? 'max-w-7xl' : 'max-w-6xl');
  return (
    <footer className="border-t text-sm">
      <div className={cn(width, 'grid gap-8 py-10 sm:grid-cols-3')}>
        <Column
          title={site.product}
          links={[
            [site.home, up],
            ['Pluvaelia Studio', `${up}studio/`],
            ...(company.source ? [['GitHub', company.source] as [string, string]] : []),
          ]}
        />
        <Column
          title={site.docs}
          links={[
            [site.guides, `${up}docs/`],
            [site.types, `${up}#types`],
            [texts.shell.themes, `${up}docs/themes/`],
          ]}
        />
        <Column
          title={site.legal}
          links={[
            [site.privacy, `${up}privacy/`],
            [site.terms, `${up}terms/`],
            ...(company.email
              ? [[site.contact, `mailto:${company.email}`] as [string, string]]
              : []),
          ]}
        />
      </div>
      {company.name && <p className={cn(width, 'pb-8 text-muted-foreground')}>{company.name}</p>}
    </footer>
  );
}

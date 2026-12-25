/* The front page, the privacy page and the terms as plain HTML. They have an address of their own and need no
   script, so that search engines and people who check the company can read them. */
import { renderToStaticMarkup } from 'react-dom/server';
import { render } from '../../../pluvaelia-engine/src/index.js';
import { docsPages } from '@/lib/docs-pages';
import { guideById, menuGroups } from '@/lib/guides';
import { openLook } from '@/lib/look-circle';
import { keys } from '@/lib/store';
import type { Company, PageName } from './pages';
import { company, pageNames, pathOf, SitePage } from './pages';
import { addressed, coverTheme, covers, mistake, samples } from './samples';
import { siteTexts } from './texts';

/** On Vercel the site knows its address by itself, so company.json can leave it out. */
const onVercel = process.env.VERCEL_PROJECT_PRODUCTION_URL;
const website = (company.website || (onVercel ? `https://${onVercel}` : '')).replace(/\/+$/, '');

/** Before the site had a front page, Studio was at this address and named its pages after "#". */
const oldAddresses = `if(/^#(guide|themes|skill|api)/.test(location.hash))location.replace('docs/'+location.hash);else if(location.hash==='#try')location.replace('studio/')`;

/** The switch in the header, with the same movement as in the editor. The documentation has its own code for it. */
const lookSwitch = `const openLook=${openLook.toString()};document.addEventListener('click',(event)=>{const button=event.target.closest?.('[data-look]');if(!button)return;const {classList}=document.documentElement;const dark=!classList.contains('dark');localStorage.setItem('${keys.look}',dark?'dark':'light');openLook(button,()=>classList.toggle('dark',dark))})`;

const darkLook = `document.documentElement.classList.toggle('dark', localStorage.getItem('${keys.look}') === 'dark')`;

interface AppPage {
  page: 'docs' | 'editor';
  path: string;
  name: string;
  description: string;
}

/** What a chat or a social network shows when somebody shares the page. */
const Preview = ({ path, name, description }: Omit<AppPage, 'page'>) => (
  <>
    <meta property="og:type" content="website" />
    <meta property="og:site_name" content="Pluvaelia" />
    <meta property="og:title" content={name} />
    <meta property="og:description" content={description} />
    {/* These need the full address of the site. */}
    {website && (
      <>
        <meta property="og:url" content={`${website}/${path}`} />
        <meta property="og:image" content={`${website}/site/cover.png`} />
        <meta name="twitter:card" content="summary_large_image" />
        <link rel="canonical" href={`${website}/${path}`} />
      </>
    )}
  </>
);

/** A page of the documentation or the editor. The script fills it. */
function drawApp({ page, path, name, description }: AppPage) {
  const up = '../'.repeat(path.split('/').length - 1);
  // The saved look, before the first paint.
  const look = `const dark=['dark','toi','muc','reu','silver-core','cyan-wave','violet-echo'];document.documentElement.classList.toggle('dark',dark.includes(localStorage.getItem('${keys.look}')))`;
  return renderToStaticMarkup(
    <html lang="en">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <title>{name}</title>
        <meta name="description" content={description} />
        <Preview path={path} name={name} description={description} />
        <link rel="icon" type="image/svg+xml" href={`${up}pluvaelia-icon.svg`} />
        <link rel="apple-touch-icon" href={`${up}apple-touch-icon.png`} />
        <script dangerouslySetInnerHTML={{ __html: look }} />
        <link rel="stylesheet" href={`${up}studio/studio.css`} />
        <link rel="modulepreload" href={`${up}studio/vendor.js`} />
      </head>
      <body>
        <div id="app" data-page={page} data-root={up} />
        <noscript>
          This page needs JavaScript. <a href={up}>Read about Pluvaelia</a> without it.
        </noscript>
        <script type="module" src={`${up}studio/studio.js`} />
      </body>
    </html>
  );
}

/** Sends an address of before, such as docs.html#guide/er, to where the page is now. */
const moved = (to: string) =>
  renderToStaticMarkup(
    <html lang="en">
      <head>
        <meta charSet="utf-8" />
        <title>Pluvaelia</title>
        <meta name="robots" content="noindex" />
        <script dangerouslySetInnerHTML={{ __html: `location.replace('${to}'+location.hash)` }} />
      </head>
      <body>
        <a href={to}>This page has moved.</a>
      </body>
    </html>
  );

/** What the engine really says about the mistake on the front page. */
const message = render(mistake)
  .problems.map(({ line, message: text }) => `Line ${line}: ${text}`)
  .join(' ');

function draw(page: PageName) {
  const path = pathOf(page);
  const up = path ? '../' : './';
  const { title, description } = siteTexts[page];
  const name = page === 'home' ? title : `${title} · Pluvaelia`;
  return renderToStaticMarkup(
    <html lang="en">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <title>{name}</title>
        <meta name="description" content={description} />
        <Preview path={path} name={name} description={description} />
        <link rel="icon" type="image/svg+xml" href={`${up}pluvaelia-icon.svg`} />
        <link rel="apple-touch-icon" href={`${up}apple-touch-icon.png`} />
        <link rel="stylesheet" href={`${up}studio/studio.css`} />
        <script dangerouslySetInnerHTML={{ __html: darkLook }} />
        <script dangerouslySetInnerHTML={{ __html: lookSwitch }} />
        {page === 'home' && (
          <>
            <script dangerouslySetInnerHTML={{ __html: oldAddresses }} />
            <link rel="modulepreload" href="studio/engine.js" />
            <script type="module" src="studio/home.js" />
          </>
        )}
      </head>
      <body>
        <SitePage page={page} up={up} groups={menuGroups()} message={message} />
      </body>
    </html>
  );
}

/** Every file of the site, by its path from the root. */
export function siteFiles(): Record<string, string> {
  const files: Record<string, string> = {};
  const apps: AppPage[] = [
    {
      page: 'editor',
      path: 'studio/',
      name: 'Pluvaelia Studio',
      description: 'Write Pluvaelia code and see the diagram while you type.',
    },
    ...docsPages().map(({ path, title, description }) => ({
      page: 'docs' as const,
      path,
      name: `${title} · Pluvaelia`,
      description,
    })),
  ];
  const paths = apps.map(({ path }) => path);
  for (const app of apps) {
    files[`${app.path}index.html`] = `<!doctype html>\n${drawApp(app)}\n`;
  }
  files['docs.html'] = `<!doctype html>\n${moved('docs/')}\n`;
  files['studio.html'] = `<!doctype html>\n${moved('studio/')}\n`;
  for (const page of pageNames) {
    const path = pathOf(page);
    paths.push(path);
    files[`${path}index.html`] = `<!doctype html>\n${draw(page)}\n`;
  }
  const sitemap = website ? `\nSitemap: ${website}/sitemap.xml\n` : '';
  files['robots.txt'] = `User-agent: *\nDisallow: /api/\n${sitemap}`;
  if (website) {
    const urls = paths.map((path) => `  <url><loc>${website}/${path}</loc></url>`).join('\n');
    files['sitemap.xml'] = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls}
</urlset>
`;
  }
  return files;
}

/** The code of every picture on the front page, by the name of its file. */
export function pictureCodes() {
  const codes: Record<string, string> = { activity: samples[0].code, address: addressed };
  for (const id of Object.values(covers)) {
    codes[id] = `!theme ${coverTheme}\n${guideById(id)!.sections[0].code}`;
  }
  return codes;
}

/** What company.json does not say yet. The pages leave these lines out. */
export const missing = () =>
  (Object.keys(company) as (keyof Company)[]).filter((key) => company[key].length === 0);

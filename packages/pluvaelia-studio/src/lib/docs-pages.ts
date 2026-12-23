import { texts } from '@/texts';
import { guides } from '@/guides';

/* The documentation has a folder with a page for each guide, so that every guide has an address, a
   title and a description of its own. Guides link to each other as "#guide/class". */

/** `#guide/class` as the way from the root of the site: `docs/class/`. */
export const docsPath = (name: string) => {
  const id = name.replace(/^#?(?:guide\/)?/, '');
  return id === 'home' || id === '' ? 'docs/' : `docs/${id}/`;
};

export interface DocsPage {
  path: string;
  title: string;
  description: string;
}

/** Every page of the documentation. The last two are not listed anywhere until they are redone. */
export function docsPages(): DocsPage[] {
  const { shell, themes, skill } = texts;
  return [
    { path: docsPath('home'), title: shell.docs, description: shell.docsLead },
    ...guides.map(({ id, title, blurb }) => ({
      path: docsPath(id),
      title,
      description: blurb,
    })),
    { path: docsPath('themes'), title: shell.themes, description: themes.lead },
    { path: docsPath('skill'), title: shell.skill, description: skill.lead },
    {
      path: docsPath('api'),
      title: shell.api,
      description: 'Turns Pluvaelia code into SVG, PNG, JPEG or WebP over HTTP.',
    },
  ];
}

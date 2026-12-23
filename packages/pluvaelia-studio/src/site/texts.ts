/** A part of a page: a heading and its paragraphs. A paragraph that is a list is drawn as one. */
export interface Part {
  title: string;
  body: (string | string[])[];
}

export interface SiteTexts {
  home: {
    title: string;
    description: string;
    heading: string;
    lead: string;
    open: string;
    guides: string;
    cover: string;
    works: Part[];
    typesTitle: string;
    typesLead: string;
    pictures: { title: string; lead: string };
    facts: Part[];
    contact: string;
    company: string;
    address: string;
    email: string;
    profiles: string;
  };
  dated: string;
  privacy: {
    title: string;
    description: string;
    lead: string;
    table: { head: string[]; rows: string[][] };
    parts: Part[];
  };
  terms: { title: string; description: string; lead: string; parts: Part[] };
  /** The last part of the privacy and terms pages, when company.json has an email address. */
  ask: (email: string) => Part;
  /** The part of the terms page about the law, when company.json names one. */
  law: (law: string) => Part;
}

export const siteTexts: SiteTexts = {
  home: {
    title: 'Pluvaelia: diagrams as code',
    description:
      'Write a few lines of text and get a clean diagram: UML, BPMN, C4, ER, Gantt, charts and more. Works in the browser, without an account.',
    heading: 'Write text, get a diagram',
    lead: 'Pluvaelia turns a few lines of text into a finished diagram. The text lives next to your code or your documents, so a diagram is changed, reviewed and compared like any other text.',
    open: 'Open Pluvaelia Studio',
    guides: 'See the guides',
    cover: 'An activity diagram of an order, drawn by Pluvaelia',
    works: [
      {
        title: 'One look for every type',
        body: [
          'Every diagram uses the same lines, arrows, fonts and colors. Pick one of nine themes and all of them follow, on screen and in the exported picture.',
        ],
      },
      {
        title: 'An editor in the browser',
        body: [
          'Pluvaelia Studio draws while you type, has buttons for the parts of every type, and exports PNG, SVG and code. Your browser does the drawing, and your work stays in your browser.',
        ],
      },
    ],
    typesTitle: 'Diagram types',
    typesLead: 'Every name opens its guide, with examples you can change.',
    pictures: {
      title: 'Drawn by Pluvaelia',
      lead: 'These pictures come straight from the engine.',
    },
    facts: [
      {
        title: 'Price',
        body: ['Pluvaelia Studio is free to use today and needs no account.'],
      },
      {
        title: 'Open source',
        body: [
          'The engine, Pluvaelia Studio and the image API are available under the MIT license. Everyone may read the code, change it and run it on their own server.',
        ],
      },
    ],
    contact: 'Contact',
    company: 'Company',
    address: 'Address',
    email: 'Email',
    profiles: 'Profiles',
  },
  dated: 'Last changed on 23 December 2026',
  privacy: {
    title: 'Privacy',
    description: 'What Pluvaelia Studio and the Pluvaelia image API do with your data.',
    lead: 'Pluvaelia Studio draws in your browser. It has no accounts, no advertising, no analytics and no cookies.',
    table: {
      head: ['Data', 'What it is for', 'How long it is kept'],
      rows: [
        [
          'Your diagram and settings',
          'To open them again; they stay in your browser',
          'Until you clear them',
        ],
        [
          'Code sent to the image API',
          'To draw the picture',
          'In memory for a short time; a picture with its own address up to one year',
        ],
        [
          'IP address, page, time, browser',
          'To deliver the site, find errors and stop abuse',
          'As long as the hosting provider keeps its logs',
        ],
      ],
    },
    parts: [
      {
        title: 'What stays in your browser',
        body: [
          'Your diagram, its name and your settings (appearance, panels) are kept in the local storage of your browser. They are not sent to us. Clear the data of this site in your browser to delete them.',
        ],
      },
      {
        title: 'What is sent to the image API',
        body: [
          'Diagram code reaches our server only when you or your program ask the image API for a picture, for example when you copy the address of a picture in Pluvaelia Studio:',
          [
            'The server draws the picture and may keep it, with the code it was drawn from, in memory for a short time, so that the same request is answered faster.',
            'A picture with an address of its own holds the whole diagram code in that address. Our cache and our hosting provider may keep the picture for up to one year, and browsers for up to one day. Anyone who has the address can read the code.',
          ],
          'Do not put passwords, keys or personal data into diagrams that you send to the image API.',
        ],
      },
      {
        title: 'Server logs',
        body: [
          'Like every website, our servers and our hosting provider receive your IP address, the address you ask for, the time and the name of your browser. This is used to deliver the site, to find errors and to stop abuse.',
        ],
      },
      {
        title: 'Other websites',
        body: [
          'Fonts, icons and emoji come from this site. If the code of a diagram names a picture on another website, your browser loads it from there, and that website sees your visit.',
        ],
      },
      {
        title: 'Your rights',
        body: [
          'We do not sell personal data and do not make profiles of people. Depending on where you live, you may ask what personal data we hold about you, and ask us to correct or delete it.',
        ],
      },
      {
        title: 'Changes',
        body: ['If this page changes, the date at the top changes with it.'],
      },
    ],
  },
  terms: {
    title: 'Terms of use',
    description: 'The terms for using Pluvaelia Studio and the Pluvaelia image API.',
    lead: 'These terms apply when you use Pluvaelia Studio or the Pluvaelia image API on this website.',
    parts: [
      {
        title: 'Your diagrams are yours',
        body: [
          'You keep all rights to the text you write and the diagrams you make. You may use them for any purpose, also commercially, without naming Pluvaelia.',
        ],
      },
      {
        title: 'What is not allowed',
        body: [
          'Do not use the service',
          [
            'to break the law or the rights of others;',
            'to overload or attack the service, or to get around its limits;',
            'to make or spread content that harms or deceives people.',
          ],
          'We may block requests that do this.',
        ],
      },
      {
        title: 'The software',
        body: [
          'The Pluvaelia engine is available under the MIT license. That license, and not this page, covers the use of the source code.',
        ],
      },
      {
        title: 'No warranty',
        body: [
          'The service is free and is provided as it is. It can change, be interrupted or end. Keep a copy of the diagrams you need: Pluvaelia Studio saves only in your browser.',
          'As far as the law allows, we are not liable for damage from using the service. Nothing here limits liability that the law does not let us limit.',
        ],
      },
      {
        title: 'Changes',
        body: [
          'We may change these terms. The date at the top says when they last changed. If you go on using the service after that, the new terms apply.',
        ],
      },
    ],
  },
  ask: (email) => ({ title: 'Questions', body: [`Write to ${email}.`] }),
  law: (law) => ({ title: 'Law', body: [`These terms follow the law of ${law}.`] }),
};

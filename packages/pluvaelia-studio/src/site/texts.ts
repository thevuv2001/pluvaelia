/** A part of a page: a heading and its paragraphs. A paragraph that is a list is drawn as one. */
export interface Part {
  title: string;
  body: (string | string[])[];
}

export interface SiteTexts {
  home: {
    title: string;
    description: string;
    /** The second part has the color of the brand. */
    heading: [string, string];
    lead: string;
    open: string;
    guides: string;
    source: string;
    copy: string;
    copied: string;
    cover: string;
    play: {
      label: string;
      examples: string;
      edit: string;
      code: string;
      ready: string;
      drawn: (time: string) => string;
      open: string;
      themes: string;
    };
    typesTitle: string;
    typesLead: string;
    /** The numbers themselves are counted in home.tsx, in this order. */
    numbers: { title: string; text: string }[];
    /** Where the package draws. The code of each is in samples.ts. */
    waysTitle: string;
    waysLead: string;
    ways: { code: Part; page: Part; terminal: Part };
    waysMore: string;
    features: { errors: Part; address: Part; own: Part };
    questionsTitle: string;
    questions: Part[];
    npm: string;
    contact: string;
    /** Before the name in company.json. */
    maker: string;
    address: string;
    email: string;
    profiles: string;
  };
  dated: string;
  /** The list of what is on a page to read. */
  contents: string;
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
      'Write a few lines of text and get a clean diagram: UML, BPMN, C4, ER, Gantt, charts and more. Works in the browser, and needs no account.',
    heading: ['Write text,', 'get a diagram.'],
    lead: 'A diagram in Pluvaelia is a few lines of text next to your code or your documents, so it is changed, reviewed and compared like any other text.',
    open: 'Open Pluvaelia Studio',
    guides: 'See the guides',
    source: 'See the code on GitHub',
    copy: 'Copy',
    copied: 'Copied',
    cover: 'An activity diagram of an order, drawn by Pluvaelia',
    play: {
      label: 'Try it',
      examples: 'Examples',
      edit: 'Change the text and watch the diagram follow',
      code: 'Pluvaelia code',
      ready: 'Your browser draws it. Nothing is sent to a server.',
      drawn: (time) => `Drawn in ${time} ms by your browser. Nothing is sent to a server.`,
      open: 'Continue in Studio',
      themes: 'Theme',
    },
    typesTitle: 'One syntax for every type',
    typesLead:
      'Learn it once and draw all of these, with the same lines, arrows and fonts. Every name opens its guide.',
    numbers: [
      { title: 'guides', text: 'Each has examples that open in the editor.' },
      { title: 'themes', text: 'Each fits every type of diagram.' },
      { title: 'picture formats', text: 'SVG, PNG, JPEG and WebP from the image API.' },
      { title: 'packages in the engine', text: 'It is written from the ground up, in TypeScript.' },
    ],
    waysTitle: 'Use it where you work',
    waysLead:
      'Studio needs only a browser. For your own project there is a package on npm, which needs no other package.',
    ways: {
      code: {
        title: 'In code',
        body: ['Text goes in, SVG comes out. Works in Node.js, without a browser.'],
      },
      page: {
        title: 'On a web page',
        body: ['One script tag draws every diagram on the page.'],
      },
      terminal: {
        title: 'In the terminal',
        body: ['Turns files into pictures, also when your documentation is built.'],
      },
    },
    waysMore: 'Read how to use the package',
    features: {
      errors: {
        title: 'A mistake names its line',
        body: [
          'You do not have to guess why nothing is drawn. The message says which line is wrong and what is missing.',
        ],
      },
      address: {
        title: 'Every diagram can have an address',
        body: [
          'Put it into a README, a wiki or a web page like any other picture. The code is inside the address, so there is no file to keep. In Studio, open File and choose Image address.',
        ],
      },
      own: {
        title: 'Free, open and yours to run',
        body: [
          'Pluvaelia Studio is free to use today and needs no account. The engine, Studio and the image API are available under the MIT license, and everyone can take part.',
          'With these lines, Studio and the image API run on your own computer.',
        ],
      },
    },
    questionsTitle: 'Questions',
    questions: [
      {
        title: 'What does it cost?',
        body: [
          'Nothing. Pluvaelia is open source under the MIT license, so you may use it at work and in products of your own. You need no account.',
        ],
      },
      {
        title: 'Who can see my diagrams?',
        body: [
          'Studio and the package draw on your own computer. Code goes to our server only when you ask for an image address, or when you sign in to save your diagrams. Saved diagrams are shown to nobody but you. An image address holds the whole code, so share it only with people who may read it.',
        ],
      },
      {
        title: 'Can I paste Mermaid or PlantUML code?',
        body: [
          'No. Pluvaelia has a syntax of its own, the same for every type, and does not read other languages. The guides have an example of each type to begin with.',
        ],
      },
      {
        title: 'Which pictures can I get?',
        body: [
          'SVG and PNG from Studio, SVG from the package, and SVG, PNG, JPEG and WebP from the image API.',
        ],
      },
      {
        title: 'Where is my work saved?',
        body: [
          'In the browser you use, and in your account when you sign in to Studio. Download it as a .pluv file to keep it elsewhere: it is plain text, so Git shows what has changed.',
        ],
      },
      {
        title: 'Something is wrong or missing. Where do I say so?',
        body: ['Open an issue on GitHub, or write to the address below.'],
      },
    ],
    npm: 'See the package on npm',
    contact: 'Contact',
    maker: 'Made by',
    address: 'Address',
    email: 'Email',
    profiles: 'Profiles',
  },
  dated: 'Last changed on 28 December 2026',
  contents: 'On this page',
  privacy: {
    title: 'Privacy',
    description: 'What Pluvaelia Studio and the Pluvaelia image API do with your data.',
    lead: 'Pluvaelia Studio draws in your browser. It has no advertising and no analytics. An account is your choice, and only the account uses cookies.',
    table: {
      head: ['Data', 'What it is for', 'How long it is kept'],
      rows: [
        [
          'Your diagram and settings',
          'To open them again; they stay in your browser',
          'Until you clear them',
        ],
        [
          'Your account, when you sign in: name, email address and the number Google gives you',
          'To know you again and show who is signed in',
          'Until you delete the account',
        ],
        [
          'Diagrams saved in your account, with earlier versions',
          'To open them again on any device',
          'Until you delete the diagram or the account',
        ],
        [
          'Messages to the AI, its answers and how many you send in a day',
          'To draw what you ask for, to show the chat again and to keep to the daily limit',
          'Until you delete the diagram or the account; the daily number until you delete the account',
        ],
        ['Sign-in cookie', 'To keep you signed in', '30 days, or until you sign out'],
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
          'Your diagram, its name and your settings (appearance, panels) are kept in the local storage of your browser. Without an account they are not sent to us. Clear the data of this site in your browser to delete them.',
        ],
      },
      {
        title: 'What an account keeps',
        body: [
          'You can sign in to Pluvaelia Studio with Google. Then we keep:',
          [
            'your name, your email address and the number by which Google knows you. We do not get your password or anything else from your Google account.',
            'the diagrams you write while you are signed in, and the one that is open when you sign in, with their names, times and up to 20 earlier versions of each.',
            'one cookie that keeps you signed in for up to 30 days. A second one lasts for ten minutes at most, while you sign in.',
          ],
          'The data is in a database that our hosting provider or its partner runs for us. We do not show your diagrams to others and do not use them for anything else.',
          'In Studio you can delete a diagram from its menu in the list, or open the menu of your account and choose Delete account. That deletes the account and all of its diagrams from our database at once. Backups of the database can hold them for a short time longer.',
        ],
      },
      {
        title: 'What is sent to the AI',
        body: [
          'In Studio you can ask an AI to draw or change a diagram. This is your choice, and it needs an account. With each message we send to Google Gemini:',
          [
            'your message, the last few messages of the same chat and the code of the open diagram.',
            'the name of the thing you picked in the diagram, when you picked one.',
          ],
          'We do not send your name, your email address or your account. We use the free plan of the Gemini API, so Google may use what is sent to improve its products, and people at Google may read it. Do not write passwords, keys, personal data or secrets of your company in a message or in a diagram that you change with the AI.',
          'We keep the messages, the answers and the versions that the AI drew with the diagram. They are deleted together with it. What Google has received follows the terms and the privacy policy of Google.',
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
        title: 'Drawing with AI',
        body: [
          'You must be at least 18 years old to draw with the AI in Studio. The number of messages in a day is limited, and the AI is not available in every country.',
          'The AI can be wrong. Check a diagram before you rely on it.',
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
          'The service is free and is provided as it is. It can change, be interrupted or end. Keep a copy of the diagrams you need, also when they are saved in your account.',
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

/* Brings the front page to life: the example can be changed, and its picture follows. Without React,
   so that the page is light. The page itself is src/site/home.tsx. */
import { drawCode } from '@/core/pluvaelia';
import {
  diagramThemes,
  drawDiagram,
  placeDrawing,
  plainTheme,
  splitTheme,
  withTheme,
} from '@/lib/engine';
import { highlightHtml } from '@/lib/highlight';
import { sendExample } from '@/lib/store';
import { pack } from '@/lib/pack';
import { addressed, samples } from '@/site/samples';
import { siteTexts } from '@/site/texts';

const { play: t, copied } = siteTexts.home;
const find = <T extends HTMLElement>(name: string) => document.querySelector<T>(`[data-${name}]`)!;
const all = (name: string) => [...document.querySelectorAll<HTMLElement>(`[data-${name}]`)];

const area = find<HTMLTextAreaElement>('code');
const under = find('under');
const numbers = find('numbers');
const status = find('status');
const picture = find('picture');
let theme = plainTheme;
let sample = samples[0];
let serial = 0;

function draw() {
  const code = area.value;
  under.innerHTML = highlightHtml(code, 0, 0);
  numbers.innerHTML = code
    .replace(/[^\n]+/g, '')
    .split('\n')
    .map((_, i) => `<div>${i + 1}</div>`)
    .join('');
  try {
    const start = performance.now();
    const own = splitTheme(code);
    // A theme that the code names wins, and one that is not there is explained.
    const drawing =
      own.theme || own.unknown
        ? drawDiagram(code)
        : { svg: drawCode(code, `home-${++serial}`, theme), paper: theme.paper };
    const time = performance.now() - start;
    placeDrawing(picture, drawing);
    picture.style.setProperty('--paper', drawing.paper);
    delete picture.dataset.stale;
    delete status.dataset.error;
    status.textContent = t.drawn(time < 10 ? time.toFixed(1) : time.toFixed(0));
  } catch (problem) {
    // The last good picture stays, so that nothing jumps while somebody types.
    picture.dataset.stale = '';
    status.dataset.error = '';
    status.textContent = problem instanceof Error ? problem.message : String(problem);
  }
}

const press = (name: string, chosen: HTMLElement) => {
  for (const button of all(name)) button.setAttribute('aria-pressed', String(button === chosen));
};

for (const button of all('sample')) {
  button.addEventListener('click', () => {
    sample = samples.find(({ id }) => id === button.dataset.sample)!;
    area.value = sample.code;
    press('sample', button);
    draw();
  });
}
for (const button of all('theme')) {
  button.addEventListener('click', () => {
    theme = diagramThemes.find(({ id }) => id === button.dataset.theme)!;
    press('theme', button);
    draw();
  });
}
area.addEventListener('input', draw);

find('open').addEventListener('click', () => {
  const own = splitTheme(area.value);
  const code = own.theme || theme === plainTheme ? area.value : withTheme(area.value, theme.id);
  sendExample({ code, title: sample.title });
});

for (const button of all('copy')) {
  const label = button.querySelector('span')!;
  const before = label.textContent;
  button.hidden = !navigator.clipboard;
  button.addEventListener('click', () => {
    const text = (button.previousElementSibling as HTMLElement).innerText.trim();
    void navigator.clipboard.writeText(text).then(() => {
      label.textContent = copied;
      setTimeout(() => (label.textContent = before), 1500);
    });
  });
}

draw();
const address = find('address');
void pack(addressed).then((name) => {
  const { href } = new URL(`${address.dataset.address}/images/${name}.svg`, location.origin);
  address.textContent = `![Release](${href})`;
});

import { texts } from '@/texts';
import { cn } from '@/lib/utils';

/** The mark of Pluvaelia: an orchid whose lip is a drop of rain. */
export function Mark({ className }: { className?: string }) {
  const petal = 'M0 24C21.6 74.9 72 106.2 72 158A72 72 0 0 1 -72 158C-72 106.2 -21.6 74.9 0 24Z';
  const leaf = 'M0 -24A155.9 155.9 0 0 1 0 -228A155.9 155.9 0 0 1 0 -24Z';
  return (
    <svg
      viewBox="24 16 464 464"
      fill="currentColor"
      aria-hidden="true"
      className={cn('size-8 shrink-0', className)}
    >
      <g transform="translate(256 252)">
        <path d={leaf} />
        <path transform="rotate(110)" d={petal} />
        <path transform="rotate(-110)" d={petal} />
        <path transform="rotate(132)" d={leaf} />
        <path transform="rotate(-132)" d={leaf} />
        <path d="M0 24C12.6 82.5 42 147.8 42 178A42 42 0 0 1 -42 178C-42 147.8 -12.6 82.5 0 24Z" />
      </g>
    </svg>
  );
}

/** The mark in lines, for large sizes only. */
export function OutlineMark({ className }: { className?: string }) {
  const petal = 'M0 46C16.2 92.4 54 129.1 54 168A54 54 0 0 1 -54 168C-54 129.1 -16.2 92.4 0 46Z';
  const leaf = 'M0 -46A128.6 128.6 0 0 1 0 -218A128.6 128.6 0 0 1 0 -46Z';
  return (
    <svg
      viewBox="24 16 464 464"
      fill="none"
      stroke="currentColor"
      strokeWidth="20"
      strokeLinejoin="round"
      aria-hidden="true"
      className={cn('size-20 shrink-0', className)}
    >
      <g transform="translate(256 250)">
        <path d={leaf} />
        <path transform="rotate(108)" d={petal} />
        <path transform="rotate(-108)" d={petal} />
        <path transform="rotate(130)" d={leaf} />
        <path transform="rotate(-130)" d={leaf} />
        <path d="M0 46C9.3 98.8 31 162.7 31 185A31 31 0 0 1 -31 185C-31 162.7 -9.3 98.8 0 46Z" />
      </g>
    </svg>
  );
}

/** The mark in the editor. It opens the site in a new tab, so that the diagram stays open. */
export function Brand() {
  const { shell } = texts;
  return (
    <a
      href="../"
      target="_blank"
      aria-label={shell.siteInNewTab}
      title={shell.siteInNewTab}
      className="flex shrink-0 items-center gap-2 rounded-lg text-sm font-semibold outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
    >
      <Mark />
    </a>
  );
}

import type { ReactNode } from 'react';
import type { GuideTable as Table } from '@/lib/guides';
import { docsLink } from '@/lib/route';
import { cn } from '@/lib/utils';
import { SignPicture } from './sign-picture';

const markup = /(\{\{[^}]+\}\}|`[^`]+`|\*\*[^*]+\*\*|\[[^\]]+\]\(#[^)]+\))/g;

/** Draws `code`, **bold**, pictures and [links](#guide/class) inside a line of a guide. */
function inline(text: string): ReactNode[] {
  return text.split(markup).map((part, index) => {
    if (index % 2 === 0) return part;
    if (part.startsWith('{{')) return <SignPicture key={index} name={part.slice(2, -2)} />;
    if (part.startsWith('`')) {
      return (
        <code
          key={index}
          className="rounded-sm bg-muted px-1 py-0.5 font-mono text-[0.92em] text-foreground"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    if (part.startsWith('**')) {
      return (
        <strong key={index} className="font-semibold text-foreground">
          {part.slice(2, -2)}
        </strong>
      );
    }
    const middle = part.indexOf('](');
    return (
      <a
        key={index}
        {...docsLink(part.slice(middle + 2, -1))}
        className="font-medium text-foreground underline underline-offset-4"
      >
        {part.slice(1, middle)}
      </a>
    );
  });
}

export function GuideText({ text, className }: { text: string; className?: string }) {
  return (
    <div className={cn('flex flex-col', className)}>
      {text.split('\n\n').map((paragraph) => (
        <p key={paragraph}>{inline(paragraph)}</p>
      ))}
    </div>
  );
}

export function GuideTable({ table, className }: { table: Table; className?: string }) {
  return (
    <div className={cn('overflow-x-auto rounded-lg border text-sm', className)}>
      <table className="w-full border-collapse text-left">
        <thead className="bg-muted/50">
          <tr>
            {table.head.map((cell) => (
              <th key={cell} scope="col" className="px-3 py-2 font-medium">
                {cell}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {table.rows.map((row) => (
            <tr key={row.join('|')} className="border-t">
              {row.map((cell, index) => (
                <td key={index} className="px-3 py-2 align-top leading-relaxed">
                  {inline(cell)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

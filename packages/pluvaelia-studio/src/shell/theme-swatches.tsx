import type { DiagramTheme } from '@/lib/engine';
import { cn } from '@/lib/utils';

/** The colors of a diagram theme on its own paper. */
export function ThemeSwatches({ theme, className }: { theme: DiagramTheme; className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        'flex h-5 w-16 shrink-0 items-center justify-center gap-1 rounded-md border',
        className
      )}
      style={{ background: theme.paper }}
    >
      {theme.series.slice(0, 3).map((color) => (
        <i
          key={color}
          className="size-2.5 rounded-full border"
          style={{
            background: color,
            borderColor: theme.border,
          }}
        />
      ))}
    </span>
  );
}

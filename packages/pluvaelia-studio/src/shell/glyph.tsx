import type { ComponentProps, ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { Kbd } from '@/components/ui/kbd';
import { Toggle } from '@/components/ui/toggle';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { iconPaths } from '@/core/studio-icons.js';
import { cn } from '@/lib/utils';

/** One of Studio's Lucide icons, by its name in the icon list. */
export function Glyph({ name, className }: { name: string; className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={cn('size-4 shrink-0', className)}
      dangerouslySetInnerHTML={{ __html: iconPaths(name) }}
    />
  );
}

export function Hint({
  text,
  keys,
  side = 'bottom',
  children,
}: {
  text: string;
  keys?: string;
  side?: ComponentProps<typeof TooltipContent>['side'];
  children: ComponentProps<typeof TooltipTrigger>['render'];
}) {
  return (
    <Tooltip>
      <TooltipTrigger render={children} />
      <TooltipContent side={side}>
        {text}
        {keys && <Kbd>{keys}</Kbd>}
      </TooltipContent>
    </Tooltip>
  );
}

/* A press on a tool must not take the caret out of the code. */
const keepCaret = (event: { preventDefault: () => void }) => event.preventDefault();

type ToolProps = Omit<ComponentProps<typeof Button>, 'children' | 'className'> & {
  /** Left out when the children draw the face of the tool. */
  icon?: string;
  className?: string;
  label: string;
  /** What the tip says, when the label alone is not enough. */
  tip?: string;
  keys?: string;
  /** Shows the label beside the icon. */
  text?: boolean;
  /** Why the tool cannot be used here. It is dimmed, does nothing, and its tip says this. */
  off?: string;
  children?: ReactNode;
};

/* Not `disabled`: a disabled button gets no pointer, so it could not show its tip. */
const dimmed = 'cursor-default opacity-40 hover:bg-transparent hover:text-current';

/** A command of the toolbar: a ReUI button with its name in a tip. */
export function Tool({
  icon,
  label,
  tip,
  keys,
  text = false,
  variant = 'ghost',
  size = text ? 'sm' : 'icon-sm',
  off,
  className,
  onClick,
  children,
  ...props
}: ToolProps) {
  const button = (
    <Button
      variant={variant}
      size={size}
      aria-label={label}
      aria-disabled={off ? true : undefined}
      onMouseDown={keepCaret}
      onClick={off ? undefined : onClick}
      className={cn(off && dimmed, className)}
      {...props}
    >
      {icon && <Glyph name={icon} />}
      {text && label}
      {children}
    </Button>
  );
  if (text && !tip && !keys && !off) return button;
  return (
    <Hint text={off ? `${label}: ${off}` : (tip ?? label)} keys={off ? undefined : keys}>
      {button}
    </Hint>
  );
}

/** A command that is on or off. */
export function ToolToggle({
  icon,
  label,
  keys,
  text = false,
  off,
  ...props
}: Omit<ComponentProps<typeof Toggle>, 'children'> & {
  icon: string;
  label: string;
  keys?: string;
  text?: boolean;
  off?: string;
}) {
  const toggle = (
    <Toggle
      size="sm"
      aria-label={label}
      onMouseDown={keepCaret}
      {...props}
      {...(off && {
        'aria-disabled': true,
        pressed: false,
        onPressedChange: undefined,
        className: dimmed,
      })}
    >
      <Glyph name={icon} />
      {text && label}
    </Toggle>
  );
  if (text && !keys && !off) return toggle;
  return (
    <Hint text={off ? `${label}: ${off}` : label} keys={off ? undefined : keys}>
      {toggle}
    </Hint>
  );
}

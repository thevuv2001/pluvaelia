import { MoonIcon, SunIcon } from 'lucide-react';
import { useRef } from 'react';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { texts } from '@/texts';
import type { Look } from '@/lib/look';
import { pickLook, useLook } from '@/lib/look';

export function LookSwitch() {
  const look = useLook();
  const { shell } = texts;
  const node = useRef<HTMLDivElement>(null);
  return (
    <ToggleGroup
      ref={node}
      variant="outline"
      size="sm"
      spacing={0}
      value={[look]}
      onValueChange={(value) => {
        const next = value.at(-1) as Look | undefined;
        if (next && node.current) pickLook(next, node.current);
      }}
      aria-label={shell.look}
    >
      <ToggleGroupItem value="light" aria-label={shell.light}>
        <SunIcon />
      </ToggleGroupItem>
      <ToggleGroupItem value="dark" aria-label={shell.dark}>
        <MoonIcon />
      </ToggleGroupItem>
    </ToggleGroup>
  );
}

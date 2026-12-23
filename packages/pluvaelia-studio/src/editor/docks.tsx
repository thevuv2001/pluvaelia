import { CheckIcon, XIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { Frame, FrameHeader, FramePanel, FrameTitle } from '@/components/reui/frame';
import { Button } from '@/components/ui/button';
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@/components/ui/empty';
import { Field, FieldGroup, FieldLabel } from '@/components/ui/field';
import { Item, ItemActions, ItemContent, ItemDescription, ItemTitle } from '@/components/ui/item';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { texts } from '@/texts';
import { diagramThemes, themeOf } from '@/lib/engine';
import { guideFor } from '@/lib/guides';
import { GuideTable, GuideText } from '@/pages/guide-text';
import { DiagramCode } from '@/pages/page';
import { docsLink } from '@/lib/route';
import { Glyph, Hint } from '@/shell/glyph';
import { ThemeSwatches } from '@/shell/theme-swatches';
import type { RightDock } from './controller';
import { useEditor, useEditorState } from './controller';
import { ItemColor } from './toolbar';

/* ---------- color of the item ---------- */

/* Their names are in the texts, in the same order. */
const presets = ['#fde68a', '#bbf7d0', '#bfdbfe', '#fecaca', '#ddd6fe', '#1e293b'];

function Properties() {
  const editor = useEditor();
  const { design, dock } = texts;
  const can = useEditorState((state) => state.can.fill);
  const color = useEditorState((state) => state.can.color);
  if (can !== 'yes') {
    return (
      <Empty className="p-4">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <Glyph name="pointer" />
          </EmptyMedia>
          <EmptyTitle>{dock.noItem}</EmptyTitle>
          <EmptyDescription>{can === 'move' ? dock.pickItem : dock.noColors}</EmptyDescription>
        </EmptyHeader>
      </Empty>
    );
  }
  return (
    <ScrollArea className="min-h-0 flex-1">
      <FieldGroup className="gap-5 p-3">
        <Field>
          <FieldLabel>{dock.presets}</FieldLabel>
          <div className="grid grid-cols-6 gap-1.5">
            {presets.map((preset, index) => (
              <Button
                key={preset}
                variant="outline"
                size="icon"
                className="w-full"
                title={dock.presetNames[index]}
                aria-label={`${dock.presets}: ${dock.presetNames[index]}`}
                style={{ background: preset }}
                onClick={() => editor.paintItem(preset)}
              />
            ))}
          </div>
        </Field>
        <Field>
          <FieldLabel>{dock.custom}</FieldLabel>
          <div className="[&_button]:border-border">
            <ItemColor label={design.fill} value={color} onPick={(hex) => editor.paintItem(hex)} />
          </div>
          <Button
            variant="outline"
            size="sm"
            disabled={!color}
            onClick={() => editor.paintItem('')}
          >
            {dock.clear}
          </Button>
        </Field>
      </FieldGroup>
    </ScrollArea>
  );
}

/* ---------- themes ---------- */

function Themes() {
  const editor = useEditor();
  const chosen = useEditorState((state) => themeOf(state.code).id);
  return (
    <ScrollArea className="min-h-0 flex-1">
      <div className="flex flex-col gap-1 p-1.5">
        {diagramThemes.map((theme) => (
          <Item
            key={theme.id}
            size="xs"
            variant={theme.id === chosen ? 'muted' : 'default'}
            className="flex-nowrap text-left hover:bg-muted"
            render={
              <button
                type="button"
                aria-pressed={theme.id === chosen}
                onClick={() => editor.setTheme(theme.id)}
              />
            }
          >
            <ThemeSwatches theme={theme} className="h-9" />
            <ItemContent>
              <ItemTitle>{theme.id}</ItemTitle>
              <ItemDescription className="text-xs">{theme.blurb}</ItemDescription>
            </ItemContent>
            {theme.id === chosen && (
              <ItemActions>
                <CheckIcon className="size-4" />
              </ItemActions>
            )}
          </Item>
        ))}
      </div>
    </ScrollArea>
  );
}

/* ---------- syntax ---------- */

function Syntax() {
  const { dock } = texts;
  const guide = useEditorState((state) => guideFor(state.code));
  return (
    <ScrollArea key={guide.id} className="min-h-0 flex-1">
      <div className="flex flex-col gap-5 p-3 text-sm">
        <p className="leading-relaxed text-muted-foreground">{guide.blurb}</p>
        <Button
          variant="outline"
          size="sm"
          nativeButton={false}
          render={<a {...docsLink(`#guide/${guide.id}`)} />}
        >
          {dock.openGuide}
        </Button>
        {guide.sections.map((section) => (
          <section key={section.title} className="flex min-w-0 flex-col gap-2">
            <h3 className="font-medium">{section.title}</h3>
            <GuideText
              text={section.text}
              className="gap-2 text-xs leading-relaxed text-muted-foreground"
            />
            {section.code && <DiagramCode code={section.code} />}
            {section.table && <GuideTable table={section.table} className="text-xs" />}
          </section>
        ))}
      </div>
    </ScrollArea>
  );
}

/* ---------- the dock ---------- */

/* The id of a panel also names its icon and its title. */
const panels: { id: Exclude<RightDock, ''>; body: () => ReactNode }[] = [
  { id: 'props', body: Properties },
  { id: 'theme', body: Themes },
  { id: 'help', body: Syntax },
];

/** The panels beside the drawing. On a small screen they open over the page. */
export function Dock({ sheet }: { sheet: boolean }) {
  const editor = useEditor();
  const open = useEditorState((state) => state.right);
  const { dock } = texts;
  const panel = panels.find((item) => item.id === open);
  return (
    <>
      {panel && !sheet && (
        <Frame spacing="xs" className="min-h-0 w-72 shrink-0">
          <FrameHeader className="h-8 flex-row items-center justify-between">
            <FrameTitle>{dock[panel.id]}</FrameTitle>
            <Button
              variant="ghost"
              size="icon-xs"
              aria-label={dock.close}
              onClick={() => editor.openRight('')}
            >
              <XIcon />
            </Button>
          </FrameHeader>
          <FramePanel className="flex min-h-0 flex-1 flex-col p-0">
            <panel.body />
          </FramePanel>
        </Frame>
      )}
      {sheet && (
        <Sheet open={Boolean(panel)} onOpenChange={(next) => !next && editor.openRight('')}>
          <SheetContent side="right" className="gap-0">
            <SheetHeader>
              <SheetTitle>{panel && dock[panel.id]}</SheetTitle>
              <SheetDescription className="sr-only">{dock.label}</SheetDescription>
            </SheetHeader>
            <div className="flex min-h-0 flex-1 flex-col border-t">{panel && <panel.body />}</div>
          </SheetContent>
        </Sheet>
      )}
      <ToggleGroup
        orientation="vertical"
        spacing={1}
        aria-label={dock.label}
        className="shrink-0 self-start"
        value={open ? [open] : []}
        onValueChange={(value) => editor.openRight((value.at(-1) as RightDock | undefined) ?? '')}
      >
        {panels.map((item) => (
          <Hint key={item.id} text={dock[item.id]} side="left">
            <ToggleGroupItem value={item.id} aria-label={dock[item.id]}>
              <Glyph name={item.id} />
            </ToggleGroupItem>
          </Hint>
        ))}
      </ToggleGroup>
    </>
  );
}

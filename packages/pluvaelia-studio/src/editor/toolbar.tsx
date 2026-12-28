import { ChevronDownIcon, ChevronUpIcon, CircleCheckIcon, TriangleAlertIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { useRef, useState } from 'react';
import {
  EmojiPicker,
  EmojiPickerContent,
  EmojiPickerTrigger,
} from '@/components/reui/emoji-picker';
import {
  ColorPicker,
  ColorPickerContent,
  ColorPickerPanel,
  ColorPickerTrigger,
} from '@/components/reui/color-picker';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Input } from '@/components/ui/input';
import { ScrollArea, ScrollBar } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import { Spinner } from '@/components/ui/spinner';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { diagramKeyword } from '@/core/editor-color.js';
import {
  canTurn,
  canTurnTo,
  directionOf,
  framePiecesFor,
  piecesFor,
} from '@/core/studio-blocks.js';
import { texts } from '@/texts';
import { root } from '@/lib/route';
import { diagramThemes, themeOf } from '@/lib/engine';
import { guideById, menuGroups } from '@/lib/guides';
import { useLook } from '@/lib/look';
import { cn } from '@/lib/utils';
import { keys, read, write } from '@/lib/store';
import { Brand } from '@/shell/brand';
import { Glyph, Hint, Tool, ToolToggle } from '@/shell/glyph';
import { LookSwitch } from '@/shell/look-switch';
import { ThemeSwatches } from '@/shell/theme-swatches';
import type { Ability, ViewMode } from './controller';
import { AccountTools } from './account-menu';
import { nameOf, useCloudState } from './cloud';
import { marks, useEditor, useEditorState, whyOff } from './controller';

const Group = ({ label, children }: { label: string; children: ReactNode }) => (
  <div role="group" aria-label={label} className="flex shrink-0 items-center gap-0.5">
    {children}
  </div>
);
const Line = () => <Separator orientation="vertical" className="mx-1.5 h-5! self-center!" />;

/** Why a tool cannot be used at the caret; empty when it can. */
const useOff = (tool: Ability) => useEditorState((state) => whyOff(state, tool));

/* ---------- colors ---------- */

const textSwatches = [
  '#b45309',
  '#b91c1c',
  '#15803d',
  '#0f766e',
  '#1d4ed8',
  '#6d28d9',
  '#be185d',
  '#475569',
];

/** Colors the selected words. The color is put in once, by the button, not at every step of a drag. */
function TextColor() {
  const editor = useEditor();
  const t = texts;
  const [open, setOpen] = useState(false);
  const [color, setColor] = useState('#b45309');
  const off = useOff('textColor');
  const face = (
    <>
      <span className="flex flex-col items-center text-[13px] leading-none font-semibold">
        A
        <i className="mt-0.5 h-1 w-4 rounded-full" style={{ background: color }} />
      </span>
      <ChevronDownIcon className="size-3 text-muted-foreground" />
    </>
  );
  if (off) {
    return (
      <Tool label={t.edit.textColor} off={off} size="sm" className="gap-1 px-1.5">
        {face}
      </Tool>
    );
  }
  return (
    <ColorPicker
      value={color}
      onValueChange={(value) => value && setColor(value.toLowerCase())}
      swatches={textSwatches}
      open={open}
      onOpenChange={setOpen}
      i18n={t.colorPicker}
      aria-label={t.edit.textColor}
    >
      <ColorPickerTrigger
        variant="ghost"
        size="sm"
        className="gap-1 px-1.5"
        title={t.edit.textColor}
      >
        {face}
      </ColorPickerTrigger>
      <ColorPickerContent finalFocus={editor.focusCode}>
        <ColorPickerPanel />
        <Button
          size="sm"
          className="mt-3 w-full"
          onClick={() => {
            setOpen(false);
            editor.colorText(color);
          }}
        >
          {t.edit.useColor}
        </Button>
      </ColorPickerContent>
    </ColorPicker>
  );
}

/** A color as a dot, or an empty ring when the line has none of its own. */
const ColorDot = ({ value }: { value?: string }) => (
  <i
    className={cn('size-3.5 rounded-full border', !value && 'border-dashed border-foreground/40')}
    style={{ background: value }}
  />
);

/** The color of the item on the caret's line. */
export function ItemColor({
  label,
  value,
  off,
  onPick,
}: {
  label: string;
  value?: string;
  off?: string;
  onPick: (hex: string) => void;
}) {
  const t = texts;
  if (off) {
    return (
      <Tool icon="fill" label={label} text off={off}>
        <ColorDot />
      </Tool>
    );
  }
  return (
    <ColorPicker
      value={/^#[0-9a-f]{6}$/i.test(value ?? '') ? value : '#fde68a'}
      onValueCommit={(next) => next && onPick(next.toLowerCase())}
      i18n={t.colorPicker}
      aria-label={label}
    >
      <ColorPickerTrigger variant="ghost" size="sm">
        <Glyph name="fill" />
        {label}
        <ColorDot value={value} />
      </ColorPickerTrigger>
      <ColorPickerContent />
    </ColorPicker>
  );
}

function ItemColors() {
  const editor = useEditor();
  const { design } = texts;
  const color = useEditorState((state) => state.can.color);
  const off = useOff('fill');
  return (
    <Group label={design.colors}>
      <ItemColor
        label={design.fill}
        value={color}
        off={off}
        onPick={(hex) => editor.paintItem(hex)}
      />
      <Tool
        icon="clear"
        label={design.clear}
        text
        off={off || (color ? '' : design.noColorYet)}
        onClick={() => editor.paintItem('')}
      />
    </Group>
  );
}

/* ---------- the tabs ---------- */

/* The icon and the guide of the types that are used most. */
const starters = [
  ['activity', 'activity'],
  ['repeat', 'bpmn-workflow'],
  ['sequence', 'sequence'],
  ['klass', 'class'],
  ['state', 'state'],
  ['round', 'usecase'],
  ['component', 'component'],
  ['er', 'er'],
  ['gantt', 'gantt'],
  ['mindmap', 'mindmap'],
  ['bar', 'chart-bar'],
];

/** The one place where a diagram type is chosen: when a new diagram starts. */
function NewMenu() {
  const editor = useEditor();
  const { file, groups } = texts;
  const open = (id: string) => {
    const guide = guideById(id)!;
    void editor.newFile(guide.sections[0].code, guide.title);
  };
  return (
    <DropdownMenu>
      <DropdownMenuTrigger render={<Button variant="ghost" size="sm" />}>
        <Glyph name="file" /> {file.new}
        <ChevronDownIcon className="text-muted-foreground" />
      </DropdownMenuTrigger>
      <DropdownMenuContent className="w-60" finalFocus={editor.focusCode}>
        <DropdownMenuItem onClick={() => void editor.newFile()}>
          <Glyph name="file" /> {file.blank}
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuGroup>
          <DropdownMenuLabel>{file.common}</DropdownMenuLabel>
          {starters.map(([icon, id]) => (
            <DropdownMenuItem key={id} onClick={() => open(id)}>
              <Glyph name={icon} /> {id === 'chart-bar' ? file.barChart : guideById(id)!.title}
            </DropdownMenuItem>
          ))}
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuGroup>
          <DropdownMenuLabel>{file.all}</DropdownMenuLabel>
          {menuGroups().map((group) => (
            <DropdownMenuSub key={group.id}>
              <DropdownMenuSubTrigger>{groups[group.id]}</DropdownMenuSubTrigger>
              <DropdownMenuSubContent className="max-h-(--available-height) w-56 overflow-y-auto">
                {group.guides.map((guide) => (
                  <DropdownMenuItem key={guide.id} onClick={() => open(guide.id)}>
                    {guide.title}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuSubContent>
            </DropdownMenuSub>
          ))}
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function FileTools() {
  const editor = useEditor();
  const { file: t, name, tabs: names } = texts;
  const picker = useRef<HTMLInputElement>(null);
  return (
    <>
      <Group label={names.file}>
        <NewMenu />
        <Tool
          icon="open"
          label={t.open}
          tip={t.openTip}
          text
          onClick={() => picker.current?.click()}
        />
        <Tool
          icon="save"
          label={t.save}
          tip={t.saveTip}
          keys="Ctrl+S"
          text
          onClick={() => editor.saveCode()}
        />
        <Tool
          icon="rename"
          label={name.rename}
          text
          onClick={() => document.getElementById(nameField)?.focus()}
        />
        <input
          ref={picker}
          type="file"
          accept=".pluv,.txt,.md"
          hidden
          onChange={(event) => {
            const file = event.target.files?.[0];
            event.target.value = '';
            if (file) void editor.openFile(file);
          }}
        />
      </Group>
      <Line />
      <ExportTools />
    </>
  );
}

function ExportTools() {
  const editor = useEditor();
  const { file, edit } = texts;
  const off = useEditorState((state) => state.drawn) ? '' : edit.noImage;
  return (
    <Group label={file.export}>
      <Tool icon="copyImage" label={file.copyImage} text off={off} onClick={editor.copyImage} />
      <Tool icon="png" label={file.png} text off={off} onClick={editor.savePng} />
      <Tool icon="svg" label={file.svg} text off={off} onClick={editor.saveSvgFile} />
      <Tool icon="link" label={file.address} text off={off} onClick={editor.copyAddress} />
    </Group>
  );
}

function MarkTools() {
  const editor = useEditor();
  const { edit } = texts;
  const on = useEditorState((state) =>
    marks.map((mark) => Number(editor.isMarked(mark.before, mark.after, state))).join('')
  );
  const off = useOff('marks');
  return marks.map((mark, index) => (
    <ToolToggle
      key={mark.icon}
      icon={mark.icon}
      label={edit[mark.icon]}
      keys={mark.hint}
      off={off}
      pressed={on[index] === '1'}
      onPressedChange={() => editor.mark(mark.before, mark.after, mark.sample)}
    />
  ));
}

function EditTools() {
  const editor = useEditor();
  const { edit, tabs: names } = texts;
  const canUndo = useEditorState((state) => state.canUndo);
  const canRedo = useEditorState((state) => state.canRedo);
  const chosen = useEditorState((state) => state.start !== state.end);
  const isFirst = useEditorState((state) => !state.code.slice(0, state.start).includes('\n'));
  const isLast = useEditorState((state) => !state.code.slice(state.end).includes('\n'));
  return (
    <>
      <Group label={edit.history}>
        <Tool
          icon="undo"
          label={edit.undo}
          keys="Ctrl+Z"
          disabled={!canUndo}
          onClick={() => editor.undo()}
        />
        <Tool
          icon="redo"
          label={edit.redo}
          keys="Ctrl+Y"
          disabled={!canRedo}
          onClick={() => editor.undo(true)}
        />
      </Group>
      <Line />
      <Group label={edit.clipboard}>
        <Tool icon="paste" label={edit.paste} keys="Ctrl+V" onClick={() => void editor.paste()} />
        <Tool
          icon="cut"
          label={edit.cut}
          keys="Ctrl+X"
          off={chosen ? '' : edit.selectToCut}
          onClick={() => void editor.copyCode(true)}
        />
        <Tool
          icon="copy"
          label={edit.copy}
          tip={edit.copyTip}
          onClick={() => void editor.copyCode(false)}
        />
      </Group>
      <Line />
      <Group label={edit.font}>
        <MarkTools />
        <TextColor />
        <Tool
          icon="lineBreak"
          label={edit.lineBreak}
          tip={`${edit.lineBreak} (<br>)`}
          off={useOff('lineBreak')}
          onClick={() => editor.insert('<br>')}
        />
      </Group>
      <Line />
      <Group label={edit.lines}>
        <Tool
          icon="outdent"
          label={edit.outdent}
          keys="Shift+Tab"
          onClick={() => editor.indent(-1)}
        />
        <Tool icon="indent" label={edit.indent} onClick={() => editor.indent(1)} />
        <Tool icon="comment" label={edit.comment} onClick={() => editor.toggleComments()} />
        <Tool
          icon="up"
          label={edit.up}
          keys="Alt+↑"
          disabled={isFirst}
          onClick={() => editor.moveLines(-1)}
        />
        <Tool
          icon="down"
          label={edit.down}
          keys="Alt+↓"
          disabled={isLast}
          onClick={() => editor.moveLines(1)}
        />
        <Tool icon="duplicate" label={edit.duplicate} onClick={() => editor.duplicateLines()} />
      </Group>
      <Line />
      <Group label={names.home}>
        <Tool icon="find" label={edit.find} keys="Ctrl+F" text onClick={() => editor.find(true)} />
        <Tool icon="tidy" label={edit.tidy} text onClick={() => editor.tidy()} />
      </Group>
    </>
  );
}

function InsertTools() {
  const editor = useEditor();
  const t = texts;
  const keyword = useEditorState((state) => diagramKeyword(state.code));
  const pieces = piecesFor(keyword) as { icon: string; label: string }[];
  const frame = framePiecesFor(keyword) as { icon: string; label: string }[];
  const noEmoji = useOff('emoji');
  return (
    <>
      <Group label={t.insert.pieces}>
        {pieces.map((piece) => (
          <Tool
            key={piece.label}
            icon={piece.icon}
            label={piece.label}
            tip={t.insert.tip(piece.label)}
            text
            onClick={() => editor.addPiece(piece)}
          />
        ))}
        {!pieces.length && (
          <Button variant="ghost" size="sm" onClick={() => editor.openRight('help')}>
            <Glyph name="help" /> {t.insert.none}
          </Button>
        )}
      </Group>
      {frame.length > 0 && (
        <>
          <Line />
          <Group label={t.insert.frame}>
            {frame.map((piece) => (
              <Tool
                key={piece.label}
                icon={piece.icon}
                label={piece.label}
                tip={t.insert.frameTip(piece.label)}
                text
                onClick={() => editor.addPiece(piece)}
              />
            ))}
          </Group>
        </>
      )}
      <Line />
      {noEmoji ? (
        <Tool icon="smile" label={t.insert.emoji} text off={noEmoji} />
      ) : (
        <EmojiPicker
          dataUrl={`${root}studio/emoji`}
          locale="en"
          shortcodes={false}
          value={null}
          i18n={t.emojiPicker}
          aria-label={t.insert.emoji}
          onEmojiSelect={(picked) => editor.insert(picked.value)}
        >
          <EmojiPickerTrigger variant="ghost" size="sm">
            <Glyph name="smile" /> {t.insert.emoji}
          </EmojiPickerTrigger>
          <EmojiPickerContent finalFocus={editor.focusCode} />
        </EmojiPicker>
      )}
    </>
  );
}

const directions = [
  ['toBottom', 'TB'],
  ['toRight', 'LR'],
] as const;

function DesignTools() {
  const editor = useEditor();
  const { design } = texts;
  const look = useLook();
  const theme = useEditorState((state) => themeOf(state.code));
  const direction = useEditorState((state) => directionOf(state.code) as string);
  const keyword = useEditorState((state) => diagramKeyword(state.code));
  const turns = canTurn(keyword);
  const surface = useEditorState((state) => state.surface) || look;
  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger render={<Button variant="outline" size="sm" />}>
          <ThemeSwatches theme={theme} className="-ml-1 h-4.5 w-13" />
          {design.theme}: {theme.id}
          <ChevronDownIcon className="text-muted-foreground" />
        </DropdownMenuTrigger>
        <DropdownMenuContent className="w-52">
          <DropdownMenuRadioGroup
            value={theme.id}
            onValueChange={(value) => editor.setTheme(value as string)}
          >
            {diagramThemes.map((item) => (
              <DropdownMenuRadioItem key={item.id} value={item.id} closeOnClick>
                <ThemeSwatches theme={item} /> {item.id}
              </DropdownMenuRadioItem>
            ))}
          </DropdownMenuRadioGroup>
        </DropdownMenuContent>
      </DropdownMenu>
      <Line />
      <ToggleGroup
        size="sm"
        spacing={0}
        variant="outline"
        aria-label={design.direction}
        disabled={!turns}
        value={direction ? [direction] : []}
        onValueChange={(value) => value.length && editor.setDirection(value.at(-1)!)}
      >
        {directions.map(([name, value]) => (
          <Hint key={value} text={canTurnTo(keyword, value) ? design[name] : design.noDirection}>
            <ToggleGroupItem
              value={value}
              aria-label={design[name]}
              disabled={!canTurnTo(keyword, value)}
            >
              <Glyph name={name} />
            </ToggleGroupItem>
          </Hint>
        ))}
      </ToggleGroup>
      <Line />
      <ItemColors />
      <Line />
      <ToolToggle
        icon="surface"
        label={design.darkCode}
        text
        pressed={surface === 'dark'}
        onPressedChange={(on) => editor.setSurface(on ? 'dark' : 'light')}
      />
    </>
  );
}

export const views: [ViewMode, string][] = [
  ['code', 'viewCode'],
  ['both', 'viewBoth'],
  ['diagram', 'viewDiagram'],
];

function ViewTools() {
  const editor = useEditor();
  const { view: t } = texts;
  const view = useEditorState((state) => state.view);
  const grid = useEditorState((state) => state.grid);
  const right = useEditorState((state) => state.right);
  return (
    <>
      <ToggleGroup
        size="sm"
        spacing={0}
        variant="outline"
        aria-label={t.layout}
        value={[view]}
        onValueChange={(value) => value.length && editor.setView(value.at(-1) as ViewMode)}
      >
        {views.map(([value, icon]) => (
          <ToggleGroupItem key={value} value={value}>
            <Glyph name={icon} /> {t[value]}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
      <Line />
      <Group label={t.zoom}>
        <Tool icon="fit" label={t.fit} text onClick={() => editor.fit()} />
        <Tool
          icon="zoomOut"
          label={t.zoomOut}
          onClick={() => editor.zoom(editor.state.scale / 1.15)}
        />
        <Tool
          icon="zoomIn"
          label={t.zoomIn}
          onClick={() => editor.zoom(editor.state.scale * 1.15)}
        />
        <Button variant="ghost" size="sm" onClick={() => editor.zoom(1)}>
          100%
        </Button>
      </Group>
      <Line />
      <Tool icon="present" label={t.present} text onClick={() => editor.setPresent(true)} />
      <Line />
      <Group label={t.show}>
        <ToolToggle
          icon="props"
          label={t.props}
          text
          pressed={right === 'props'}
          onPressedChange={(on) => editor.openRight(on ? 'props' : '')}
        />
        <ToolToggle
          icon="help"
          label={t.syntax}
          text
          pressed={right === 'help'}
          onPressedChange={(on) => editor.openRight(on ? 'help' : '')}
        />
        <ToolToggle
          icon="grid"
          label={t.grid}
          text
          pressed={grid}
          onPressedChange={(on) => editor.setGrid(on)}
        />
      </Group>
    </>
  );
}

const tabs = [
  { id: 'file', tools: FileTools },
  { id: 'home', tools: EditTools },
  { id: 'insert', tools: InsertTools },
  { id: 'design', tools: DesignTools },
  { id: 'view', tools: ViewTools },
] as const;

/* ---------- the head: the name of the diagram, the tabs, and whether the work is kept ---------- */

const nameField = 'diagram-name';

/** The name reads as text until it is clicked. Enter keeps the new name, Escape the old one. */
function DiagramName() {
  const editor = useEditor();
  const { name } = texts;
  const title = useEditorState((state) => state.title);
  // The same name as in the list of diagrams.
  const found = useEditorState((state) => nameOf({ title: '', start: state.code.slice(0, 400) }));
  const before = useRef(title);
  return (
    <div className="flex min-w-0 items-center">
      <Hint text={name.rename}>
        <Input
          id={nameField}
          aria-label={name.label}
          placeholder={found}
          value={title}
          onChange={(event) => editor.setTitle(event.target.value)}
          onFocus={(event) => {
            before.current = title;
            event.target.select();
          }}
          onBlur={() => !title.trim() && editor.setTitle('')}
          onKeyDown={(event) => {
            if (event.nativeEvent.isComposing) return;
            if (event.key === 'Escape') editor.setTitle(before.current);
            if (event.key === 'Enter' || event.key === 'Escape') event.currentTarget.blur();
          }}
          className="field-sizing-content h-7 w-auto max-w-full min-w-8 truncate placeholder:text-foreground border-transparent bg-transparent px-2 text-base font-medium hover:border-input md:text-base dark:bg-transparent"
        />
      </Hint>
      <span className="text-sm text-muted-foreground max-sm:hidden">.pluv</span>
    </div>
  );
}

function SaveState() {
  const editor = useEditor();
  const { saving: t } = texts;
  const saving = useEditorState((state) => state.saving);
  const account = useCloudState((state) => state.account);
  const sending = useCloudState((state) => state.saving);
  if (saving === 'failed') {
    return (
      <Button
        variant="destructive"
        size="xs"
        className="ml-2 max-sm:ml-auto"
        onClick={() => editor.saveCode()}
      >
        <TriangleAlertIcon />
        <span className="max-md:hidden">{t.full}</span>
        <span className="max-sm:sr-only md:hidden">{t.unsaved}</span>
      </Button>
    );
  }
  const busy = saving === 'saving' || Boolean(account && sending === 'saving');
  const late = Boolean(account && sending === 'failed');
  const text = busy ? t.busy : late ? t.late : t.done;
  return (
    <Hint text={late ? t.lateNote : account ? t.accountNote : t.note}>
      <span
        tabIndex={0}
        className="ml-2 flex shrink-0 max-sm:ml-auto items-center gap-1.5 rounded-md px-1.5 py-1 text-xs text-muted-foreground outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        {busy ? (
          <Spinner className="size-3.5" />
        ) : late ? (
          <TriangleAlertIcon className="size-3.5" />
        ) : (
          <CircleCheckIcon className="size-3.5" />
        )}
        <span className="max-md:sr-only">{text}</span>
      </span>
    </Hint>
  );
}

export function Toolbar() {
  const t = texts;
  const [tab, setTab] = useState(() => {
    const saved = read(keys.ribbon);
    return tabs.some((item) => item.id === saved) ? saved! : 'home';
  });
  const [folded, setFolded] = useState(() => {
    // A phone has no room for the tools until somebody opens a tab.
    const kept = read(keys.ribbonFolded);
    return kept === null ? window.matchMedia('(max-width: 639.98px)').matches : kept === '1';
  });
  const fold = (next: boolean) => {
    setFolded(next);
    write(keys.ribbonFolded, next ? '1' : '');
  };
  const label = folded ? t.tabs.unfold : t.tabs.fold;
  return (
    <Tabs
      value={tab}
      onValueChange={(value) => {
        setTab(value as string);
        write(keys.ribbon, value as string);
      }}
      className="shrink-0 gap-0 border-b"
    >
      <header className="grid grid-cols-[auto_1fr_auto] items-center gap-x-2 px-3 pt-1.5">
        <div className="sm:row-span-2">
          <Brand />
        </div>
        <DiagramName />
        <div className="flex items-center gap-2 sm:row-span-2">
          <AccountTools />
          <LookSwitch />
          <Hint text={label} side="left">
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label={label}
              aria-expanded={!folded}
              onClick={() => fold(!folded)}
            >
              {folded ? <ChevronDownIcon /> : <ChevronUpIcon />}
            </Button>
          </Hint>
        </div>
        <div className="col-span-full flex min-w-0 items-center sm:col-span-1 sm:col-start-2 sm:row-start-2">
          <TabsList variant="line" aria-label={t.tabs.label}>
            {tabs.map((item) => (
              <TabsTrigger
                key={item.id}
                value={item.id}
                className="px-2.5 max-sm:px-1.5"
                onClick={() => folded && fold(false)}
                onDoubleClick={() => fold(true)}
              >
                {t.tabs[item.id]}
              </TabsTrigger>
            ))}
          </TabsList>
          <SaveState />
        </div>
      </header>
      {!folded &&
        tabs.map((item) => (
          <TabsContent key={item.id} value={item.id} className="border-t bg-muted/30">
            <ScrollArea>
              <div className="flex h-11 w-max items-center px-3">
                <item.tools />
              </div>
              <ScrollBar orientation="horizontal" />
            </ScrollArea>
          </TabsContent>
        ))}
    </Tabs>
  );
}

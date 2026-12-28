import {
  ArrowDownIcon,
  ArrowUpIcon,
  CheckIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  EyeIcon,
  EyeOffIcon,
  UndoIcon,
  XIcon,
} from 'lucide-react';
import { useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { Alert, AlertDescription, AlertTitle } from '@/components/reui/alert';
import { Badge } from '@/components/reui/badge';
import { Frame, FrameHeader, FramePanel, FrameTitle } from '@/components/reui/frame';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
  InputGroupText,
} from '@/components/ui/input-group';
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from '@/components/ui/empty';
import { ResizableHandle, ResizablePanel, ResizablePanelGroup } from '@/components/ui/resizable';
import { Slider } from '@/components/ui/slider';
import { Spinner } from '@/components/ui/spinner';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { texts } from '@/texts';
import { highlightHtml } from '@/lib/highlight';
import { useLook } from '@/lib/look';
import type { Example } from '@/lib/store';
import { keys, read, takeExample, write } from '@/lib/store';
import { Glyph, Hint, Tool } from '@/shell/glyph';
import { cn } from '@/lib/utils';
import { starterCode } from '@/lib/guides';
import { openVersion, versionsOf } from '@/lib/versions';
import { useChatState } from './chat';
import { ChatPane, SignInDialog } from './chat-pane';
import type { Pane, Ring, ViewMode } from './controller';
import {
  EditorContext,
  EditorController,
  useEditor,
  useEditorState,
  zoomMax,
  zoomMin,
} from './controller';
import { DiagramsPanel } from './diagrams-panel';
import { Dock } from './docks';
import { Toolbar, views } from './toolbar';

function useMedia(query: string) {
  const media = useMemo(() => window.matchMedia(query), [query]);
  return useSyncExternalStore(
    (listener) => {
      media.addEventListener('change', listener);
      return () => media.removeEventListener('change', listener);
    },
    () => media.matches
  );
}

/* ---------- the code ---------- */

function FindBar() {
  const editor = useEditor();
  const { find } = texts;
  const [word, setWord] = useState(() => editor.selectedWord());
  const [text, setText] = useState('');
  const [place, setPlace] = useState('');
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => {
    input.current?.focus();
    input.current?.select();
    setPlace(editor.findNext(input.current?.value ?? '', 0));
  }, [editor]);
  const next = (step: number) => setPlace(editor.findNext(word, step));
  const replace = (all: boolean) => setPlace(editor.replaceFound(word, text, all));
  return (
    <div
      role="search"
      className="flex flex-wrap items-center gap-1.5 border-b p-2"
      onKeyDown={(event) => {
        if (event.key === 'Escape') editor.find(false);
      }}
    >
      <InputGroup className="h-8 min-w-64 flex-1">
        <InputGroupAddon>
          <Glyph name="find" />
        </InputGroupAddon>
        <InputGroupInput
          ref={input}
          placeholder={find.word}
          aria-label={find.word}
          value={word}
          onChange={(event) => {
            setWord(event.target.value);
            setPlace(editor.findNext(event.target.value, 0));
          }}
          onKeyDown={(event) => {
            if (event.key !== 'Enter') return;
            event.preventDefault();
            next(event.shiftKey ? -1 : 1);
          }}
        />
        <InputGroupAddon align="inline-end">
          <InputGroupText className="text-xs tabular-nums" role="status">
            {place}
          </InputGroupText>
          <InputGroupButton size="icon-xs" aria-label={find.previous} onClick={() => next(-1)}>
            <ArrowUpIcon />
          </InputGroupButton>
          <InputGroupButton size="icon-xs" aria-label={find.next} onClick={() => next(1)}>
            <ArrowDownIcon />
          </InputGroupButton>
        </InputGroupAddon>
      </InputGroup>
      <InputGroup className="h-8 min-w-64 flex-1">
        <InputGroupAddon>
          <Glyph name="replace" />
        </InputGroupAddon>
        <InputGroupInput
          placeholder={find.with}
          aria-label={find.with}
          value={text}
          onChange={(event) => setText(event.target.value)}
          onKeyDown={(event) => {
            if (event.key !== 'Enter') return;
            event.preventDefault();
            replace(false);
          }}
        />
        <InputGroupAddon align="inline-end">
          <InputGroupButton onClick={() => replace(false)}>{find.replace}</InputGroupButton>
          <InputGroupButton onClick={() => replace(true)}>{find.replaceAll}</InputGroupButton>
        </InputGroupAddon>
      </InputGroup>
      <Button
        variant="ghost"
        size="icon-sm"
        aria-label={find.close}
        onClick={() => editor.find(false)}
      >
        <XIcon />
      </Button>
    </div>
  );
}

function CodeLayers({ area }: { area: React.RefObject<HTMLTextAreaElement | null> }) {
  const code = useEditorState((state) => state.code);
  const start = useEditorState((state) => state.start);
  const end = useEditorState((state) => state.end);
  const errorLine = useEditorState((state) => state.errorLine);
  const gutter = useRef<HTMLDivElement>(null);
  const under = useRef<HTMLPreElement>(null);
  const html = useMemo(() => highlightHtml(code, start, end), [code, start, end]);
  const current = code.slice(0, start).split('\n').length;
  const count = code.split('\n').length;

  // The textarea's scrollbar shrinks its text box. The highlight and the line
  // numbers have to stop on that same edge, or the bottom of a long file drifts.
  useLayoutEffect(() => {
    const node = area.current!;
    const match = () => {
      const barX = `${Math.max(0, node.offsetWidth - node.clientWidth)}px`;
      const barY = `${Math.max(0, node.offsetHeight - node.clientHeight)}px`;
      gutter.current!.style.bottom = barY;
      under.current!.style.bottom = barY;
      under.current!.style.right = barX;
      under.current!.scrollTop = node.scrollTop;
      under.current!.scrollLeft = node.scrollLeft;
      gutter.current!.scrollTop = node.scrollTop;
    };
    match();
    node.addEventListener('scroll', match);
    const resized = new ResizeObserver(match);
    resized.observe(node);
    return () => {
      node.removeEventListener('scroll', match);
      resized.disconnect();
    };
  }, [area, html, count]);

  return (
    <>
      <div
        ref={gutter}
        aria-hidden="true"
        className="code-type pointer-events-none absolute top-0 left-0 w-12 overflow-hidden py-3 pr-2.5 text-right text-muted-foreground/60 select-none"
      >
        {Array.from({ length: count }, (_, index) => (
          <div
            key={index}
            className={cn(
              'h-[22px]',
              index + 1 === current && 'text-foreground',
              index + 1 === errorLine && 'font-semibold text-destructive'
            )}
          >
            {index + 1}
          </div>
        ))}
      </div>
      <pre
        ref={under}
        aria-hidden="true"
        className="code-type pointer-events-none absolute top-0 left-12 no-scrollbar overflow-auto p-3 whitespace-pre text-foreground"
        dangerouslySetInnerHTML={{ __html: html }}
      />
    </>
  );
}

/** The left side: the talk with the AI, or the code. */
function WritingPane({ area }: { area: React.RefObject<HTMLTextAreaElement | null> }) {
  const editor = useEditor();
  const { chat, edit, panes } = texts;
  const pane = useEditorState((state) => state.pane);
  const isCode = pane === 'code';
  const finding = useEditorState((state) => state.finding);
  const surface = useEditorState((state) => state.surface);
  const lines = useEditorState((state) => state.code.split('\n').length);
  const words = useEditorState((state) => state.code.trim().split(/\s+/).filter(Boolean).length);
  const look = useLook();
  const mode = surface || look;
  return (
    <Tabs
      value={pane}
      onValueChange={(value) => editor.setPane(value as Pane)}
      className="h-full min-h-0"
      render={<Frame spacing="xs" />}
    >
      <FrameHeader className="h-9 flex-row items-center gap-2 px-1!">
        <TabsList aria-label={chat.panes}>
          <TabsTrigger value="chat" className="px-3.5">
            {chat.tab}
          </TabsTrigger>
          <TabsTrigger value="code" className="px-3.5">
            {panes.code}
          </TabsTrigger>
        </TabsList>
        {isCode && (
          <>
            <span className="min-w-0 truncate text-xs text-muted-foreground tabular-nums">
              {panes.size(lines, words)}
            </span>
            <div className="ml-auto flex gap-0.5">
              <Tool icon="tidy" label={edit.tidy} size="icon-xs" onClick={() => editor.tidy()} />
              <Tool
                icon="find"
                label={edit.find}
                keys="Ctrl+F"
                size="icon-xs"
                onClick={() => editor.find(!finding)}
              />
            </div>
          </>
        )}
      </FrameHeader>
      <TabsContent
        value="chat"
        className="min-h-0 flex-1"
        render={<FramePanel className="bg-card p-0" />}
      >
        <ChatPane />
      </TabsContent>
      {/* Always there, because the editor writes in its textarea, whatever is on top. */}
      <TabsContent
        value="code"
        keepMounted
        className={cn(
          'flex min-h-0 flex-1 flex-col text-foreground [&[hidden]]:hidden',
          mode === 'dark' ? 'dark' : 'code-light'
        )}
        render={<FramePanel className="bg-card p-0" />}
      >
        {finding && <FindBar />}
        <div className="relative min-h-0 flex-1">
          <textarea
            ref={area}
            id="code"
            wrap="off"
            spellCheck={false}
            autoCapitalize="off"
            autoComplete="off"
            aria-label={panes.codeLabel}
            className="code-type code-input absolute inset-y-0 right-0 left-12 resize-none overflow-auto bg-transparent p-3 whitespace-pre outline-none"
          />
          {/* After the textarea, so the layers can measure it. They let every click through. */}
          <CodeLayers area={area} />
        </div>
      </TabsContent>
    </Tabs>
  );
}

/* ---------- the drawing ---------- */

function StatusBadge() {
  const { panes } = texts;
  const tone = useEditorState((state) => state.tone);
  const line = useEditorState((state) => state.errorLine);
  if (tone === 'busy')
    return (
      <Badge variant="outline" role="status">
        <Spinner className="size-3" /> {panes.drawing}
      </Badge>
    );
  // The empty drawing says it itself.
  if (tone === 'empty') return null;
  if (tone === 'error')
    return (
      <Badge variant="destructive-light" role="status">
        {line ? panes.wrongAt(line) : panes.wrong}
      </Badge>
    );
  return (
    <Badge variant="success-light" role="status" className="max-sm:hidden">
      {panes.drawn}
    </Badge>
  );
}

/** Goes through the versions that the chat has made. */
function VersionSteps() {
  const { chat } = useEditor();
  const { chat: t } = texts;
  const messages = useChatState((state) => state.messages);
  const shown = useChatState((state) => state.shown);
  const versions = useMemo(() => versionsOf(messages), [messages]);
  const open = useEditorState((state) => openVersion(versions, state.code, shown));
  const count = versions.length;
  if (!count) return null;
  // After a change by hand the last version is the one before.
  const previous = open < 0 ? count - 1 : open - 1;
  const next = open < 0 ? count : open + 1;
  return (
    <div className="flex min-w-0 items-center gap-0.5 text-xs text-muted-foreground tabular-nums">
      <Button
        variant="ghost"
        size="icon-xs"
        aria-label={t.previous}
        disabled={previous < 0}
        onClick={() => chat.show(previous)}
      >
        <ChevronLeftIcon />
      </Button>
      <span className="truncate" role="status">
        {open < 0 ? t.byHand : t.versionOf(open + 1, count)}
      </span>
      <Button
        variant="ghost"
        size="icon-xs"
        aria-label={t.next}
        disabled={next >= count}
        onClick={() => chat.show(next)}
      >
        <ChevronRightIcon />
      </Button>
    </div>
  );
}

/** Frames the thing that was clicked, and what the AI has just written. */
function RingFrame({ ring: { kind, x, y, width, height }, named }: { ring: Ring; named: boolean }) {
  const { chat: t } = texts;
  const isPicked = kind === 'picked';
  return (
    <div
      className={cn(
        'pointer-events-none absolute rounded-lg border-2',
        isPicked ? 'border-blue-600' : 'border-teal-700'
      )}
      style={{ left: x - 5, top: y - 5, width: width + 10, height: height + 10 }}
    >
      {!isPicked && named && (
        <span className="absolute top-1/2 left-full ml-1.5 -translate-y-1/2 rounded-full bg-teal-700 px-1.5 py-0.5 text-[10px] leading-none font-semibold text-white">
          {t[kind]}
        </span>
      )}
    </div>
  );
}

/** More names than this would cover the drawing, so the frames then stand alone. */
const mostNames = 3;

/**
 * Lets a person keep what the AI has just done, or take it back. On an earlier version it says so, and
 * leads back to the latest one. It stands below the drawing, not over it.
 */
function Review() {
  const editor = useEditor();
  const { chat } = editor;
  const { chat: t } = texts;
  const marks = useEditorState((state) => state.marks);
  const hidden = useEditorState((state) => state.marksHidden);
  const messages = useChatState((state) => state.messages);
  const shown = useChatState((state) => state.shown);
  const versions = useMemo(() => versionsOf(messages), [messages]);
  const open = useEditorState((state) => openVersion(versions, state.code, shown));
  const bar = 'flex shrink-0 items-center gap-1.5 border-t p-2 pl-3 text-sm';
  if (!marks) {
    if (open < 0 || open === versions.length - 1) return null;
    return (
      <div role="status" className={bar}>
        <span className="text-muted-foreground">{t.onEarlier(open + 1)}</span>
        <Button
          variant="outline"
          size="sm"
          className="ml-auto"
          onClick={() => chat.show(versions.length - 1)}
        >
          {t.latest}
        </Button>
      </div>
    );
  }
  return (
    <div role="group" aria-label={t.review} className={bar}>
      <span className="text-muted-foreground tabular-nums">{t.marks(marks)}</span>
      <Hint text={hidden ? t.showMarks : t.hideMarks} side="top">
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label={hidden ? t.showMarks : t.hideMarks}
          onClick={() => editor.hideMarks(!hidden)}
        >
          {hidden ? <EyeOffIcon /> : <EyeIcon />}
        </Button>
      </Hint>
      <div className="ml-auto flex gap-1.5">
        {open > 0 && (
          <Button variant="outline" size="sm" onClick={() => chat.show(open - 1)}>
            <UndoIcon /> {t.undo}
          </Button>
        )}
        <Button size="sm" onClick={() => editor.markNew([], [])}>
          <CheckIcon /> {t.keep}
        </Button>
      </div>
    </div>
  );
}

/** What stands in the place of the first drawing. */
function NoDrawing() {
  const editor = useEditor();
  const { chat: t } = texts;
  return (
    <div className="pointer-events-none absolute inset-0 flex items-center justify-center p-4">
      <Empty className="pointer-events-auto max-w-sm flex-none bg-card p-6">
        <EmptyHeader>
          <EmptyTitle>{t.emptyTitle}</EmptyTitle>
          <EmptyDescription>{t.emptyText}</EmptyDescription>
        </EmptyHeader>
        <EmptyContent>
          <Button variant="outline" onClick={() => editor.show(starterCode())}>
            {t.openExample}
          </Button>
        </EmptyContent>
      </Empty>
    </div>
  );
}

function DrawingPane({
  canvas,
  stage,
  body,
}: Record<'canvas' | 'stage' | 'body', React.RefObject<HTMLDivElement | null>>) {
  const editor = useEditor();
  const { file, panes, view } = texts;
  const present = useEditorState((state) => state.present);
  const grid = useEditorState((state) => state.grid);
  const error = useEditorState((state) => state.error);
  const line = useEditorState((state) => state.errorLine);
  const waiting = useEditorState((state) => !state.drawn && state.tone === 'busy');
  const isEmpty = useEditorState((state) => state.tone === 'empty');
  const rings = useEditorState((state) => state.rings);
  const marks = useEditorState((state) => state.marks);
  const exit = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!present) return;
    exit.current?.focus();
    const leave = (event: KeyboardEvent) => {
      if (event.key === 'Escape') editor.setPresent(false);
    };
    window.addEventListener('keydown', leave);
    return () => window.removeEventListener('keydown', leave);
  }, [present, editor]);
  return (
    <Frame spacing="xs" className="h-full min-h-0">
      <FrameHeader className="h-9 flex-row items-center gap-2">
        <FrameTitle>{panes.diagram}</FrameTitle>
        <StatusBadge />
        <div className="ml-auto flex min-w-0 items-center gap-0.5">
          <VersionSteps />
          <Tool icon="copyImage" label={file.copyImage} size="icon-xs" onClick={editor.copyImage} />
          <Tool
            icon="present"
            label={view.present}
            size="icon-xs"
            onClick={() => editor.setPresent(true)}
          />
        </div>
      </FrameHeader>
      <FramePanel
        className={cn(
          'flex min-h-0 flex-1 flex-col p-0',
          present && 'fixed inset-0 z-40 rounded-none border-0'
        )}
      >
        <div
          ref={canvas}
          className={cn(
            'min-h-0 flex-1 cursor-grab touch-none overflow-hidden select-none data-panning:cursor-grabbing',
            grid && !present && 'dotted'
          )}
        >
          <div ref={stage} className="w-max origin-top-left">
            <div ref={body} id="preview" className={cn('drawing', !present && 'drawing--editor')} />
            {!present &&
              rings.map((ring, index) => (
                <RingFrame key={index} ring={ring} named={marks <= mostNames} />
              ))}
          </div>
        </div>
        {!present && !error && <Review />}
        {isEmpty && !present && <NoDrawing />}
        {waiting && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center gap-2 text-sm text-muted-foreground">
            <Spinner /> {panes.drawingLong}
          </div>
        )}
        {error && (
          <Alert
            variant="destructive"
            className="absolute inset-x-3 bottom-3 max-h-[45%] w-auto overflow-auto bg-card"
          >
            <AlertTitle>{line ? panes.wrongAt(line) : panes.wrong}</AlertTitle>
            <AlertDescription className="font-mono text-xs break-words whitespace-pre-wrap">
              {error}
            </AlertDescription>
          </Alert>
        )}
        {present && (
          <Button
            ref={exit}
            variant="outline"
            className="absolute top-4 right-4"
            onClick={() => editor.setPresent(false)}
          >
            <XIcon /> {view.leave}
          </Button>
        )}
      </FramePanel>
    </Frame>
  );
}

/* ---------- the bar below ---------- */

function StatusBar() {
  const editor = useEditor();
  const t = texts;
  const cursor = useEditorState(({ code, start }) => {
    const before = code.slice(0, start);
    return t.panes.cursor(before.split('\n').length, before.length - before.lastIndexOf('\n'));
  });
  const isCode = useEditorState((state) => state.pane === 'code');
  const view = useEditorState((state) => state.view);
  const scale = useEditorState((state) => state.scale);
  const span = Math.log(zoomMax / zoomMin);
  return (
    <footer className="flex h-10 shrink-0 items-center gap-3 border-t px-3 text-xs text-muted-foreground">
      <span className="min-w-0 flex-1 truncate tabular-nums">{isCode && cursor}</span>
      <ToggleGroup
        size="sm"
        spacing={0}
        aria-label={t.view.layout}
        value={[view]}
        onValueChange={(value) => value.length && editor.setView(value.at(-1) as ViewMode)}
      >
        {views.map(([value, icon]) => (
          <Hint key={value} text={t.view[value]} side="top">
            <ToggleGroupItem value={value} aria-label={t.view[value]}>
              <Glyph name={icon} />
            </ToggleGroupItem>
          </Hint>
        ))}
      </ToggleGroup>
      <div className="flex shrink-0 items-center gap-1">
        <Tool icon="fit" label={t.view.fit} onClick={() => editor.fit()} />
        <Tool icon="zoomOut" label={t.view.zoomOut} onClick={() => editor.zoom(scale / 1.15)} />
        <Slider
          className="w-28 max-lg:hidden"
          aria-label={t.view.slider}
          min={0}
          max={100}
          step={0.5}
          value={[(Math.log(scale / zoomMin) / span) * 100]}
          onValueChange={(value) => {
            const at = Array.isArray(value) ? value[0] : value;
            editor.zoom(zoomMin * Math.exp((span * at) / 100));
          }}
        />
        <Tool icon="zoomIn" label={t.view.zoomIn} onClick={() => editor.zoom(scale * 1.15)} />
        <Hint text={t.view.zoomReset} side="top">
          <Button
            variant="ghost"
            size="sm"
            className="w-14 tabular-nums"
            onClick={() => editor.zoom(1)}
          >
            {Math.round(scale * 100)}%
          </Button>
        </Hint>
      </div>
    </footer>
  );
}

/* ---------- the page ---------- */

function savedSplit() {
  const share = Number(read(keys.split));
  return share >= 0.22 && share <= 0.75 ? share * 100 : 47;
}

function Workbench() {
  const editor = useEditor();
  const { panes } = texts;
  const area = useRef<HTMLTextAreaElement>(null);
  const canvas = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const body = useRef<HTMLDivElement>(null);
  // The drawing is presented from its own panel, so that panel may not be hidden then.
  const view = useEditorState((state) => (state.present ? 'both' : state.view));
  const sheet = useMedia('(max-width: 991.98px)');
  const isChat = useEditorState((state) => state.pane === 'chat');
  const [layout] = useState(() => ({
    'code-panel': savedSplit(),
    'drawing-panel': 100 - savedSplit(),
  }));
  useEffect(
    () => editor.attach(area.current!, canvas.current!, stage.current!, body.current!),
    [editor]
  );
  const writing = (
    <ResizablePanel key="code" id="code-panel" minSize="22%">
      <WritingPane area={area} />
    </ResizablePanel>
  );
  const handle = (
    <ResizableHandle
      key="handle"
      withHandle
      aria-label={panes.split}
      className={cn('mx-1 bg-transparent max-lg:mx-0 max-lg:my-1', view !== 'both' && 'hidden')}
    />
  );
  const drawing = (
    <ResizablePanel key="drawing" id="drawing-panel" minSize="25%">
      <DrawingPane canvas={canvas} stage={stage} body={body} />
    </ResizablePanel>
  );
  return (
    <div className="flex min-h-0 flex-1 gap-2 p-2">
      <DiagramsPanel sheet={sheet} />
      <ResizablePanelGroup
        orientation={sheet ? 'vertical' : 'horizontal'}
        // The library sets the size of a panel in its style, so a panel left alone needs "!" to grow.
        className={cn(
          'min-w-0 flex-1',
          view === 'code' && '[&>#code-panel]:grow! [&>#drawing-panel]:hidden!',
          view === 'diagram' && '[&>#code-panel]:hidden! [&>#drawing-panel]:grow!'
        )}
        defaultLayout={layout}
        onLayoutChanged={(next) => {
          const share = next['code-panel'];
          if (!sheet && share) write(keys.split, String(share / 100));
        }}
      >
        {/* On a phone the drawing is on top, away from the keyboard. */}
        {sheet ? [drawing, handle, writing] : [writing, handle, drawing]}
      </ResizablePanelGroup>
      {!(sheet && isChat) && <Dock sheet={sheet} />}
    </div>
  );
}

/** Opens an example from the documentation, and asks first when a diagram is in the way. */
function ExampleDialog() {
  const editor = useEditor();
  const t = texts.example;
  const [example, setExample] = useState<Example>();
  // Enter keeps the diagram: the safe answer has the focus.
  const keep = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const next = takeExample();
    if (!next) return;
    if (!editor.hasWork) void editor.newFile(next.code, next.title);
    else {
      // In an account the diagram that is open stays there, so there is nothing to ask.
      void editor.cloud.ready.then(() => {
        if (editor.cloud.state.account) void editor.newFile(next.code, next.title);
        else setExample(next);
      });
    }
  }, [editor]);
  const open = () => {
    void editor.newFile(example!.code, example!.title);
    setExample(undefined);
  };
  return (
    <Dialog open={Boolean(example)} onOpenChange={(next) => !next && setExample(undefined)}>
      <DialogContent showCloseButton={false} initialFocus={keep} className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>{t.title}</DialogTitle>
          <DialogDescription>{t.text}</DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button variant="outline" onClick={open}>
            {t.replace}
          </Button>
          <Button
            variant="outline"
            onClick={() => {
              editor.saveCode();
              open();
            }}
          >
            {t.download}
          </Button>
          <Button ref={keep} onClick={() => setExample(undefined)}>
            {t.keep}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function EditorPage() {
  const [editor] = useState(() => new EditorController());
  useEffect(() => {
    const stops = [editor.cloud.start(), editor.chat.start()];
    return () => stops.forEach((stop) => stop());
  }, [editor]);
  useEffect(() => {
    /* Ctrl+S keeps the diagram as a file, wherever the caret is, instead of saving the web page. */
    const save = (event: KeyboardEvent) => {
      if (!(event.ctrlKey || event.metaKey) || event.altKey || event.shiftKey) return;
      if (event.key.toLowerCase() !== 's') return;
      event.preventDefault();
      if (!event.repeat) editor.saveCode();
    };
    window.addEventListener('keydown', save);
    return () => window.removeEventListener('keydown', save);
  }, [editor]);
  return (
    <EditorContext value={editor}>
      <div className="flex h-svh min-h-0 flex-col">
        <Toolbar />
        <Workbench />
        <StatusBar />
      </div>
      <ExampleDialog />
      <SignInDialog />
    </EditorContext>
  );
}

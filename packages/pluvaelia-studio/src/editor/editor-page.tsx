import { ArrowDownIcon, ArrowUpIcon, XIcon } from 'lucide-react';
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
import { ResizableHandle, ResizablePanel, ResizablePanelGroup } from '@/components/ui/resizable';
import { Slider } from '@/components/ui/slider';
import { Spinner } from '@/components/ui/spinner';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { texts } from '@/texts';
import { highlightHtml } from '@/lib/highlight';
import { useLook } from '@/lib/look';
import type { Example } from '@/lib/store';
import { keys, read, takeExample, write } from '@/lib/store';
import { Glyph, Hint, Tool } from '@/shell/glyph';
import { cn } from '@/lib/utils';
import type { ViewMode } from './controller';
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

function CodePane({ area }: { area: React.RefObject<HTMLTextAreaElement | null> }) {
  const editor = useEditor();
  const { edit, panes } = texts;
  const finding = useEditorState((state) => state.finding);
  const surface = useEditorState((state) => state.surface);
  const lines = useEditorState((state) => state.code.split('\n').length);
  const words = useEditorState((state) => state.code.trim().split(/\s+/).filter(Boolean).length);
  const look = useLook();
  const mode = surface || look;
  return (
    <Frame spacing="xs" className="h-full min-h-0">
      <FrameHeader className="h-8 flex-row items-center gap-2">
        <FrameTitle>{panes.code}</FrameTitle>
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
      </FrameHeader>
      <FramePanel
        className={cn(
          'flex min-h-0 flex-1 flex-col bg-card p-0 text-foreground',
          mode === 'dark' ? 'dark' : 'code-light'
        )}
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
      </FramePanel>
    </Frame>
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
  if (tone === 'empty')
    return (
      <Badge variant="outline" role="status">
        {panes.empty}
      </Badge>
    );
  if (tone === 'error')
    return (
      <Badge variant="destructive-light" role="status">
        {line ? panes.wrongAt(line) : panes.wrong}
      </Badge>
    );
  return (
    <Badge variant="success-light" role="status">
      {panes.drawn}
    </Badge>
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
      <FrameHeader className="h-8 flex-row items-center gap-2">
        <FrameTitle>{panes.diagram}</FrameTitle>
        <StatusBadge />
        <div className="ml-auto flex gap-0.5">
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
        className={cn('min-h-0 flex-1 p-0', present && 'fixed inset-0 z-40 rounded-none border-0')}
      >
        <div
          ref={canvas}
          className={cn(
            'h-full cursor-grab touch-none overflow-hidden select-none data-panning:cursor-grabbing',
            grid && !present && 'dotted'
          )}
        >
          <div ref={stage} className="w-max origin-top-left">
            <div ref={body} id="preview" className={cn('drawing', !present && 'drawing--editor')} />
          </div>
        </div>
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
  const view = useEditorState((state) => state.view);
  const scale = useEditorState((state) => state.scale);
  const span = Math.log(zoomMax / zoomMin);
  return (
    <footer className="flex h-10 shrink-0 items-center gap-3 border-t px-3 text-xs text-muted-foreground">
      <span className="min-w-0 flex-1 truncate tabular-nums">{cursor}</span>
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
  const [layout] = useState(() => ({
    'code-panel': savedSplit(),
    'drawing-panel': 100 - savedSplit(),
  }));
  useEffect(
    () => editor.attach(area.current!, canvas.current!, stage.current!, body.current!),
    [editor]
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
        <ResizablePanel id="code-panel" minSize="22%">
          <CodePane area={area} />
        </ResizablePanel>
        <ResizableHandle
          withHandle
          aria-label={panes.split}
          className={cn('mx-1 bg-transparent max-lg:mx-0 max-lg:my-1', view !== 'both' && 'hidden')}
        />
        <ResizablePanel id="drawing-panel" minSize="25%">
          <DrawingPane canvas={canvas} stage={stage} body={body} />
        </ResizablePanel>
      </ResizablePanelGroup>
      <Dock sheet={sheet} />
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
  useEffect(() => editor.cloud.start(), [editor]);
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
    </EditorContext>
  );
}

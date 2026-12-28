import { createContext, useContext, useSyncExternalStore } from 'react';
import { toast } from 'sonner';
import { abilitiesAt } from '@/core/editor-abilities.js';
import { lineColorAt } from '@/core/editor-color.js';
import { directionEdit, pieceEdit } from '@/core/studio-blocks.js';
import { formatCode, indentUnit } from '@/core/studio-indent.js';
import { texts } from '@/texts';
import { drawDiagram, placeDrawing, themeOf, withTheme } from '@/lib/engine';
import { copyAddress, copyDrawing, downloadPng, downloadSvg, saveBlob } from '@/lib/export';
import { isExample, isStarter, starterCode } from '@/lib/guides';
import { keys, read, write } from '@/lib/store';
import { Chat } from './chat';
import { Cloud } from './cloud';

/** What is beside the drawing: the talk with the AI, or the code. */
export type Pane = 'chat' | 'code';
export type ViewMode = 'code' | 'both' | 'diagram';
export type RightDock = '' | 'props' | 'theme' | 'help';
export type SaveStatus = 'saving' | 'saved' | 'failed';
export type StatusTone = 'busy' | 'done' | 'empty' | 'error';

interface Change {
  start: number;
  end: number;
  text: string;
  selStart?: number;
  selEnd?: number;
}
interface Snapshot {
  value: string;
  start: number;
  end: number;
}
export type Ability = 'marks' | 'textColor' | 'lineBreak' | 'emoji' | 'fill';
/** What the tools can do at the caret, and the color that its line has now. */
export type Abilities = Record<Ability, 'yes' | 'move' | 'never'> & { color: string };

/** Why a tool cannot be used at the caret, or an empty string when it can. */
export function whyOff(state: EditorState, tool: Ability) {
  const can = state.can[tool];
  if (can === 'yes') return '';
  const { edit, design } = texts;
  if (tool !== 'fill') return can === 'move' ? edit.needWords : edit.noWords;
  return can === 'move' ? design.needItem : design.noItemColors;
}

/** A frame around one thing in the drawing, in the measure of the drawing. */
export interface Ring {
  kind: 'picked' | 'added' | 'changed';
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface EditorState {
  title: string;
  code: string;
  start: number;
  end: number;
  saving: SaveStatus;
  tone: StatusTone;
  errorLine: number;
  error: string;
  drawn: boolean;
  canUndo: boolean;
  canRedo: boolean;
  can: Abilities;
  view: ViewMode;
  pane: Pane;
  /** The words of the thing that was clicked in the drawing. */
  picked: string;
  rings: Ring[];
  /** How many things the AI has just added or changed, until somebody keeps them. */
  marks: number;
  marksHidden: boolean;
  grid: boolean;
  present: boolean;
  surface: '' | 'light' | 'dark';
  scale: number;
  right: RightDock;
  finding: boolean;
}

export const zoomMin = 0.15;
export const zoomMax = 4;
const lineHeight = 22;
/* Older versions of Studio kept this as the name of a diagram that has none. */

interface Mark {
  icon: 'bold' | 'italic' | 'underline' | 'strike' | 'code';
  hint: string;
  before: string;
  after: string;
  sample?: string;
  key: string;
}

export const marks: Mark[] = [
  {
    icon: 'bold',
    hint: 'Ctrl+B',
    before: '<b>',
    after: '</b>',
    key: 'b',
  },
  {
    icon: 'italic',
    hint: 'Ctrl+I',
    before: '<i>',
    after: '</i>',
    key: 'i',
  },
  {
    icon: 'underline',
    hint: 'Ctrl+U',
    before: '<u>',
    after: '</u>',
    key: 'u',
  },
  {
    icon: 'strike',
    hint: 'Ctrl+Shift+X',
    before: '<s>',
    after: '</s>',
    key: '',
  },
  {
    icon: 'code',
    hint: 'Ctrl+Shift+C',
    before: '<code>',
    after: '</code>',
    sample: 'code',
    key: '',
  },
];

const small = () => window.matchMedia('(max-width: 991.98px)').matches;
const oneOf = <T extends string>(value: string | null, options: T[], fallback: T) =>
  options.find((option) => option === value) ?? fallback;

/** The name of a file, from the name of a diagram. */
const stemOf = (title: string) =>
  title.replace(/[^\p{L}\p{N}._-]+/gu, '-').replace(/^-|-$/g, '') || texts.name.file;

/** What stands there before anybody has drawn: the chat asks what to draw, the code shows a sample. */
const firstCode = (pane: Pane) => (pane === 'chat' ? '' : starterCode());

const isInside = (box: DOMRect, outer: DOMRect) =>
  box.left >= outer.left - 1 &&
  box.top >= outer.top - 1 &&
  box.right <= outer.right + 1 &&
  box.bottom <= outer.bottom + 1;

/** The editor behind the page: the code, its history, and the drawing. The page only shows its state. */
export class EditorController {
  state: EditorState;
  /** The account of the person, and the diagrams in it. */
  readonly cloud = new Cloud(this);
  readonly chat = new Chat(this, this.cloud);
  private listeners = new Set<() => void>();
  private area!: HTMLTextAreaElement;
  private canvas!: HTMLElement;
  private stage!: HTMLElement;
  private body!: HTMLElement;
  private history: Snapshot[] = [];
  private future: Snapshot[] = [];
  private applying = false;
  private timer = 0;
  private pick?: { start: number; end: number; words: string };
  /** Lines that the AI wrote, as long as the code is still the one it wrote. */
  private marked = { code: '', added: [] as number[], changed: [] as number[] };
  private x = 32;
  private y = 32;
  private fitted = false;
  /* stays true until the person zooms or drags, so a resized pane fits again */
  private autoFit = true;

  constructor() {
    const saved = read(keys.code);
    const pane = oneOf<Pane>(read(keys.pane), ['chat'], 'code');
    const code = saved === null || isStarter(saved) ? firstCode(pane) : saved;
    const title = read(keys.title) ?? '';
    const covers = small();
    this.state = {
      title,
      code,
      start: 0,
      end: 0,
      saving: 'saved',
      tone: 'busy',
      errorLine: 0,
      error: '',
      drawn: false,
      canUndo: false,
      canRedo: false,
      can: abilitiesAt(code, 0, 0) as Abilities,
      view: oneOf<ViewMode>(read(keys.view), ['code', 'diagram'], 'both'),
      pane,
      picked: '',
      rings: [],
      marks: 0,
      marksHidden: read(keys.marks) === 'off',
      grid: read(keys.grid) !== 'off',
      present: false,
      surface: oneOf<EditorState['surface']>(read(keys.surface), ['light', 'dark'], ''),
      scale: 1,
      // On a small screen a panel covers the page, so it never starts open.
      right: covers ? '' : oneOf<RightDock>(read(keys.dockRight), ['props', 'theme', 'help'], ''),
      finding: false,
    };
  }

  subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  private set(change: Partial<EditorState>) {
    this.state = { ...this.state, ...change };
    for (const listener of this.listeners) {
      listener();
    }
  }

  /* ---------- the page ---------- */

  attach(area: HTMLTextAreaElement, canvas: HTMLElement, stage: HTMLElement, body: HTMLElement) {
    Object.assign(this, { area, canvas, stage, body });
    const off = new AbortController();
    const { signal } = off;
    area.value = this.state.code;
    area.setSelectionRange(0, 0);

    area.addEventListener('beforeinput', () => this.rememberEdit(), { signal });
    area.addEventListener(
      'input',
      () => {
        this.set({ saving: 'saving', tone: 'busy', errorLine: 0 });
        this.sync();
        window.clearTimeout(this.timer);
        this.timer = window.setTimeout(() => this.paint(), 280);
      },
      { signal }
    );
    for (const type of ['keyup', 'mouseup', 'select']) {
      area.addEventListener(type, () => this.sync(), { signal });
    }
    // The events above come once a drag or a held key ends; this one follows it all the way.
    document.addEventListener(
      'selectionchange',
      () => {
        const { selectionStart, selectionEnd } = area;
        if (selectionStart !== this.state.start || selectionEnd !== this.state.end) this.sync();
      },
      { signal }
    );
    area.addEventListener('keydown', (event) => this.onKey(event), { signal });
    canvas.addEventListener('wheel', (event) => this.onWheel(event), { signal, passive: false });
    canvas.addEventListener('pointerdown', (event) => this.onPointer(event), { signal });
    canvas.addEventListener('dblclick', () => this.onDoubleClick(), { signal });
    const resized = new ResizeObserver(() => {
      if (this.autoFit) this.fit();
    });
    resized.observe(canvas);
    /* The page can go away at any moment: by a link, the back button, or a closed tab. */
    window.addEventListener('pagehide', () => this.keep(), { signal });
    window.addEventListener(
      'beforeunload',
      (event) => {
        this.keep();
        if (this.state.saving === 'failed') event.preventDefault();
      },
      { signal }
    );
    /* Two tabs show the same diagram, so that neither writes an old one over the other. */
    window.addEventListener(
      'storage',
      (event) => {
        if (event.key === keys.code || event.key === keys.title) this.follow();
      },
      { signal }
    );
    window.addEventListener('pageshow', (event) => event.persisted && this.follow(), { signal });

    this.sync();
    const cached = this.readSvg();
    if (cached) {
      placeDrawing(body, { svg: cached, paper: themeOf(area.value).paper }, true);
      this.set({ tone: 'done', drawn: true });
      requestAnimationFrame(() => {
        this.fit();
        this.fitted = true;
        this.markPicked();
      });
    } else {
      requestAnimationFrame(() => this.paint());
    }
    return () => {
      off.abort();
      resized.disconnect();
      // Leaving within the typing pause must not lose the last words.
      this.keep();
    };
  }

  /** Saves what was typed within the pause before the next drawing. */
  keep() {
    if (!this.timer) return;
    this.stopTimer();
    this.set({ saving: write(keys.code, this.area.value) ? 'saved' : 'failed' });
  }

  private stopTimer() {
    window.clearTimeout(this.timer);
    this.timer = 0;
  }

  /** Takes over what another tab saved. Undo brings back what was here. */
  private follow() {
    const code = read(keys.code);
    const title = read(keys.title) ?? '';
    if (title !== this.state.title) this.set({ title });
    if (this.timer || code === null || code === this.area.value) return;
    const { selectionStart, selectionEnd } = this.area;
    this.replaceRange(0, this.area.value.length, code, selectionStart, selectionEnd, false);
  }

  get firstCode() {
    return firstCode(this.state.pane);
  }

  /** Whether another diagram in its place would lose work. */
  get hasWork() {
    const { code } = this.state;
    return Boolean(code.trim()) && code !== texts.file.blankCode && !isExample(code);
  }

  /* Reads the textarea into the state. */
  private sync() {
    const { value: code, selectionStart: start, selectionEnd: end } = this.area;
    this.set({
      code,
      start,
      end,
      canUndo: this.history.length > 0,
      canRedo: this.future.length > 0,
      can: abilitiesAt(code, start, end) as Abilities,
      picked: this.pickedWords(code, start, end),
    });
    this.markPicked();
  }

  private paint() {
    this.stopTimer();
    const code = this.area.value;
    const kept = write(keys.code, code);
    this.sync();
    this.set({ saving: kept ? 'saved' : 'failed' });
    if (!code.trim()) {
      this.body.replaceChildren();
      this.set({ tone: 'empty', error: '', errorLine: 0, drawn: false, rings: [], marks: 0 });
      return;
    }
    try {
      const drawing = drawDiagram(code);
      placeDrawing(this.body, drawing, true);
      this.saveSvg(code, drawing.svg);
      this.set({ tone: 'done', error: '', errorLine: 0, drawn: true });
      this.markPicked();
      if (!this.fitted || this.autoFit) {
        this.fitted = true;
        this.fit();
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      this.set({
        tone: 'error',
        error: message,
        errorLine: Number(/line\s+(\d+)/i.exec(message)?.[1] ?? 0),
      });
    }
  }

  private readSvg() {
    try {
      const saved = JSON.parse(sessionStorage.getItem(keys.svg) ?? '');
      return saved?.code === this.area.value ? saved.svg : '';
    } catch {
      return '';
    }
  }

  private saveSvg(code: string, svg: string) {
    const save = () => {
      try {
        sessionStorage.setItem(keys.svg, JSON.stringify({ code, svg }));
      } catch {
        /* Too large for the tab's storage: the next reload draws it again. */
      }
    };
    if (typeof window.requestIdleCallback === 'function') {
      window.requestIdleCallback(save, { timeout: 1500 });
    } else {
      window.setTimeout(save, 0);
    }
  }

  /* ---------- editing ---------- */

  private snapshot(): Snapshot {
    const { value, selectionStart: start, selectionEnd: end } = this.area;
    return { value, start, end };
  }

  private rememberEdit() {
    if (this.applying) return;
    const current = this.snapshot();
    if (this.history.at(-1)?.value === current.value) return;
    this.history.push(current);
    if (this.history.length > 200) this.history.shift();
    this.future.length = 0;
  }

  replaceRange(
    start: number,
    end: number,
    text: string,
    selectStart = start + text.length,
    selectEnd = start + text.length,
    focus = true
  ) {
    const { area } = this;
    this.rememberEdit();
    this.applying = true;
    try {
      if (focus) area.focus();
      area.setRangeText(text, start, end, 'end');
      const limit = (at: number) => Math.max(0, Math.min(at, area.value.length));
      area.setSelectionRange(limit(selectStart), limit(selectEnd));
    } finally {
      this.applying = false;
    }
    this.paint();
  }

  insert(text: string) {
    this.replaceRange(this.area.selectionStart, this.area.selectionEnd, text);
  }

  replaceAll(code: string) {
    this.fitted = false;
    this.replaceRange(0, this.area.value.length, code, 0, 0);
    this.area.scrollTop = 0;
  }

  /** Like `replaceAll`, for a version from the chat: the caret stays where the person writes. */
  show(code: string) {
    this.fitted = false;
    this.replaceRange(0, this.area.value.length, code, 0, 0, false);
    this.area.scrollTop = 0;
  }

  /** Marks what the AI has just added or changed, until the code changes. */
  markNew(added: number[], changed: number[]) {
    this.marked = { code: this.area.value, added, changed };
    this.markPicked();
  }

  hideMarks(marksHidden: boolean) {
    write(keys.marks, marksHidden ? 'off' : '');
    this.set({ marksHidden });
    this.markPicked();
  }

  private edit(change: Change | null) {
    if (change)
      this.replaceRange(change.start, change.end, change.text, change.selStart, change.selEnd);
  }

  /* For changes made elsewhere in the code: the caret stays on the text it was on. */
  private editInPlace(change: Change | null) {
    if (!change) return;
    const { area } = this;
    const shift = (at: number) => {
      if (at <= change.start) return at;
      if (at >= change.end) return at + change.text.length - (change.end - change.start);
      return change.start + Math.min(at - change.start, change.text.length);
    };
    const from = shift(area.selectionStart);
    const to = shift(area.selectionEnd);
    this.replaceRange(change.start, change.end, change.text, from, to, false);
  }

  undo(redo = false) {
    const from = redo ? this.future : this.history;
    const to = redo ? this.history : this.future;
    const entry = from.pop();
    if (!entry) return;
    to.push(this.snapshot());
    const { area } = this;
    this.applying = true;
    try {
      area.focus();
      area.value = entry.value;
      area.setSelectionRange(
        Math.min(entry.start, area.value.length),
        Math.min(entry.end, area.value.length)
      );
    } finally {
      this.applying = false;
    }
    this.paint();
  }

  /** Tells why a tool does nothing here, for the ways to it that are not dimmed, such as a key. */
  private refuses(tool: Ability) {
    const reason = whyOff(this.state, tool);
    if (reason) toast.info(reason[0].toUpperCase() + reason.slice(1));
    return Boolean(reason);
  }

  mark(before: string, after: string, sample = texts.edit.sample) {
    if (this.refuses('marks')) return;
    this.wrap(before, after, sample);
  }

  private wrap(before: string, after: string, sample = texts.edit.sample) {
    const { value, selectionStart: start, selectionEnd: end } = this.area;
    const selected = value.slice(start, end);
    if (this.isMarked(before, after)) {
      if (selected.startsWith(before)) {
        const inner = selected.slice(before.length, selected.length - after.length);
        this.replaceRange(start, end, inner, start, start + inner.length);
      } else {
        const from = start - before.length;
        this.replaceRange(from, end + after.length, selected, from, from + selected.length);
      }
      return;
    }
    const text = selected || sample;
    const from = start + before.length;
    this.replaceRange(start, end, before + text + after, from, from + text.length);
  }

  isMarked(before: string, after: string, { code, start, end } = this.state) {
    const selected = code.slice(start, end);
    return (
      (start !== end &&
        code.slice(start - before.length, start) === before &&
        code.slice(end, end + after.length) === after) ||
      (selected.startsWith(before) &&
        selected.endsWith(after) &&
        selected.length > before.length + after.length)
    );
  }

  colorText(hex: string) {
    if (!this.refuses('textColor')) this.wrap(`<font color="${hex}">`, '</font>');
  }

  toggleComments() {
    const { area } = this;
    const from = area.value.lastIndexOf('\n', Math.max(0, area.selectionStart - 1)) + 1;
    let to = area.value.indexOf('\n', area.selectionEnd);
    if (to < 0) to = area.value.length;
    if (area.selectionEnd > from && area.value[area.selectionEnd - 1] === '\n')
      to = area.selectionEnd - 1;
    const lines = area.value.slice(from, to).split('\n');
    const commented = lines.filter((line) => line.trim()).every((line) => /^\s*\/\//.test(line));
    const next = lines
      .map((line) => {
        if (!line.trim()) return line;
        return commented ? line.replace(/^(\s*)\/\/\s?/, '$1') : line.replace(/^(\s*)/, '$1// ');
      })
      .join('\n');
    this.replaceRange(from, to, next, from, from + next.length);
  }

  async copyCode(remove: boolean) {
    const { edit } = texts;
    const { value, selectionStart: start, selectionEnd: end } = this.area;
    if (remove && start === end) {
      toast.info(edit.selectToCut);
      return;
    }
    try {
      await navigator.clipboard.writeText(start === end ? value : value.slice(start, end));
    } catch {
      toast.warning(edit.clipboardClosed(remove ? 'Ctrl+X' : 'Ctrl+C'));
      return;
    }
    if (remove) this.replaceRange(start, end, '');
    toast.success(remove ? edit.cutDone : start === end ? edit.copiedAll : edit.copiedPart);
  }

  async paste() {
    try {
      this.insert((await navigator.clipboard.readText()).replace(/\r\n/g, '\n'));
    } catch {
      this.area.focus();
      toast.warning(texts.edit.clipboardClosed('Ctrl+V'));
    }
  }

  private lines() {
    const { value, selectionStart, selectionEnd } = this.area;
    const start = value.lastIndexOf('\n', selectionStart - 1) + 1;
    const last =
      selectionEnd > selectionStart && value[selectionEnd - 1] === '\n'
        ? selectionEnd - 1
        : selectionEnd;
    const stop = value.indexOf('\n', last);
    const end = stop < 0 ? value.length : stop;
    return { start, end, text: value.slice(start, end) };
  }

  indent(step: number) {
    const { area } = this;
    const { start, end, text } = this.lines();
    const unit = indentUnit(area.value);
    const less = new RegExp(`^(\\t| {1,${unit}})`);
    const next = text
      .split('\n')
      .map((line) => (step > 0 ? (line ? ' '.repeat(unit) + line : line) : line.replace(less, '')))
      .join('\n');
    if (next === text) return;
    const caret = area.selectionStart;
    if (caret === area.selectionEnd) {
      const at = Math.max(start, caret + next.length - text.length);
      this.replaceRange(start, end, next, at, at);
    } else this.replaceRange(start, end, next, start, start + next.length);
  }

  moveLines(step: number) {
    const { value } = this.area;
    const { start, end, text } = this.lines();
    if (step < 0) {
      if (start === 0) return;
      const before = value.lastIndexOf('\n', start - 2) + 1;
      const other = value.slice(before, start - 1);
      this.replaceRange(before, end, `${text}\n${other}`, before, before + text.length);
      return;
    }
    if (end >= value.length) return;
    const stop = value.indexOf('\n', end + 1);
    const after = stop < 0 ? value.length : stop;
    const other = value.slice(end + 1, after);
    const at = start + other.length + 1;
    this.replaceRange(start, after, `${other}\n${text}`, at, at + text.length);
  }

  duplicateLines() {
    const { end, text } = this.lines();
    this.replaceRange(end, end, `\n${text}`, end + 1, end + 1 + text.length);
  }

  tidy() {
    this.replaceRange(0, this.area.value.length, formatCode(this.area.value));
  }

  /** Selects a piece of code and scrolls it into the middle of the pane. */
  goTo(start: number, end: number, focus = true) {
    const { area } = this;
    if (focus) area.focus({ preventScroll: true });
    area.setSelectionRange(start, end);
    const before = area.value.slice(0, start);
    const top = (before.split('\n').length - 1) * lineHeight;
    if (top < area.scrollTop || top > area.scrollTop + area.clientHeight - lineHeight * 2)
      area.scrollTop = Math.max(0, top - area.clientHeight / 2);
    const left = (before.length - before.lastIndexOf('\n') - 1) * 8.1;
    if (left < area.scrollLeft || left > area.scrollLeft + area.clientWidth - 60)
      area.scrollLeft = Math.max(0, left - 80);
    this.sync();
  }

  focusCode = () => this.area;

  private onKey(event: KeyboardEvent) {
    const { area } = this;
    const pairs: Record<string, string> = { '(': ')', '[': ']', '{': '}', '"': '"', "'": "'" };
    const command = (event.ctrlKey || event.metaKey) && !event.altKey;
    const key = event.key.toLowerCase();
    /* The page has shortcuts of its own (Ctrl+B opens the menu): a key used here stops here. */
    const own = (run: () => void) => {
      event.preventDefault();
      event.stopPropagation();
      run();
    };
    if (command && key === 'f') return own(() => this.find(true));
    if (event.altKey && (event.key === 'ArrowUp' || event.key === 'ArrowDown'))
      return own(() => this.moveLines(event.key === 'ArrowUp' ? -1 : 1));
    if (command && key === 'z') return own(() => this.undo(event.shiftKey));
    if (command && key === 'y') return own(() => this.undo(true));
    if (event.key === 'Tab')
      return own(() => {
        if (event.shiftKey) this.indent(-1);
        else if (area.selectionStart !== area.selectionEnd) this.indent(1);
        else this.insert(' '.repeat(indentUnit(area.value)));
      });
    if (
      event.key === 'Enter' &&
      !command &&
      !event.altKey &&
      !event.shiftKey &&
      !event.isComposing
    ) {
      // The new line starts at the level of the line above.
      const start = area.selectionStart;
      const from = area.value.lastIndexOf('\n', start - 1) + 1;
      const indent = /^[ \t]*/.exec(area.value.slice(from, start))![0];
      if (indent) own(() => this.insert(`\n${indent}`));
      return;
    }
    if (pairs[event.key] && !event.ctrlKey && !event.metaKey && !event.altKey)
      return own(() => {
        const { selectionStart: start, selectionEnd: end } = area;
        const selected = area.value.slice(start, end);
        this.replaceRange(
          start,
          end,
          event.key + selected + pairs[event.key],
          start + 1,
          start + 1 + selected.length
        );
      });
    if (!command) return;
    /* Clipboard keys keep their own meaning: with Shift they strike through and mark code. */
    const mark = event.shiftKey
      ? marks.find((item) => item.hint === `Ctrl+Shift+${key.toUpperCase()}`)
      : marks.find((item) => item.key === key);
    if (mark) own(() => this.mark(mark.before, mark.after, mark.sample));
  }

  /* ---------- find and replace ---------- */

  find(open: boolean) {
    if (open && this.state.view === 'diagram') this.setView('both');
    if (open) this.setPane('code');
    this.set({ finding: open });
    if (!open) this.area.focus();
  }

  selectedWord() {
    const { value, selectionStart, selectionEnd } = this.area;
    const chosen = value.slice(selectionStart, selectionEnd);
    return chosen.includes('\n') ? '' : chosen;
  }

  private matches(word: string) {
    const needle = word.toLocaleLowerCase();
    const text = this.area.value.toLocaleLowerCase();
    const found: number[] = [];
    if (!needle || text.length !== this.area.value.length) return found;
    for (let at = text.indexOf(needle); at >= 0; at = text.indexOf(needle, at + needle.length))
      found.push(at);
    return found;
  }

  /** Goes to a match and answers its place, such as 2/5. */
  findNext(word: string, step: number) {
    const found = this.matches(word);
    if (!found.length) return word ? '0' : '';
    const from = this.area.selectionStart;
    let index;
    if (step > 0) index = found.findIndex((at) => at > from);
    else if (step < 0) index = found.findLastIndex((at) => at < from);
    else index = found.findIndex((at) => at >= from);
    if (index < 0) index = step < 0 ? found.length - 1 : 0;
    this.goTo(found[index], found[index] + word.length, false);
    return `${index + 1}/${found.length}`;
  }

  replaceFound(word: string, text: string, all: boolean) {
    const { area } = this;
    const found = this.matches(word);
    if (!found.length) return '0';
    if (all) {
      let next = '';
      let last = 0;
      for (const at of found) {
        next += area.value.slice(last, at) + text;
        last = at + word.length;
      }
      this.replaceRange(0, area.value.length, next + area.value.slice(last), 0, 0, false);
      toast.success(texts.find.replaced(found.length));
      return '';
    }
    const { selectionStart: start, selectionEnd: end } = area;
    if (found.includes(start) && end - start === word.length)
      this.replaceRange(start, end, text, undefined, undefined, false);
    return this.findNext(word, 0);
  }

  /* ---------- items ---------- */

  /** Colors the item on the caret's line. An empty color removes it. */
  paintItem(color: string) {
    const { value, selectionStart } = this.area;
    this.editInPlace(lineColorAt(value, selectionStart)?.edit(color) as Change | null);
  }

  setDirection(value: string) {
    this.editInPlace(directionEdit(this.area.value, value));
  }

  addPiece(piece: object) {
    const { value, selectionStart } = this.area;
    this.edit(pieceEdit(value, selectionStart, piece));
  }

  setTheme(id: string) {
    const { value, selectionStart, selectionEnd } = this.area;
    const next = withTheme(value, id);
    const delta = next.length - value.length;
    this.replaceRange(
      0,
      value.length,
      next,
      Math.max(0, selectionStart + delta),
      Math.max(0, selectionEnd + delta),
      false
    );
  }

  private pickedWords(code: string, start: number, end: number) {
    const { pick } = this;
    const isSame =
      pick?.start === start && pick.end === end && code.slice(start, end) === pick.words;
    return isSame ? pick.words : '';
  }

  unpick() {
    this.pick = undefined;
    this.area.setSelectionRange(0, 0);
    this.sync();
  }

  /** Marks in the drawing what the caret's line drew, and what the AI has just written. */
  private markPicked() {
    const { value, selectionStart } = this.area;
    const line = value.slice(0, selectionStart).split('\n').length;
    // Beside the chat nobody sees the caret, so only a click picks something.
    const isItem =
      Boolean(this.state.picked) || (this.state.pane === 'code' && this.state.can.fill === 'yes');
    const { added, changed } =
      this.marked.code === value ? this.marked : { added: [] as number[], changed: [] as number[] };
    const marks = added.length + changed.length;
    if (marks !== this.state.marks) this.set({ marks });
    const isShown = !this.state.marksHidden;
    const from = this.stage.getBoundingClientRect();
    const { scale } = this.state;
    const rings: Ring[] = [];
    const boxes = new Map<number, DOMRect[]>();
    for (const node of this.body.querySelectorAll('g[data-line]')) {
      const at = Number(node.getAttribute('data-line'));
      const kind =
        isItem && at === line
          ? 'picked'
          : isShown && (added.includes(at) ? 'added' : changed.includes(at) && 'changed');
      if (!kind) continue;
      const box = node.getBoundingClientRect();
      if (!box.width && !box.height) continue;
      // The name of a frame is drawn apart from its lines, but both are one thing.
      const same = boxes.get(at) ?? [];
      if (same.some((outer) => isInside(box, outer))) continue;
      boxes.set(at, [...same, box]);
      rings.push({
        kind,
        x: (box.left - from.left) / scale,
        y: (box.top - from.top) / scale,
        width: box.width / scale,
        height: box.height / scale,
      });
    }
    if (rings.length || this.state.rings.length) this.set({ rings });
  }

  /** Selects the words of the line that drew a step. */
  private pickLine(number: number) {
    const lines = this.area.value.split('\n');
    const line = lines[number - 1] ?? '';
    const start = lines.slice(0, number - 1).join('\n').length + (number > 1 ? 1 : 0);
    const words =
      /\sas\s+"?([^"[\]<>{}#:|]*[^"[\]<>{}#:|\s])/d.exec(line)?.indices?.[1] ??
      /^[^:]*:\s*(.*?)(?:\s+(?:#\w+|@\S+|>>\S+))*\s*\{?\s*$/d.exec(line)?.indices?.[1];
    const [from, to] = words ?? [/^\s*/.exec(line)![0].length, line.length];
    this.pick = {
      start: start + from,
      end: start + to,
      words: this.area.value.slice(start + from, start + to),
    };
    this.goTo(start + from, start + to, false);
  }

  /* ---------- files ---------- */

  get stem() {
    return stemOf(this.state.title);
  }

  get svg() {
    return this.body.querySelector('svg');
  }

  setTitle(title: string) {
    write(keys.title, title);
    this.set({ title });
  }

  /** In the chat a new diagram starts from nothing, because the AI draws the first one. */
  private get blankCode() {
    return this.state.pane === 'chat' && this.chat.state.isOn ? '' : texts.file.blankCode;
  }

  /** Starts over with a sample of the chosen type, or with a small activity diagram. */
  newFile(code = this.blankCode, kind = '') {
    return this.startWith(code, '', kind ? texts.file.createdFrom(kind) : texts.file.created);
  }

  /** In an account the diagram before stays there. Without one, Undo brings it back. */
  private async startWith(code: string, title: string, done: string) {
    if (this.cloud.state.account) {
      if (await this.cloud.startNew(code, title)) toast.success(done);
      return;
    }
    this.replaceAll(code);
    this.setTitle(title);
    this.offerUndo(done);
  }

  /** Shows another diagram. The history starts anew, so Undo never leads into the one before. */
  load(code: string, title: string) {
    this.stopTimer();
    this.history.length = 0;
    this.future.length = 0;
    this.fitted = false;
    this.area.value = code;
    this.area.setSelectionRange(0, 0);
    this.area.scrollTop = 0;
    this.setTitle(title);
    this.paint();
  }

  async openFile(file: File) {
    await this.startWith(
      (await file.text()).replace(/\r\n/g, '\n'),
      file.name.replace(/\.[^.]+$/, ''),
      texts.file.opened(file.name)
    );
  }

  private offerUndo(text: string) {
    const code = this.area.value;
    toast.success(text, {
      action: {
        label: texts.file.restore,
        // Undo goes one step back, so it only answers for this change while nothing followed it.
        onClick: () => {
          if (this.area.value === code) this.undo();
          else toast.info(texts.file.restoreLate);
        },
      },
    });
  }

  saveCode(code = this.area.value, title = this.state.title) {
    const name = `${stemOf(title)}.pluv`;
    saveBlob(new Blob([code], { type: 'text/plain;charset=utf-8' }), name);
    toast.success(texts.file.saved(name));
  }

  copyImage = () => void copyDrawing(this.svg, this.stem);
  savePng = () => void downloadPng(this.svg, this.stem);
  saveSvgFile = () => downloadSvg(this.svg, this.stem);
  copyAddress = () => void copyAddress(this.area.value);

  /* ---------- panels ---------- */

  openRight(right: RightDock) {
    if (!small()) write(keys.dockRight, right || 'none');
    this.set({ right });
  }

  setView(view: ViewMode) {
    write(keys.view, view);
    this.set({ view });
    if (view === 'code') return;
    requestAnimationFrame(() => {
      this.fit();
      this.markPicked();
    });
  }

  setPane(pane: Pane) {
    write(keys.pane, pane);
    this.set({ pane });
    this.markPicked();
  }

  setGrid(grid: boolean) {
    write(keys.grid, grid ? '' : 'off');
    this.set({ grid });
  }

  setSurface(surface: 'light' | 'dark') {
    write(keys.surface, surface);
    this.set({ surface });
  }

  setPresent(present: boolean) {
    this.set({ present });
    requestAnimationFrame(() => this.fit());
  }

  /* ---------- zoom ---------- */

  private applyView(scale: number) {
    this.stage.style.transform = `translate(${this.x}px, ${this.y}px) scale(${scale})`;
    if (scale !== this.state.scale) this.set({ scale });
  }

  private zoomAt(next: number, px: number, py: number) {
    this.autoFit = false;
    const scale = Math.min(zoomMax, Math.max(zoomMin, next));
    const ratio = scale / this.state.scale;
    this.x = px - (px - this.x) * ratio;
    this.y = py - (py - this.y) * ratio;
    this.applyView(scale);
  }

  zoom(next: number) {
    const box = this.canvas.getBoundingClientRect();
    this.zoomAt(next, box.width / 2, box.height / 2);
  }

  fit() {
    const { svg } = this;
    const pane = this.canvas.getBoundingClientRect();
    if (!svg || !pane.width) return;
    const box = svg.viewBox?.baseVal;
    const drawn = svg.getBoundingClientRect();
    const width = box?.width || drawn.width / this.state.scale || 800;
    const height = box?.height || drawn.height / this.state.scale || 400;
    const scale = Math.min(
      Math.max((pane.width - 48) / width, zoomMin),
      Math.max((pane.height - 48) / height, zoomMin),
      2
    );
    this.x = (pane.width - width * scale) / 2;
    this.y = (pane.height - height * scale) / 2;
    this.autoFit = true;
    this.applyView(scale);
  }

  private onWheel(event: WheelEvent) {
    event.preventDefault();
    const box = this.canvas.getBoundingClientRect();
    this.zoomAt(
      this.state.scale * (event.deltaY < 0 ? 1.1 : 0.9),
      event.clientX - box.left,
      event.clientY - box.top
    );
  }

  private onPointer(event: PointerEvent) {
    if (event.button !== 0) return;
    const { canvas } = this;
    event.preventDefault();
    window.getSelection()?.removeAllRanges();
    canvas.dataset.panning = '';
    canvas.setPointerCapture(event.pointerId);
    const { clientX, clientY } = event;
    const { x, y } = this;
    const pressed = (event.target as Element).closest?.('g.node, g[data-line]');
    const far = (at: PointerEvent) => Math.hypot(at.clientX - clientX, at.clientY - clientY) >= 4;
    const off = new AbortController();
    canvas.addEventListener(
      'pointermove',
      (at) => {
        if (far(at)) this.autoFit = false;
        this.x = x + at.clientX - clientX;
        this.y = y + at.clientY - clientY;
        this.applyView(this.state.scale);
      },
      { signal: off.signal }
    );
    const stop = (at: PointerEvent) => {
      off.abort();
      delete canvas.dataset.panning;
      if (at.type !== 'pointerup' || far(at)) return;
      const line = Number(pressed?.getAttribute('data-line'));
      if (line) this.pickLine(line);
      else if (this.state.picked) this.unpick();
    };
    canvas.addEventListener('pointerup', stop, { signal: off.signal });
    canvas.addEventListener('pointercancel', stop, { signal: off.signal });
  }

  private onDoubleClick() {
    this.fit();
  }
}

export const EditorContext = createContext<EditorController | null>(null);

export function useEditor() {
  const editor = useContext(EditorContext);
  if (!editor) throw new Error('Outside the editor page');
  return editor;
}

/** One part of the editor's state. Pick plain values, so the page redraws only when they change. */
export function useEditorState<T>(pick: (state: EditorState) => T): T {
  const editor = useEditor();
  return useSyncExternalStore(editor.subscribe, () => pick(editor.state));
}

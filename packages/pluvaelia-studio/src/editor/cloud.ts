import { useSyncExternalStore } from 'react';
import { toast } from 'sonner';
import type { Account, DiagramEntry, DiagramText, SavedDiagram } from '@/lib/account';
import { accountApi, AccountError, longestCode } from '@/lib/account';
import { guideFor } from '@/lib/guides';
import { keys, read, write } from '@/lib/store';
import { texts } from '@/texts';
import type { EditorController } from './controller';
import { useEditor } from './controller';

export interface CloudState {
  /** Whether this site has accounts at all. */
  available: boolean;
  account: Account | null;
  /** Whether this site has an AI that draws. */
  ai: boolean;
  /** Nothing until the list has come. */
  diagrams: DiagramEntry[] | null;
  /** The diagram of the list that is open. */
  open: string;
  saving: 'saved' | 'saving' | 'failed';
  panel: boolean;
}

/** What the account has of the open diagram. All tabs share it, as they share the diagram. */
type Saved = SavedDiagram & { account: string };

const pause = 1500;
const retryAfter = 15_000;
const lines = 400;

const small = () => window.matchMedia('(max-width: 991.98px)').matches;

/** The name of a diagram in the list: its own, the title in its code, or its type. */
export function nameOf({ title, start }: Pick<DiagramEntry, 'title' | 'start'>) {
  const [, written] = /^\s*title:?\s+"?([^"\n]+)/m.exec(start) ?? [];
  // The title in the code can have marks for bold and the like, which the list does not show.
  const plain = written
    ?.replace(/<br\s*\/?>/gi, ' ')
    .replace(/<[^>]*>/g, '')
    .trim();
  return title || plain || (start.trim() ? guideFor(start).title : texts.name.untitled);
}

/** Saves the open diagram in the account of the person, and opens the others. */
export class Cloud {
  state: CloudState = {
    available: false,
    account: null,
    ai: false,
    diagrams: null,
    open: '',
    saving: 'saved',
    panel: false,
  };
  /** Settled once it is known whether somebody is signed in. */
  ready: Promise<void>;
  private isKnown!: () => void;
  private listeners = new Set<() => void>();
  private timer = 0;
  private seen = '';

  constructor(private editor: EditorController) {
    this.ready = new Promise((done) => {
      this.isKnown = done;
    });
  }

  subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  private set(change: Partial<CloudState>) {
    this.state = { ...this.state, ...change };
    for (const listener of this.listeners) listener();
  }

  /* ---------- the page ---------- */

  start() {
    const off = new AbortController();
    const { signal } = off;
    this.seen = this.textKey();
    const unsubscribe = this.editor.subscribe(() => {
      const now = this.textKey();
      if (now === this.seen) return;
      this.seen = now;
      this.saveSoon();
    });
    document.addEventListener(
      'visibilitychange',
      () => {
        if (!this.state.account) return;
        if (document.visibilityState === 'hidden') void this.save();
        else void this.refresh();
      },
      { signal }
    );
    window.addEventListener('online', () => void this.save(), { signal });
    window.addEventListener(
      'storage',
      (event) => {
        if (event.key === keys.saved) this.set({ open: this.saved()?.id ?? '' });
      },
      { signal }
    );
    void this.begin();
    return () => {
      off.abort();
      unsubscribe();
      window.clearTimeout(this.timer);
    };
  }

  private async begin() {
    const result = location.hash.slice(1);
    if (result === 'signed-in' || result === 'sign-in-failed') {
      history.replaceState(null, '', location.pathname + location.search);
    }
    if (result === 'sign-in-failed') toast.error(texts.account.failed);
    try {
      const { available, account = null, ai = false } = await accountApi.session();
      const chosen = read(keys.diagrams);
      this.set({
        available,
        account,
        ai,
        open: account ? (this.saved(account)?.id ?? '') : '',
        panel: Boolean(account) && !small() && chosen !== 'closed',
      });
    } catch {
      /* A site without a server, or no network: Studio goes on in the browser. */
    }
    this.isKnown();
    if (this.state.account) await this.refresh();
  }

  setPanel(panel: boolean) {
    if (!small()) write(keys.diagrams, panel ? 'open' : 'closed');
    this.set({ panel });
  }

  /* ---------- what is saved ---------- */

  private textKey() {
    return JSON.stringify(this.text());
  }

  private text(): DiagramText {
    const { title, code } = this.editor.state;
    return { title: title.slice(0, 200).trim(), code };
  }

  private saved(account = this.state.account): Saved | undefined {
    try {
      const saved = JSON.parse(read(keys.saved) ?? '') as Saved;
      return saved.account === account?.id ? saved : undefined;
    } catch {
      return undefined;
    }
  }

  private remember(diagram?: SavedDiagram) {
    if (!diagram) {
      localStorage.removeItem(keys.saved);
      this.set({ open: '' });
      return;
    }
    write(keys.saved, JSON.stringify({ ...diagram, account: this.state.account!.id }));
    const { code, ...rest } = diagram;
    this.set({ open: diagram.id });
    this.putInList({ ...rest, start: code.slice(0, lines) });
  }

  private putInList(entry: DiagramEntry) {
    // The whole list is still on its way, with this one in it.
    if (!this.state.diagrams) return;
    const others = this.state.diagrams.filter(({ id }) => id !== entry.id);
    this.set({
      diagrams: [entry, ...others].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)),
    });
  }

  private isSaved() {
    const saved = this.saved();
    const { title, code } = this.text();
    // An example that nobody changed is not worth a place in the list.
    if (!saved) return !this.editor.hasWork && !title;
    return saved.code === code && saved.title === title;
  }

  /** One tab at a time, because all of them write the same diagram. */
  private alone<T>(run: () => T | Promise<T>): Promise<T> {
    return navigator.locks.request('pluvaelia-saved', run) as Promise<T>;
  }

  /* ---------- saving ---------- */

  private saveSoon(delay = pause) {
    if (!this.state.account) return;
    window.clearTimeout(this.timer);
    this.timer = window.setTimeout(() => void this.save(), delay);
    if (this.state.saving === 'saved' && !this.isSaved()) this.set({ saving: 'saving' });
  }

  /** Brings the account up to the open diagram, and tells whether it is. */
  async save(): Promise<boolean> {
    if (!this.state.account) return false;
    window.clearTimeout(this.timer);
    try {
      const isDone = await this.alone(async () => {
        // Twice when somebody goes on writing while the first answer is on its way.
        for (let turn = 0; turn < 3 && !this.isSaved(); turn += 1) {
          this.editor.keep();
          // Another tab has just opened another diagram; this one is about to follow it.
          if (read(keys.code) !== this.editor.state.code) return false;
          this.set({ saving: 'saving' });
          await this.send(this.text());
        }
        return this.isSaved();
      });
      this.set({ saving: isDone ? 'saved' : 'saving' });
      if (!isDone) this.saveSoon();
      return isDone;
    } catch (error) {
      this.failed(error);
      return false;
    }
  }

  private async send(text: DiagramText) {
    if (text.code.length > longestCode) throw new AccountError('too_large');
    const saved = this.saved();
    if (!saved) return this.remember(await accountApi.create(text));
    try {
      this.remember(await accountApi.save(saved.id, saved.revision, text));
    } catch (error) {
      if (!(error instanceof AccountError)) throw error;
      const { code, diagram: theirs } = error;
      // Deleted on another device while somebody writes here: the work is worth keeping.
      if (code === 'not_found') return this.remember(await accountApi.create(text));
      if (code !== 'changed_elsewhere' || !theirs) throw error;
      // The answer to an earlier save never arrived, or only the name has changed there.
      if (theirs.code === text.code || theirs.code === saved.code) {
        const title = text.title === saved.title ? theirs.title : text.title;
        if (title !== text.title) this.editor.setTitle(title);
        return this.remember(
          await accountApi.save(theirs.id, theirs.revision, { title, code: text.code })
        );
      }
      const name = nameOf({ title: text.title, start: text.code.slice(0, lines) });
      const title = texts.diagrams.copy(name.slice(0, 190));
      this.remember(await accountApi.create({ title, code: text.code }));
      this.editor.setTitle(title);
      this.putInList({ ...theirs, start: theirs.code.slice(0, lines) });
      toast.info(texts.diagrams.copied, { duration: 10_000 });
    }
  }

  /** The sign-in is over: Studio goes on in the browser. */
  ended() {
    this.set({ account: null, diagrams: null, open: '', saving: 'saved' });
    toast.warning(texts.account.ended);
  }

  private failed(error: unknown) {
    const code = error instanceof AccountError ? error.code : '';
    if (!code) console.error(error);
    if (code === 'signed_out') {
      this.ended();
      return;
    }
    const { diagrams: t } = texts;
    const isNew = this.state.saving !== 'failed';
    this.set({ saving: 'failed' });
    if (code === 'too_large') {
      if (isNew) toast.warning(t.tooLarge);
      return;
    }
    if (code === 'too_many' || code === 'account_full') {
      if (isNew) toast.warning(t.tooMany);
      return;
    }
    window.clearTimeout(this.timer);
    this.timer = window.setTimeout(
      () => void (this.state.diagrams ? this.save() : this.refresh()),
      retryAfter
    );
  }

  /** For what a person asked for: a failure is said, not only shown. */
  private async attempt<T>(run: () => Promise<T>): Promise<T | undefined> {
    try {
      return await run();
    } catch (error) {
      if (error instanceof AccountError && error.code === 'signed_out') this.failed(error);
      else toast.error(texts.account.unreachable);
      return undefined;
    }
  }

  /* ---------- the diagrams ---------- */

  /** Asks for the list, and takes over what another device wrote into the open diagram. */
  async refresh() {
    // One that is saved only now can be missing in the answer.
    const before = this.saved()?.id;
    try {
      const diagrams = await accountApi.list();
      this.set({ diagrams });
      const saved = this.saved();
      const entry = diagrams.find(({ id }) => id === saved?.id);
      if (saved && saved.id === before && this.isSaved()) {
        if (!entry) this.show(undefined, this.editor.firstCode);
        else if (entry.revision > saved.revision) {
          const newer = await accountApi.read(entry.id);
          if (this.isSaved() && this.saved()?.id === newer.id) this.show(newer);
        }
      }
      await this.save();
    } catch (error) {
      this.failed(error);
    }
  }

  private show(diagram: SavedDiagram | undefined, code = '', title = '') {
    this.remember(diagram);
    this.editor.load(diagram?.code ?? code, diagram?.title ?? title);
    this.set({ saving: 'saved' });
  }

  /** Puts another diagram in the place of the open one, once that is safe in the account. */
  private async change(diagram: SavedDiagram | undefined, code = '', title = '') {
    if (!(await this.save())) {
      if (this.state.account) toast.error(texts.diagrams.stays);
      return false;
    }
    await this.alone(() => this.show(diagram, code, title));
    void this.save();
    return true;
  }

  startNew = (code: string, title = '') => this.change(undefined, code, title);

  async open(id: string) {
    if (id === this.state.open) return true;
    const diagram = await this.attempt(() => accountApi.read(id));
    return diagram ? this.change(diagram) : false;
  }

  async rename(id: string, title: string) {
    if (id === this.state.open) {
      this.editor.setTitle(title);
      return;
    }
    const diagram = await this.attempt(() => accountApi.rename(id, title));
    if (diagram) this.putInList({ ...diagram, start: diagram.code.slice(0, lines) });
  }

  async remove(id: string) {
    const isDone = await this.attempt(() =>
      this.alone(async () => {
        await accountApi.remove(id);
        this.set({ diagrams: (this.state.diagrams ?? []).filter((item) => item.id !== id) });
        if (id === this.saved()?.id) this.show(undefined, this.editor.firstCode);
        return true;
      })
    );
    if (isDone) toast.success(texts.diagrams.removed);
    // There may be room now for what did not fit before.
    if (isDone) void this.save();
  }

  /** What is saved of the open diagram, which gets a place in the account when it has none. */
  async place() {
    if (!(await this.save())) return undefined;
    await this.alone(async () => {
      // An example that nobody changed is not saved until somebody talks about it.
      if (!this.saved()) this.remember(await accountApi.create(this.text()));
    });
    return this.saved();
  }

  /** Takes over what the AI wrote into a diagram that had the code `before` until then. */
  take(diagram: SavedDiagram, before: string) {
    const saved = this.saved();
    // Meanwhile another device or tab may have moved on.
    if (saved?.id === diagram.id && saved.code === before) this.remember(diagram);
    else if (saved?.id !== diagram.id) {
      this.putInList({ ...diagram, start: diagram.code.slice(0, lines) });
    }
  }

  /** Saves a diagram of the list as a file, without opening it. */
  async download(id: string) {
    if (id === this.state.open) {
      const { code, title } = this.editor.state;
      this.editor.saveCode(code, nameOf({ title, start: code.slice(0, lines) }));
      return;
    }
    const diagram = await this.attempt(() => accountApi.read(id));
    if (!diagram) return;
    const { code, title } = diagram;
    this.editor.saveCode(code, nameOf({ title, start: code.slice(0, lines) }));
  }

  versions = (id: string) => this.attempt(() => accountApi.versions(id));

  restore(code: string) {
    this.editor.replaceAll(code);
    toast.success(texts.diagrams.restored);
  }

  /* ---------- the account ---------- */

  async signOut() {
    const isSaved = await this.save();
    if (!(await this.attempt(accountApi.signOut))) return;
    const hadDiagram = Boolean(this.saved());
    this.set({ account: null, diagrams: null, saving: 'saved' });
    this.remember();
    // The next person at this computer does not find the diagram, as long as it is safe elsewhere.
    if (isSaved && hadDiagram) this.editor.load(this.editor.firstCode, '');
    toast.success(isSaved ? texts.account.signedOut : texts.account.signedOutKept);
  }

  async removeAccount() {
    if (!(await this.attempt(accountApi.removeAccount))) return;
    window.clearTimeout(this.timer);
    this.set({ account: null, diagrams: null, saving: 'saved' });
    this.remember();
    toast.success(texts.account.removeDone);
  }
}

export function useCloudState<T>(pick: (state: CloudState) => T): T {
  const { cloud } = useEditor();
  return useSyncExternalStore(cloud.subscribe, () => pick(cloud.state));
}

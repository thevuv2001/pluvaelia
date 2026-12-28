import { useSyncExternalStore } from 'react';
import { toast } from 'sonner';
import type { ChatMessage } from '@/lib/account';
import { accountApi, AccountError, signInAddress } from '@/lib/account';
import type { Changes } from '@/lib/changes';
import { changesOf } from '@/lib/changes';
import { drawDiagram } from '@/lib/engine';
import { isStarter } from '@/lib/guides';
import { keys, read } from '@/lib/store';
import { texts } from '@/texts';
import type { Cloud } from './cloud';
import type { EditorController } from './controller';
import { useEditor } from './controller';

interface Waiting {
  /** The diagram that the message is about; empty while it gets its place in the account. */
  diagram: string;
  words: string;
  item: string;
}

/** One state of the diagram that the chat can go back to. */
export interface Version {
  message: string;
  code: string;
}

export interface ChatState {
  /** Messages for one day, or nothing when this site has no AI. */
  limit: number;
  left: number;
  /** Nothing until they have come. */
  messages: ChatMessage[] | null;
  waiting: Waiting | null;
  /** What went wrong with the last message. */
  problem: string;
  draft: string;
  /** Whether the sign-in is offered, for a message that waits for it. */
  asking: boolean;
}

/** A message on its way through the sign-in, in the same tab. */
interface Kept {
  words: string;
  item: string;
  fresh: boolean;
}

export const longestMessage = 2000;
const longestCode = 30_000;

const byId = (a: ChatMessage, b: ChatMessage) => Number(a.id) - Number(b.id);

export const versionsOf = (messages: ChatMessage[] | null): Version[] =>
  (messages ?? []).flatMap(({ id, code }) => (code === null ? [] : [{ message: id, code }]));

/** The version that is open, or -1 when the diagram was changed by hand since. */
export const openVersion = (versions: Version[], code: string) =>
  versions.findLastIndex((version) => version.code.trim() === code.trim());

const compared = new Map<string, Changes | undefined>();

/** What the AI changed, or nothing when one of the two cannot be drawn. */
export function changesIn(before: string, after: string) {
  const key = JSON.stringify([before, after]);
  if (!compared.has(key)) {
    let changes: Changes | undefined;
    try {
      changes = changesOf(before, after, (code) => drawDiagram(code).svg);
    } catch {
      /* An older version of the engine drew it. */
    }
    compared.set(key, changes);
  }
  return compared.get(key);
}

/** The talk with the AI about the open diagram. */
export class Chat {
  state: ChatState = {
    limit: 0,
    left: 0,
    messages: [],
    waiting: null,
    problem: '',
    draft: '',
    asking: false,
  };
  private listeners = new Set<() => void>();
  private diagram = '';
  /** Whether the message to be sent leaves the open diagram aside. */
  private fresh = false;

  constructor(
    private editor: EditorController,
    private cloud: Cloud
  ) {}

  subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  private set(change: Partial<ChatState>) {
    this.state = { ...this.state, ...change };
    for (const listener of this.listeners) listener();
  }

  start() {
    const unsubscribe = this.cloud.subscribe(() => this.follow());
    void this.begin();
    return unsubscribe;
  }

  private async begin() {
    await this.cloud.ready;
    const { ai, account } = this.cloud.state;
    if (ai) {
      this.set(ai);
      // Whoever has never chosen starts with the chat, unless they are writing code already.
      if (!read(keys.pane) && document.activeElement?.id !== 'code') {
        this.editor.setPane('chat');
        const { code, title } = this.editor.state;
        if (isStarter(code) && !this.cloud.state.open) this.editor.load('', title);
      }
    }
    const text = sessionStorage.getItem(keys.message);
    sessionStorage.removeItem(keys.message);
    if (!text) return;
    const { words, item, fresh } = JSON.parse(text) as Kept;
    this.set({ draft: words });
    if (ai && account) await this.send(words, fresh, item);
  }

  /** Another diagram has another talk. */
  private follow() {
    const { open } = this.cloud.state;
    if (open === this.diagram) return;
    this.diagram = open;
    this.set({ messages: open ? null : [], problem: '' });
    if (open) void this.load(open);
  }

  async load(id = this.diagram) {
    if (!id) return;
    try {
      const messages = await accountApi.messages(id);
      if (id === this.diagram) this.add(messages);
    } catch {
      if (id === this.diagram && !this.state.messages) {
        this.set({ messages: [], problem: texts.chat.notLoaded });
      }
    }
  }

  private add(messages: ChatMessage[]) {
    const all = new Map([...(this.state.messages ?? []), ...messages].map((one) => [one.id, one]));
    this.set({ messages: [...all.values()].sort(byId) });
  }

  setDraft = (draft: string) => this.set({ draft });

  /* ---------- a message ---------- */

  /** `fresh` starts a diagram from nothing, whatever example is open. */
  async send(words = this.state.draft, fresh = false, item = this.editor.state.picked) {
    words = words.trim();
    if (!words || !this.state.limit || this.state.waiting) return;
    if (!this.cloud.state.account) {
      this.fresh = fresh;
      this.set({ draft: words, asking: true });
      return;
    }
    const code = fresh ? '' : this.editor.state.code;
    if (code.length > longestCode) {
      this.set({ draft: words, problem: texts.chat.problems.too_large });
      return;
    }
    this.set({ draft: '', problem: '', waiting: { diagram: this.diagram, words, item } });
    let id = '';
    try {
      const saved = await this.cloud.place();
      if (!saved) throw new AccountError('unreachable');
      ({ id } = saved);
      this.set({ waiting: { diagram: id, words, item } });
      const { revision } = saved;
      const answer = await accountApi.say(id, { words, item, code, revision });
      const before = this.editor.state.code;
      const isOpen = id === this.diagram;
      if (isOpen) this.add(answer.messages);
      this.set({ waiting: null, left: answer.left });
      const drawn = answer.messages.at(-1)?.code;
      if (answer.diagram) {
        this.cloud.take(answer.diagram, saved.code);
        // Untouched while the AI was drawing, so nothing of the person's is written over.
        if (isOpen && before === saved.code) this.showCode(answer.diagram.code);
      } else if (drawn && isOpen) toast.info(texts.chat.notShown, { duration: 10_000 });
    } catch (error) {
      const reason = error instanceof AccountError ? error.code : '';
      if (!reason) console.error(error);
      const problems: Record<string, string> = texts.chat.problems;
      this.set({
        waiting: null,
        problem: problems[reason] ?? texts.chat.problems.ai_failed,
        draft: this.state.draft || words,
      });
      if (reason === 'no_messages_left') this.set({ left: 0 });
      if (reason === 'signed_out') this.cloud.ended();
      // The answer may have been saved although it did not arrive here.
      if (reason === 'unreachable' && id) {
        await this.cloud.refresh();
        await this.load(id);
      }
    }
  }

  /** Goes to Google. The message waits in this tab and is sent on the way back. */
  signIn() {
    const kept: Kept = {
      words: this.state.draft,
      item: this.editor.state.picked,
      fresh: this.fresh,
    };
    sessionStorage.setItem(keys.message, JSON.stringify(kept));
    location.assign(signInAddress);
  }

  closeSignIn = () => this.set({ asking: false });

  /* ---------- versions ---------- */

  show(index: number) {
    const version = versionsOf(this.state.messages).at(index);
    if (version) this.showCode(version.code);
  }

  /** Opens a version, and marks in the drawing what the AI changed in it. */
  private showCode(code: string) {
    this.editor.show(code);
    const versions = versionsOf(this.state.messages);
    const at = openVersion(versions, code);
    const changes = at > 0 ? changesIn(versions[at - 1].code, code) : undefined;
    this.editor.markNew(changes?.added ?? [], changes?.changed ?? []);
  }
}

export function useChatState<T>(pick: (state: ChatState) => T): T {
  const { chat } = useEditor();
  return useSyncExternalStore(chat.subscribe, () => pick(chat.state));
}

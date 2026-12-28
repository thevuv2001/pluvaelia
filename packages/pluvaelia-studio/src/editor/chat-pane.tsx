import {
  ArrowUpIcon,
  CornerDownLeftIcon,
  RedoIcon,
  SquareMousePointerIcon,
  UndoIcon,
  XIcon,
} from 'lucide-react';
import { useEffect, useRef } from 'react';
import { diagramKeyword } from '@/core/editor-color.js';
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
  InputGroupTextarea,
} from '@/components/ui/input-group';
import { Spinner } from '@/components/ui/spinner';
import type { ChatMessage } from '@/lib/account';
import { isExample } from '@/lib/guides';
import { root } from '@/lib/route';
import { cn } from '@/lib/utils';
import { texts } from '@/texts';
import type { Version } from '@/lib/versions';
import { openVersion, versionsOf } from '@/lib/versions';
import { changesIn, longestMessage, useChatState } from './chat';
import { useCloudState } from './cloud';
import { useEditor, useEditorState } from './controller';

/** What a version did to the one before it, in a few words. */
function titleOf(versions: Version[], index: number) {
  const { chat: t } = texts;
  if (index === 0) return t.created;
  const { code } = versions[index];
  const changes = changesIn(versions[index - 1].code, code);
  if (changes?.other) return t.redrawn;
  const isStep = diagramKeyword(code) === 'activity';
  const parts = [
    ['added', changes?.added.length ?? 0],
    ['changed', changes?.changed.length ?? 0],
    ['removed', changes?.removed ?? 0],
  ] as const;
  return (
    parts
      .filter(([, count]) => count > 0)
      .map(([what, count]) => t.parts(count, isStep, what))
      .join(', ') || t.edited
  );
}

function VersionCard({ versions, index }: { versions: Version[]; index: number }) {
  const { chat } = useEditor();
  const { chat: t } = texts;
  const shown = useChatState((state) => state.shown);
  const open = useEditorState((state) => openVersion(versions, state.code, shown));
  const isLast = index === versions.length - 1;
  const label = t.version(index + 1);
  let button = { icon: <></>, text: t.show, to: index };
  if (open === index) button = { icon: <UndoIcon />, text: t.undo, to: index - 1 };
  else if (open >= 0 && isLast) button = { icon: <RedoIcon />, text: t.bringBack, to: index };
  return (
    <div className="flex items-center gap-3 rounded-lg border px-3 py-2.5">
      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium">{titleOf(versions, index)}</p>
        <p className="text-xs text-muted-foreground">{label}</p>
      </div>
      {button.to >= 0 && (
        <Button
          variant="outline"
          size="sm"
          aria-label={`${button.text}: ${label}`}
          onClick={() => chat.show(button.to)}
        >
          {button.icon} {button.text}
        </Button>
      )}
    </div>
  );
}

function Bubble({ words, item }: Pick<ChatMessage, 'words' | 'item'>) {
  return (
    <div className="ml-auto max-w-[85%] rounded-[14px] rounded-br-sm bg-muted px-3.5 py-2.5 text-sm">
      <span className="sr-only">{texts.chat.you}: </span>
      {item && (
        <span className="mb-1 block truncate text-xs font-medium text-blue-700 dark:text-blue-300">
          {item}
        </span>
      )}
      <p className="break-words whitespace-pre-wrap">{words}</p>
    </div>
  );
}

function Start() {
  const { chat } = useEditor();
  const { chat: t } = texts;
  const limit = useChatState((state) => state.limit);
  const isNew = useEditorState(({ code }) => !code.trim() || isExample(code));
  return (
    <div className="flex flex-col p-5 pt-10 max-lg:pt-5">
      <h2 className="text-2xl leading-tight max-sm:text-xl font-semibold text-balance">
        {isNew ? t.start : t.change}
      </h2>
      <p className="mt-2 text-sm text-muted-foreground">{isNew ? t.startText : t.changeText}</p>
      {isNew && (
        <ul className="mt-6 max-lg:mt-3">
          {t.ideas.map((idea) => (
            <li key={idea} className="border-b">
              <button
                type="button"
                disabled={!limit}
                onClick={() => void chat.send(idea, true, '')}
                className="flex w-full items-center justify-between gap-3 rounded-sm px-0.5 py-3 text-left text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50 enabled:hover:bg-muted disabled:opacity-50"
              >
                {idea}
                <CornerDownLeftIcon className="size-4 shrink-0 text-muted-foreground" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function Messages() {
  const { chat: t } = texts;
  const messages = useChatState((state) => state.messages);
  const waiting = useChatState((state) => state.waiting);
  const problem = useChatState((state) => state.problem);
  const open = useCloudState((state) => state.open);
  const list = useRef<HTMLDivElement>(null);
  const isHere = waiting && (!waiting.diagram || waiting.diagram === open);
  const isEmpty = messages?.length === 0 && !isHere;
  useEffect(() => {
    // The start screen is read from the top, a talk from its end.
    if (!isEmpty || problem) list.current?.scrollTo({ top: list.current.scrollHeight });
  }, [messages, isEmpty, isHere, problem]);
  const versions = versionsOf(messages);
  return (
    <div ref={list} className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
      {isEmpty && <Start />}
      {!messages && !isHere && <Spinner className="mx-auto mt-10" />}
      <div role="log" aria-label={t.messages} className="flex flex-col gap-4 p-4 empty:hidden">
        {messages?.map((message) => {
          if (message.role === 'person') return <Bubble key={message.id} {...message} />;
          const index = versions.findIndex((version) => version.message === message.id);
          return (
            <div key={message.id} className="flex flex-col gap-2.5">
              <p className="text-sm break-words whitespace-pre-wrap">
                <span className="sr-only">{t.ai}: </span>
                {message.words}
              </p>
              {index >= 0 && <VersionCard versions={versions} index={index} />}
              {index < 0 && message.code !== null && (
                <p className="text-xs text-muted-foreground">{t.unchanged}</p>
              )}
            </div>
          );
        })}
        {isHere && (
          <>
            <Bubble {...waiting} />
            <p className="flex items-center gap-2 text-sm text-muted-foreground">
              <Spinner /> {t.waiting}
            </p>
          </>
        )}
        {problem && (
          <p role="alert" className="text-sm text-destructive">
            {problem}
          </p>
        )}
      </div>
    </div>
  );
}

/** When the messages of a new day come: at midnight UTC, by the clock of the person. */
function renewal() {
  const time = new Date();
  time.setUTCHours(24, 0, 0, 0);
  return time.toLocaleTimeString('en', { hour: '2-digit', minute: '2-digit', hour12: false });
}

function Composer() {
  const editor = useEditor();
  const { chat } = editor;
  const { chat: t } = texts;
  const limit = useChatState((state) => state.limit);
  const left = useChatState((state) => state.left);
  const draft = useChatState((state) => state.draft);
  const busy = useChatState((state) => Boolean(state.waiting));
  const picked = useEditorState((state) => state.picked);
  const input = useRef<HTMLTextAreaElement>(null);
  return (
    <form
      className="p-2.5 pt-0"
      onSubmit={(event) => {
        event.preventDefault();
        void chat.send();
      }}
    >
      <InputGroup
        className={cn(
          'rounded-xl bg-card has-disabled:bg-card has-disabled:opacity-100 dark:has-disabled:bg-input/30',
          !limit && 'has-disabled:bg-muted has-disabled:opacity-60'
        )}
      >
        {picked && (
          <InputGroupAddon align="block-start">
            <span className="flex min-w-0 items-center gap-1.5 rounded-md bg-blue-100 py-0.5 pr-0.5 pl-2 text-sm font-medium text-blue-800 dark:bg-blue-950 dark:text-blue-200">
              <SquareMousePointerIcon className="size-3.5 shrink-0" />
              <span className="truncate">{picked}</span>
              <Button
                type="button"
                variant="ghost"
                size="icon-xs"
                className="hover:bg-blue-200 dark:hover:bg-blue-900"
                aria-label={t.unpick(picked)}
                onClick={() => {
                  editor.unpick();
                  input.current?.focus();
                }}
              >
                <XIcon />
              </Button>
            </span>
          </InputGroupAddon>
        )}
        <InputGroupTextarea
          ref={input}
          rows={1}
          maxLength={longestMessage}
          disabled={!limit}
          placeholder={t.placeholder}
          aria-label={t.placeholder}
          className="max-h-40 min-h-14 max-lg:min-h-10 text-base md:text-sm"
          value={draft}
          onChange={(event) => chat.setDraft(event.target.value)}
          onKeyDown={(event) => {
            // Enter also ends a word in many languages, while it is being composed.
            if (event.key !== 'Enter' || event.shiftKey || event.nativeEvent.isComposing) return;
            event.preventDefault();
            void chat.send();
          }}
        />
        <InputGroupAddon align="block-end">
          <span className="text-xs font-normal">
            {limit > 0 && (left > 0 ? t.left(left, limit) : t.noneLeft(renewal()))}
          </span>
          <InputGroupButton
            type="submit"
            variant="default"
            size="icon-sm"
            className="ml-auto"
            aria-label={t.send}
            disabled={!limit || !left || busy || !draft.trim()}
          >
            {busy ? <Spinner /> : <ArrowUpIcon />}
          </InputGroupButton>
        </InputGroupAddon>
      </InputGroup>
      <p className="px-2 pt-2 text-center text-xs text-balance text-muted-foreground">
        {limit ? t.note : t.off}
      </p>
    </form>
  );
}

const GoogleLogo = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path
      fill="#4285f4"
      d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.5h6.5a5.5 5.5 0 0 1-2.4 3.6v3h3.9c2.2-2.1 3.5-5.2 3.5-8.8z"
    />
    <path
      fill="#34a853"
      d="M12 24c3.2 0 6-1.1 8-2.9l-3.9-3c-1.1.7-2.5 1.2-4.1 1.2-3.100 0-5.800-2.100-6.700-5h-4v3.100A12 12 0 0 0 12 24z"
    />
    <path
      fill="#fbbc05"
      d="M5.300 14.300a7.200 7.200 0 0 1 0-4.600V6.600h-4a12 12 0 0 0 0 10.800z"
    />
    <path
      fill="#ea4335"
      d="M12 4.800c1.800 0 3.300.6 4.600 1.800L20 3.100A12 12 0 0 0 1.300 6.600l4 3.100c.9-2.900 3.600-4.900 6.700-4.900z"
    />
  </svg>
);

/** Offered at the first message, not before, so that everybody can look around. */
export function SignInDialog() {
  const { chat } = useEditor();
  const { account, chat: t, site } = texts;
  const asking = useChatState((state) => state.asking);
  const limit = useChatState((state) => state.limit);
  return (
    <Dialog open={asking} onOpenChange={(next) => !next && chat.closeSignIn()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t.signInTitle}</DialogTitle>
          <DialogDescription>{t.signInText(limit)}</DialogDescription>
        </DialogHeader>
        <DialogFooter className="flex-col sm:flex-col">
          <Button variant="outline" size="lg" className="w-full" onClick={() => chat.signIn()}>
            <GoogleLogo /> {account.google}
          </Button>
          <p className="text-center text-xs text-balance text-muted-foreground">
            {t.signInNote}{' '}
            <a href={`${root}privacy/`} target="_blank" className="underline underline-offset-4">
              {site.privacy}
            </a>
          </p>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function ChatPane() {
  return (
    <div className="flex h-full min-h-0 flex-col">
      <Messages />
      <Composer />
    </div>
  );
}

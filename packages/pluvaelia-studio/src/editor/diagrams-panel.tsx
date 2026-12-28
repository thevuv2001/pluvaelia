import {
  DownloadIcon,
  EllipsisIcon,
  FolderOpenIcon,
  HistoryIcon,
  PencilIcon,
  PlusIcon,
  SearchIcon,
  Trash2Icon,
  XIcon,
} from 'lucide-react';
import { useState } from 'react';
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
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from '@/components/ui/empty';
import { Input } from '@/components/ui/input';
import { InputGroup, InputGroupAddon, InputGroupInput } from '@/components/ui/input-group';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import { Spinner } from '@/components/ui/spinner';
import type { DiagramEntry, DiagramVersion } from '@/lib/account';
import { signInAddress } from '@/lib/account';
import { guideFor } from '@/lib/guides';
import { cn } from '@/lib/utils';
import { Hint } from '@/shell/glyph';
import { texts } from '@/texts';
import { nameOf, useCloudState } from './cloud';
import { Confirm } from './confirm';
import { useEditor } from './controller';
import { useFilePicker } from './file-picker';

/* ---------- when a diagram was changed ---------- */

const dayStart = (date: Date) => new Date(date.getFullYear(), date.getMonth(), date.getDate());

/** Whole days between a time and today, by the calendar of the person. */
const daysAgo = (time: Date) =>
  Math.round((dayStart(new Date()).getTime() - dayStart(time).getTime()) / 86_400_000);

function groupsOf(diagrams: DiagramEntry[]) {
  const { today, yesterday, earlier } = texts.diagrams;
  const groups = [today, yesterday, earlier].map((title) => ({
    title,
    items: [] as DiagramEntry[],
  }));
  for (const item of diagrams) {
    groups[Math.min(2, Math.max(0, daysAgo(new Date(item.updatedAt))))].items.push(item);
  }
  return groups.filter(({ items }) => items.length > 0);
}

const clock = (time: Date) => time.toLocaleTimeString('en', { hour: '2-digit', minute: '2-digit' });
const day = (time: Date) =>
  time.toLocaleDateString('en', { day: 'numeric', month: 'short', year: 'numeric' });
const when = (time: Date) => (daysAgo(time) > 1 ? day(time) : clock(time));

/* ---------- one diagram ---------- */

interface Asked {
  what: 'rename' | 'versions' | 'download' | 'remove';
  item: DiagramEntry;
}

function DiagramItem({
  item,
  open,
  onOpen,
  onAsk,
}: {
  item: DiagramEntry;
  open: boolean;
  onOpen: () => void;
  onAsk: (what: Asked['what']) => void;
}) {
  const { diagrams: t } = texts;
  const name = nameOf(item);
  return (
    <li
      className={cn(
        'group flex items-center rounded-lg pr-1 hover:bg-muted focus-within:bg-muted',
        open && 'bg-muted'
      )}
    >
      <button
        type="button"
        aria-current={open || undefined}
        onClick={onOpen}
        className="min-w-0 flex-1 rounded-lg px-2.5 py-2 text-left outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        <span className="block truncate text-sm font-medium">{name}</span>
        <span className="block truncate text-xs text-muted-foreground">
          {guideFor(item.start).title}, {when(new Date(item.updatedAt))}
        </span>
      </button>
      <DropdownMenu>
        <DropdownMenuTrigger
          render={<Button variant="ghost" size="icon-sm" aria-label={t.actions(name)} />}
        >
          <EllipsisIcon />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-48">
          <DropdownMenuItem onClick={() => onAsk('rename')}>
            <PencilIcon /> {t.rename}
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => onAsk('download')}>
            <DownloadIcon /> {t.download}
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => onAsk('versions')}>
            <HistoryIcon /> {t.versions}
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem variant="destructive" onClick={() => onAsk('remove')}>
            <Trash2Icon /> {t.remove}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </li>
  );
}

function RenameDialog({ item, onClose }: { item: DiagramEntry; onClose: () => void }) {
  const { cloud } = useEditor();
  const { diagrams: t, account } = texts;
  const [name, setName] = useState(() => nameOf(item));
  return (
    <Dialog open onOpenChange={(next) => !next && onClose()}>
      <DialogContent showCloseButton={false}>
        <form
          className="contents"
          onSubmit={(event) => {
            event.preventDefault();
            onClose();
            void cloud.rename(item.id, name.trim());
          }}
        >
          <DialogHeader>
            <DialogTitle>{t.rename}</DialogTitle>
          </DialogHeader>
          <Input
            aria-label={t.name}
            maxLength={200}
            value={name}
            onChange={(event) => setName(event.target.value)}
            onFocus={(event) => event.target.select()}
          />
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              {account.cancel}
            </Button>
            <Button type="submit">{t.save}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function VersionsDialog({
  item,
  versions,
  onClose,
}: {
  item: DiagramEntry;
  versions: DiagramVersion[];
  onClose: () => void;
}) {
  const { cloud } = useEditor();
  const { diagrams: t } = texts;
  const restore = async ({ code }: DiagramVersion) => {
    onClose();
    if (await cloud.open(item.id)) cloud.restore(code);
  };
  return (
    <Dialog open onOpenChange={(next) => !next && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t.versions}</DialogTitle>
          <DialogDescription>
            {versions.length > 0 ? t.versionsText : t.noVersions}
          </DialogDescription>
        </DialogHeader>
        <ul className="max-h-72 overflow-y-auto">
          {versions.map((version) => {
            const time = new Date(version.writtenAt);
            const label = `${day(time)}, ${clock(time)}`;
            return (
              <li key={version.revision} className="flex items-center gap-3 border-t py-2">
                <span className="min-w-0 flex-1 text-sm">
                  {label}
                  <span className="block text-xs text-muted-foreground">
                    {texts.panes.size(
                      version.code.split('\n').length,
                      version.code.trim().split(/\s+/).filter(Boolean).length
                    )}
                  </span>
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  aria-label={`${t.restore}: ${label}`}
                  onClick={() => void restore(version)}
                >
                  {t.restore}
                </Button>
              </li>
            );
          })}
        </ul>
      </DialogContent>
    </Dialog>
  );
}

/* ---------- the list ---------- */

function DiagramList({ onDone }: { onDone: () => void }) {
  const editor = useEditor();
  const { cloud } = editor;
  const { diagrams: t } = texts;
  const diagrams = useCloudState((state) => state.diagrams);
  const open = useCloudState((state) => state.open);
  const [word, setWord] = useState('');
  const [asked, setAsked] = useState<Asked>();
  const [versions, setVersions] = useState<DiagramVersion[]>();
  const close = () => {
    setAsked(undefined);
    setVersions(undefined);
  };
  const ask = async (what: Asked['what'], item: DiagramEntry) => {
    if (what === 'download') {
      await cloud.download(item.id);
      return;
    }
    if (what === 'versions') {
      const found = await cloud.versions(item.id);
      if (!found) return;
      setVersions(found);
    }
    setAsked({ what, item });
  };
  const { field, pick } = useFilePicker(onDone);
  const wanted = word.trim().toLocaleLowerCase();
  const found = (diagrams ?? []).filter((item) =>
    nameOf(item).toLocaleLowerCase().includes(wanted)
  );
  return (
    <>
      <div className="flex flex-col gap-2 p-2">
        <div className="flex gap-2">
          <Button
            variant="outline"
            className="flex-1 justify-start"
            onClick={() => {
              onDone();
              void editor.newFile();
            }}
          >
            <PlusIcon /> {t.new}
          </Button>
          <Hint text={t.openFile}>
            <Button variant="outline" size="icon" aria-label={t.openFile} onClick={pick}>
              <FolderOpenIcon />
            </Button>
          </Hint>
          {field}
        </div>
        {(diagrams?.length ?? 0) > 5 && (
          <InputGroup className="h-8">
            <InputGroupAddon>
              <SearchIcon />
            </InputGroupAddon>
            <InputGroupInput
              type="search"
              placeholder={t.search}
              aria-label={t.search}
              value={word}
              onChange={(event) => setWord(event.target.value)}
            />
          </InputGroup>
        )}
      </div>
      {!diagrams && <Spinner className="mx-auto mt-6" />}
      {diagrams?.length === 0 && (
        <Empty className="p-4">
          <EmptyHeader>
            <EmptyTitle>{t.none}</EmptyTitle>
            <EmptyDescription>{t.noneText}</EmptyDescription>
          </EmptyHeader>
        </Empty>
      )}
      {wanted && !found.length && (
        <p className="px-4 py-2 text-sm text-muted-foreground">{t.notFound}</p>
      )}
      <ScrollArea className="min-h-0 flex-1">
        <div className="flex flex-col gap-3 px-2 pb-2">
          {groupsOf(found).map(({ title, items }) => (
            <section key={title}>
              <h3 className="px-2.5 py-1 text-xs text-muted-foreground">{title}</h3>
              <ul>
                {items.map((item) => (
                  <DiagramItem
                    key={item.id}
                    item={item}
                    open={item.id === open}
                    onOpen={() => {
                      onDone();
                      void cloud.open(item.id);
                    }}
                    onAsk={(what) => void ask(what, item)}
                  />
                ))}
              </ul>
            </section>
          ))}
        </div>
      </ScrollArea>
      {asked?.what === 'rename' && <RenameDialog item={asked.item} onClose={close} />}
      {asked?.what === 'versions' && versions && (
        <VersionsDialog item={asked.item} versions={versions} onClose={close} />
      )}
      <Confirm
        open={asked?.what === 'remove'}
        title={t.removeTitle(asked ? nameOf(asked.item) : '')}
        text={t.removeText}
        action={t.remove}
        onAnswer={(yes) => {
          close();
          if (yes) void cloud.remove(asked!.item.id);
        }}
      />
    </>
  );
}

function SignIn() {
  const { account, diagrams: t } = texts;
  return (
    <Empty className="p-4">
      <EmptyHeader>
        <EmptyTitle>{t.signInTitle}</EmptyTitle>
        <EmptyDescription>{t.signInText}</EmptyDescription>
      </EmptyHeader>
      <EmptyContent>
        <Button nativeButton={false} render={<a href={signInAddress} />}>
          {account.google}
        </Button>
      </EmptyContent>
    </Empty>
  );
}

/** Every diagram in the account, on the left. On a small screen it opens over the page. */
export function DiagramsPanel({ sheet }: { sheet: boolean }) {
  const { cloud } = useEditor();
  const { diagrams: t } = texts;
  const panel = useCloudState((state) => state.panel);
  const account = useCloudState((state) => state.account);
  const body = account ? <DiagramList onDone={() => sheet && cloud.setPanel(false)} /> : <SignIn />;
  if (sheet) {
    return (
      <Sheet open={panel} onOpenChange={(next) => cloud.setPanel(next)}>
        <SheetContent side="left" className="gap-0">
          <SheetHeader>
            <SheetTitle>{t.title}</SheetTitle>
            <SheetDescription className="sr-only">{t.signInText}</SheetDescription>
          </SheetHeader>
          <div className="flex min-h-0 flex-1 flex-col border-t">{body}</div>
        </SheetContent>
      </Sheet>
    );
  }
  if (!panel) return null;
  return (
    <Frame spacing="xs" className="min-h-0 w-64 shrink-0">
      <FrameHeader className="h-8 flex-row items-center justify-between">
        <FrameTitle>{t.title}</FrameTitle>
        <Button
          variant="ghost"
          size="icon-xs"
          aria-label={t.hide}
          onClick={() => cloud.setPanel(false)}
        >
          <XIcon />
        </Button>
      </FrameHeader>
      <FramePanel className="flex min-h-0 flex-1 flex-col p-0">{body}</FramePanel>
    </Frame>
  );
}

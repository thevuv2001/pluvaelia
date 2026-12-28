import { useState } from 'react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { LookSwitch } from '@/shell/look-switch';
import { texts } from '@/texts';
import { useCloudState } from './cloud';
import { Confirm } from './confirm';
import { useEditor, useEditorState } from './controller';

function Row({
  title,
  text,
  children,
}: {
  title: string;
  text: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex items-center justify-between gap-4 border-t py-3">
      <div className="min-w-0">
        <p className="text-sm font-medium">{title}</p>
        <p className="text-xs break-words text-muted-foreground">{text}</p>
      </div>
      {children}
    </div>
  );
}

/** What a person rarely changes, and the end of the account, away from the menu of every day. */
export function SettingsDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const editor = useEditor();
  const { account: t, settings: s } = texts;
  const account = useCloudState((state) => state.account);
  const count = useCloudState((state) => state.diagrams?.length ?? 0);
  const grid = useEditorState((state) => state.grid);
  const [asking, setAsking] = useState(false);
  return (
    <>
      <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{s.title}</DialogTitle>
            <DialogDescription>{s.text}</DialogDescription>
          </DialogHeader>
          <div>
            <Row title={s.look} text={s.lookText}>
              <LookSwitch />
            </Row>
            <Row title={s.grid} text={s.gridText}>
              <ToggleGroup
                variant="outline"
                size="sm"
                spacing={0}
                aria-label={s.grid}
                value={[grid ? 'on' : 'off']}
                onValueChange={(value) => value.length && editor.setGrid(value.at(-1) === 'on')}
              >
                <ToggleGroupItem value="on">{s.on}</ToggleGroupItem>
                <ToggleGroupItem value="off">{s.off}</ToggleGroupItem>
              </ToggleGroup>
            </Row>
            {account && (
              <>
                <Row title={s.account} text={account.email}>
                  <span className="shrink-0 text-xs text-muted-foreground">{s.count(count)}</span>
                </Row>
                <Row title={s.remove} text={s.removeText}>
                  <Button
                    variant="outline"
                    size="sm"
                    className="text-destructive"
                    onClick={() => setAsking(true)}
                  >
                    {t.remove}
                  </Button>
                </Row>
              </>
            )}
          </div>
        </DialogContent>
      </Dialog>
      <Confirm
        open={asking}
        title={t.removeTitle}
        text={t.removeText(account?.email ?? '')}
        action={texts.diagrams.remove}
        onAnswer={(yes) => {
          setAsking(false);
          if (!yes) return;
          onClose();
          void editor.cloud.removeAccount();
        }}
      />
    </>
  );
}

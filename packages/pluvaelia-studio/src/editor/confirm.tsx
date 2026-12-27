import { useRef } from 'react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { texts } from '@/texts';

/** Asks before something is deleted. Enter keeps it: the safe answer has the focus. */
export function Confirm({
  open,
  title,
  text,
  action,
  onAnswer,
}: {
  open: boolean;
  title: string;
  text: string;
  action: string;
  onAnswer: (yes: boolean) => void;
}) {
  const keep = useRef<HTMLButtonElement>(null);
  return (
    <Dialog open={open} onOpenChange={(next) => !next && onAnswer(false)}>
      <DialogContent showCloseButton={false} initialFocus={keep}>
        <DialogHeader>
          <DialogTitle className="break-words">{title}</DialogTitle>
          <DialogDescription className="break-words">{text}</DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button ref={keep} variant="outline" onClick={() => onAnswer(false)}>
            {texts.account.cancel}
          </Button>
          <Button variant="destructive" onClick={() => onAnswer(true)}>
            {action}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

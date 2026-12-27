import { LogOutIcon, PanelLeftIcon, Trash2Icon } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { signInAddress } from '@/lib/account';
import { Hint } from '@/shell/glyph';
import { texts } from '@/texts';
import { useCloudState } from './cloud';
import { Confirm } from './confirm';
import { useEditor } from './controller';

/** Shows or hides the list of diagrams, and who is signed in. Nothing on a site without accounts. */
export function AccountTools() {
  const { cloud } = useEditor();
  const { account: t, diagrams } = texts;
  const available = useCloudState((state) => state.available);
  const account = useCloudState((state) => state.account);
  const panel = useCloudState((state) => state.panel);
  const [asking, setAsking] = useState(false);
  if (!available) return null;
  const label = panel ? diagrams.hide : diagrams.show;
  return (
    <>
      <Hint text={label}>
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label={label}
          aria-expanded={panel}
          onClick={() => cloud.setPanel(!panel)}
        >
          <PanelLeftIcon />
        </Button>
      </Hint>
      {account ? (
        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <Button size="icon-sm" className="rounded-full" aria-label={t.menu} title={t.menu} />
            }
          >
            {[...account.name][0]?.toUpperCase()}
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-60">
            <DropdownMenuGroup>
              <DropdownMenuLabel>
                <span className="block truncate text-sm text-foreground">{account.name}</span>
                <span className="block truncate font-normal">{account.email}</span>
              </DropdownMenuLabel>
            </DropdownMenuGroup>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={() => void cloud.signOut()}>
              <LogOutIcon /> {t.signOut}
            </DropdownMenuItem>
            <DropdownMenuItem variant="destructive" onClick={() => setAsking(true)}>
              <Trash2Icon /> {t.remove}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      ) : (
        <Button
          variant="outline"
          size="sm"
          className="max-sm:hidden"
          nativeButton={false}
          render={<a href={signInAddress} />}
        >
          {t.signIn}
        </Button>
      )}
      <Confirm
        open={asking}
        title={t.removeTitle}
        text={t.removeText(account?.email ?? '')}
        action={diagrams.remove}
        onAnswer={(yes) => {
          setAsking(false);
          if (yes) void cloud.removeAccount();
        }}
      />
    </>
  );
}

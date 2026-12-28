import { LogOutIcon, PanelLeftIcon, SettingsIcon } from 'lucide-react';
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
import { useEditor } from './controller';
import { SettingsDialog } from './settings-dialog';

/** Shows or hides the list of diagrams, and who is signed in. Nothing on a site without accounts. */
export function AccountTools() {
  const { cloud } = useEditor();
  const { account: t, diagrams } = texts;
  const available = useCloudState((state) => state.available);
  const account = useCloudState((state) => state.account);
  const panel = useCloudState((state) => state.panel);
  const [settings, setSettings] = useState(false);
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
            <DropdownMenuItem onClick={() => setSettings(true)}>
              <SettingsIcon /> {t.settings}
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => void cloud.signOut()}>
              <LogOutIcon /> {t.signOut}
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
      <SettingsDialog open={settings} onClose={() => setSettings(false)} />
    </>
  );
}

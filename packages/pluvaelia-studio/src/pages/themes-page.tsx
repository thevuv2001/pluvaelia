import { CheckIcon } from 'lucide-react';
import { Badge } from '@/components/reui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { texts } from '@/texts';
import type { DiagramTheme } from '@/lib/engine';
import { diagramThemes, themeOf, withTheme } from '@/lib/engine';
import { starterCode } from '@/lib/guides';
import { editorPage } from '@/lib/route';
import { keys, read, write } from '@/lib/store';
import { ThemeSwatches } from '@/shell/theme-swatches';
import { cn } from '@/lib/utils';
import { Page, SampleDrawing } from './page';

function use(theme: DiagramTheme) {
  write(keys.code, withTheme(read(keys.code) ?? starterCode(), theme.id));
  location.assign(editorPage);
}

export function ThemesPage() {
  const { shell, themes: t } = texts;
  const chosen = themeOf(read(keys.code) ?? '').id;
  return (
    <Page group={shell.guides} title={shell.themes} lead={t.lead}>
      <div className="flex flex-col gap-6">
        {diagramThemes.map((theme) => {
          const current = theme.id === chosen;
          return (
            <Card key={theme.id} className={cn(current && 'ring-2 ring-primary')}>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  {theme.id}
                  {current && (
                    <Badge variant="success-light">
                      <CheckIcon /> {t.current}
                    </Badge>
                  )}
                </CardTitle>
                <CardDescription>{theme.blurb}</CardDescription>
                <CardAction>
                  <Button
                    size="sm"
                    variant={current ? 'secondary' : 'default'}
                    aria-current={current || undefined}
                    onClick={() => use(theme)}
                  >
                    {t.use}
                  </Button>
                </CardAction>
              </CardHeader>
              <CardContent className="flex flex-col gap-4">
                <ThemeSwatches theme={theme} className="h-6 w-40" />
                <div className="grid gap-4 lg:grid-cols-3">
                  {t.samples.map((sample) => (
                    <SampleDrawing
                      key={sample.title}
                      title={sample.title}
                      code={`!theme ${theme.id}\n${sample.code}`}
                    />
                  ))}
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </Page>
  );
}

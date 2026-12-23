import { BotIcon, CopyIcon, DownloadIcon, FolderCodeIcon, MessagesSquareIcon } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { toast } from 'sonner';
import { IconTile } from '@/components/reui/icon-tile';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { texts } from '@/texts';
import { root } from '@/lib/route';
import { GuideText } from './guide-text';
import { Page } from './page';

async function copyPrompt() {
  try {
    const response = await fetch(`${root}skill/download/pluvaelia-prompt.md`);
    if (!response.ok) throw new Error(String(response.status));
    await navigator.clipboard.writeText(await response.text());
    toast.success(texts.skill.promptCopied);
  } catch {
    /* The clipboard is closed to pages served over plain HTTP. */
    toast.error(texts.skill.promptFailed);
  }
}

function Download({ file, children }: { file: string; children: ReactNode }) {
  return (
    <Button nativeButton={false} render={<a href={`${root}skill/download/${file}`} download />}>
      <DownloadIcon /> {children}
    </Button>
  );
}

function Way({
  icon: Icon,
  title,
  note,
  steps,
  footer,
  children,
}: {
  icon: LucideIcon;
  title: string;
  note: string;
  steps: string[];
  footer: ReactNode;
  children?: ReactNode;
}) {
  return (
    <Card>
      <CardHeader>
        <IconTile variant="frame" className="mb-2">
          <Icon />
        </IconTile>
        <CardTitle>{title}</CardTitle>
        <CardDescription>{note}</CardDescription>
      </CardHeader>
      <CardContent className="flex-1 text-sm leading-relaxed">
        <ol className="flex list-decimal flex-col gap-2 pl-5 marker:text-muted-foreground">
          {steps.map((step) => (
            <li key={step}>
              <GuideText text={step} />
            </li>
          ))}
        </ol>
        {children}
      </CardContent>
      <CardFooter className="flex-wrap gap-2">{footer}</CardFooter>
    </Card>
  );
}

export function SkillPage() {
  const { shell, skill } = texts;
  return (
    <Page group={shell.guides} title={shell.skill} lead={skill.lead}>
      <div className="grid gap-4 lg:grid-cols-2 xl:grid-cols-3">
        <Way
          icon={BotIcon}
          title="Claude"
          note={skill.claudeNote}
          steps={skill.claudeSteps}
          footer={<Download file="pluvaelia-diagrams.zip">{skill.claudeFile}</Download>}
        />
        <Way
          icon={MessagesSquareIcon}
          title={skill.others}
          note={skill.othersNote}
          steps={skill.othersSteps}
          footer={
            <>
              <Download file="pluvaelia-prompt.md">{skill.promptFile}</Download>
              <Button variant="outline" onClick={() => void copyPrompt()}>
                <CopyIcon /> {skill.copyPrompt}
              </Button>
            </>
          }
        />
        <Way
          icon={FolderCodeIcon}
          title="Claude Code, Codex, Cursor, GitHub Copilot"
          note={skill.projectNote}
          steps={skill.projectSteps}
          footer={<Download file="pluvaelia-ai-kit.zip">{skill.projectFile}</Download>}
        >
          <GuideText text={skill.projectInside} className="mt-4 text-muted-foreground" />
        </Way>
      </div>
    </Page>
  );
}

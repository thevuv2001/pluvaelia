import { CopyIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { useEffect, useRef, useState } from 'react';
import { Alert, AlertDescription, AlertTitle } from '@/components/reui/alert';
import {
  CodeBlock,
  CodeBlockContent,
  CodeBlockCopyButton,
  CodeBlockHeader,
  CodeBlockTitle,
} from '@/components/reui/code-block/code-block';
import { Frame, FrameHeader, FramePanel, FrameTitle } from '@/components/reui/frame';
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '@/components/ui/breadcrumb';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { SidebarTrigger } from '@/components/ui/sidebar';
import { Skeleton } from '@/components/ui/skeleton';
import { texts } from '@/texts';
import { drawDiagram, placeDrawing } from '@/lib/engine';
import { copyDrawing } from '@/lib/export';
import { codeBlockLines } from '@/lib/highlight';
import { docsLink } from '@/lib/route';
import { cn } from '@/lib/utils';

/** The frame of every page of the documentation: the way to it, the title, and a column of content. */
export function Page({
  group,
  title,
  lead,
  children,
}: {
  group?: string;
  title: string;
  lead: string;
  children: ReactNode;
}) {
  const { shell } = texts;
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);
  return (
    <>
      {/* On a phone the list of pages is behind the button here, so it stays in reach. */}
      <div className="z-20 flex h-11 shrink-0 items-center gap-2 bg-background px-4 max-md:sticky max-md:top-14 max-md:border-b lg:px-6">
        <SidebarTrigger aria-label={shell.menu} />
        <Separator orientation="vertical" className="mr-1 h-4! self-center!" />
        <Breadcrumb className="min-w-0">
          <BreadcrumbList className="flex-nowrap">
            {group && (
              <>
                <BreadcrumbItem className="max-sm:hidden">
                  <BreadcrumbLink {...docsLink('home')}>{shell.docs}</BreadcrumbLink>
                </BreadcrumbItem>
                <BreadcrumbSeparator className="max-sm:hidden" />
              </>
            )}
            {group && (
              <>
                <BreadcrumbItem className="whitespace-nowrap max-md:hidden">{group}</BreadcrumbItem>
                <BreadcrumbSeparator className="max-md:hidden" />
              </>
            )}
            <BreadcrumbItem className="min-w-0">
              <BreadcrumbPage className="truncate">{title}</BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>
      </div>
      <article className="mx-auto w-full max-w-7xl px-4 py-6 lg:px-8">
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">{title}</h1>
        <p className="mt-3 max-w-3xl leading-relaxed text-muted-foreground">{lead}</p>
        <div className="mt-8 flex flex-col gap-10">{children}</div>
      </article>
    </>
  );
}

/** Pluvaelia code in a ReUI code block. */
export function DiagramCode({
  code,
  title = 'Code',
  children,
  className,
}: {
  code: string;
  title?: string;
  children?: ReactNode;
  className?: string;
}) {
  const { copyCode, copied } = texts.page;
  return (
    <CodeBlock code={code} lines={codeBlockLines(code)} label={title} className={className}>
      <CodeBlockHeader>
        <CodeBlockTitle>{title}</CodeBlockTitle>
        <div className="ml-auto flex items-center gap-1">
          {children}
          <CodeBlockCopyButton labels={{ copy: copyCode, copied }} />
        </div>
      </CodeBlockHeader>
      {/* Fills the block, so that the scrollbar is at the bottom, as in the editor. */}
      <div className="min-h-0 min-w-0 flex-1 overflow-auto">
        <CodeBlockContent />
      </div>
    </CodeBlock>
  );
}

/** Code that is no diagram, such as JavaScript or a command, in the same block without colors. */
export function PlainCode({
  code,
  title,
  className,
}: {
  code: string;
  title: string;
  className?: string;
}) {
  const { copyCode, copied } = texts.page;
  const lines = code
    .split('\n')
    .map((text, index) => ({ number: index + 1, text, tokens: [{ content: text }] }));
  return (
    <CodeBlock code={code} lines={lines} label={title} className={className}>
      <CodeBlockHeader>
        <CodeBlockTitle>{title}</CodeBlockTitle>
        <CodeBlockCopyButton className="ml-auto" labels={{ copy: copyCode, copied }} />
      </CodeBlockHeader>
      <div className="min-h-0 min-w-0 flex-1 overflow-auto">
        <CodeBlockContent />
      </div>
    </CodeBlock>
  );
}

/** A sample diagram in a ReUI frame, drawn once it comes near the screen. */
export function SampleDrawing({
  code,
  title,
  className,
}: {
  code: string;
  title: string;
  className?: string;
}) {
  const { page, name } = texts;
  const { copyImage, failed } = page;
  const host = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<'waiting' | 'done' | 'error'>('waiting');
  const [error, setError] = useState('');
  useEffect(() => {
    const node = host.current!;
    const draw = () => {
      try {
        placeDrawing(node, drawDiagram(code));
        setState('done');
      } catch (problem) {
        setError(problem instanceof Error ? problem.message : String(problem));
        setState('error');
      }
    };
    const near = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        near.disconnect();
        draw();
      },
      { rootMargin: '600px' }
    );
    near.observe(node);
    return () => near.disconnect();
  }, [code]);

  return (
    <Frame spacing="sm" className={cn('min-w-0', className)}>
      <FrameHeader className="flex-row items-center justify-between">
        <FrameTitle>{title}</FrameTitle>
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label={copyImage}
          title={copyImage}
          disabled={state !== 'done'}
          onClick={() => void copyDrawing(host.current?.querySelector('svg'), name.file)}
        >
          <CopyIcon />
        </Button>
      </FrameHeader>
      <FramePanel className="dotted overflow-auto">
        <div ref={host} className="drawing drawing--page text-center empty:h-0" />
        {state === 'waiting' && <Skeleton className="h-48 w-full" />}
        {state === 'error' && (
          <Alert variant="destructive">
            <AlertTitle>{failed}</AlertTitle>
            <AlertDescription className="font-mono text-xs whitespace-pre-wrap">
              {error}
            </AlertDescription>
          </Alert>
        )}
      </FramePanel>
    </Frame>
  );
}

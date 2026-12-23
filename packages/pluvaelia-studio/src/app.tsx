import type { ReactNode } from 'react';
import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { SidebarInset, SidebarProvider } from '@/components/ui/sidebar';
import { Toaster } from '@/components/ui/sonner';
import { TooltipProvider } from '@/components/ui/tooltip';
import { texts } from '@/texts';
import { pickLook, useLook } from '@/lib/look';
import { docsPages, docsPath } from '@/lib/docs-pages';
import { root, useRoute } from '@/lib/route';
import { keys, read, write } from '@/lib/store';
import { EditorPage } from '@/editor/editor-page';
import { ApiPage } from '@/pages/api-page';
import { DocsHome } from '@/pages/docs-home';
import { GuidePage } from '@/pages/guide-page';
import { SkillPage } from '@/pages/skill-page';
import { ThemesPage } from '@/pages/themes-page';
import { AppSidebar } from '@/shell/app-sidebar';
import { SiteFooter, SiteHeader } from '@/shell/site-frame';

function Shell({ children }: { children: ReactNode }) {
  const { shell } = texts;
  return (
    <TooltipProvider delay={350}>
      {children}
      <Toaster position="bottom-center" containerAriaLabel={shell.messages} />
    </TooltipProvider>
  );
}

/** The editor fills the window and has no menu of the site. */
export const EditorApp = () => (
  <Shell>
    <main>
      <EditorPage />
    </main>
  </Shell>
);

/** The documentation: the list of pages on the left, one page beside it. */
export function DocsApp() {
  const route = useRoute();
  const look = useLook();
  const { shell } = texts;
  const [open, setOpen] = useState(read(keys.nav) !== 'closed');
  const path = docsPath(route.name === 'guide' ? route.id : route.name);
  useEffect(() => {
    const title = docsPages().find((page) => page.path === path)?.title ?? shell.docs;
    document.title = `${title} · Pluvaelia`;
  }, [path, shell.docs]);
  return (
    <Shell>
      <SidebarProvider
        className="flex-col"
        open={open}
        onOpenChange={(next) => {
          write(keys.nav, next ? 'open' : 'closed');
          setOpen(next);
        }}
      >
        <Button
          variant="outline"
          className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:m-2"
          nativeButton={false}
          render={<a href="#stage" />}
        >
          {shell.skip}
        </Button>
        <SiteHeader
          here="docs"
          inDocs
          up={root}
          onLook={(button) => pickLook(look === 'dark' ? 'light' : 'dark', button)}
        />
        <div className="flex flex-1">
          <AppSidebar route={route} />
          <SidebarInset id="stage" tabIndex={-1} className="min-w-0 outline-none">
            {route.name === 'home' && <DocsHome />}
            {route.name === 'guide' && <GuidePage key={route.id} id={route.id} />}
            {route.name === 'themes' && <ThemesPage />}
            {route.name === 'skill' && <SkillPage />}
            {route.name === 'api' && <ApiPage />}
            <div className="mt-auto pt-12">
              <SiteFooter here="docs" inDocs up={root} />
            </div>
          </SidebarInset>
        </div>
      </SidebarProvider>
    </Shell>
  );
}

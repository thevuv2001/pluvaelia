import { ChevronRightIcon, HouseIcon } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  useSidebar,
} from '@/components/ui/sidebar';
import { texts } from '@/texts';
import type { Route } from '@/lib/route';
import { docsLink } from '@/lib/route';
import { docsSections } from './docs-sections';

export function AppSidebar({ route }: { route: Route }) {
  const { setOpenMobile } = useSidebar();
  const t = texts;
  const sections = docsSections(t);
  const here = route.name === 'guide' ? `#guide/${route.id}` : `#${route.name}`;
  const holding =
    sections.find(({ entries }) => entries.some((entry) => entry.href === here))?.id ?? '';
  const [open, setOpen] = useState(holding);
  useEffect(() => {
    if (holding) setOpen(holding);
  }, [holding]);
  const close = () => setOpenMobile(false);

  return (
    <Sidebar className="top-14 h-[calc(100svh-3.5rem)]!">
      <SidebarContent>
        <SidebarGroup>
          <SidebarMenu>
            <SidebarMenuItem>
              <SidebarMenuButton
                isActive={route.name === 'home'}
                render={<a {...docsLink('home')} onClick={close} />}
              >
                <HouseIcon />
                <span>{t.shell.overview}</span>
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarGroup>
        <SidebarGroup>
          <SidebarGroupLabel>{t.shell.pages}</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {sections.map((section) => (
                <Collapsible
                  key={section.id}
                  open={open === section.id}
                  onOpenChange={(next) => setOpen(next ? section.id : '')}
                  render={<SidebarMenuItem />}
                >
                  <CollapsibleTrigger render={<SidebarMenuButton className="group/trigger" />}>
                    <section.icon />
                    <span>{section.title}</span>
                    <ChevronRightIcon className="ml-auto transition-transform duration-200 group-aria-expanded/trigger:rotate-90" />
                  </CollapsibleTrigger>
                  <CollapsibleContent>
                    {/* No line beside the entries. */}
                    <SidebarMenuSub className="mr-0 border-l-0 pr-0">
                      {section.entries.map((entry) => (
                        <SidebarMenuSubItem key={entry.href}>
                          <SidebarMenuSubButton
                            isActive={entry.href === here}
                            aria-current={entry.href === here ? 'page' : undefined}
                            render={<a {...docsLink(entry.href)} onClick={close} />}
                          >
                            <span>{entry.title}</span>
                          </SidebarMenuSubButton>
                        </SidebarMenuSubItem>
                      ))}
                    </SidebarMenuSub>
                  </CollapsibleContent>
                </Collapsible>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
    </Sidebar>
  );
}

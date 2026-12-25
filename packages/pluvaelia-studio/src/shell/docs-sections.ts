import {
  ActivityIcon,
  BookOpenIcon,
  BoxesIcon,
  ChartColumnIcon,
  ClockIcon,
  DatabaseIcon,
  LightbulbIcon,
  ScaleIcon,
  WorkflowIcon,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import type { Texts } from '@/texts';
import { guideById, menuGroups } from '@/lib/guides';

const icons: Record<keyof Texts['groups'], LucideIcon> = {
  structure: BoxesIcon,
  behavior: ActivityIcon,
  flow: WorkflowIcon,
  data: DatabaseIcon,
  planning: ClockIcon,
  analysis: ScaleIcon,
  charts: ChartColumnIcon,
  more: LightbulbIcon,
};

interface Section {
  id: string;
  title: string;
  icon: LucideIcon;
  entries: { href: string; title: string }[];
}

/** Every page of the documentation, by group. */
export const docsSections = ({ shell, groups }: Texts): Section[] => [
  {
    id: 'guides',
    title: shell.guides,
    icon: BookOpenIcon,
    entries: [
      { href: '#guide/start', title: guideById('start')!.title },
      { href: '#guide/install', title: guideById('install')!.title },
      { href: '#guide/format', title: guideById('format')!.title },
      { href: '#guide/blocks', title: guideById('blocks')!.title },
      { href: '#guide/frame', title: guideById('frame')!.title },
      { href: '#themes', title: shell.themes },
    ],
  },
  ...menuGroups().map(({ id, guides }) => ({
    id,
    title: groups[id],
    icon: icons[id],
    entries: guides.map((guide) => ({ href: `#guide/${guide.id}`, title: guide.title })),
  })),
];

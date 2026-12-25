import { analysisGuides } from './analysis';
import { chartGuides } from './charts';
import { dataGuides } from './data';
import { flowGuides } from './flow';
import { formattingGuides } from './formatting';
import { moreGuides } from './more';
import { planningGuides } from './planning';
import { startGuides } from './start';
import { systemGuides } from './systems';
import { umlBehaviorGuides } from './uml-behavior';
import { umlStructureGuides } from './uml-structure';
import type { Guide } from './types';

export type { Guide, GuideSection, GuideTable } from './types';

/** The guide pages of every diagram type. */
export const guides: Guide[] = [
  ...startGuides,
  ...formattingGuides,
  ...umlStructureGuides,
  ...umlBehaviorGuides,
  ...flowGuides,
  ...dataGuides,
  ...planningGuides,
  ...chartGuides,
  ...moreGuides,
  ...systemGuides,
  ...analysisGuides,
];

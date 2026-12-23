import type { Guide } from './types';

const seriesColors =
  'Without a color, a series takes one from the theme. The `plain` theme has only black, white and gray, so write a color here or choose another theme when you want one.';

export const chartGuides: Guide[] = [
  {
    id: 'chart-bar',
    title: 'Bar',
    blurb: 'A bar chart compares values across categories.',
    uses: [
      'compare sales by month, region or product',
      'put two or three series side by side',
      'show results where the exact size matters',
    ],
    sections: [
      {
        title: 'Categories and series',
        text: '`x:` lists the categories, separated by commas. Each line after it is a series: a name in quotes, a colon and one number for each category.',
        code: `chart bar
title Café revenue (thousand USD)
x: Jan, Feb, Mar, Apr
"Coffee": 42, 55, 48, 63`,
        note: 'Write plain numbers, without `%`, currency or thousands separators. Put the unit in the title.',
      },
      {
        title: 'Several series and colors',
        text: `Add a line for each series. End it with a color, such as \`#6f4e37\` or \`#orange\`. ${seriesColors}`,
        code: `chart bar
title Café revenue (thousand USD)
x: Jan, Feb, Mar, Apr
"Coffee": 42, 55, 48, 63 #6f4e37
"Tea": 18, 22, 30, 26 #2f6f4e`,
      },
    ],
    related: ['chart-horizontal-bar', 'chart-stacked-bar', 'chart-color'],
  },
  {
    id: 'chart-horizontal-bar',
    title: 'Horizontal bar',
    blurb: 'A horizontal bar chart compares categories whose names are too long for a column.',
    uses: [
      'rank items from the largest to the smallest',
      'show the answers of a survey',
      'compare many categories in a narrow space',
    ],
    sections: [
      {
        title: 'Turn the bars',
        text: 'The lines are the same as in a [bar chart](#guide/chart-bar). `x:` still lists the categories, which now appear on the left.',
        code: `chart horizontal bar
title Orders by store
x: City center, Riverside, Airport, University
"Orders": 120, 86, 64, 41`,
      },
      {
        title: 'Two series',
        text: 'Add a line for each series. The bars of one category stay together.',
        code: `chart horizontal bar
title Orders by store
x: City center, Riverside, Airport, University
"This year": 120, 86, 64, 41
"Last year": 98, 90, 52, 30`,
      },
    ],
    related: ['chart-bar', 'chart-stacked-bar'],
  },
  {
    id: 'chart-stacked-bar',
    title: 'Stacked bar',
    blurb: 'A stacked bar chart shows a total for each category and the parts it is made of.',
    uses: [
      'show a total and its breakdown together',
      'follow how the mix changes over time',
      'compare channels, teams or cost types',
    ],
    sections: [
      {
        title: 'Stack the series',
        text: 'Series are stacked in the order they are written, starting from the bottom. The height of a bar is the sum of its series.',
        code: `chart stacked bar
title Orders per day
x: Mon, Tue, Wed, Thu, Fri
"In store": 20, 24, 18, 30, 28
"Takeaway": 12, 15, 20, 14, 16`,
        note: 'Put the most important series first. Only the bottom one starts from a common baseline, so it is the easiest to compare.',
      },
    ],
    related: ['chart-bar', 'chart-area'],
  },
  {
    id: 'chart-line',
    title: 'Line',
    blurb: 'A line chart shows how values change over time.',
    uses: [
      'show a trend over days, months or years',
      'compare the course of several series',
      'spot peaks and drops',
    ],
    sections: [
      {
        title: 'Points and lines',
        text: '`x:` lists the points in time. Each series has one number for each of them, and the points are joined by a line.',
        code: `chart line
title Visitors per day
x: Mon, Tue, Wed, Thu, Fri
"Visitors": 30, 42, 38, 55, 49
"Takeaway orders": 12, 18, 16, 24, 21`,
      },
    ],
    related: ['chart-area', 'chart-mixed', 'chart-axis'],
  },
  {
    id: 'chart-area',
    title: 'Area',
    blurb: 'An area chart is a line chart with the space below each line filled in.',
    uses: ['stress the volume behind a trend', 'compare a part with its whole over time'],
    sections: [
      {
        title: 'Fill below the line',
        text: 'The lines are the same as in a [line chart](#guide/chart-line). The areas overlap and are not added together.',
        code: `chart area
title Visitors per day
x: Mon, Tue, Wed, Thu, Fri
"Visitors": 30, 42, 38, 55, 49
"Takeaway orders": 12, 18, 16, 24, 21`,
        note: 'Use one or two series. With more, the areas hide each other and a line chart is easier to read.',
      },
    ],
    related: ['chart-line', 'chart-stacked-bar'],
  },
  {
    id: 'chart-mixed',
    title: 'Mixed',
    blurb: 'A mixed chart combines bars and lines over the same categories.',
    uses: [
      'show a quantity together with a rate',
      'compare results with a target',
      'relate two measures with different units',
    ],
    sections: [
      {
        title: 'Bars and lines together',
        text: 'Start a series with `bar` or `line`. Bars use the axis on the left and lines the axis on the right, so the two can have different units.',
        code: `chart mixed
title Revenue and visitors
x: Jan, Feb, Mar, Apr
bar "Revenue": 42, 55, 48, 63
line "Visitors": 300, 420, 380, 550`,
      },
      {
        title: 'A line on the same axis',
        text: 'Write `line left` when the line has the same unit as the bars, such as a plan next to the actual values.',
        code: `chart mixed
title Revenue by quarter
x: Q1, Q2, Q3, Q4
bar "Actual": 30, 48, 62, 80 #93c5fd
line left "Plan": 35, 45, 60, 75 #dc2626`,
      },
    ],
    related: ['chart-bar', 'chart-line', 'chart-axis'],
  },
  {
    id: 'chart-pie',
    title: 'Pie',
    blurb: 'A pie chart shows how a whole is divided into parts.',
    uses: ['show the share of two to five parts', 'make the point that one part dominates'],
    sections: [
      {
        title: 'Slices',
        text: 'There is no `x:` line. Each line is a slice: a label in quotes, a colon and a number. The numbers do not have to add up to 100.',
        code: `chart pie
title Tasks this week
"Done": 40
"In progress": 35
"Not started": 25`,
      },
      {
        title: 'Show percentages',
        text: '`show percent` writes the share of each slice instead of its number. `show percent, values` also puts the numbers beside the names.',
        code: `chart pie
title Tasks this week
"Done": 40
"In progress": 35
"Not started": 25
show percent, values`,
      },
      {
        title: 'Colors',
        text: 'Put a color at the end of a line to paint that slice and its mark in the legend. Slices without a color take one from the theme.',
        code: `chart pie
title Tasks this week
"Done": 40 #bbf7d0
"In progress": 35 #93c5fd
"Not started": 25 #fecaca`,
      },
    ],
    related: ['chart-doughnut', 'chart-stacked-bar'],
  },
  {
    id: 'chart-doughnut',
    title: 'Doughnut',
    blurb: 'A doughnut chart is a pie chart with an open center.',
    uses: ['show shares in a dashboard', 'divide a whole into a few parts'],
    sections: [
      {
        title: 'One number for each part',
        text: 'There is no `x:` line. Each part is a name in quotes, a colon and one number, with an optional color at the end.',
        code: `chart doughnut
title Tasks this week
"Done": 40
"In progress": 35
"Not started": 25`,
      },
    ],
    related: ['chart-pie', 'chart-polar'],
  },
  {
    id: 'chart-polar',
    title: 'Polar area',
    blurb:
      'A polar area chart gives every category the same angle and shows its value as the distance from the center.',
    uses: [
      'compare a few categories of equal standing',
      'show data that repeats in a cycle, such as months or directions',
    ],
    sections: [
      {
        title: 'Equal angles, different radius',
        text: 'The lines are the same as in a [doughnut chart](#guide/chart-doughnut). The larger the number, the further the slice reaches.',
        code: `chart polar area
title Barista skills
"Espresso": 80
"Latte art": 65
"Filter coffee": 40
"Tea": 55`,
      },
    ],
    related: ['chart-doughnut', 'chart-radar'],
  },
  {
    id: 'chart-radar',
    title: 'Radar chart',
    blurb: 'A radar chart compares a few items on several criteria at once.',
    uses: ['compare products, suppliers or candidates', 'show strengths and gaps in one shape'],
    sections: [
      {
        title: 'Criteria and shapes',
        text: '`x:` lists the criteria, which become the axes. Each series gives one score for each criterion and is drawn as a closed shape.',
        code: `chart radar
title Product rating
x: Taste, Price, Presentation, Speed, Service
"Coffee": 8, 6, 7, 9, 8
"Milk tea": 7, 8, 6, 5, 7`,
        note: 'Use the same scale for every criterion.',
      },
      {
        title: 'Scale and grid',
        text: '`y: 0 to 5 step 1` fixes the scale, so several charts can be compared. `grid round` draws the rings as circles.',
        code: `chart radar
title Team skills
x: Design, Coding, Presenting, Planning
y: 0 to 5 step 1
"Anna": 4, 2, 5, 3
"Ben": 3, 5, 2, 4
grid round`,
      },
    ],
    related: ['chart-polar', 'chart-axis'],
  },
  {
    id: 'chart-scatter',
    title: 'Scatter',
    blurb: 'A scatter chart places points by two values to show how they relate.',
    uses: ['look for a correlation between two measures', 'find clusters and outliers'],
    sections: [
      {
        title: 'Points',
        text: 'There is no `x:` line. A series is a list of `(x, y)` pairs separated by commas: the first number is the position on the horizontal axis and the second on the vertical axis.',
        code: `chart scatter
title Price and rating
"Coffee": (25, 8), (40, 9), (18, 6), (55, 7)
"Tea": (15, 7), (22, 8), (30, 6)`,
      },
    ],
    related: ['chart-bubble', 'quadrant'],
  },
  {
    id: 'chart-bubble',
    title: 'Bubble',
    blurb: 'A bubble chart is a scatter chart in which the size of each point shows a third value.',
    uses: [
      'compare items by three measures at once',
      'show the size of markets, stores or projects',
    ],
    sections: [
      {
        title: 'Position and size',
        text: 'Write each bubble as `(x, y, r)`. The first two numbers are the position and the third is the radius.',
        code: `chart bubble
title Stores by visitors, rating and size
"City center": (10, 90, 4), (25, 78, 14)
"Riverside": (38, 62, 9), (60, 30, 4)
"Airport": (46, 48, 18)`,
      },
    ],
    related: ['chart-scatter', 'quadrant'],
  },
  {
    id: 'chart-color',
    title: 'Chart colors',
    blurb: 'How to set the color of each series in a chart, or of all of them with a theme.',
    uses: [
      'tell several series apart',
      'match the colors of a brand',
      'draw attention to one series',
    ],
    sections: [
      {
        title: 'Color one series',
        text: 'Write a color at the end of the series, after the numbers. It can be a hex code with three or six digits, or `#` and a CSS color name. This works in every `chart` type.\n\nIn the editor, place the cursor on the series and choose a color in the toolbar.',
        code: `chart stacked bar
title Orders per day
x: Mon, Tue, Wed, Thu, Fri
"In store": 20, 24, 18, 30, 28 #d97706
"Takeaway": 12, 15, 20, 14, 16 #steelblue`,
      },
      {
        title: 'Color all series with a theme',
        text: 'A `!theme` line at the top gives every series a color of its own. A color on a single series still wins.',
        code: `!theme cerulean
chart bar
title Café revenue (thousand USD)
x: Jan, Feb, Mar
"Coffee": 42, 55, 48
"Tea": 18, 22, 30
"Cakes": 25, 21, 28 #d97706`,
      },
      {
        title: 'Highlight one series',
        text: 'Give the series that matters a strong color and the others a gray. Readers see at once what the chart is about.',
        code: `chart line
title Visitors per day
x: Mon, Tue, Wed, Thu, Fri
"City center": 30, 42, 38, 55, 61 #1d4ed8
"Riverside": 28, 30, 27, 33, 31 #cbd5e1
"Airport": 22, 25, 24, 26, 27 #94a3b8`,
      },
    ],
    related: ['chart-bar', 'format', 'chart-axis'],
  },
  {
    id: 'chart-axis',
    title: 'Chart axes and values',
    blurb: 'How to name the axes of a chart, fix their range and write the numbers on the chart.',
    uses: [
      'fix the range of the vertical axis',
      'name the unit of the numbers',
      'compare actual values with a plan',
    ],
    sections: [
      {
        title: 'Names and range',
        text: 'Put a name in quotes after `x` or `y`. The range of `y` is written `0 to 100`, and `step` sets the distance between the lines. Without a range, the chart chooses round numbers.',
        code: `chart bar
title Revenue by quarter
x "Quarter": Q1, Q2, Q3, Q4
y "Million USD": 0 to 100 step 25
"Actual": 30, 48, 62, 80`,
        note: 'A number outside the range is reported as an error, so a chart never shows a bar that is cut off.',
      },
      {
        title: 'Two axes',
        text: 'In a [mixed chart](#guide/chart-mixed), `y` is the axis on the left and `y right` the one on the right. Write `line left` for a line that uses the same axis as the bars.',
        code: `chart mixed
title Revenue by quarter
x "Quarter": Q1, Q2, Q3, Q4
y "Million USD": 0 to 100
y right "Visitors": 0 to 1000
bar "Actual": 30, 48, 62, 80 #93c5fd
line "Visitors": 420, 510, 640, 880 #dc2626`,
      },
      {
        title: 'Numbers on the chart',
        text: '`show values` writes each number at its bar or point. It works in every chart.',
        code: `chart horizontal bar
title Revenue by quarter
x "Quarter": Q1, Q2, Q3, Q4
"Actual": 30, 48, 62, 80
show values`,
      },
    ],
    related: ['chart-bar', 'chart-line', 'chart-mixed'],
  },
  {
    id: 'quadrant',
    title: 'Quadrant',
    blurb: 'A quadrant chart places items on two axes and divides them into four areas.',
    uses: [
      'prioritize work by value and effort',
      'assess risks by likelihood and impact',
      'position products in a market',
    ],
    sections: [
      {
        title: 'Axes, quadrants and points',
        text: '`x` and `y` name both ends of an axis. A quadrant is named by its corner, such as `top-left as …`. A point is `Name : (x, y)` with numbers from 0 to 1.',
        code: `quadrantChart
title Value and effort
x Little effort --> Much effort
y Low value --> High value
top-left as Do first
top-right as Plan
bottom-left as Do when free
bottom-right as Avoid
Fix sign-in : (0.2, 0.85)
New home page : (0.75, 0.7)
Rename settings : (0.25, 0.25)`,
      },
      {
        title: 'Colors',
        text: 'A color at the end of a line paints that point or that quadrant.',
        code: `quadrantChart
x Low risk --> High risk
y Low profit --> High profit
top-left as Start now #bbf7d0
bottom-right as Leave #fecaca
Tea shop : (0.25, 0.8) #15803d
Export : (0.8, 0.3) #b91c1c`,
      },
    ],
    related: ['chart-scatter', 'chart-bubble'],
  },
  {
    id: 'sankey',
    title: 'Sankey',
    blurb: 'A Sankey diagram shows how a quantity flows from sources to targets.',
    uses: [
      'follow money from income to spending',
      'show where users leave a process',
      'explain energy or material flows',
    ],
    sections: [
      {
        title: 'Flows',
        wide: true,
        text: 'A flow is `From --> To : amount`. The width of each band follows its amount. `unit` stands behind every number.',
        code: `sankey
unit k
Revenue --> Costs : 60
Revenue --> Profit : 40
Costs --> Wages : 35
Costs --> Rent : 25`,
      },
      {
        title: 'Several stages and colors',
        wide: true,
        text: 'Use a name again to continue the flow. A color behind a flow paints the band, and `Name #color` on its own line paints the bar.',
        code: `sankey
title Visitors of the shop
Visitors --> Product page : 70
Visitors --> Leave : 30
Product page --> Cart : 30
Product page --> Leave : 40
Cart --> Order : 22 #bbf7d0
Cart --> Leave : 8
Order #22c55e`,
      },
    ],
    related: ['chart-stacked-bar', 'activity'],
  },
];

import type { Guide } from './types';

export const planningGuides: Guide[] = [
  {
    id: 'gantt',
    title: 'Gantt',
    blurb: 'A Gantt chart shows the tasks of a project on a calendar, with their order and length.',
    uses: [
      'plan a release or a project phase',
      'show which tasks wait for others',
      'report progress against the plan',
    ],
    sections: [
      {
        title: 'Tasks and dates',
        wide: true,
        text: 'A task is written like a step of an activity: `who: task [length]`. Leave `who` out when nobody is named yet. A task follows the one above it, so only the plan needs a date, in the line `start`. Lengths are `5d`, `2w` or `3h`. `section` groups tasks.',
        code: `gantt
title Website launch
start 2026-03-02
section Prepare
Ann: Write the content [5d]
Ben: Design the pages [4d]
section Build
Ben: Develop the pages [6d]
: Connect the shop [3d]`,
      },
      {
        title: 'Status, progress and milestones',
        wide: true,
        text: 'More details stand between the brackets, in any order: `done`, `active` or `critical`, and a percentage. A color comes behind them. `milestone:` marks a moment. `arrows` draws a line from each task to the ones that wait for it.',
        code: `gantt
title Website launch
start 2026-03-02
arrows
section Prepare
Ann: Design the pages [4d, done]
section Build
Ben: Develop the pages [6d, active, 40%] #dbeafe
Ann, Ben: Test payments [3d, critical]
milestone: Go live`,
      },
      {
        title: 'Work at the same time',
        wide: true,
        text: '`fork`, `and` and `join` are those of an activity: every row starts together, and the task behind `join` waits for all of them. For any other order give a task a name with `@name` at the end, and write `after @name` in the task that waits. `from` sets a day by hand.',
        code: `gantt
title Website launch
start 2026-03-02
arrows
Ann: Design the pages [4d] @design
fork
Ben: Develop the pages [6d]
Ben: Connect the shop [2d]
and
Ann: Write the content [5d]
join
: Test everything [3d]
Dan: Train the staff [2d, after @design]
milestone: Go live [from 2026-03-20]`,
        table: {
          head: ['Detail', 'Meaning'],
          rows: [
            ['`5d`, `2w`, `3h`', 'Length'],
            ['`after @a @b`', 'Waits for these tasks'],
            ['`before @c`', 'Ends when this task starts, counted back by its length'],
            ['`with @a`', 'Starts together with this task'],
            ['`+2d`, `-1d`', 'Starts later or earlier than it would'],
            ['`from 2026-03-09`', 'Starts on this day'],
            ['`to 2026-03-13`', 'Ends on this day. With a length, the start is counted back'],
            ['`pause 2026-03-10`', 'Rests on these days'],
            ['`row @a`', 'Stands in the row of this task'],
            ['`done`, `active`, `critical`, `cancelled`', 'Status'],
            ['`40%`', 'Progress'],
          ],
        },
      },
      {
        title: 'Days off',
        wide: true,
        text: '`exclude` names the days on which nobody works, and tasks go on behind them. It takes `weekends`, days of the week, dates, and stretches with `to`. Words behind a colon name a holiday. `include` opens a day again. `Ann off:` holds for one person: a task rests when everybody on it is off, and its bar is pale there. `pause` rests a single task.',
        code: `gantt
title Spring release
start 2026-04-20
day names
exclude weekends
exclude 2026-04-30 to 2026-05-01 : Holiday
include 2026-05-09
Ann off: 2026-04-22 to 2026-04-23
Ann: Write the content [5d]
Ben: Design the pages [4d, pause 2026-05-05]
Ann, Ben: Build the site [6d]
milestone: Go live`,
        table: {
          head: ['Line', 'Meaning'],
          rows: [
            ['`exclude weekends`', 'No work on Saturdays and Sundays'],
            ['`exclude friday, saturday`', 'No work on these days of every week'],
            ['`exclude 2026-04-30, 2026-05-04`', 'No work on these dates'],
            ['`exclude 2026-04-30 to 2026-05-03 : Holiday`', 'A stretch of days, with its name'],
            ['`include 2026-05-09`', 'Work on a day that is excluded'],
            ['`Ann, Ben off: 2026-04-22`', 'Days off of these people'],
            ['`Ann 50%: Task [2d]`', 'Ann has half of the time, so the task takes 4 days'],
          ],
        },
      },
      {
        title: 'Calendar and lines',
        wide: true,
        text: '`calendar` sets the scale, and `show` cuts the chart to some days. `today` draws a line at the current day, or at the date behind it. `line` draws one at a date or at the end of a task.',
        code: `gantt
title Website launch
start 2026-03-02
show 2026-03-04 to 2026-03-24
week numbers
arrows
today 2026-03-11
line @design : Approved #2563eb
: Design the pages [6d] @design
: Develop the pages [6d, +1d] @build
: Second language [3d, cancelled]
: Test everything [4d] @test
: Write the manual [3d, before @live]
milestone: Go live [from 2026-03-23] @live
@build -.-> @live #dc2626`,
        table: {
          head: ['Line', 'Meaning'],
          rows: [
            ['`calendar week`', 'Scale: `day`, `week`, `month`, `quarter` or `year`'],
            ['`zoom 1.5`', 'Makes the calendar wider or narrower'],
            ['`show 2026-03-04 to 2026-03-24`', 'Shows only these days'],
            ['`day names`', 'Mo, Tu, We above the days'],
            ['`week numbers`, `week numbers from 1`', 'Weeks of the year, or of the project'],
            ['`week begins sunday`', 'First day of a week'],
            ['`today`, `today #2563eb`', 'Line at the current day'],
            ['`line 2026-03-12 : words`, `line @a : words`', 'Line at a date or behind a task'],
            ['`@a --> @b`, `@a -.-> @b #dc2626`', 'Arrow of its own, and `b` waits for `a`'],
          ],
        },
      },
      {
        title: 'A detailed plan',
        wide: true,
        text: '`columns` puts a table beside the bars, `mark` colors a stretch of days, and `note:` stands below the task above it. Each line works without the others.',
        code: `gantt
title Opening a tea shop
start 2026-03-02
exclude weekends
calendar day
columns task as Work, start, end, who, done
arrows
mark 2026-03-12 to 2026-03-13 : Fair #fde68a
section Prepare
Ann: Rent the premises [4d, done, 100%] @place
Ben: Design the shop [5d, active, 60%]
note: Waits for the owner
section Build #dbeafe
Dan: Renovate [6d, critical, 10%] @build
Ann: Hire staff [8d, after @place] #bbf7d0 @hire
milestone: Opening [after @build @hire]`,
        table: {
          head: ['Line', 'Meaning'],
          rows: [
            ['`dates DD/MM`', 'How dates are shown'],
            ['`columns task, start, end, days, who, done`', 'Table beside the bars'],
            ['`mark … to … : words`', 'Highlighted days'],
          ],
        },
      },
    ],
    related: ['timeline', 'kanban'],
  },
  {
    id: 'timeline',
    title: 'Timeline',
    blurb: 'A timeline lists events in the order they happened or will happen.',
    uses: [
      'present a product roadmap',
      'tell the history of a project',
      'prepare a summary of an incident',
    ],
    sections: [
      {
        title: 'Periods and events',
        wide: true,
        text: 'A line is `period : event`. More events follow after more colons, or on lines that start with a colon.',
        code: `timeline
title History of the product
2023 : First sketch
2024 : Prototype : First ten users
2025 : Launch
  : Mobile app`,
      },
      {
        title: 'Sections and direction',
        text: '`section` groups periods, with a color at the end if you like. `TB` in the first line lets the time run from top to bottom.',
        code: `timeline TB
title Roadmap
section Explore
Q3 2024 : Interviews
Q4 2024 : First prototype
section Grow #dbeafe
Q1 2025 : Launch
Q3 2025 : Mobile app : API for partners`,
      },
    ],
    related: ['gantt', 'journey'],
  },
  {
    id: 'git',
    title: 'Git graph',
    blurb: 'A Git graph shows commits, branches and merges.',
    uses: ['explain a branching strategy', 'document how a release is prepared', 'teach Git'],
    sections: [
      {
        title: 'Commits, branches and merges',
        text: 'The graph starts on `main`. `commit` adds a commit to the current branch. `branch` creates a branch and moves to it, `checkout` moves to an existing one, and `merge` brings a branch into the current one.',
        code: `gitGraph
commit
commit
branch feature
commit
commit
checkout main
merge feature
commit`,
      },
      {
        title: 'Messages, tags and colors',
        text: 'The message stands behind `commit`, a tag in `[ ]` and a color at the end. A color behind `branch` paints the whole branch. `TB` in the first line draws downwards.',
        code: `gitGraph
commit First version
branch develop #7c3aed
commit Add search
commit Fix paging
checkout main
merge develop [v1.0]
commit Hotfix [v1.0.1] #orange`,
      },
      {
        title: 'Cherry-pick and revert',
        text: 'Give a commit a name with `@name`. `cherry-pick @name` copies it into the current branch, and `revert @name` takes it back.',
        code: `gitGraph
commit Release 1.0
branch develop
commit New layout @layout
commit Security fix @fix
checkout main
cherry-pick @fix
commit Release 1.0.1
checkout develop
revert @layout`,
      },
    ],
    related: ['timeline', 'activity'],
  },
  {
    id: 'kanban',
    title: 'Kanban',
    blurb: 'A Kanban board shows tasks as cards in columns, one column for each stage of the work.',
    uses: [
      'share the state of a sprint in a report',
      'design a workflow before setting up a tool',
      'limit the work in progress',
    ],
    sections: [
      {
        title: 'Columns and cards',
        wide: true,
        text: 'A line at the margin is a column, and the indented lines below it are its cards.',
        code: `kanban
To do
  Write the docs
  Add tests
In progress
  Build the search page
Done
  Connect the API`,
      },
      {
        title: 'Limits, people and priority',
        wide: true,
        text: '`[2]` behind a column is the most cards it should hold; the head turns red when there are more. A card with more to say is written like a step: `who: card [details]`. A detail of `very high`, `high`, `medium`, `low` or `very low` is the priority.',
        code: `kanban
title Sprint 12
To do
  Ann: Write the docs [WEB-14, low]
In progress [2] #fde68a
  Ben: Search page [WEB-12, high]
  Ann: Fix sign-in [WEB-15, very high]
Done
  Connect the API [WEB-9]`,
      },
    ],
    related: ['gantt', 'timeline'],
  },
];

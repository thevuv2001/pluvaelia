# Gantt (`gantt`)

A Gantt chart shows the tasks of a project on a calendar, with their order and length.

## Tasks and dates

A task is written like a step of an activity: `who: task [length]`. Leave `who` out when nobody is named yet. A task follows the one above it, so only the plan needs a date, in the line `start`. Lengths are `5d`, `2w` or `3h`. `section` groups tasks.

```pluvaelia
gantt
title Website launch
start 2026-03-02
section Prepare
Ann: Write the content [5d]
Ben: Design the pages [4d]
section Build
Ben: Develop the pages [6d]
: Connect the shop [3d]
```

## Status, progress and milestones

More details stand between the brackets, in any order: `done`, `active` or `critical`, and a percentage. A color comes behind them. `milestone:` marks a moment. `arrows` draws a line from each task to the ones that wait for it.

```pluvaelia
gantt
title Website launch
start 2026-03-02
arrows
section Prepare
Ann: Design the pages [4d, done]
section Build
Ben: Develop the pages [6d, active, 40%] #dbeafe
Ann, Ben: Test payments [3d, critical]
milestone: Go live
```

## Work at the same time

`fork`, `and` and `join` are those of an activity: every row starts together, and the task behind `join` waits for all of them. For any other order give a task a name with `@name` at the end, and write `after @name` in the task that waits. `from` sets a day by hand.

| Detail                                    | Meaning                                                    |
| ----------------------------------------- | ---------------------------------------------------------- |
| `5d`, `2w`, `3h`                          | Length                                                     |
| `after @a @b`                             | Waits for these tasks                                      |
| `before @c`                               | Ends when this task starts, counted back by its length     |
| `with @a`                                 | Starts together with this task                             |
| `+2d`, `-1d`                              | Starts later or earlier than it would                      |
| `from 2026-03-09`                         | Starts on this day                                         |
| `to 2026-03-13`                           | Ends on this day. With a length, the start is counted back |
| `pause 2026-03-10`                        | Rests on these days                                        |
| `row @a`                                  | Stands in the row of this task                             |
| `done`, `active`, `critical`, `cancelled` | Status                                                     |
| `40%`                                     | Progress                                                   |

```pluvaelia
gantt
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
milestone: Go live [from 2026-03-20]
```

## Days off

`exclude` names the days on which nobody works, and tasks go on behind them. It takes `weekends`, days of the week, dates, and stretches with `to`. Words behind a colon name a holiday. `include` opens a day again. `Ann off:` holds for one person: a task rests when everybody on it is off, and its bar is pale there. `pause` rests a single task.

| Line                                         | Meaning                                            |
| -------------------------------------------- | -------------------------------------------------- |
| `exclude weekends`                           | No work on Saturdays and Sundays                   |
| `exclude friday, saturday`                   | No work on these days of every week                |
| `exclude 2026-04-30, 2026-05-04`             | No work on these dates                             |
| `exclude 2026-04-30 to 2026-05-03 : Holiday` | A stretch of days, with its name                   |
| `include 2026-05-09`                         | Work on a day that is excluded                     |
| `Ann, Ben off: 2026-04-22`                   | Days off of these people                           |
| `Ann 50%: Task [2d]`                         | Ann has half of the time, so the task takes 4 days |

```pluvaelia
gantt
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
milestone: Go live
```

## Calendar and lines

`calendar` sets the scale, and `show` cuts the chart to some days. `today` draws a line at the current day, or at the date behind it. `line` draws one at a date or at the end of a task.

| Line                                         | Meaning                                            |
| -------------------------------------------- | -------------------------------------------------- |
| `calendar week`                              | Scale: `day`, `week`, `month`, `quarter` or `year` |
| `zoom 1.5`                                   | Makes the calendar wider or narrower               |
| `show 2026-03-04 to 2026-03-24`              | Shows only these days                              |
| `day names`                                  | Mo, Tu, We above the days                          |
| `week numbers`, `week numbers from 1`        | Weeks of the year, or of the project               |
| `week begins sunday`                         | First day of a week                                |
| `today`, `today #2563eb`                     | Line at the current day                            |
| `line 2026-03-12 : words`, `line @a : words` | Line at a date or behind a task                    |
| `@a --> @b`, `@a -.-> @b #dc2626`            | Arrow of its own, and `b` waits for `a`            |

```pluvaelia
gantt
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
@build -.-> @live #dc2626
```

## A detailed plan

`columns` puts a table beside the bars, `mark` colors a stretch of days, and `note:` stands below the task above it. Each line works without the others.

| Line                                        | Meaning               |
| ------------------------------------------- | --------------------- |
| `dates DD/MM`                               | How dates are shown   |
| `columns task, start, end, days, who, done` | Table beside the bars |
| `mark … to … : words`                       | Highlighted days      |

```pluvaelia
gantt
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
milestone: Opening [after @build @hire]
```

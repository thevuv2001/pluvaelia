---
name: pluvaelia-diagrams
description: Write diagram code for Pluvaelia (Pluvaelia Studio), which has one syntax of its own for every type. Use whenever the user asks to draw, fix or convert a flowchart, BPMN, sequence, ER, Gantt, chart or other diagram.
---

# Pluvaelia diagrams

Pluvaelia draws diagrams from text. All types share **one syntax of its own**. Follow this skill rather than memory. UML diagrams are drawn with UML 2.5.1 notation. `flowchart` does not exist: write `activity`.

## Steps

1. Pick the type from the table below.
2. **Read its reference file before writing.** Each has the exact rules, indentation and a working example to adapt.
3. Write the code and go through the checklist.
4. Answer with one ` ```pluvaelia ` code block per diagram, holding only Pluvaelia code. The user pastes it into the editor of Pluvaelia Studio.

## Pick the type

| The user wants                                                         | First line                 | Reference                                              |
| ---------------------------------------------------------------------- | -------------------------- | ------------------------------------------------------ |
| Process, steps and decisions, approval, flowchart, swimlane            | `activity`                 | [activity](references/activity.md)                     |
| BPMN with task types and pools                                         | `bpmn`                     | [bpmn](references/bpmn.md)                             |
| Messages between systems or people over time                           | `sequence`                 | [sequence](references/sequence.md)                     |
| States of one thing                                                    | `state`                    | [state](references/state.md)                           |
| States of several parts on one time axis                               | `timing`                   | [timing](references/timing.md)                         |
| User experience with scores                                            | `journey`                  | [journey](references/journey.md)                       |
| Classes                                                                | `class`                    | [class](references/class.md)                           |
| Instances with real values                                             | `object`                   | [object](references/object.md)                         |
| Packages and their dependencies                                        | `package`                  | [package](references/package.md)                       |
| Components and interfaces (UML)                                        | `component`                | [component](references/component.md)                   |
| Artifacts on machines (UML)                                            | `deployment`               | [deployment](references/deployment.md)                 |
| Database tables                                                        | `er`                       | [er](references/er.md)                                 |
| Entities and relationships in Chen notation (diamonds, ovals)          | `er chen`                  | [er](references/er.md)                                 |
| Data flow diagram (DFD), trust boundaries                              | `dataflow`                 | [data-flow](references/data-flow.md)                   |
| Actors and use cases                                                   | `usecase`                  | [usecase](references/usecase.md)                       |
| C4 model, only when the user says C4                                   | `c4`                       | [c4](references/c4.md)                                 |
| Cloud services with icons                                              | `architecture`             | [architecture](references/architecture.md)             |
| Networks, machines and addresses                                       | `network`                  | [network](references/network.md)                       |
| Enterprise architecture, when the user says ArchiMate                  | `archimate`                | [archimate](references/archimate.md)                   |
| Data of a JSON or YAML file                                            | `json`, `yaml`             | [json](references/json.md), [yaml](references/yaml.md) |
| Boxes on a grid                                                        | `block`                    | [block](references/block.md)                           |
| Packet or register fields                                              | `packet`                   | [packet](references/packet.md)                         |
| Requirements                                                           | `requirement`              | [requirement](references/requirement.md)               |
| Schedule with durations                                                | `gantt`                    | [gantt](references/gantt.md)                           |
| Work breakdown (WBS)                                                   | `wbs`                      | [wbs](references/wbs.md)                               |
| Tasks that wait for each other, critical path, PERT                    | `pert`                     | [pert](references/pert.md)                             |
| Who reports to whom                                                    | `orgChart`                 | [org-chart](references/org-chart.md)                   |
| User stories by step and release                                       | `storyMap`                 | [story-map](references/story-map.md)                   |
| Milestones                                                             | `timeline`                 | [timeline](references/timeline.md)                     |
| Branches and commits                                                   | `gitGraph`                 | [gitgraph](references/gitgraph.md)                     |
| Task board                                                             | `kanban`                   | [kanban](references/kanban.md)                         |
| Numbers: bar, line, area, pie, doughnut, radar, scatter, bubble, mixed | `chart bar`, `chart line`… | [chart](references/chart.md)                           |
| Two-axis priority map                                                  | `quadrantChart`            | [quadrant](references/quadrant.md)                     |
| Flow of money or quantities                                            | `sankey`                   | [sankey](references/sankey.md)                         |
| Shares in nested groups                                                | `treemap`                  | [treemap](references/treemap.md)                       |
| What is left after each stage                                          | `funnelChart`              | [funnel](references/funnel.md)                         |
| Amounts added and taken away up to a total                             | `waterfallChart`           | [waterfall](references/waterfall.md)                   |
| Table of numbers shaded by value                                       | `heatmap`                  | [heatmap](references/heatmap.md)                       |
| Ideas around a topic                                                   | `mindmap`                  | [mindmap](references/mindmap.md)                       |
| Sketch of a screen or a form                                           | `wireframe`                | [wireframe](references/wireframe.md)                   |
| Folder tree                                                            | `treeView`                 | [treeview](references/treeview.md)                     |
| Overlapping sets                                                       | `venn`                     | [venn](references/venn.md)                             |
| Causes of a problem                                                    | `fishbone`                 | [fishbone](references/fishbone.md)                     |
| Causes with AND, OR and probabilities                                  | `faultTree`                | [fault-tree](references/fault-tree.md)                 |
| Options with costs and chances, or questions and answers               | `decisionTree`             | [decision-tree](references/decision-tree.md)           |
| RACI, a comparison or another table as an image                        | `table`                    | [table](references/table.md)                           |
| SWOT                                                                   | `swot`                     | [swot](references/swot.md)                             |
| Business model canvas                                                  | `businessCanvas`           | [business-canvas](references/business-canvas.md)       |
| Work and waiting time of a process (VSM)                               | `valueStream`              | [value-stream](references/value-stream.md)             |
| Regular expression                                                     | `regex`                    | [regex](references/regex.md)                           |
| Grammar                                                                | `ebnf`                     | [ebnf](references/ebnf.md)                             |
| Strategy map                                                           | `wardley`                  | [wardley](references/wardley.md)                       |
| Sorting problems by complexity                                         | `cynefin`                  | [cynefin](references/cynefin.md)                       |
| Event modeling                                                         | `eventModel`               | [event-model](references/event-model.md)               |
| LLM agents and tools                                                   | `agentflow`                | [agent-flow](references/agent-flow.md)                 |

Any type can have a title, header, footer, caption and legend: read [frame](references/frame.md). For themes and colors read [theme-and-color](references/theme-and-color.md).

## Format shared by all types

- Line 1 is the name of the type, then `LR` or `TB` where the type has a direction. An optional `!theme name` stands above it.
- Every line after it starts at **column 0**. What belongs to a line above it is **2 spaces** deeper. No tabs.
- `kind id as Name` declares a thing: `actor guest as Customer`. The id is short ASCII, the name is what people see.
- `a --> b : words` joins two things. `-->` is solid, `-.->` dashed. Words come after `:`.
- A thing that holds others opens `{` at the end of its line and closes with `}` on a line of its own.
- A kind decides the shape of a block. `orgChart`, `wbs` and `mindmap` take one before a colon: `pill: Lan | Director`.
- A color such as `#fde68a` stands at the end of the line, before a `{`. There are no `style` or `classDef` lines.
- `note id: words` puts a note beside a thing in the diagrams of boxes and arrows.
- One statement per line. A comment is its own line starting with `//`.
- A piece of work is `who kind: words [details] #color @name` in `activity`, `bpmn`, `sequence`, `gantt`, `pert`, `journey` and on the cards of `kanban`. `who`, the kind, the details, the color and the name can each be left out, but the colon stays: `: Pay`.
- `if` … `else` … `endif` and `fork` … `and` … `join` mean the same in every type that has them.
- In `activity`, `bpmn`, `sequence`, `gantt` and `pert` nothing is indented.
- In `mindmap`, `treeView`, `treemap`, `fishbone`, `kanban`, `orgChart`, `wbs`, `faultTree`, `decisionTree`, `storyMap` and `yaml` the indentation is the structure. The first line below the type is the root or the first group, at column 0.

## Checklist

- The first line is spelled exactly as in the table, including capitals (`gitGraph`, `treeView`, `storyMap`).
- Ids are short ASCII words without spaces or accents (`approve`, `t1`). The text the user sees goes behind `as` or `:`, in the user's language with full accents.
- Every `if`, `switch` and `fork` has its `endif`, `endswitch` and `join`; every `loop`, `box` and `group` has its `end`; every `{` has its `}`.
- There are no arrows between the steps of `activity` and `bpmn`. `gantt` and `pert` have none either: a task follows the one above it, or names others with `after @name`. All others use `-->`, and `sequence` answers with `B reply: words`.
- Every id used in an arrow exists.
- The diagram is readable: about 5 to 20 elements, short labels, split in two when larger.

When the user reports an error from Pluvaelia Studio, it names a line. Compare that line with the reference file of the type, fix it, and return the whole corrected code.

## Example

Request: "Draw how a leave request is approved."

```pluvaelia
activity
title Leave request
start
: Send the request
: Manager reads it
if: Approved?
yes : Record the days off
else : Write the reason
endif
: Receive the answer
stop
```

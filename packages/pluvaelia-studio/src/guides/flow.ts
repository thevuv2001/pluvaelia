import type { Guide } from './types';

export const flowGuides: Guide[] = [
  {
    id: 'bpmn-workflow',
    title: 'BPMN',
    blurb:
      'A BPMN diagram shows a business process with standard symbols for events, tasks and gateways. It is written like an activity diagram, and adds the task types of BPMN.',
    uses: [
      'document a process for business and technical readers alike',
      'show which tasks are manual and which are automated',
      'prepare a process before building it in a workflow engine',
    ],
    sections: [
      {
        title: 'Lanes and tasks',
        text: 'Write it like an [activity diagram](#guide/activity): lanes first, then one step on each line, and no arrows. The word behind the lane is the type of the task, which sets its icon.',
        code: `bpmn
title Open an account
lane Office as Back office
lane IT
start Office
Office manual: Check the form
Office user: Approve the request
IT service: Create the account
IT send: Send the password
stop IT`,
      },
      {
        title: 'Task types',
        wide: true,
        text: 'Choose the type by who or what carries out the task.',
        code: `bpmn LR
title Task types
start
manual: Manual
user: User
service: Service
script: Script
send: Send
receive: Receive
rule: Business rule
subprocess: Subprocess
stop`,
        table: {
          head: ['Type', 'Carried out by'],
          rows: [
            ['`manual`', 'A person, without a system'],
            ['`user`', 'A person working in a system'],
            ['`service`', 'A system or a web service'],
            ['`script`', 'A script inside the workflow engine'],
            ['`send`', 'A message to another participant'],
            ['`receive`', 'Waiting for a message'],
            ['`rule`', 'A business rule or a decision table'],
            ['`subprocess`', 'A process described elsewhere'],
            ['`call`', 'A process that others use too'],
            ['`task`', 'Not specified'],
          ],
        },
      },
      {
        title: 'Gateways',
        wide: true,
        text: 'Decisions, several answers, parallel work and loops are written as in an activity diagram: `if`, `switch`, `fork` and `>>@name`. They are drawn as BPMN gateways.',
        code: `bpmn
title Approve an invoice
lane Acc as Accounting
lane Lead as Manager
start Acc as message
Acc user: Enter the invoice @enter
Acc rule: Check the limit
Acc if: Above the limit?
yes Lead user: Review the invoice
Lead if: Approved?
yes
else Acc manual: Correct the invoice >>@enter
endif
endif
Acc fork
Acc service: Book the invoice
and
Acc send: Tell the supplier
join
stop Acc`,
        note: 'A branch may be empty, as `yes` is here. It then goes straight on.',
      },
      {
        title: 'Pools and messages',
        wide: true,
        text: '`pool` stands above the lanes of one participant. A pool without lanes is a lane itself. A line from one pool to another becomes a dashed message flow.',
        code: `bpmn LR
title Order online
pool Cus as "Customer"
pool Shop as "Web shop"
lane Sales
lane Stock as Warehouse
start Cus
Cus user: Place the order @order
Sales receive: Receive the order
Sales if: In stock?
yes Stock manual: Pack the goods
Stock send: Hand over to the courier
else Sales send: Say that it is sold out
endif
Cus message: Get the news @news
stop Cus
@order --> @news`,
      },
      {
        title: 'Events',
        wide: true,
        text: '`start` and `stop` take a sign with `as`, or words in quotes that stand beside the circle. Events in the middle are steps of their own.',
        code: `bpmn LR
title Remind a customer
start as "Invoice sent"
timer: Due date passed
send: Send a reminder
message: Payment received
stop as terminate`,
        table: {
          head: ['Code', 'Event'],
          rows: [
            ['`start`, `start as message`, `start as timer`, `start as signal`', 'Start event'],
            [
              '`message: text`, `timer: text`, `signal: text`, `error: text`',
              'Event in the middle',
            ],
            [
              '`stop`, `stop as message`, `stop as error`, `stop as signal`, `stop as terminate`',
              'End event',
            ],
          ],
        },
      },
      {
        title: 'Syntax reference',
        text: 'Everything that an activity diagram has works here too, with these words in addition.',
        table: {
          head: ['Syntax', 'Meaning'],
          rows: [
            ['`bpmn` or `bpmn LR`', 'Top to bottom, or left to right'],
            ['`pool Id as "Label"`', 'Pool, above its lanes'],
            ['`lane Id as "Label"`', 'Lane'],
            ['`Lane type: text`', 'Task of a type'],
            ['`Lane if: question?` … `endif`', 'Exclusive gateway'],
            ['`Lane fork` … `and` … `join`', 'Parallel gateway'],
            ['`Lane data: text`, `Lane database: text`', 'Data object and data store'],
            ['`note: text`', 'Annotation beside the step above'],
            ['`Lane type: text #fde68a`', 'Color of a step'],
          ],
        },
        note: 'Diagrams that start with the older word `bpmn` are still drawn, but new ones should use `bpmn`.',
      },
    ],
    related: ['activity', 'state'],
  },
  {
    id: 'journey',
    title: 'User journey',
    blurb:
      'A user journey lists the steps a person goes through and how satisfied they are at each one.',
    uses: [
      'find the step where users give up',
      'compare an experience before and after a change',
      'share research results with a team',
    ],
    sections: [
      {
        title: 'Sections, steps and scores',
        wide: true,
        text: 'A step is `who: step [score]`. The score goes from 1, bad, to 5, good. `section` groups the steps that belong together.',
        code: `journey
title Visit to the doctor
section Before
Patient: Book a time [3]
Patient: Fill in the form [2]
section At the clinic
Patient: Check in [4]
Patient: See the doctor [5]`,
      },
      {
        title: 'Several people',
        wide: true,
        text: 'Separate people with commas; each gets a color of their own. A color at the end of a section or a step paints that one.',
        code: `journey
title Hiring
section Apply #dbeafe
Applicant: Send the letter [3]
Recruiter: Read it [4]
section Talk
Applicant, Recruiter: First call [4]
Applicant, Recruiter, Team: Interview [3]
section Decide
Applicant: Wait for an answer [1] #fecaca
Applicant, Recruiter: Sign [5]`,
      },
    ],
    related: ['timeline', 'usecase'],
  },
];

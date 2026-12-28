/* cspell:disable */
import { readColor } from '../core/colors.js';
import { defineDiagram } from '../core/diagram.js';
import { unquote } from '../core/grammar.js';
import { takeColor } from '../core/outline.js';
import type { Problems, SourceLine } from '../core/source.js';
import { drawSequence } from '../render/sequence.js';

export interface Actor {
  id: string;
  kind: string;
  label: string;
  color?: string;
  line: number;
  box?: number;
  isCreated?: boolean;
}

export type Turn = { line: number } & (
  | {
      type: 'message';
      from: string;
      to: string;
      text: string;
      isDashed: boolean;
      head: 'solid' | 'open' | 'cross';
      /** The bar of the receiver begins here: an answer comes later, or `activate` follows. */
      starts?: boolean;
      /** The last answer to a message ends the bar of the sender. */
      stops?: boolean;
      number?: number;
    }
  | { type: 'stop' | 'activate' | 'deactivate'; id: string }
  | { type: 'note'; ids: string[]; side: 'left' | 'right' | 'over'; text: string; color?: string }
  | { type: 'ref'; ids: string[]; text: string }
  | { type: 'open'; name: string; text: string }
  | { type: 'else'; text: string }
  | { type: 'close' }
  | { type: 'divider' | 'delay'; text: string }
);

type Message = Extract<Turn, { type: 'message' }>;
type OpenTurn = Extract<Turn, { type: 'open' }>;

interface Call {
  message: Message;
  /** The last answer so far, which moves on when another branch answers too. */
  answer?: Message;
}

interface Block {
  name: string;
  line: SourceLine;
  turn?: OpenTurn;
  /** Calls that waited for an answer when the block began, and at the end of its branches. */
  before: Call[];
  after: Set<Call>;
  hasElse?: boolean;
  hasCase?: boolean;
}

export interface Sequence {
  actors: Map<string, Actor>;
  turns: Turn[];
  boxes: { label: string; color?: string; line: number }[];
  open: Block[];
  /** Calls without an answer yet, the last one at the end. */
  calls: Call[];
  problems: Problems;
  next?: number;
}

const ACTORS = 'actor|participant|database|queue|boundary|control|entity';
const FRAMES = 'loop|break|critical|neg|assert|strict|seq|ignore|consider|group';
/** The line that closes each block. Frames and boxes close with `end`. */
const CLOSING: Record<string, string> = { if: 'endif', switch: 'endswitch', fork: 'join' };
/** Words that begin a line of their own, so they name nobody. */
const WORDS = new RegExp(
  `^(?:${ACTORS}|${FRAMES}|if|else|endif|switch|case|endswitch|fork|and|join|end|note|ref|section|wait|box|stop|numbers|title|alt|opt|par)$`,
  'i'
);
const ID = String.raw`"[^"]+"|[^\s:,"+<>[\]]+?`;
const MESSAGE = new RegExp(
  String.raw`^(${ID})\s*(-->|-\.->)\s*(${ID})(?:\s+(send|lost|create))?\s*:\s*(.+)$`,
  'isu'
);
const OWN = new RegExp(String.raw`^(${ID})(?:\s+(reply))?\s*:\s*(.+)$`, 'isu');

const actorOf = (sequence: Sequence, source: string, line: SourceLine): Actor => {
  const id = unquote(source);
  let actor = sequence.actors.get(id);
  if (!actor) {
    actor = { id, kind: 'participant', label: id, line: line.number };
    sequence.actors.set(id, actor);
  }
  return actor;
};

const idsOf = (sequence: Sequence, text: string, line: SourceLine) =>
  text.split(/\s*,\s*/).map((id) => actorOf(sequence, id, line).id);

/** Only one branch of these happens, so each begins with the calls from before the block. */
const isChoice = ({ name }: Block) => name === 'if' || name === 'switch';

const openBlock = (sequence: Sequence, name: string, text: string, line: SourceLine) => {
  const turn: OpenTurn = { type: 'open', name, text, line: line.number };
  sequence.turns.push(turn);
  sequence.open.push({ name, line, turn, before: [...sequence.calls], after: new Set() });
};

const turnBlock = (sequence: Sequence, text: string, line: SourceLine) => {
  const block = sequence.open.at(-1)!;
  if (isChoice(block)) {
    for (const call of sequence.calls) {
      block.after.add(call);
    }
    sequence.calls = [...block.before];
  }
  sequence.turns.push({ type: 'else', text, line: line.number });
};

const closeBlock = (sequence: Sequence, block: Block, line: number) => {
  const { name, turn, before, after } = block;
  if (name === 'break') {
    // What comes behind the frame only happens without it.
    sequence.calls = before;
  } else if (isChoice(block)) {
    // Without an else nothing may happen, so the calls from before can still wait.
    const all = new Set([...(block.hasElse ? [] : before), ...after, ...sequence.calls]);
    sequence.calls = [...all];
  }
  if (turn) {
    // The names UML has for these frames.
    turn.name = name === 'if' ? (block.hasElse ? 'alt' : 'opt') : name === 'switch' ? 'alt' : name;
    if (name === 'fork') {
      turn.name = 'par';
    }
    sequence.turns.push({ type: 'close', line });
  }
};

const inside = (sequence: Sequence, names: string[], opener: string, line: SourceLine) => {
  const block = sequence.open.at(-1);
  if (block && names.includes(block.name)) {
    return block;
  }
  sequence.problems.add(line, `This line belongs inside ${opener}.`);
  return undefined;
};

const send = (sequence: Sequence, message: Omit<Message, 'type' | 'number'>): Message => {
  const turn: Message = {
    type: 'message',
    ...message,
    number: sequence.next === undefined ? undefined : sequence.next++,
  };
  sequence.turns.push(turn);
  return turn;
};

const reply = (sequence: Sequence, from: Actor, text: string, line: SourceLine): void => {
  const call = sequence.calls.findLast(({ message }) => message.to === from.id);
  const asked =
    call?.message ??
    sequence.turns.findLast(
      (turn): turn is Message =>
        turn.type === 'message' && turn.to === from.id && turn.from !== from.id
    );
  if (!asked) {
    sequence.problems.add(
      line,
      `Nobody has called ${from.label} above, so there is nobody to answer.`
    );
    return;
  }
  const answer = send(sequence, {
    from: from.id,
    to: asked.from,
    text,
    isDashed: true,
    head: 'solid',
    line: line.number,
  });
  if (call) {
    sequence.calls = sequence.calls.filter((other) => other !== call);
    call.message.starts = true;
    if (call.answer) {
      call.answer.stops = false;
    }
    call.answer = answer;
    answer.stops = true;
  }
};

const isFrame = (word: string) => FRAMES.split('|').includes(word);

const declare = (
  { actors, open, boxes }: Sequence,
  id: string,
  label: string,
  color: string | undefined,
  line: SourceLine
) => {
  const actor = actors.get(id) ?? { id, kind: '', label, line: line.number };
  actors.set(id, actor);
  actor.kind = line.text.split(/\s/)[0].toLowerCase();
  actor.label = label;
  actor.color = color;
  actor.line = line.number;
  if (open.at(-1)?.name === 'box') {
    actor.box = boxes.length - 1;
  }
};

/** `[words]` without the brackets. */
const CONDITION = /^\S+(?:\s*\[([^[\]]*)])?$/s;

defineDiagram<Sequence>({
  id: 'sequence',
  keywords: ['sequence'],
  begin: (_, problems) => ({
    actors: new Map(),
    turns: [],
    boxes: [],
    open: [],
    calls: [],
    problems,
  }),
  rules: [
    {
      pattern: `${ACTORS} <id> [as <label:text>]`,
      run: (sequence, { id = '', label }, line) => {
        const { text = '', color } = label ? takeColor(label) : {};
        declare(sequence, id, label ? unquote(text) : id, color, line);
      },
    },
    {
      pattern: `${ACTORS} <id> <color:text>`,
      run: (sequence, { id = '', color = '' }, line) => {
        const found = readColor(color);
        if (!found) {
          return false;
        }
        declare(sequence, id, id, found, line);
      },
    },
    { pattern: 'numbers', run: (sequence) => void (sequence.next = 1) },
    {
      pattern: 'box [<label:text>]',
      run: ({ boxes, open }, { label = '' }, line) => {
        const { text, color } = takeColor(` ${label}`);
        boxes.push({ label: unquote(text.trim()), color, line: line.number });
        open.push({ name: 'box', line, before: [], after: new Set() });
      },
    },
    {
      pattern: 'stop <id>',
      run: (sequence, { id = '' }, line) =>
        void sequence.turns.push({
          type: 'stop',
          id: actorOf(sequence, id, line).id,
          line: line.number,
        }),
    },
    {
      pattern: 'activate <id>',
      run: (sequence, { id: source = '' }, line) => {
        const { id } = actorOf(sequence, source, line);
        const last = sequence.turns.at(-1);
        // Right after a message to it, the bar begins at the arrow, where a reply lets it begin too.
        if (last?.type === 'message' && last.to === id && last.from !== id) {
          last.starts = true;
          return;
        }
        sequence.turns.push({ type: 'activate', id, line: line.number });
      },
    },
    {
      pattern: 'deactivate <id>',
      run: (sequence, { id = '' }, line) =>
        void sequence.turns.push({
          type: 'deactivate',
          id: actorOf(sequence, id, line).id,
          line: line.number,
        }),
    },
    {
      pattern: 'note [<ids:text>] : <text>',
      run: (sequence, _, line) => {
        const [, side, ids, source] = /^note(?:\s+(left)(?=\s))?\s*([^:]*?)\s*:\s*(.+)$/is.exec(
          line.text
        )!;
        const { text, color } = takeColor(source);
        const last = sequence.turns.findLast((turn) => turn.type === 'message');
        if (!ids && !last) {
          return false;
        }
        const of = ids ? idsOf(sequence, ids, line) : [last!.to];
        sequence.turns.push({
          type: 'note',
          side: of.length > 1 ? 'over' : side ? 'left' : 'right',
          ids: of,
          text: unquote(text),
          color,
          line: line.number,
        });
      },
    },
    {
      pattern: 'ref <ids:text> : <text>',
      run: (sequence, { ids = '', text = '' }, line) =>
        void sequence.turns.push({
          type: 'ref',
          ids: idsOf(sequence, ids, line),
          text,
          line: line.number,
        }),
    },
    {
      pattern: 'section <text>',
      run: ({ turns }, { text = '' }, line) =>
        void turns.push({ type: 'divider', text, line: line.number }),
    },
    {
      pattern: 'wait [: <text>]',
      run: ({ turns }, { text = '' }, line) =>
        void turns.push({ type: 'delay', text, line: line.number }),
    },
    {
      pattern: '<source:text>',
      run: (sequence, _, line) => {
        const word = /^\p{L}+/u.exec(line.text)?.[0].toLowerCase() ?? '';
        const match = CONDITION.exec(line.text);
        if (!match) {
          return false;
        }
        const text = match[1]?.trim() ?? '';
        if (word === 'if' || word === 'switch' || word === 'fork' || isFrame(word)) {
          if (word === 'if' && !text) {
            return false;
          }
          openBlock(sequence, word, text, line);
          return;
        }
        if (word === 'case') {
          const block = inside(sequence, ['switch'], 'switch', line);
          if (block?.hasCase) {
            turnBlock(sequence, text, line);
          } else if (block?.turn) {
            block.turn.text = text;
            block.hasCase = true;
          }
          return;
        }
        if (word === 'else') {
          const block = inside(sequence, ['if', 'switch'], 'if or switch', line);
          if (block) {
            turnBlock(sequence, text, line);
            block.hasElse = true;
          }
          return;
        }
        if (word === 'and') {
          if (inside(sequence, ['fork'], 'fork', line)) {
            turnBlock(sequence, text, line);
          }
          return;
        }
        if (word !== 'end' && !Object.values(CLOSING).includes(word)) {
          return false;
        }
        const block = sequence.open.at(-1);
        const closing = block && (CLOSING[block.name] ?? 'end');
        if (!block) {
          sequence.problems.add(line, `There is no open block for this ${word}.`);
          return;
        }
        if (closing !== word) {
          sequence.problems.add(
            line,
            `The ${block.name} in line ${block.line.number} closes with ${closing}, not ${word}.`
          );
        }
        sequence.open.pop();
        closeBlock(sequence, block, line.number);
      },
    },
    {
      pattern: '<source:text>',
      run: (sequence, _, line) => {
        const own = OWN.exec(line.text);
        if (own) {
          const [, who, isReply, text] = own;
          if (WORDS.test(who)) {
            return false;
          }
          const actor = actorOf(sequence, who, line);
          if (isReply) {
            reply(sequence, actor, unquote(text), line);
            return;
          }
          send(sequence, {
            from: actor.id,
            to: actor.id,
            text: unquote(text),
            isDashed: false,
            head: 'solid',
            line: line.number,
          });
          return;
        }
        const match = MESSAGE.exec(line.text);
        if (!match) {
          return false;
        }
        const [, from, arrow, to, kind, text] = match;
        const [start, goal] = [actorOf(sequence, from, line), actorOf(sequence, to, line)];
        const isNew = kind?.toLowerCase() === 'create';
        const isLost = kind?.toLowerCase() === 'lost';
        if (isNew) {
          if (
            goal === start ||
            sequence.turns.some(
              (turn) => turn.type === 'message' && (turn.from === goal.id || turn.to === goal.id)
            )
          ) {
            sequence.problems.add(
              line,
              `${goal.label} takes part above already, so it cannot be created here.`
            );
          } else {
            goal.isCreated = true;
          }
        }
        const isDashed = arrow !== '-->' || isNew;
        const message = send(sequence, {
          from: start.id,
          to: goal.id,
          text: unquote(text),
          isDashed,
          head: isLost ? 'cross' : kind ? 'open' : 'solid',
          line: line.number,
        });
        if (start !== goal && (isNew || (!kind && !isDashed))) {
          sequence.calls.push({ message });
        }
      },
    },
  ],
  explain: () =>
    'This line cannot be read. For example: Customer --> Shop: Place order, Shop reply: Order number, if [in stock]',
  end: (sequence) => {
    for (const block of sequence.open.reverse()) {
      const { name, line } = block;
      const closing = CLOSING[name] ?? 'end';
      sequence.problems.add(line, `This ${name} has no ${closing} line.`);
      closeBlock(sequence, block, line.number);
    }
  },
  draw: drawSequence,
});

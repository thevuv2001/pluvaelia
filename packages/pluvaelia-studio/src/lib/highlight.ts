/* cspell:disable */
import type { CodeBlockLine } from '@/components/reui/code-block/code-block';

type TokenKind = '' | 'keyword' | 'theme' | 'string' | 'color' | 'comment';
interface Token {
  text: string;
  kind: TokenKind;
}

const pattern =
  /(!theme\b|#(?:[0-9a-fA-F]{3,8})\b|"(?:[^"\\]|\\.)*"|(?<=^\s*)(?:activity|bpmn|chart|er|class|object|package|component|deployment|usecase|state|requirement|dataflow|c4|architecture|agentflow|archimate|orgChart|wbs|mindmap|treeView|fishbone|faultTree|decisionTree|json|yaml|table|heatmap|swot|businessCanvas|storyMap|kanban|packet|network|block|eventModel|valueStream|sequence|timing|gantt|timeline|journey|pert|gitGraph|quadrantChart|sankey|funnelChart|waterfallChart|treemap|venn|wardley|cynefin|ebnf|regex|wireframe|[xy](?=\s*[":]|\s+(?:right|\S+.*-->))|case|and|join|endswitch|endfork|flowfinal|goto|switch(?=\s*:)|fork|show|grid|external|process|store|boundary|entity|relationship|unit|releases|supplier|customer|step|wait|total|strengths|weaknesses|opportunities|threats|partners|activities|resources|value|relationships|channels|segments|costs|revenue|anchor|stages|complex|complicated|chaotic|clear|confusion|network|internet|group|service|junction|agent|task|tool|input|decision|document|memory|person|container|queue|database|system|actor|usecase|class|abstract|interface|enum|object|package|component|artifact|node|device|environment|state|choice|requirement|functional|performance|physical|constraint|element|business|application|technology|motivation|strategy|implementation|robust|concise|binary|clock|highlight|lane|pool|finish|(?:rounded|square|pill|hexagon|object|subprocess)(?=\s*:)|shape(?=\s+(?:rounded|square|pill|circle|hexagon|document|database|subprocess)\b)|if|endif|yes|no|start|stop|activate|deactivate|end|note|loop|critical|break|else|box|ref|participant|autonumber|numbers|milestone|title|header|footer|caption|legend|mainframe|calendar|columns|exclude|include|today|zoom|week(?=\s+(?:numbers|begins))|day(?=\s+names)|line(?=\s+[@\d])|dates|arrows|mark|section|branch|checkout|merge|commit|screen|processor|command|view|event|block|round|circle|diamond|space|bits|window|heading|text|button|check|radio|table|tabs|menu|tree|search|link|image)(?![\w-])|(?<=\S\s+)(?:as|after|provides|requires|uses|until)(?=\s)|(?<=\S\s+)(?:reply|send|lost|create|milestone|off)(?=\s*:)|(?<=[[,]\s*)(?:after|before|with|row|pause|from|to|done|active|critical|cancelled)(?=[\s,\]])|(?<=\s)(?:PK|FK|UK)\b|(?<=\S\s+)(?:multi|derived)(?=\s*$)|(?<=\S\s+)weak(?=\s*(?:#\w+\s*)?\{?\s*$)|(?<=er\s+)(?:chen|crow)\b|-->|-\.->|<\|--|<\|\.\.)/g;

function kindOf(token: string): TokenKind {
  if (token.startsWith('#')) return 'color';
  if (token.startsWith('"') || token.startsWith("'")) return 'string';
  if (token === '!theme' || /^[-<]/.test(token)) return 'theme';
  return 'keyword';
}

function tokenize(line: string): Token[] {
  const commentAt = /^\s*\/\//.test(line) ? 0 : -1;
  const source = commentAt >= 0 ? line.slice(0, commentAt) : line;
  const tokens: Token[] = [];
  let cursor = 0;
  for (const match of source.matchAll(pattern)) {
    if (match.index > cursor) tokens.push({ text: source.slice(cursor, match.index), kind: '' });
    tokens.push({ text: match[0], kind: kindOf(match[0]) });
    cursor = match.index + match[0].length;
  }
  if (cursor < source.length) tokens.push({ text: source.slice(cursor), kind: '' });
  if (commentAt >= 0) tokens.push({ text: line.slice(commentAt), kind: 'comment' });
  return tokens;
}

const escapeHtml = (value: string) =>
  value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** The colored copy that lies under the textarea, with a bar behind the selected text. */
export function highlightHtml(code: string, start: number, end: number) {
  let offset = 0;
  return code
    .split('\n')
    .map((line) => {
      const lineStart = offset;
      const lineEnd = offset + line.length;
      offset = lineEnd + 1;
      let bar = '';
      if (start !== end) {
        const from = Math.max(start, lineStart);
        const to = Math.min(end, lineEnd);
        const emptyInside = !line.length && start <= lineStart && end > lineStart;
        if (emptyInside || from < to) {
          const width = line.length ? to - from : 1;
          bar = `<span class="code-select" style="left:${line.length ? from - lineStart : 0}ch;width:${width}ch"></span>`;
        }
      }
      const text = tokenize(line)
        .map((token) =>
          token.kind
            ? `<span class="tok-${token.kind}">${escapeHtml(token.text)}</span>`
            : escapeHtml(token.text)
        )
        .join('');
      return `<div class="code-line">${bar}${text || '&#8203;'}</div>`;
    })
    .join('');
}

/** The same colors, as finished lines for the ReUI code block. */
export function codeBlockLines(code: string): CodeBlockLine[] {
  return code.split('\n').map((text, index) => ({
    number: index + 1,
    text,
    tokens: tokenize(text).map((token) => {
      const color =
        token.kind === 'comment'
          ? 'var(--muted-foreground)'
          : token.kind
            ? `var(--tok-${token.kind})`
            : undefined;
      return { content: token.text, color, colorDark: color };
    }),
  }));
}

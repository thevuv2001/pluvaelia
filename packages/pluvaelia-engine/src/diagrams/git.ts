/* cspell:disable */
import { defineDiagram } from '../core/diagram.js';
import { unquote } from '../core/grammar.js';
import { readDirection, takeColor, takeName } from '../core/outline.js';
import type { Problems, SourceLine } from '../core/source.js';
import { drawGit } from '../render/git.js';
import { takeRemark } from './boards.js';

export interface Commit {
  branch: string;
  text: string;
  name?: string;
  tag?: string;
  color?: string;
  kind: 'commit' | 'merge' | 'pick' | 'revert';
  parents: Commit[];
  /** The commit a copy was made of. */
  source?: Commit;
  line: number;
}

export interface GitGraph {
  direction: 'TB' | 'LR';
  branches: { name: string; color?: string; line: number }[];
  heads: Map<string, Commit | undefined>;
  commits: Commit[];
  current: string;
  problems: Problems;
}

const add = (git: GitGraph, kind: Commit['kind'], rest: string, line: SourceLine): Commit => {
  const { text: colored, color } = takeColor(` ${rest}`);
  const { text: tagged, remark } = takeRemark(colored.trim());
  const { text, name } = takeName(tagged.startsWith('@') ? ` x ${tagged}` : tagged);
  const before = git.heads.get(git.current);
  const commit: Commit = {
    branch: git.current,
    text: tagged.startsWith('@') ? '' : unquote(text),
    name,
    tag: remark,
    color,
    kind,
    parents: before ? [before] : [],
    line: line.number,
  };
  git.commits.push(commit);
  git.heads.set(git.current, commit);
  return commit;
};

const needBranch = (git: GitGraph, name: string, line: SourceLine): boolean => {
  if (git.heads.has(name)) {
    return true;
  }
  git.problems.add(line, `There is no branch ${name}.`);
  return false;
};

defineDiagram<GitGraph>({
  id: 'gitGraph',
  keywords: ['gitGraph'],
  begin: (options, problems, line) => ({
    direction: readDirection(options, 'LR', problems, line),
    branches: [{ name: 'main', line: line.number }],
    heads: new Map([['main', undefined]]),
    commits: [],
    current: 'main',
    problems,
  }),
  rules: [
    {
      pattern: 'commit [<text>]',
      run: (git, { text = '' }, line) => void add(git, 'commit', text, line),
    },
    {
      pattern: 'branch <text>',
      run: (git, { text = '' }, line) => {
        const { text: words, color } = takeColor(text);
        const name = unquote(words);
        if (git.heads.has(name)) {
          git.problems.add(line, `The branch ${name} is there already. Use checkout ${name}.`);
          return;
        }
        git.branches.push({ name, color, line: line.number });
        git.heads.set(name, git.heads.get(git.current));
        git.current = name;
      },
    },
    {
      pattern: 'checkout <text>',
      run: (git, { text = '' }, line) => {
        if (needBranch(git, unquote(text), line)) {
          git.current = unquote(text);
        }
      },
    },
    {
      pattern: 'merge <branch> [<text>]',
      run: (git, { branch = '', text = '' }, line) => {
        if (!needBranch(git, branch, line)) {
          return;
        }
        const other = git.heads.get(branch);
        if (branch === git.current || !other) {
          git.problems.add(line, `${branch} cannot be merged into ${git.current}.`);
          return;
        }
        add(git, 'merge', text, line).parents.push(other);
      },
    },
    {
      pattern: 'cherry-pick|revert @ <name> [<text>]',
      run: (git, { name = '', text = '' }, line) => {
        const source = git.commits.find((commit) => commit.name === name);
        if (!source) {
          git.problems.add(line, `No commit has the name @${name}.`);
          return;
        }
        const isPick = line.text.toLowerCase().startsWith('cherry');
        const commit = add(git, isPick ? 'pick' : 'revert', text, line);
        commit.text ||= source.text;
        commit.source = source;
      },
    },
  ],
  explain: () => 'Every line begins with commit, branch, checkout, merge, cherry-pick or revert.',
  draw: drawGit,
});

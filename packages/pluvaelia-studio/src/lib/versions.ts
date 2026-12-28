/** One state of the diagram that the chat can go back to. */
export interface Version {
  message: string;
  code: string;
}

/** The code without what never shows in the drawing. */
const plain = (code: string) =>
  code
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .join('\n');

/** The states in a talk. An answer that left the diagram as it was is none of its own. */
export function versionsOf(messages: { id: string; code: string | null }[] | null) {
  const versions: Version[] = [];
  for (const { id, code } of messages ?? []) {
    if (code === null) continue;
    const last = versions.at(-1);
    if (!last || plain(last.code) !== plain(code)) versions.push({ message: id, code });
  }
  return versions;
}

/**
 * The version that is open, or -1 when the diagram was changed by hand since. After an undo by the AI
 * two versions can have the same code, so the one that was `shown` last goes first.
 */
export function openVersion(versions: Version[], code: string, shown = '') {
  const isOpen = (version: Version) => plain(version.code) === plain(code);
  const at = versions.findIndex(({ message }) => message === shown);
  return at >= 0 && isOpen(versions[at]) ? at : versions.findLastIndex(isOpen);
}

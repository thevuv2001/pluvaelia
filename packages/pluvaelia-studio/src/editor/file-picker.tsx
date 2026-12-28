import { useRef } from 'react';
import { useEditor } from './controller';

/** Lets a person open a diagram from a file. Place `field` anywhere and call `pick` from a button. */
export function useFilePicker(onOpen?: () => void) {
  const editor = useEditor();
  const input = useRef<HTMLInputElement>(null);
  const field = (
    <input
      ref={input}
      type="file"
      accept=".pluv,.txt,.md"
      hidden
      onChange={(event) => {
        const file = event.target.files?.[0];
        event.target.value = '';
        if (!file) return;
        onOpen?.();
        void editor.openFile(file);
      }}
    />
  );
  return { field, pick: () => input.current?.click() };
}

/** The message in the demo website's bar. The iPhone app doesn't use this file. */

const SHOWN_FOR_MS = 4000;

let note: string | null = null;
let timer: ReturnType<typeof setTimeout> | undefined;
let listeners: (() => void)[] = [];

function set(next: string | null) {
  note = next;
  listeners.forEach((listener) => listener());
}

export function showDemoNote(text: string) {
  clearTimeout(timer);
  set(text);
  timer = setTimeout(() => set(null), SHOWN_FOR_MS);
}

export function getDemoNote(): string | null {
  return note;
}

export function subscribeToDemoNote(listener: () => void) {
  listeners = [...listeners, listener];
  return () => {
    listeners = listeners.filter((other) => other !== listener);
  };
}

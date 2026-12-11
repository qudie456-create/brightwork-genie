import { uid } from "./id";
import { KEYS, readStored, writeStored } from "./storage";

export type SavedKind = "plan" | "research" | "chat";

export interface SavedOutput {
  id: string;
  kind: SavedKind;
  title: string;
  content: string;
  savedAt: string;
}

/** Call from an event handler: writes straight to local storage. */
export function saveOutput(kind: SavedKind, title: string, content: string): void {
  const all = readStored<SavedOutput[]>(KEYS.saved, []);
  all.unshift({ id: uid(), kind, title, content, savedAt: new Date().toISOString() });
  writeStored(KEYS.saved, all);
}

import { useCallback, useEffect, useState } from "react";

export const KEYS = {
  tasks: "genie.tasks",
  planDaily: "genie.plan.daily",
  planWeekly: "genie.plan.weekly",
  research: "genie.research",
  chat: "genie.chat",
  saved: "genie.saved",
} as const;

export function readStored<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export function writeStored<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage full or blocked: the value stays in memory for this visit.
  }
}

/**
 * State kept in the browser's local storage. Reads happen after hydration so the
 * server render and the first client render match; `loaded` turns true once read.
 */
export function useStored<T>(key: string, initial: T) {
  const [value, setValue] = useState<T>(initial);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    setValue(readStored(key, initial));
    setLoaded(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  const update = useCallback(
    (next: T | ((prev: T) => T)) => {
      setValue((prev) => {
        const resolved = typeof next === "function" ? (next as (p: T) => T)(prev) : next;
        writeStored(key, resolved);
        return resolved;
      });
    },
    [key],
  );

  return [value, update, loaded] as const;
}

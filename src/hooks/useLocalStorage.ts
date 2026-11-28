import { useCallback, useState } from "react";
import { readJSON, writeJSON } from "../lib/storage";

/** useState that persists to localStorage (safe if storage is blocked). */
export function useLocalStorage<T>(key: string, initial: T) {
  const [value, setValue] = useState<T>(() => readJSON<T>(key, initial));

  const set = useCallback(
    (next: T) => {
      setValue(next);
      writeJSON(key, next);
    },
    [key],
  );

  return [value, set] as const;
}

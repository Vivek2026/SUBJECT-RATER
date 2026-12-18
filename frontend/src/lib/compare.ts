import { useSyncExternalStore } from "react";

// The compare tray: up to 3 resource ids, kept in localStorage so it survives navigation and reloads.
const KEY = "omnieval-compare";
export const COMPARE_MAX = 3;

function read(): string[] {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    return Array.isArray(v) ? v.filter((x): x is string => typeof x === "string").slice(0, COMPARE_MAX) : [];
  } catch {
    return [];
  }
}

let ids: string[] = read();
const listeners = new Set<() => void>();

function commit(next: string[]) {
  ids = next;
  localStorage.setItem(KEY, JSON.stringify(ids));
  listeners.forEach((l) => l());
}

export const compareStore = {
  subscribe(l: () => void) {
    listeners.add(l);
    return () => listeners.delete(l);
  },
  get: () => ids,
  /** Returns false when the tray is already full. */
  toggle(id: string): boolean {
    if (ids.includes(id)) {
      commit(ids.filter((x) => x !== id));
      return true;
    }
    if (ids.length >= COMPARE_MAX) return false;
    commit([...ids, id]);
    return true;
  },
  set: (next: string[]) => commit([...new Set(next)].slice(0, COMPARE_MAX)),
  remove: (id: string) => commit(ids.filter((x) => x !== id)),
  clear: () => commit([]),
};

export const useCompareIds = () => useSyncExternalStore(compareStore.subscribe, compareStore.get, compareStore.get);

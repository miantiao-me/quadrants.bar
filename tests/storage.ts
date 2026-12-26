import { vi } from "vite-plus/test";
import type { Board, BoardStorage, Quadrant } from "../src/model.ts";

export function memoryStorage() {
  const db = new Map<string, string>();
  return {
    db,
    getItem: (key: string) => db.get(key) ?? null,
    setItem: vi.fn<BoardStorage["setItem"]>((key, value) => {
      db.set(key, value);
    }),
  };
}

export function taskTitles(b: Board, q: Quadrant) {
  return b.visibleTasks.filter((t) => t.q === q).map((t) => t.text);
}

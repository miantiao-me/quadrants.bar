import assert from "node:assert/strict";
import { test } from "vite-plus/test";
import { Board, quadrants, storageKey, type Quadrant } from "../src/model.ts";
import { memoryStorage, taskTitles } from "./storage.ts";

function add(b: Board, q: Quadrant, text: string) {
  b.edit({ kind: "new", q });
  b.save(text);
}
test("typing, parking, unchanged edits and redundant moves never write storage", () => {
  const s = memoryStorage();
  const b = new Board(s);
  b.edit({ kind: "new", q: 0 });
  b.save("  ");
  b.editor!.value = "初稿";
  b.cancelEdit("park");
  b.edit({ kind: "new", q: 0 });
  assert.equal(b.editor?.value, "初稿");
  assert.equal(s.setItem.mock.calls.length, 0);
  b.save(" 初稿 ");
  b.edit({ kind: "task", id: 1 });
  b.save("初稿");
  b.move(1, 0);
  b.setHideDone(false);
  b.clearCompleted();
  b.undoClear();
  assert.equal(s.setItem.mock.calls.length, 1);
  assert.deepEqual(taskTitles(new Board(s), 0), ["初稿"]);
});
test("clear includes filtered tasks in every quadrant, undo respects later edits, order and reload", () => {
  const s = memoryStorage();
  const b = new Board(s);
  for (const q of quadrants) {
    add(b, q, "done-" + q);
    add(b, q, "open-" + q);
    b.toggle(2 * q + 1);
  }
  b.setHideDone(true);
  assert.equal(b.clearCompleted(), 4);
  assert.equal(b.clearCompleted(), 0);
  b.setHideDone(false);
  assert.deepEqual(taskTitles(b, 0), ["open-0"]);
  b.edit({ kind: "task", id: 2 });
  b.save("changed");
  b.toggle(4);
  b.clearCompleted();
  b.move(8, 2, 6);
  const restored = new Board(s);
  assert.ok(restored.undoClear());
  assert.deepEqual(taskTitles(restored, 1), ["open-1"]);
  assert.ok(restored.undoClear());
  assert.deepEqual(taskTitles(restored, 0), ["done-0", "changed"]);
  assert.deepEqual(taskTitles(restored, 2), ["done-2", "open-3", "open-2"]);
  assert.deepEqual(taskTitles(restored, 3), ["done-3"]);
  assert.equal(restored.undoClear(), false);
});
test("overflow keeps old undo history until explicitly confirmed", () => {
  const s = memoryStorage();
  const b = new Board(s);
  add(b, 1, "unfinished");
  for (let i = 0; i < 10; i++) {
    add(b, 0, String(i));
    b.toggle(i + 2);
    assert.equal(b.clearCompleted(), 1);
  }
  add(b, 0, "latest");
  b.toggle(12);
  const previous = s.db.get(storageKey);
  assert.equal(b.clearCompleted(), 0);
  assert.equal(s.db.get(storageKey), previous);

  const confirmation = { kind: "clear", discard: 1 } as const;
  assert.equal(b.clearCompleted(confirmation), 0);
  b.popup = confirmation;
  assert.equal(b.clearCompleted(confirmation), 1);
  const restored = new Board(s);
  for (let i = 0; i < 10; i++) assert.ok(restored.undoClear());
  assert.equal(restored.undoClear(), false);
  assert.deepEqual(taskTitles(restored, 0), [
    ...Array.from({ length: 9 }, (_, i) => String(i + 1)),
    "latest",
  ]);
  assert.deepEqual(taskTitles(restored, 1), ["unfinished"]);
});
test("a failed write leaves the draft intact, unreadable records are never overwritten", () => {
  const s = memoryStorage();
  s.db.set(storageKey, "{");
  const b = new Board(s);
  assert.equal(b.error, "read");
  add(b, 0, "not saved");
  assert.equal(s.db.get(storageKey), "{");
  s.db.delete(storageKey);
  b.load();
  b.edit({ kind: "new", q: 0 });
  b.editor!.value = "keep me";
  s.setItem.mockImplementationOnce(() => {
    throw Error("disk full");
  });
  b.save("keep me");
  assert.equal(b.error, "write");
  assert.equal(b.editor?.value, "keep me");
  assert.equal(b.visibleTasks.length, 0);
  b.save("keep me");
  assert.deepEqual(taskTitles(new Board(s), 0), ["keep me"]);
});

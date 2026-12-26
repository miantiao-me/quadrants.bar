import assert from "node:assert/strict";
import { afterEach, test, vi } from "vite-plus/test";
import { Board, storageKey } from "../src/model.ts";
import type { Node } from "../src/view/ui.ts";
import { memoryStorage, taskTitles } from "./storage.ts";

function nodes(root: Node): Node[] {
  return [root, ...root.children.flatMap(nodes)];
}
async function session() {
  const storage = memoryStorage();
  const host = {
    caniuse: async () => true,
    system: vi.fn<() => Promise<string>>().mockResolvedValue("en-US"),
    invalidate: vi.fn<() => void>(),
    registerShortcut: vi.fn<(key: string) => Promise<void>>().mockResolvedValue(undefined),
    unregisterShortcut: vi.fn<(key: string) => Promise<void>>().mockResolvedValue(undefined),
    panel: {
      state: vi
        .fn<() => Promise<{ open: boolean; fullScreen: boolean }>>()
        .mockResolvedValue({ open: false, fullScreen: false }),
      open: vi.fn<() => Promise<void>>().mockResolvedValue(undefined),
      close: vi.fn<() => Promise<void>>().mockResolvedValue(undefined),
    },
  };
  const media = {
    matches: false,
    addEventListener: vi.fn<(type: string, fn: () => void) => void>(),
    removeEventListener: vi.fn<(type: string, fn: () => void) => void>(),
  };
  vi.stubGlobal("navigator", { languages: ["en"] });
  vi.stubGlobal("localStorage", storage);
  vi.stubGlobal("matchMedia", () => media);
  vi.stubGlobal("$metrix", host);
  const { default: app } = await import("../src/index.ts");
  const render = () => app.render({ openMode: "fullscreen" }).panel;
  const find = (key: string) => nodes(render()).find((n) => n.props.key === key);
  const invoke = (key: string, handler = "onClick", ...args: unknown[]) => {
    const fn = find(key)?.props[handler];
    assert.equal(typeof fn, "function", key + " " + handler);
    return (fn as (...a: unknown[]) => void)(...args);
  };
  const press = (key: string, target = "quadrants") => {
    const shortcuts = find(target)?.props.shortcuts as Record<string, () => void>;
    assert.ok(shortcuts[key], key);
    shortcuts[key]();
  };
  return { app, host, media, storage, render, find, invoke, press };
}
afterEach(() => {
  vi.unstubAllGlobals();
  vi.resetModules();
  vi.useRealTimers();
});

test("keeps the task draft across compact and immersive sizes", async () => {
  const { app, invoke } = await session();
  invoke("blank-0");
  invoke("input", "onChange", "Draft");
  for (const openMode of ["flyout", "dialog", "window"] as const) {
    const panel = app.render({
      openMode,
      viewport: { width: 560, height: 300, titleBar: { height: 38 } },
    }).panel;
    assert.ok(
      nodes(panel)
        .filter((n) => n.type === "Text")
        .every((n) => Number(n.props.fontSize ?? 13) >= 11),
    );
    assert.equal(panel.props.preferredWidth, openMode === "window" ? 1040 : 460);
    assert.equal(nodes(panel).find((n) => n.props.key === "input")?.props.value, "Draft");
  }
});

test("only list space and plus start new tasks, text edits and checkboxes toggle", async () => {
  const { invoke, find, press, storage } = await session();
  assert.equal(find("quadrant-0")?.props.onClick, undefined);
  invoke("blank-0");
  invoke("input", "onChange", "A");
  assert.equal(storage.setItem.mock.calls.length, 0);
  assert.deepEqual(Object.keys(find("quadrants")!.props.shortcuts as object), ["Escape"]);
  invoke("input", "onSubmit");
  invoke("space-1");
  assert.equal(find("input")?.props.value, "");
  invoke("input", "onSubmit", "B");
  invoke("title-1");
  assert.equal(find("input")?.props.value, "A");
  invoke("input", "onChange", "A2");
  invoke("save");
  invoke("check-1");
  assert.equal(find("check-1")?.props.checked, true);
  press("Space", "title-1");
  assert.equal(find("check-1")?.props.checked, false);
  press("Alt+2", "title-1");
  invoke("task-2", "onDrop", { kind: "local", value: { id: 1 } });
  assert.deepEqual(taskTitles(new Board(storage), 0), ["A2", "B"]);
  invoke("add-3");
  invoke("input", "onSubmit", "D");
  assert.deepEqual(taskTitles(new Board(storage), 3), ["D"]);
});
test("menu cleanup, immediate undo, and explicit delete confirmation", async () => {
  vi.useFakeTimers();
  const { invoke, find } = await session();
  invoke("add-0");
  invoke("input", "onSubmit", "A");
  invoke("options");
  assert.equal(find("clear"), undefined);
  invoke("filter");
  invoke("check-1");
  invoke("options");
  invoke("clear");
  invoke("restore");
  invoke("options");
  invoke("filter");
  assert.equal(find("check-1")?.props.checked, true);
  invoke("options");
  invoke("clear");
  vi.advanceTimersByTime(5200);
  assert.equal(find("restore"), undefined);
  invoke("options");
  invoke("undo");
  invoke("more-1");
  invoke("delete");
  assert.equal(find("dialog-delete")?.type, "DialogBase");
  invoke("dialog-delete", "onOpenChange", false);
  assert.ok(find("title-1"));
  assert.equal(find("input"), undefined);
  invoke("more-1");
  invoke("delete");
  invoke("confirm");
  assert.equal(find("title-1"), undefined);
});
test("cancelling cleanup at the undo limit makes no storage writes", async () => {
  vi.useFakeTimers();
  const { invoke, find, storage } = await session();
  storage.db.set(
    storageKey,
    JSON.stringify({
      tasks: Array.from({ length: 11 }, (_, i) => ({
        id: i + 1,
        q: 0,
        text: "Item " + (i + 1),
        done: true,
        cleared: i < 10 ? i + 1 : undefined,
      })),
      hideDone: false,
    }),
  );
  const previous = storage.db.get(storageKey);
  invoke("options");
  invoke("clear");
  assert.equal(find("dialog-clear")?.type, "DialogBase");
  assert.equal(find("keep")?.props.autoFocus, true);
  invoke("keep");
  assert.equal(storage.setItem.mock.calls.length, 0);
  assert.equal(storage.db.get(storageKey), previous);
  assert.ok(find("title-11"));

  invoke("options");
  invoke("clear");
  invoke("confirm-clear");
  assert.equal(storage.setItem.mock.calls.length, 1);
  assert.equal(find("title-11"), undefined);
  invoke("restore");
  assert.ok(find("title-11"));
  assert.equal(find("title-1"), undefined);
});
test("independent drafts survive Escape and reopening, saved text is unchanged until submit", async () => {
  const { app, press, invoke, find, storage } = await session();
  press("1");
  invoke("input", "onChange", "中文1");
  press("Escape");
  press("2");
  invoke("input", "onChange", "B");
  await app.event("lifecycle", { type: "collapse" });
  press("1");
  assert.equal(find("input")?.props.value, "中文1");
  invoke("cancel");
  press("2");
  assert.equal(find("input")?.props.value, "B");
  assert.equal(storage.db.size, 0);
});
test("host locale and theme changes propagate without rewriting tasks", async () => {
  const { app, host, media, storage, invoke, render, find } = await session();
  const saved = { tasks: [{ id: 1, q: 0, text: "Local", done: false }], hideDone: false };
  storage.db.set(storageKey, JSON.stringify({ ...saved, zh: false, dark: true }));
  host.system.mockResolvedValue("zh_CN.UTF-8");
  await app.event("lifecycle", { type: "start" });
  assert.equal(app.render().tray.tooltip, "四象限清单");
  assert.equal(render().props.theme, "light");
  assert.equal(find("title-1")?.props.label, "Local");
  media.matches = true;
  assert.equal(render().props.theme, "dark");
  invoke("options");
  assert.equal(find("filter")?.props.label, "隐藏已完成");
  assert.equal(find("language"), undefined);
  assert.equal(find("theme"), undefined);
  host.system.mockResolvedValue("en-US");
  await app.event("lifecycle", { type: "expand" });
  assert.equal(app.render().tray.tooltip, "Quadrants");
  assert.equal(find("filter")?.props.label, "Hide completed");
  assert.equal(storage.setItem.mock.calls.length, 0);
  invoke("filter");
  assert.deepEqual(JSON.parse(storage.db.get(storageKey)!), { ...saved, hideDone: true });
  await app.event("lifecycle", { type: "stop" });
  assert.equal(media.removeEventListener.mock.calls.length, 1);
});
test("preflight does not take the key, activation binds once, clearing the shortcut releases it", async () => {
  const { app, host } = await session();
  const shortcut = "CmdOrCtrl+Shift+Space";
  await app.scheduled({ phase: "preflight", inputs: { shortcut } });
  assert.equal(host.registerShortcut.mock.calls.length, 0);
  await app.event("lifecycle", { type: "start" });
  await app.scheduled({ phase: "live", inputs: { shortcut } });
  assert.deepEqual(host.registerShortcut.mock.calls, [[shortcut]]);
  await app.event("shortcut", { accelerator: shortcut });
  host.panel.state.mockResolvedValue({ open: true, fullScreen: true });
  await app.event("shortcut", { accelerator: shortcut });
  assert.equal(host.panel.open.mock.calls.length, 1);
  assert.equal(host.panel.close.mock.calls.length, 1);
  await app.scheduled({ inputs: { shortcut: "" } });
  await app.event("shortcut", { accelerator: shortcut });
  assert.equal(host.panel.close.mock.calls.length, 1);
  assert.deepEqual(host.unregisterShortcut.mock.calls, [[shortcut]]);
});
test("both palettes preserve the list, draft and menu in a single Worker", async () => {
  const { render, invoke, media, press, find, storage } = await session();
  const roundTrip = () => {
    const snapshot = () => JSON.stringify(render());
    // One render consumes any pending focus request.
    render();
    const light = snapshot();
    media.matches = true;
    assert.notEqual(snapshot(), light);
    media.matches = false;
    assert.equal(snapshot(), light);
  };
  roundTrip();
  press("4");
  invoke("input", "onSubmit", "Keep the current selection");
  invoke("check-1");
  press("F2", "title-1");
  invoke("input", "onChange", "正在输入");
  roundTrip();
  assert.equal(find("input")?.props.value, "正在输入");
  invoke("cancel");
  invoke("options");
  roundTrip();
  assert.ok(find("clear"));
  assert.equal(storage.setItem.mock.calls.length, 2);
});
test("controls have accessible names, visible focus and only useful tooltips", async () => {
  const { render, invoke, find } = await session();
  const check = () => {
    for (const { type, props, children } of nodes(render())) {
      if (type !== "ButtonBase" && type !== "TextInputBase") continue;
      assert.ok(props.label && props.focusRingColor, String(props.key));
      if (props.tooltip) assert.equal(children[0]?.type, "Icon");
      if (props.disabled) {
        assert.equal(props.hover, undefined);
        assert.equal(props.pressed, undefined);
      }
    }
  };
  invoke("add-2");
  check();
  invoke("input", "onSubmit", "Review");
  check();
  invoke("more-1");
  check();
  invoke("delete");
  check();
  assert.equal(find("keep")?.props.autoFocus, true);
  assert.equal(find("confirm")?.props.autoFocus, false);
});
test("a damaged preference blocks overwriting tasks, retry restores the saved list", async () => {
  const { storage, invoke, find } = await session();
  const saved = { tasks: [{ id: 1, q: 0, text: "Local", done: false }], hideDone: false };
  storage.db.set(storageKey, JSON.stringify({ ...saved, hideDone: "yes" }));
  invoke("add-0");
  assert.equal(find("input"), undefined);
  storage.db.set(storageKey, JSON.stringify(saved));
  invoke("retry");
  assert.equal(find("title-1")?.props.label, "Local");
  assert.equal(storage.setItem.mock.calls.length, 0);
});

test("a rebind and stop release shortcuts whose registration was already in flight", async () => {
  const { app, host } = await session();
  const held = new Set<string>();
  let finishRegistration!: () => void;
  const registration = new Promise<void>((resolve) => {
    finishRegistration = resolve;
  });
  const started = new Promise<void>((resolve) => {
    host.registerShortcut.mockImplementationOnce(async (key) => {
      resolve();
      await registration;
      held.add(key);
    });
  });
  host.registerShortcut.mockImplementation(async (key) => {
    held.add(key);
  });
  host.unregisterShortcut.mockImplementation(async (key) => {
    held.delete(key);
  });

  const first = app.scheduled({ inputs: { shortcut: "F2" } });
  await started;
  const second = app.scheduled({ inputs: { shortcut: "F3" } });
  const stop = app.event("lifecycle", { type: "stop" });
  finishRegistration();
  await Promise.all([first, second, stop]);

  assert.deepEqual([...held], []);
  await app.event("shortcut", { accelerator: "F2" });
  await app.event("shortcut", { accelerator: "F3" });
  assert.equal(host.panel.open.mock.calls.length, 0);
});

test("failed registration offers settings and a replacement is removed on stop", async () => {
  const { app, host, find } = await session();
  host.registerShortcut.mockRejectedValueOnce(Error("taken"));
  await app.scheduled({ inputs: { shortcut: "F2" } });
  assert.ok(find("settings"));
  await app.scheduled({ inputs: { shortcut: "F3" } });
  assert.equal(find("settings"), undefined);
  await app.event("lifecycle", { type: "stop" });
  assert.deepEqual(host.unregisterShortcut.mock.calls, [["F3"]]);
});

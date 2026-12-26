import type { Environment } from "./metrix.d.ts";
import { Board } from "./model.ts";
import { panel } from "./view.ts";
import type { Feedback } from "./view/ui.ts";

type ShortcutTarget = { kind: "off" | "stopped" } | { kind: "bound"; accelerator: string };
type ShortcutState =
  | ShortcutTarget
  | { kind: "unavailable" }
  | { kind: "preflight"; accelerator: string };

const isChinese = (locale: unknown) =>
  typeof locale === "string" && /^zh(?:$|[-_](?:hans|cn|sg)(?:[-_.]|$))/i.test(locale);
let chinese =
  typeof navigator !== "undefined" && isChinese(navigator.languages?.[0] || navigator.language);
const media =
  typeof matchMedia === "function" ? matchMedia("(prefers-color-scheme: dark)") : undefined;
const invalidate = () => $metrix.invalidate();

let board: Board | undefined;
let shortcut: ShortcutState = { kind: "off" };
let shortcutWork = Promise.resolve();
let fullScreen: boolean | undefined;
let feedback: Feedback | undefined;
let feedbackTimer: ReturnType<typeof setTimeout> | undefined;

function message(next?: Feedback) {
  clearTimeout(feedbackTimer);
  feedback = next;
  if (next) {
    feedbackTimer = setTimeout(
      () => {
        feedback = undefined;
        invalidate();
      },
      next.kind === "cleared" ? 5000 : 2500,
    );
  }
}

async function refreshLocale() {
  try {
    if (!(await $metrix.caniuse("app.locale"))) return;
    const next = isChinese(await $metrix.system("app.locale"));
    if (shortcut.kind !== "stopped" && next !== chinese) {
      chinese = next;
      invalidate();
    }
  } catch {
    // The navigator snapshot also works without the desktop locale backend.
  }
}

// Metrix.Bar can preempt scheduled() while a native registration is still in flight.
function setShortcut(next: ShortcutTarget) {
  const apply = async () => {
    if (shortcut.kind === "stopped") return;
    if (shortcut.kind === "bound") {
      if (next.kind === "bound" && shortcut.accelerator === next.accelerator) return;
      await $metrix.unregisterShortcut(shortcut.accelerator);
    }
    if (next.kind !== "bound") {
      shortcut = next;
      return;
    }
    shortcut = { kind: "off" };
    try {
      await $metrix.registerShortcut(next.accelerator);
      shortcut = next;
    } catch {
      shortcut = { kind: "unavailable" };
    }
  };
  shortcutWork = shortcutWork.then(apply, apply);
  return shortcutWork;
}

function bindShortcut(accelerator: string) {
  return setShortcut(accelerator ? { kind: "bound", accelerator } : { kind: "off" });
}

async function scheduled(env: Environment) {
  const value = env.inputs?.shortcut;
  const accelerator = typeof value === "string" ? value.trim() : "";
  if (env.phase === "preflight") {
    shortcut = { kind: "preflight", accelerator };
    await refreshLocale();
    return;
  }
  await Promise.all([bindShortcut(accelerator), refreshLocale()]);
}

async function windowAction(run: () => Promise<unknown>) {
  try {
    await run();
  } catch {
    message({ kind: "window" });
  }
}

async function event(
  name: string,
  payload: {
    type?: string;
    accelerator?: string;
    open?: boolean;
    fullScreen?: boolean;
  } = {},
) {
  switch (name) {
    case "shortcut":
      if (
        shortcut.kind !== "bound" ||
        (payload.accelerator && payload.accelerator !== shortcut.accelerator)
      )
        return;
      return windowAction(async () => {
        const state = await $metrix.panel.state();
        if (state.open && state.fullScreen) await $metrix.panel.close();
        else await $metrix.panel.open();
      });
    case "panel":
      fullScreen = payload.open === false ? undefined : payload.fullScreen;
      return;
    case "lifecycle":
      switch (payload.type) {
        case "start":
          media?.addEventListener("change", invalidate);
          if (shortcut.kind === "preflight") await bindShortcut(shortcut.accelerator);
          return refreshLocale();
        case "expand":
          return refreshLocale();
        case "collapse":
        case "stop":
          message();
          fullScreen = undefined;
          if (board) {
            board.closeEditor();
            board.popup = undefined;
            board.focus = undefined;
          }
          if (payload.type === "stop") {
            media?.removeEventListener("change", invalidate);
            await setShortcut({ kind: "stopped" });
          }
      }
  }
}

function render(env: Environment = {}) {
  const model = (board ??= new Board(localStorage));
  return {
    tray: { icon: "ri:layout-grid-line", tooltip: chinese ? "四象限清单" : "Quadrants" },
    panel: panel(model, env, {
      zh: chinese,
      dark: media?.matches ?? false,
      feedback,
      shortcutError: shortcut.kind === "unavailable",
      message,
      full: fullScreen ?? env.openMode === "fullscreen",
      settings: () => windowAction(() => $metrix.settings.open()),
      close: () => windowAction(() => $metrix.panel.close()),
      toggleFull: () =>
        windowAction(async () => {
          const next = !(await $metrix.panel.isFullScreen());
          await $metrix.panel.setFullScreen(next);
          fullScreen = next;
        }),
    }),
  };
}

export default { scheduled, event, render };

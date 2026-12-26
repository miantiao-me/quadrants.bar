import type { Environment } from "../metrix.d.ts";
import {
  quadrants,
  type Board,
  type ClearConfirmation,
  type Popup,
  type Quadrant,
} from "../model.ts";
import { confirmationDialog } from "./confirmation.ts";
import {
  h,
  icon,
  text,
  type Action,
  type Node,
  type PanelCommands,
  type PanelHost,
  type PanelStyle,
} from "./ui.ts";

function undoClear(board: Board, message: PanelHost["message"]) {
  if (board.undoClear()) {
    board.focus = "options";
    message({ kind: "restored" });
  }
}
function finishCleanup(
  board: Board,
  message: PanelHost["message"],
  close: () => void,
  confirmation?: ClearConfirmation,
) {
  const count = board.clearCompleted(confirmation);
  close();
  if (count) message({ kind: "cleared", count });
}

function confirmation(
  board: Board,
  decision: ClearConfirmation | { kind: "delete"; id: number },
  style: PanelStyle,
  host: PanelHost,
  closeMenu: () => void,
) {
  const clearing = decision.kind === "clear";
  const task = clearing ? undefined : board.getTask(decision.id);
  const { tr } = style;
  const detail = clearing
    ? tr(
        decision.discard === 1
          ? "The oldest cleared task will be deleted permanently."
          : `The oldest ${decision.discard} cleared tasks will be deleted permanently.`,
        `最早清理的 ${decision.discard} 项任务将永久删除。`,
      )
    : task?.text;
  if (detail === undefined) return;
  const dismiss = () => {
    if (board.popup === decision) closeMenu();
  };
  const confirm = () => {
    if (board.popup !== decision) return;
    if (decision.kind === "clear") finishCleanup(board, host.message, closeMenu, decision);
    else {
      board.confirmDelete(decision.id);
      dismiss();
    }
  };
  return confirmationDialog({ clearing, detail, dismiss, confirm }, style);
}

function quadrantMark(target: Quadrant, { colors, cut }: PanelStyle["palette"]) {
  return h(
    "Box",
    { width: 16, height: 16, shrink: 0 },
    ...quadrants.map((q) =>
      h("Box", {
        absolute: true,
        top: q < 2 ? 1 : 9,
        left: q % 2 ? 9 : 1,
        width: 6,
        height: 6,
        radius: 1.5,
        background: q === target ? colors[q] : cut,
      }),
    ),
  );
}

export function popup(
  board: Board,
  menu: Popup,
  env: Environment,
  style: PanelStyle,
  host: PanelHost,
  { edit, showMenu, closeMenu }: PanelCommands,
) {
  if (menu.kind === "clear" || menu.kind === "delete")
    return confirmation(board, menu, style, host, closeMenu);
  const {
    layout: { width: w, height, short, rowHeight, buttonSize },
    palette: { ink, soft, paper, edge, over, cut, colors },
    danger,
    names,
    scrollbarStyle,
    tr,
    button,
  } = style;
  const anchor = menu.kind === "options" ? "options" : "more-" + menu.id;
  const list: Node[] = [];
  const itemHeight = short ? 24 : 32;
  const item = (key: string, label: string, run: Action, glyph: string | Node) => {
    const destructive = key === "delete";
    const caption = text(label, {
      textColor: destructive ? colors[0] : ink,
      fontSize: short ? 12 : 13,
      ellipsis: "…",
      tooltipTruncated: true,
    });
    list.push(
      button(
        key,
        label,
        () => {
          if (board.popup === menu) return run();
        },
        h(
          "Row",
          { alignItems: "center", gap: 8, textColor: destructive ? colors[0] : soft },
          typeof glyph === "string" ? icon(glyph, 16) : glyph,
          caption,
        ),
        {
          height: itemHeight,
          fillWidth: true,
          autoFocus: !list.length,
          ...(destructive && { hover: danger.hover, pressed: danger.pressed }),
          justify: "start",
          alignItems: "center",
          padding: [0, 10],
          focusRingColor: destructive ? colors[0] : soft,
          focusVisible: { background: destructive ? danger.background : over },
        },
      ),
    );
  };
  const closingItem = (key: string, label: string, run: Action, glyph: string | Node) =>
    item(
      key,
      label,
      () => {
        closeMenu();
        return run();
      },
      glyph,
    );
  if (menu.kind === "options") {
    if (env.openMode === "window" || env.openMode === "fullscreen") {
      closingItem(
        "fullscreen",
        host.full ? tr("Exit full screen", "退出全屏") : tr("Full screen", "全屏"),
        host.toggleFull,
        host.full ? "fullscreen-exit-line" : "fullscreen-line",
      );
    }
    closingItem(
      "filter",
      board.state.hideDone
        ? tr("Show completed", "显示已完成")
        : tr("Hide completed", "隐藏已完成"),
      () => board.setHideDone(!board.state.hideDone),
      board.state.hideDone ? "eye-line" : "eye-off-line",
    );
    if (board.completedCount > 0)
      item(
        "clear",
        tr("Clear completed", "清理已完成"),
        () => {
          const discard = board.clearHistoryLoss;
          if (discard) showMenu({ kind: "clear", discard });
          else finishCleanup(board, host.message, closeMenu);
        },
        "eraser-line",
      );
    if (board.lastClearBatch)
      closingItem(
        "undo",
        tr("Undo clear", "撤销清理"),
        () => undoClear(board, host.message),
        "arrow-go-back-line",
      );
  } else {
    const task = board.getTask(menu.id);
    if (!task) return;
    closingItem(
      "rename",
      tr("Edit task", "编辑任务"),
      () => edit({ kind: "task", id: menu.id }),
      "edit-line",
    );
    quadrants.forEach((q) => {
      if (q !== task.q)
        closingItem(
          "move-" + q,
          tr("Move to ", "移到") + names[q],
          () => board.move(task.id, q),
          quadrantMark(q, style.palette),
        );
    });
    list.push(h("Box", { height: 1, background: cut, margin: [4, 10], ignoreInput: true }));
    item(
      "delete",
      tr("Delete…", "删除…"),
      () => showMenu({ kind: "delete", id: menu.id }),
      "delete-bin-line",
    );
  }
  const room = Math.max(2, Math.floor((height / 2 - 43) / itemHeight)) * itemHeight;
  const atCenter = menu.kind === "options";
  const items = h("Column", { fillWidth: true }, ...list);
  return h(
    "PopoverBase",
    {
      key: "menu-" + menu.kind,
      anchor,
      placement: {
        side: "bottom",
        align: atCenter ? "center" : "end",
        offset: 6 + (atCenter ? 0 : (rowHeight - buttonSize) / 2),
      },
      open: true,
      shortcuts: { Escape: closeMenu },
      onOpenChange: (open: boolean) => {
        if (!open && board.popup === menu) closeMenu();
      },
    },
    h(
      "Part",
      {
        name: "panel",
        width: Math.min(host.zh ? 136 : 176, w - 20),
        padding: 6,
        radius: 12,
        background: paper,
        linearGradient: { angle: 125, from: paper, to: edge },
        shadow: { x: 0, y: 4, blur: 14, color: host.dark ? "#00000066" : "#37250f30" },
      },
      list.length * itemHeight > room
        ? h(
            "Scroll",
            {
              height: room,
              fillWidth: true,
              scrollbarStyle,
              padding: [0, scrollbarStyle.trackWidth, 0, 0],
            },
            items,
          )
        : items,
    ),
  );
}
export function feedback(
  board: Board,
  {
    layout: { width: w, frame, short, feedbackHeight },
    palette: { ink, paper },
    tr,
    button,
  }: PanelStyle,
  host: PanelHost,
) {
  const notice = host.feedback;
  let action: Node | undefined;
  let label = "";
  const feedbackButton = (key: string, label: string, run: Action, bold = true) =>
    button(key, label, run, text(label, { textColor: paper, ...(bold && { fontWeight: 650 }) }), {
      height: short ? 18 : 26,
      alignItems: "center",
      justify: "center",
      padding: [0, short ? 6 : 10],
      background: paper + "1f",
      hover: { background: paper + "30" },
      pressed: { background: paper + "42" },
      focusRingColor: paper,
    });

  if (board.error) {
    label =
      board.error === "read"
        ? tr("Could not load tasks", "无法读取任务")
        : tr("Could not save. Try again.", "保存失败，请重试");
    action =
      board.error === "read"
        ? feedbackButton("retry", tr("Retry", "重试"), () => board.load(), false)
        : feedbackButton(
            "retry",
            tr("OK", "知道了"),
            () => {
              board.error = undefined;
            },
            false,
          );
  } else if (notice?.kind === "cleared") {
    label = tr(
      "Cleared " + notice.count + (notice.count === 1 ? " task" : " tasks"),
      "已清理 " + notice.count + " 项",
    );
    action = feedbackButton("restore", tr("Undo", "撤销"), () => undoClear(board, host.message));
  } else if (notice?.kind === "restored") label = tr("Restored", "已恢复");
  else if (notice?.kind === "draft") label = tr("Draft kept", "已保留草稿");
  else if (notice?.kind === "window") label = tr("Window action unavailable", "窗口操作暂不可用");
  else if (host.shortcutError) {
    label = tr("Shortcut unavailable", "快捷键不可用");
    action = feedbackButton("settings", tr("Settings", "设置"), host.settings);
  }
  const padding = short ? 6 : 12;
  const endInset = action ? (short ? 2 : 6) : padding;
  return label
    ? h(
        "Row",
        {
          absolute: true,
          left: frame,
          bottom: frame,
          height: feedbackHeight,
          maxWidth: w - 2 * frame,
          alignItems: "center",
          padding: [0, endInset, 0, padding],
          gap: short ? 4 : 8,
          radius: 8,
          background: ink,
          textColor: paper,
          fontSize: short ? 11 : 13,
        },
        text(label, { textColor: paper, shrink: 1, tooltipTruncated: true }),
        action,
      )
    : undefined;
}

import type { Environment } from "./metrix.d.ts";
import { quadrants, type Board, type EditTarget, type Popup, type Task } from "./model.ts";
import { feedback, popup } from "./view/overlays.ts";
import { quadrantList } from "./view/tasks.ts";
import { clamp, h, icon, layer, panelStyle, text, type Action, type PanelHost } from "./view/ui.ts";

export function panel(board: Board, env: Environment, host: PanelHost) {
  const style = panelStyle(env, host, board.focus);
  board.focus = undefined;
  const { axes, tr, dark, tool, layout, palette } = style;
  const {
    width: w,
    tiny,
    short,
    small,
    frame,
    topFrame,
    axisInset,
    preferredWidth,
    preferredHeight,
  } = layout;
  const inWindow = env.openMode === "window" || env.openMode === "fullscreen";
  const { ink, paper, soft, rule, edge, cut, checkOutline, colors, over, down } = palette;
  const notice = feedback(board, style, host);
  const footer = notice ? layout.feedbackHeight + (short ? 2 : 8) : 0;
  const lists = { ...style, layout: { ...layout, cellHeight: layout.cellHeight - footer / 2 } };
  const groups = quadrants.map((): Task[] => []);
  for (const task of board.visibleTasks) groups[task.q].push(task);
  const ordered = groups.flat();

  function navigate(id: number | undefined, delta: number) {
    const i = id === undefined ? -1 : ordered.findIndex((task) => task.id === id);
    const next = ordered[clamp(i + delta, 0, ordered.length - 1)];
    if (next) board.focus = "title-" + next.id;
  }
  function showMenu(popup?: Popup) {
    board.popup = popup;
    host.message();
  }
  function closeMenu() {
    board.focus = board.popup && "id" in board.popup ? "more-" + board.popup.id : "options";
    showMenu();
  }
  function edit(target: EditTarget) {
    host.message();
    board.edit(target);
  }
  function parkDraft() {
    if (board.cancelEdit("park")) host.message({ kind: "draft" });
  }
  const commands = { edit, parkDraft, navigate, showMenu, closeMenu };
  function axis(vertical: boolean) {
    const props = {
      fontSize: short ? 9 : tiny ? 10 : small ? 11 : Math.round(clamp(w * 0.01, 13, 16)),
      textColor: soft,
      fontWeight: 500,
      shrink: 0,
    };
    const line = vertical ? { width: 1, grow: 1 } : { height: 1, grow: 1 };
    const arrow = vertical ? "arrow-up-s-line" : "arrow-left-s-line";
    return h(
      vertical ? "Column" : "Row",
      {
        ...layer,
        ignoreInput: true,
        alignItems: "center",
        justify: "center",
        gap: short ? 2 : small ? 4 : 8,
        padding: axisInset,
      },
      text(axes[vertical ? 2 : 0], props),
      h(
        "Box",
        { ...line, background: rule },
        h("Box", { absolute: true, top: -7, left: -7, textColor: soft }, icon(arrow, 15)),
      ),
      text(axes[vertical ? 3 : 1], props),
    );
  }
  const shortcuts: Record<string, Action> = {
    Escape: () => {
      if (board.popup) closeMenu();
      else if (board.editor) parkDraft();
      else return host.close();
    },
  };
  if (!board.editor && !board.popup) {
    for (const q of quadrants) shortcuts[String(q + 1)] = () => edit({ kind: "new", q });
    shortcuts.Down = () => navigate(undefined, 1);
    shortcuts.Up = () => navigate(undefined, -1);
  }
  const tracks = [
    { fr: 1, min: 0 },
    { fr: 1, min: 0 },
  ];
  const diameter = short ? 22 : small ? 30 : 36;
  return h(
    "Themed",
    {
      preferredWidth,
      preferredHeight,
      ...(inWindow && env.viewport && { height: env.viewport.height }),
      theme: dark ? "dark" : "light",
      themeColors: {
        background: paper,
        surface: paper,
        surfaceHover: over,
        surfacePressed: down,
        border: cut,
        text: ink,
        textMuted: soft,
        accent: colors[0],
        accentText: paper,
        focus: colors[0],
        scrollbar: checkOutline,
      },
      fill: true,
      minWidth: 0,
      minHeight: 0,
      background: dark ? "#242321" : "#dedbd3",
      textColor: ink,
    },
    h(
      "Column",
      {
        key: "quadrants",
        fill: true,
        minHeight: 0,
        focusable: true,
        autoFocus: !board.editor && !board.popup,
        focusRing: false,
        safeArea: true,
        shortcuts,
        padding: [topFrame, frame, frame + footer, frame],
      },
      h(
        "Box",
        {
          fill: true,
          minHeight: 0,
          radius: 6,
          background: paper,
          linearGradient: { angle: 125, from: paper, to: edge },
          shadow: { x: 0, y: 3, blur: 10, color: "#281c0a25" },
        },
        h(
          "Grid",
          { fill: true, minWidth: 0, minHeight: 0, columnTracks: tracks, rowTracks: tracks },
          ...quadrants.map((q) => quadrantList(board, q, groups[q], lists, commands)),
        ),
        axis(false),
        axis(true),
        tool(
          "options",
          tr("View options", "显示选项"),
          "more-line",
          () => showMenu({ kind: "options" }),
          {
            absolute: true,
            top: "50%",
            left: "50%",
            transform: { translate: [-diameter / 2, -diameter / 2] },
            width: diameter,
            height: diameter,
            radius: diameter / 2,
            background: paper,
            hover: { background: dark ? "#494741" : "#f3efe5" },
            pressed: { background: dark ? "#535049" : "#ebe5d9" },
            shadow: { x: 0, y: 2, blur: 6, color: dark ? "#00000066" : "#24150038" },
          },
        ),
        board.popup && popup(board, board.popup, env, style, host, commands),
      ),
      notice,
      env.openMode === "window" &&
        h("Box", {
          absolute: true,
          top: 0,
          left: 0,
          right: 0,
          height: topFrame,
          dragWindow: true,
          cursor: "grab",
        }),
    ),
  );
}

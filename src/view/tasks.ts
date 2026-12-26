import { quadrants, type Board, type Editor, type Quadrant, type Task } from "../model.ts";
import {
  accents,
  center,
  clamp,
  h,
  icon,
  text,
  type Action,
  type PanelCommands,
  type PanelStyle,
} from "./ui.ts";

type NativeProps = Parameters<typeof h>[1];

export function quadrantList(
  board: Board,
  q: Quadrant,
  tasks: readonly Task[],
  { layout, palette, dark, names, tr, button, tool, focused, scrollbarStyle }: PanelStyle,
  { edit, parkDraft, navigate, showMenu }: PanelCommands,
) {
  const {
    width: w,
    height,
    tiny,
    short,
    small,
    cellHeight,
    rowHeight,
    fontSize: size,
    headingHeight: head,
    buttonSize,
    rowInset,
  } = layout;
  const { ink, paper, colors, over, soft, checkOutline } = palette;
  const box = small ? 16 : 19;
  const checkInset = Math.round((buttonSize - box) / 2);
  const controlHeight = short ? 20 : rowHeight - 6;
  const addTask = () => edit({ kind: "new", q });
  const rowLayout = {
    fillWidth: true,
    alignItems: "center",
    height: rowHeight,
    shrink: 0,
    gap: tiny ? 1 : 4,
    padding: [0, rowInset],
    radius: tiny ? 5 : 8,
  };
  function blank(key: string, fill: NativeProps) {
    // Keep hit targets off the sheet, axis labels and headings.
    return h("Box", { key, ...fill, cursor: "pointer", onClick: addTask });
  }
  function input(editor: Editor) {
    const save = (value?: string) => {
      if (editor !== board.editor) return;
      if (typeof value === "string") editor.value = value;
      board.save(editor.value);
    };
    const label =
      editor.kind === "task" ? tr("Edit task", "编辑任务") : tr("Add to ", "添加到") + names[q];
    const valid = !!editor.value.trim();
    return h(
      "Row",
      {
        key: "edit-" + q,
        ...rowLayout,
        background: over,
      },
      h("TextInputBase", {
        key: "input",
        label,
        placeholder: tr("Task", "任务"),
        value: editor.value,
        maxLength: 260,
        autoFocus: true,
        ...focused("input"),
        grow: 1,
        minWidth: 0,
        height: controlHeight,
        padding: [0, checkInset],
        fontSize: size,
        textColor: ink,
        background: "transparent",
        placeholderColor: soft,
        caretColor: colors[q],
        selectionColor: accents[q] + "58",
        focusRingColor: colors[q],
        onChange: (value: string) => {
          if (board.editor === editor) editor.value = value;
        },
        onSubmit: save,
        shortcuts: { Escape: parkDraft },
      }),
      tool("cancel", tr("Cancel", "取消"), "close-line", () => {
        if (editor === board.editor) board.cancelEdit("discard");
      }),
      tool(
        "save",
        tr("Save", "保存"),
        "check-line",
        () => save(),
        valid
          ? {
              background: colors[q],
              textColor: paper,
              hover: { opacity: 0.94 },
              pressed: { opacity: 0.88 },
            }
          : {
              disabled: true,
              dimDisabled: false,
              disabledStyle: { opacity: 0.45 },
            },
      ),
    );
  }
  function dropTask(before?: number) {
    return (ev: { kind?: string; value?: { id?: number } }) => {
      if (ev.kind === "local" && typeof ev.value?.id === "number")
        board.move(ev.value.id, q, before);
    };
  }
  function row(t: Task) {
    const { id, done, text: title } = t;
    const key = "title-" + id;
    const toggle = () => board.toggle(id);
    const menu = () => showMenu({ kind: "task", id });
    const editTask = () => edit({ kind: "task", id });
    const shortcuts: Record<string, Action> = {
      Space: toggle,
      F2: editTask,
      Up: () => navigate(id, -1),
      Down: () => navigate(id, 1),
    };
    for (const to of quadrants)
      shortcuts["Alt+" + (to + 1)] = () => {
        if (q !== to) board.move(id, to);
      };
    const check = button(
      "check-" + id,
      (done ? tr("Reopen ", "恢复") : tr("Complete ", "完成")) + title,
      toggle,
      h(
        "Box",
        {
          ...center,
          width: box,
          height: box,
          radius: 5,
          ...(!done && { border: [1, checkOutline] }),
          background: done ? accents[q] : over,
          textColor: "#ffffff",
          insetShadow: { x: 0, y: 1, blur: 2, color: "#28180319" },
        },
        done && icon("check-line", box - 2),
      ),
      {
        role: "checkbox",
        checked: done,
        width: buttonSize,
        height: controlHeight,
        ...center,
        focusRingColor: colors[q],
        shrink: 0,
      },
    );
    return h(
      "Row",
      {
        key: "task-" + id,
        ...rowLayout,
        group: true,
        onRightClick: menu,
        onDrop: dropTask(id),
        hover: { background: over },
        focusWithin: { background: over },
      },
      check,
      button(
        key,
        title,
        editTask,
        text(title, {
          fontSize: size,
          ellipsis: "…",
          tooltipTruncated: true,
          ...(done ? { tw: "line-through" } : {}),
        }),
        {
          minWidth: 0,
          shrink: 1,
          height: controlHeight,
          justify: "center",
          textColor: done ? soft : ink,
          hover: { textColor: ink },
          pressed: { textColor: colors[q] },
          focusRingColor: colors[q],
          drag: { id },
          shortcuts: board.editor ? {} : shortcuts,
          cursor: "text",
          padding: [0, 2],
        },
      ),
      blank("space-" + id, { grow: 1, minWidth: 0, height: rowHeight }),
      tool("more-" + id, tr("Actions for ", "更多操作，") + title, "more-line", menu, {
        opacity: board.popup && "id" in board.popup && board.popup.id === id ? 1 : 0,
        groupHover: { opacity: 1 },
        groupFocusWithin: { opacity: 1 },
        focusVisible: { opacity: 1 },
      }),
    );
  }
  const editor = board.editor?.q === q ? board.editor : undefined;
  const adding = editor?.kind === "new";
  const innerInset = clamp(Math.floor(cellHeight - 15 - head - rowHeight), 1, 14);
  const top = short
    ? q < 2
      ? 14
      : innerInset
    : small
      ? Math.round(clamp(height * 0.05, 15, 32))
      : Math.round(height * 0.07);
  const bottom = short ? (q < 2 ? innerInset : 14) : small ? 16 : Math.round(height * 0.04);
  const pad = short || tiny ? 11 : Math.round(w * (small ? 0.04 : 0.07));
  const gap = short ? 1 : small ? 6 : Math.round(clamp(height * 0.017, 9, 19));
  const listHeight = Math.max(0, Math.floor(cellHeight - top - bottom - head - gap));
  const free = listHeight - (tasks.length + Number(adding)) * rowHeight;
  const title = h(
    "Box",
    { justify: "center" },
    h("Box", {
      absolute: true,
      left: -2,
      right: -2,
      bottom: 1,
      height: short ? 4 : small ? 6 : 9,
      background: accents[q] + (dark ? "92" : "4a"),
      transform: { rotate: -2 },
      ignoreInput: true,
    }),
    text(names[q], {
      fontFamily: "serif",
      fontWeight: 700,
      fontSize:
        short || w < 280 ? 13 : tiny ? 16 : small ? 19 : Math.round(clamp(w * 0.019, 22, 32)),
      textColor: ink,
    }),
  );
  const label = tr("Add to ", "添加到") + names[q] + " (" + (q + 1) + ")";
  return h(
    "Column",
    {
      key: "quadrant-" + q,
      group: true,
      minWidth: 0,
      minHeight: 0,
      fill: true,
      padding: [top, pad - scrollbarStyle.trackWidth, bottom, pad],
      onDrop: dropTask(),
      gap,
    },
    h(
      "Row",
      {
        fillWidth: true,
        alignItems: "center",
        height: head,
        padding: [0, 0, 0, rowInset + checkInset],
        shrink: 0,
        gap: tiny ? 4 : 12,
      },
      title,
      tool("add-" + q, label, "add-line", addTask, {
        focusRingColor: colors[q],
        height: Math.min(buttonSize, head),
        keyShortcuts: String(q + 1),
        opacity: tasks.length ? 0 : 1,
        groupHover: { opacity: 1 },
        groupFocusWithin: { opacity: 1 },
        focusVisible: { opacity: 1 },
      }),
    ),
    h(
      "Scroll",
      {
        key: "list-" + q,
        grow: 1,
        minHeight: 0,
        fillWidth: true,
        scrollbarStyle,
        padding: [0, scrollbarStyle.trackWidth, 0, 0],
      },
      h(
        "Column",
        { fillWidth: true },
        ...tasks.map((t) =>
          editor?.kind === "task" && editor.id === t.id ? input(editor) : row(t),
        ),
        adding && input(editor),
        free > 0 && blank("blank-" + q, { fillWidth: true, height: free, shrink: 0 }),
      ),
    ),
  );
}

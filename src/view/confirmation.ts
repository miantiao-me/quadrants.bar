import { center, h, icon, text, type PanelStyle } from "./ui.ts";

interface Confirmation {
  clearing: boolean;
  detail: string;
  dismiss: () => void;
  confirm: () => void;
}

export function confirmationDialog(
  { clearing, detail, dismiss, confirm }: Confirmation,
  {
    layout: { width, short },
    palette: { ink, paper, edge, over, down, colors, soft },
    dark,
    tr,
    button,
  }: PanelStyle,
) {
  const panelWidth = Math.min(332, width - 20);
  const compact = short || panelWidth < 332;
  const title = clearing
    ? tr("Clear completed tasks?", "清理已完成任务？")
    : tr("Delete task?", "删除任务？");
  const cancel = tr("Cancel", "取消");
  const action = clearing ? tr("Clear and delete", "清理并删除") : tr("Delete", "删除");
  const red = colors[0];
  const actionStyle = {
    ...center,
    height: compact ? 28 : 34,
    radius: 8,
    shadow: { x: 0, y: 1, blur: 2, color: dark ? "#0000004d" : "#36210d20" },
  };
  return h(
    "DialogBase",
    {
      key: clearing ? "dialog-clear" : "dialog-delete",
      open: true,
      onOpenChange: (open: boolean) => {
        if (!open) dismiss();
      },
    },
    h("Part", { name: "backdrop", background: dark ? "#100e0c99" : "#33251142" }),
    h(
      "Part",
      {
        name: "panel",
        role: "alertDialog",
        label: title,
        width: panelWidth,
        padding: compact ? 10 : 16,
        gap: compact ? 8 : 12,
        radius: compact ? 12 : 16,
        background: paper,
        linearGradient: { angle: 125, from: paper, to: edge },
        textColor: ink,
        shadow: { x: 0, y: 8, blur: 26, color: dark ? "#00000070" : "#36210d35" },
      },
      h(
        "Row",
        { alignItems: "center", gap: compact ? 8 : 12, fillWidth: true },
        h(
          "Box",
          {
            ...center,
            width: compact ? 24 : 32,
            height: compact ? 24 : 32,
            radius: compact ? 6 : 8,
            textColor: red,
            background: red + "16",
          },
          icon(clearing ? "eraser-line" : "delete-bin-line", compact ? 15 : 19),
        ),
        text(title, { fontFamily: "serif", fontSize: compact ? 14 : 18, fontWeight: 700 }),
      ),
      h(
        "Box",
        {
          fillWidth: true,
          background: over,
          radius: compact ? 6 : 8,
          padding: compact ? [5, 8] : [10, 12],
          insetShadow: { x: 0, y: 1, blur: 2, color: dark ? "#00000036" : "#34230e13" },
        },
        text(detail, {
          singleLine: false,
          wrap: true,
          maxLines: compact ? 3 : 4,
          ellipsis: "…",
          tooltipTruncated: true,
          fontSize: compact ? 12 : 14,
          textColor: ink,
        }),
      ),
      h(
        "Row",
        { fillWidth: true, gap: compact ? 8 : 12 },
        button("keep", cancel, dismiss, text(cancel, { fontSize: 13, fontWeight: 550 }), {
          ...actionStyle,
          grow: 1,
          width: 0,
          autoFocus: true,
          background: dark ? "#494741" : paper,
          focusRingColor: soft,
          hover: { background: dark ? "#56534c" : "#f3efe5" },
          pressed: { background: down },
        }),
        button(
          clearing ? "confirm-clear" : "confirm",
          action,
          confirm,
          text(action, { textColor: "#fffaf5", fontSize: compact ? 12 : 13, fontWeight: 600 }),
          {
            ...actionStyle,
            grow: compact && clearing ? 1.6 : 1,
            width: 0,
            autoFocus: false,
            background: "#ad402e",
            hover: { background: "#bd4934" },
            pressed: { background: "#913221" },
          },
        ),
      ),
    ),
  );
}

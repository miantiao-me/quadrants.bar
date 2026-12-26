import type { Environment } from "../metrix.d.ts";
import type { EditTarget, Popup } from "../model.ts";

export type Feedback =
  | { kind: "cleared"; count: number }
  | { kind: "window" | "restored" | "draft" };
export interface PanelHost {
  zh: boolean;
  dark: boolean;
  full: boolean;
  shortcutError: boolean;
  feedback?: Feedback;
  message: (next?: Feedback) => void;
  close: () => Promise<void>;
  settings: () => Promise<void>;
  toggleFull: () => Promise<void>;
}
type Props = Record<string, unknown>;
export interface Node {
  type: string;
  props: Props;
  children: Node[];
}
export type Action = () => void | Promise<void>;
export function h(type: string, props: Props, ...children: (Node | undefined | false)[]): Node {
  return { type, props, children: children.filter((child): child is Node => !!child) };
}
export const text = (text: string, props: Props = {}) =>
  h("Text", { text, singleLine: true, ...props });
export const icon = (name: string, size: number) =>
  h("Icon", { name: "ri:" + name, width: size, height: size, fontSize: size, shrink: 0 });
export const layer = { absolute: true, top: 0, left: 0, bottom: 0, right: 0 };
export const center = { alignItems: "center", justify: "center" };
export const accents = ["#ce5942", "#397768", "#bb812c", "#62799a"];
const lightInk = ["#ae3c28", "#246755", "#89590f", "#445d83"];
const darkInk = ["#ff9d87", "#95d8c5", "#e7ba72", "#b5c9eb"];
export const clamp = (n: number, min: number, max: number) => Math.max(min, Math.min(n, max));

export interface PanelCommands {
  edit: (target: EditTarget) => void;
  parkDraft: () => void;
  navigate: (id: number | undefined, delta: number) => void;
  showMenu: (menu: Popup) => void;
  closeMenu: () => void;
}

export function panelStyle(
  env: Environment,
  { zh, dark }: Pick<PanelHost, "zh" | "dark">,
  focus?: string,
) {
  const tr = (en: string, cn: string) => (zh ? cn : en);
  const names = zh ? ["先做", "计划", "委派", "搁置"] : ["Do now", "Plan", "Delegate", "Defer"];
  const axes = zh
    ? ["紧急", "不紧急", "重要", "不重要"]
    : ["Urgent", "Not urgent", "Important", "Not important"];
  const ink = dark ? "#f7f3ea" : "#302e2b";
  const soft = dark ? "#c1bbaf" : "#6c655b";
  const paper = dark ? "#393834" : "#fffef9";
  const edge = dark ? "#32312e" : "#f8f5ed";
  const cut = dark ? "#ffffff30" : "#49371638";
  const rule = dark ? "#a59d90" : "#938979";
  const checkOutline = dark ? "#d4ccbd" : "#766d60";
  const over = dark ? "#ffffff14" : "#66522d10";
  const down = dark ? "#ffffff27" : "#60481a22";
  const colors = dark ? darkInk : lightInk;
  const red = colors[0];
  const danger = {
    background: red + (dark ? "1a" : "14"),
    hover: { background: red + (dark ? "20" : "19") },
    pressed: { background: red + (dark ? "26" : "1f") },
  };
  const compact = env.openMode === "flyout" || env.openMode === "dialog";
  const preferredWidth = compact ? 460 : 1040;
  const preferredHeight = compact ? 520 : 680;
  const w = env.viewport?.width || preferredWidth;
  const titleBar = env.viewport?.titleBar?.height ?? 0;
  const height = (env.viewport?.height || preferredHeight) - titleBar;
  const tiny = w < 560;
  const short = height < 300;
  const small = w < 860 || height < 545;
  const frame = tiny ? 5 : Math.round(clamp(Math.min(w, height) * 0.025, 9, 32));
  const axisInset = short ? 3 : small ? 8 : Math.round(Math.min(w, height) * 0.033);
  // Leave room for the host’s pin and close controls above the axis label.
  const topFrame = env.openMode === "window" && !titleBar ? Math.max(frame, 44 - axisInset) : frame;
  const cellHeight = (height - topFrame - frame) / 2;
  const rowHeight = short ? 24 : small ? 34 : Math.round(clamp(height * 0.054, 38, 56));
  const size = short ? 12 : tiny ? 13 : small ? 14 : Math.round(clamp(w * 0.0131, 16, 21));
  const head = short ? 18 : small ? 29 : Math.round(clamp(w * 0.027, 33, 44));
  const buttonSize = short ? 20 : tiny ? 22 : small ? 26 : 30;
  const rowInset = tiny ? 2 : small ? 4 : 6;
  const scrollbarStyle = {
    trackWidth: 8,
    thumbWidth: 4,
    minLength: 16,
    thumb: checkOutline,
    hover: soft,
    active: ink,
  };
  const focused = (key: string) => (focus === key ? { focus: true, scrollIntoView: true } : {});
  function button(key: string, label: string, run: Action, content: Node, props: Props = {}) {
    return h(
      "ButtonBase",
      {
        key,
        label,
        onClick: run,
        focusRingColor: red,
        background: "transparent",
        textColor: ink,
        cursor: "pointer",
        radius: 6,
        ...(props.disabled ? {} : { hover: { background: over }, pressed: { background: down } }),
        ...focused(key),
        ...props,
      },
      content,
    );
  }
  function tool(key: string, label: string, glyph: string, run: Action, props: Props = {}) {
    return button(key, label, run, icon(glyph, tiny ? 15 : 18), {
      ...(short ? {} : { tooltip: label }),
      width: buttonSize,
      height: buttonSize,
      shrink: 0,
      textColor: soft,
      ...center,
      ...props,
    });
  }
  return {
    tr,
    names,
    axes,
    dark,
    focused,
    button,
    tool,
    scrollbarStyle,
    danger,
    palette: { ink, soft, paper, edge, cut, rule, checkOutline, over, down, colors },
    layout: {
      width: w,
      height,
      tiny,
      short,
      small,
      preferredWidth,
      preferredHeight,
      frame,
      topFrame,
      cellHeight,
      axisInset,
      rowHeight,
      fontSize: size,
      headingHeight: head,
      feedbackHeight: short ? 22 : 38,
      buttonSize,
      rowInset,
    },
  };
}
export type PanelStyle = ReturnType<typeof panelStyle>;

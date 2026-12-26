# Quadrants

## Layout

Use a single warm paper surface in a frameless full-screen window. A narrow shadow separates the sheet from the background. A horizontal rule divides important tasks from less important ones. A vertical rule divides urgent tasks from less urgent ones. Keep all four lists visible at every width. Each list scrolls independently below a stationary heading. Match the horizontal insets of all four lists, reserving the scrollbar within the trailing margin. Align headings, checkboxes and input text on the same leading edge. Inset both ends of each row equally. In short windows, tighten spacing so each quadrant has room for a task row or editor. Leave the top axis label below the host’s window controls. The top margin is a drag area in window mode.

The palette comes from the paper and pencil prototype. Paper ranges from `#fffef9` to `#f8f5ed` in light mode and `#393834` to `#32312e` in dark mode. Ink is `#302e2b` or `#f7f3ea`. Use red, green, ochre and slate blue for the four heading strokes and check marks. Keep the labels, checks and strikethrough readable without color. Outline unchecked boxes in `#766d60` on light paper and `#d4ccbd` on dark paper. The outer Themed node paints the entire window and the inner Column handles the safe area.

## Input and focus

- A quadrant owns its drop target. The plus button and blank space beside or below tasks start a new task. Axis lines and labels are decorative. The center button occupies only its circle’s bounding square.
- Use one subtle highlight across the row on hover or focus. Leave the task text background transparent, including during a press. Task text supports editing and dragging. A drop on a row inserts before that task. A drop elsewhere in the quadrant appends. Provide the same move destinations in the task menu and via Alt or Option. Align the menu’s trailing edge with the action button and leave 6 DIP between the menu and the task row. Mark each destination with a miniature grid that highlights the corresponding cell in its quadrant color. Separate the red delete action from editing and moving with a hairline.
- Keep the native text input and composition behavior. Suspend board shortcuts while editing. Enter saves a nonempty title. Escape parks a draft in memory and the cancel button discards it.
- Center the menu under the intersection. Use left-aligned icons and labels for full screen, completion visibility, clearing and undo. Follow the app language and system appearance. Show cleanup actions only when available. Single-task deletion and cleanup that would discard undo history open a modal confirmation. Use a warm paper dialog, a tinted action icon, an inset task excerpt and paired buttons. Reserve the solid red button for confirmation. Focus Cancel, and dismiss with Escape or a click on the backdrop without activating the underlying list. Limit confirmation text to three lines in short windows and four elsewhere so both actions stay visible. Show feedback below the paper to keep list rows visible. Use short feedback for recoverable actions and persistent feedback for storage or shortcut failures.

Separate the board, menus, dialog and buttons with surface tones and shadows. Keep outlines for unchecked boxes and keyboard focus. Keep scroll indicators narrow and inset from row actions. Use warm neutral thumb colors with stronger hover and drag states in lists and scrolling menus. The paper theme also supplies native tooltip colors. In short windows, icon controls retain their accessible names and omit hover tips to keep the quadrant headings visible. Use the quadrant ink for a ready Save control, a muted glyph for empty input, and the red tint for destructive actions.

## Lifecycle and data

The manifest supplies a configurable shortcut and requests full-screen presentation. Preflight records the accelerator. Register, replace and release it in order because Metrix.Bar can preempt a scheduled hook during a native registration. Collapse parks the draft. Stop releases the shortcut, appearance listener and feedback timer.

`quadrants.v1` in local storage holds ordered tasks and the completed-task filter. Ignore legacy appearance and language overrides and omit them on the next edit. A cleared task retains its position and a batch number. Undo removes the most recent batch marker, preserving later edits. Keep the last ten batches. Confirm before deleting the oldest batch. Compare serialized state before writing and publish changes only after a successful write. A failed load blocks edits until retry succeeds.

## Source and validation

`src/index.ts` handles Metrix.Bar hooks. `src/model.ts` owns task data, the editor and in-memory drafts. `src/view.ts` composes the paper and axes. `src/view/` contains the task lists, menus, feedback and shared control styles. The host renders after each handler. Theme events, locale changes and feedback expiry can request another render.

Run `pnpm check` and `pnpm test`, then `pnpm build` to produce `dist/quadrants.bar`. Use Metrix.Bar's `check --scheduled` with fixtures and steps for isolated validation. Check the empty board, populated lists, long titles, menus, deletion, cleanup and retry in both languages and themes. Exercise actual pointer targets, keyboard focus and window transitions in a desktop session. Use isolated sample tasks for preview images.

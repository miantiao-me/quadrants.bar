export const quadrants = [0, 1, 2, 3] as const;
export type Quadrant = (typeof quadrants)[number];

export interface Task {
  id: number;
  q: Quadrant;
  text: string;
  done: boolean;
  cleared?: number;
}
interface State {
  tasks: readonly Task[];
  hideDone: boolean;
}
export type ClearConfirmation = { kind: "clear"; discard: number };
export type Popup =
  | { kind: "options" }
  | { kind: "task"; id: number }
  | { kind: "delete"; id: number }
  | ClearConfirmation;
export type EditTarget = { kind: "new"; q: Quadrant } | { kind: "task"; id: number };
export type Editor = EditTarget & { q: Quadrant; value: string };
export type BoardStorage = Pick<Storage, "getItem" | "setItem">;

export const storageKey = "quadrants.v1";
const undoLimit = 10;
const expires = (task: Task, cutoff: number) =>
  task.cleared !== undefined && task.cleared <= cutoff;
const draftKey = (target: EditTarget) =>
  target.kind === "new" ? "new-" + target.q : "edit-" + target.id;
const emptyState = (): State => ({ tasks: [], hideDone: false });

function parse(raw: string): State {
  const data: State | null = JSON.parse(raw);
  const ids = new Set<number>();
  if (!data || !Array.isArray(data.tasks) || typeof data.hideDone !== "boolean")
    throw Error("Invalid board");
  for (const t of data.tasks) {
    if (
      !t ||
      !Number.isSafeInteger(t.id) ||
      t.id < 1 ||
      ids.has(t.id) ||
      !quadrants.includes(t.q) ||
      typeof t.text !== "string" ||
      !t.text.trim() ||
      typeof t.done !== "boolean" ||
      (t.cleared !== undefined && (!t.done || !Number.isSafeInteger(t.cleared) || t.cleared < 1))
    )
      throw Error("Invalid task");
    ids.add(t.id);
  }
  return { tasks: data.tasks, hideDone: data.hideDone };
}

export class Board {
  private saved = emptyState();
  error?: "read" | "write";
  popup?: Popup;
  editor?: Editor;
  focus?: string;
  private readonly drafts = new Map<string, string>();
  private lastId = 0;
  private readonly storage: BoardStorage;

  constructor(storage: BoardStorage) {
    this.storage = storage;
    this.load();
  }
  get state(): Readonly<State> {
    return this.saved;
  }
  load() {
    try {
      const raw = this.storage.getItem(storageKey);
      this.saved = raw === null ? emptyState() : parse(raw);
      this.lastId = this.saved.tasks.reduce((max, t) => Math.max(max, t.id), 0);
      this.error = undefined;
    } catch {
      this.error = "read";
    }
  }
  private commit(change: Partial<State>) {
    if (this.error === "read") return false;
    const next = { ...this.saved, ...change };
    const raw = JSON.stringify(next);
    try {
      if (raw !== JSON.stringify(this.saved)) this.storage.setItem(storageKey, raw);
    } catch {
      this.error = "write";
      return false;
    }
    this.error = undefined;
    this.saved = next;
    return true;
  }
  setHideDone(hideDone: boolean) {
    if (this.commit({ hideDone })) this.closeEditor();
  }
  get visibleTasks() {
    return this.saved.tasks.filter((task) => !task.cleared && (!this.saved.hideDone || !task.done));
  }
  get completedCount() {
    return this.saved.tasks.filter((task) => task.done && !task.cleared).length;
  }
  get lastClearBatch() {
    return this.saved.tasks.reduce((last, t) => Math.max(last, t.cleared ?? 0), 0);
  }
  getTask(id: number) {
    return this.saved.tasks.find((t) => t.id === id && !t.cleared);
  }
  private focusTask(id: number | undefined, q: Quadrant) {
    const task = id === undefined ? undefined : this.getTask(id);
    this.focus = task && (!this.saved.hideDone || !task.done) ? "title-" + id : "add-" + q;
  }
  closeEditor(action: "park" | "discard" = "park") {
    const editor = this.editor;
    if (!editor) return false;
    const original = editor.kind === "task" ? this.getTask(editor.id)?.text : "";
    const keep = action === "park" && !!editor.value.trim() && editor.value !== original;
    if (keep) this.drafts.set(draftKey(editor), editor.value);
    else this.drafts.delete(draftKey(editor));
    this.editor = undefined;
    return keep;
  }
  edit(target: EditTarget) {
    if (this.error === "read") return;
    if (target.kind === "new") {
      this.openEditor({ ...target, value: "" });
    } else {
      const task = this.getTask(target.id);
      if (task) this.openEditor({ ...target, q: task.q, value: task.text });
    }
  }
  private openEditor(editor: Editor) {
    this.closeEditor();
    this.popup = undefined;
    this.editor = { ...editor, value: this.drafts.get(draftKey(editor)) ?? editor.value };
    this.focus = "input";
  }
  cancelEdit(action: "park" | "discard") {
    const editor = this.editor;
    if (!editor) return false;
    const kept = this.closeEditor(action);
    this.focusTask(editor.kind === "task" ? editor.id : undefined, editor.q);
    if (this.error === "write") this.error = undefined;
    return kept;
  }
  save(value: string) {
    const editor = this.editor;
    const text = value.trim();
    if (!editor || !text) return;
    const id = editor.kind === "task" ? editor.id : this.lastId + 1;
    const tasks =
      editor.kind === "task"
        ? this.saved.tasks.map((t) => (t.id === id ? { ...t, text } : t))
        : [...this.saved.tasks, { id, q: editor.q, text, done: false }];
    if (!this.commit({ tasks })) return;
    this.lastId = Math.max(this.lastId, id);
    this.drafts.delete(draftKey(editor));
    this.editor = undefined;
    this.focusTask(id, editor.q);
  }
  toggle(id: number) {
    const task = this.getTask(id);
    if (!task) return;
    const tasks = this.saved.tasks.map((item) =>
      item === task ? { ...item, done: !task.done } : item,
    );
    if (!this.commit({ tasks })) return;
    this.closeEditor();
    this.focusTask(id, task.q);
  }
  move(id: number, q: Quadrant, before?: number) {
    const task = this.getTask(id);
    if (!task || before === id) return;
    if (q === task.q) {
      const same = this.visibleTasks.filter((t) => t.q === q);
      const next = same[same.indexOf(task) + 1];
      if (next?.id === before) return;
    }
    const tasks = this.saved.tasks.filter((t) => t !== task);
    const target = tasks.findIndex((item) => item.q === q && item.id === before && !item.cleared);
    tasks.splice(target < 0 ? tasks.findLastIndex((item) => item.q === q) + 1 : target, 0, {
      ...task,
      q,
    });
    if (!this.commit({ tasks })) return;
    this.closeEditor();
    this.popup = undefined;
    this.focusTask(id, q);
  }
  confirmDelete(id: number) {
    if (this.popup?.kind !== "delete" || this.popup.id !== id) return;
    const t = this.getTask(id);
    if (!t || !this.commit({ tasks: this.saved.tasks.filter((x) => x !== t) })) return;
    this.drafts.delete(draftKey({ kind: "task", id }));
    this.popup = undefined;
    this.focusTask(undefined, t.q);
  }
  get clearHistoryLoss() {
    const cutoff = this.lastClearBatch + 1 - undoLimit;
    return this.saved.tasks.filter((task) => expires(task, cutoff)).length;
  }
  clearCompleted(confirmation?: ClearConfirmation) {
    const count = this.completedCount;
    if (!count) return 0;
    const batch = this.lastClearBatch + 1;
    const retained = this.saved.tasks.filter((task) => !expires(task, batch - undoLimit));
    const discard = this.saved.tasks.length - retained.length;
    if (discard && (this.popup !== confirmation || confirmation?.discard !== discard)) return 0;
    // Mark in place so undo preserves order without rolling back unrelated edits.
    const tasks = retained.map((task) =>
      task.done && !task.cleared ? { ...task, cleared: batch } : task,
    );
    if (!this.commit({ tasks })) return 0;
    this.closeEditor();
    return count;
  }
  undoClear() {
    const batch = this.lastClearBatch;
    if (!batch) return false;
    const tasks = this.saved.tasks.map((t) =>
      t.cleared === batch ? { ...t, cleared: undefined } : t,
    );
    return this.commit({ tasks });
  }
}

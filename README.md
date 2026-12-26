# Quadrants

[简体中文](README.zh-CN.md)

A full-screen task list for Metrix.Bar. Put important tasks above the line and urgent tasks to the left.

**[Download quadrants.bar](dist/quadrants.bar?raw=1)**

<table>
  <tr>
    <td width="50%">
      <picture>
        <source media="(prefers-color-scheme: dark)" srcset="docs/board-en-dark.webp">
        <source media="(prefers-color-scheme: light)" srcset="docs/board-en-light.webp">
        <img src="docs/board-en-light.webp" alt="Four quadrants with a highlighted task row" width="520">
      </picture>
    </td>
    <td width="50%">
      <picture>
        <source media="(prefers-color-scheme: dark)" srcset="docs/menu-en-dark.webp">
        <source media="(prefers-color-scheme: light)" srcset="docs/menu-en-light.webp">
        <img src="docs/menu-en-light.webp" alt="Center menu with the Clear completed action" width="520">
      </picture>
    </td>
  </tr>
</table>

## Get started

**Preview.** Tested on macOS with Metrix.Bar 0.6.2. Desktop testing on Windows and Linux is pending.

1. In Metrix.Bar 0.6.0 or later, open **Add Dashboard → Import .bar** and select the downloaded file.
2. Open Quadrants from the menu bar, or press **⌘⇧Space** on macOS or **Ctrl+Shift+Space** on Windows and Linux. Press the shortcut again to close the full-screen list. Your list starts empty.

## Work with tasks

- **Add** — Click **+** or the blank space beside or below tasks. Press **Enter** to save.
- **Edit or move** — Click task text to edit it. Drag the text to reorder or move it between quadrants. The row menu also offers move and delete. Deleting a task asks for confirmation.
- **Clear completed** — Open **···** at the intersection. **Clear completed** clears finished tasks from all four quadrants, including hidden ones. Use **Undo** or **Undo clear** to restore the last ten batches, one at a time. If clearing would permanently remove the oldest batch, Quadrants asks for confirmation. Use **Show completed** to see restored tasks if they’re hidden.

| Key                  | Action                                                     |
| -------------------- | ---------------------------------------------------------- |
| **1–4**              | Add to Do now, Plan, Delegate or Defer                     |
| **↑ / ↓**            | Select a task                                              |
| **Space**            | Mark the selected task complete or reopen it               |
| **F2**               | Edit the selected task                                     |
| **Alt/Option + 1–4** | Move the selected task to another quadrant                 |
| **Esc**              | Close the active menu, put a draft aside or close the list |

Reopen the same task or add a task in the same quadrant to resume its draft. The **×** next to the input discards the draft.

## Settings

Quadrants follows the Metrix.Bar language and your system appearance.

| Setting                | Default                                                 | Where to change                                                                             |
| ---------------------- | ------------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| Show or hide Quadrants | ⌘⇧Space on macOS, Ctrl+Shift+Space on Windows and Linux | Dashboard settings. Record another shortcut if it’s taken, or clear it to use the menu bar. |
| Completed tasks        | Visible                                                 | Center menu → **Hide completed**                                                            |
| Full screen            | On                                                      | Center menu → **Exit full screen**                                                          |

## Privacy and permissions

Saved tasks, preferences and undo history stay on this device. Drafts last while the dashboard is running. Quadrants uses Metrix.Bar’s local storage, app language, appearance and shortcut permissions. Metrix.Bar may download and cache interface icons. The dashboard requires no network access or account.

[Metrix.Bar](https://metrix.bar) · [Apache-2.0](LICENSE)

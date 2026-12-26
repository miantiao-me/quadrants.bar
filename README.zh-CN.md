# 四象限清单

[English](README.md)

Metrix.Bar 的全屏任务清单。重要的任务放在上方，紧急的任务放在左侧。

**[下载 quadrants.bar](dist/quadrants.bar?raw=1)**

<table>
  <tr>
    <td width="50%">
      <picture>
        <source media="(prefers-color-scheme: dark)" srcset="docs/board-zh-dark.webp">
        <source media="(prefers-color-scheme: light)" srcset="docs/board-zh-light.webp">
        <img src="docs/board-zh-light.webp" alt="四象限清单中的任务行高亮" width="520">
      </picture>
    </td>
    <td width="50%">
      <picture>
        <source media="(prefers-color-scheme: dark)" srcset="docs/menu-zh-dark.webp">
        <source media="(prefers-color-scheme: light)" srcset="docs/menu-zh-light.webp">
        <img src="docs/menu-zh-light.webp" alt="交点菜单中的「清理已完成」" width="520">
      </picture>
    </td>
  </tr>
</table>

## 开始使用

**预览版。** 已在 macOS 的 Metrix.Bar 0.6.2 实测。Windows 和 Linux 桌面验证待完成。

1. 在 Metrix.Bar 0.6.0 或更高版本中，选择「添加看板 → 导入 .bar」，打开下载的文件。
2. 点菜单栏图标，或在 macOS 按 **⌘⇧空格** 唤出清单。Windows 和 Linux 使用 **Ctrl+Shift+空格**。全屏时再按一次即可收起。首次打开时清单为空。

## 管理任务

- **新建**。点 **+**、任务文字右侧或列表下方的留白，按 **回车** 保存。
- **编辑或移动**。点任务文字编辑，拖动文字可排序或移到其他象限。也可从行尾菜单移动或删除任务，删除前会询问确认。
- **清理已完成**。点十字交点的 **···**，选择「清理已完成」，一次清理四个象限的完成项，包括已隐藏的任务。通过「撤销」或「撤销清理」可逐批恢复最近 10 次清理。若本次清理会永久删除最早一批任务，将先询问确认。若完成项已隐藏，点「显示已完成」即可查看。

| 按键                 | 操作                                     |
| -------------------- | ---------------------------------------- |
| **1–4**              | 在「先做」「计划」「委派」「搁置」中新建 |
| **↑ / ↓**            | 选择任务                                 |
| **空格**             | 勾选或取消勾选所选任务                   |
| **F2**               | 编辑所选任务                             |
| **Alt/Option + 1–4** | 将所选任务移到对应象限                   |
| **Esc**              | 关闭当前菜单、暂存草稿或收起清单         |

再次编辑同一任务或在同一象限新建时，可以接着写草稿。点输入框旁的 **×** 可放弃草稿。

## 设置

清单语言跟随 Metrix.Bar，深浅外观跟随系统。

| 设置                 | 默认                                                 | 更改位置                                                   |
| -------------------- | ---------------------------------------------------- | ---------------------------------------------------------- |
| 唤出或收起四象限清单 | macOS 为 ⌘⇧空格，Windows 和 Linux 为 Ctrl+Shift+空格 | 看板设置。快捷键冲突时可重新录制，清空后仍可从菜单栏打开。 |
| 已完成任务           | 显示                                                 | 交点菜单 →「隐藏已完成」                                   |
| 全屏                 | 开启                                                 | 交点菜单 →「退出全屏」                                     |

## 隐私与权限

已保存的任务、偏好和撤销记录都留在本机。草稿在看板运行期间保留。看板使用 Metrix.Bar 的本机存储、应用语言、外观和全局快捷键权限。Metrix.Bar 可能会下载并缓存界面图标。使用看板无需联网或登录。

[Metrix.Bar](https://metrix.bar) · [Apache-2.0 许可证](LICENSE)

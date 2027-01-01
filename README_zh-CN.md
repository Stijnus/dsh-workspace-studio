# 工作区工作室

[English](./README.md) · [中文](./README_zh-CN.md)

[![npm](https://img.shields.io/npm/v/dsh-workspace-studio?label=npm&color=blue)](https://www.npmjs.com/package/dsh-workspace-studio)
[![license](https://img.shields.io/npm/l/dsh-workspace-studio)](LICENSE)

整理 DeepSeek Harness 侧边栏：把工作区归入可折叠的分区，在分区之间拖动排序；
把会话移动到其他工作区；一次整理一个文件夹下的会话；删除已关闭的会话。

## 功能

- **工作区分区**：在原生 Workspaces 列表上方绘制可折叠的分区标题，支持拖动排序、
  图标与颜色、运行中会话计数，并保留原生搜索、重命名和展开会话。
- **AI 整理器**：后台调用当前配置的默认模型，合并相近分区、重命名、把工作区放到
  合适的位置；每次应用都有可查看的变更记录和逐次撤销。
- **移动会话**：会话 **…** 菜单中的 **移动到工作区…** 会把完整记录复制为绑定到目标
  工作区的新会话，并归档原会话，可恢复。
- **整理会话**：工作区 **…** 菜单中的 **整理会话…** 只针对该工作区生成预览，确认前
  不会改动任何内容。
- **删除会话**：已关闭的会话可在 **…** 菜单中永久删除，删除前会明确提示。
- **分支轨道**：分叉会话直接排列在父会话下方的轨道上，分支计数标签可折叠分支，
  且不会被其他侧边栏插件的覆盖层挡住。

## 安装

```sh
dsh plugin --profile <profile> add dsh-workspace-studio
```

> **当天发布的版本：** 直接 `add` 会跳过 24 小时内发布的版本——pnpm 的
> `minimumReleaseAge` 策略会解析到至少一天前发布的最新版。要安装刚宣布的
> 版本，请写明确切版本号；DSH 提示替换成旧版时给出的也是这条命令：
>
> ```sh
> dsh plugin --profile <profile> add dsh-workspace-studio@<version>
> ```

本地目录安装：侧边栏 → **Plugins** → **Add plugin** → 选择本目录，或：

```sh
dsh plugin --profile <profile> add /absolute/path/to/dsh-workspace-studio
```

新的浏览器部分可能需要刷新页面（⌘R）。卸载：

```sh
dsh plugin --profile <profile> remove dsh-workspace-studio
```

## 分区

点击 **Workspaces** 标题旁的铅笔按钮。编辑器有 **Sections** 和 **AI organizer**
两个标签页。新建配置文件默认没有分区；创建分区后保存到当前配置的
`plugin-data/dsh-workspace-studio/sections.json`。

只有在 **Group by → WorkSpace** 时才会绘制分区；**Workspace Tree** 和
**In one list** 保持原生布局。

## AI 整理器

自动整理默认开启，每 6 小时运行一次（可选 1、3、6、12 小时或每天）。只有侧边栏
（工作区标题、路径、工作区列表或分区方案）发生变化时才会调用模型，空闲时不消耗
token。**Run now** 可立即运行。**Keep Pinned untouched** 锁定 `Pinned` 分区。

每次应用的变更都会记录在 **Recent changes**，可撤销；日志保留最近 40 次，位于
`plugin-data/dsh-workspace-studio/organizer-log.json`。工作区标题、路径和分区方案会
发送给当前默认模型，其余数据留在本机。

## 插件页面：设置与最新发布

**我的插件 → 工作区工作室 → 设置** 显示与侧边栏 **AI organizer** 标签页相同的整理器
偏好：自动整理开关、检查间隔以及保留 `Pinned` 分区不变。它们通过同一条 Host 路由
保存到 `plugin-data/dsh-workspace-studio/organizer.json`；分区、图标和自动归位规则
仍在侧边栏用铅笔按钮编辑。

插件页右侧的 **Version information** 栏会在原生的当前版本、代码来源与包名下方显示
**Latest release** 卡片，把已安装版本与 npm 最新发布版本比较，并提供 **Check again**，
因此它会一直显示在设置旁边，而不是排在表单下方。有新版本时会显示版本号和 GitHub
发布链接。通过 `link:` 或本地检出安装的副本不会被自动替换，请更新检出或从 npm 安装
新版本。Host 路由 `GET /api/workspace-studio/version` 会请求 npm registry（回退到国内
镜像），成功结果缓存五分钟，并以状态值报告未发布或无法连接，而不是让页面报错；
**Check again** 会立即重新请求。

## 移动、整理与删除

- **Move to workspace…**：复制完整记录到目标工作区的新会话，并归档原会话。移动后
  会话获得新的 session ID；原日志留在原工作区，可取消归档。
- **Organize conversations…**：只考虑当前工作区中的会话及其文件夹内的未分组会话，
  先生成预览（CREATE / REUSE、移动或原地附加），确认后才执行。
- **Delete conversation…**：永久删除已关闭会话的日志，无法撤销；打开中的会话、
  子代理会话和未落盘的会话会被拒绝。

## 限制

- 分区是 DOM 层增强；宿主结构变化可能让分区层失效，但移动/删除操作不受影响。
- 分区只是视图层，不会改变宿主的 Workspace 注册表顺序。
- 移动和整理在 Host 线程中复制记录，超大记录会让请求耗时更长。
- 需要 DeepSeek Harness `>=0.4.0-rc.1 <0.5.0-0`。

## 迁移

本包是 `dsh-move-to-workspace` 和私有 `dsh-sidebar-sections` 插件的合并继任者。
GitHub 仓库已原地重命名，star、issue 和历史都保留。安装 `dsh-workspace-studio`
并移除旧插件即可；旧的 `dsh-sidebar-sections` 配置会在首次运行时复制到
`plugin-data/dsh-workspace-studio/`。旧 npm 包 `dsh-move-to-workspace` 已标记
弃用；仍可安装，但不再更新。

## 开发

```sh
npm test
npm pack --dry-run
```

## 许可证

MIT

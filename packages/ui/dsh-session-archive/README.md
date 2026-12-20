# @gavinc-cn/dsh-session-archive

在 DSH Web GUI **会话页顶部**（标题行、agent 模式标签右侧）新增一个 **「归档」按钮**，点击归档当前会话。

## 行为

- **一键归档**：点击按钮调用官方 `uiWorkspace.archiveSession(sessionId)`；成功后会话进入归档集合，
  主视图按官方逻辑清空，并显示顶部成功 toast（含「撤销」，6 秒后自动消失）；撤销调用官方
  `uiWorkspace.unarchiveSession(sessionId)`。其他失败显示本地化失败 toast（不暴露原始错误）。
- **运行中确认**：如果会话仍有进行中的工作，官方会以 `workspace/session-active` 拒绝；
  本插件弹出确认框列出将被停止的工作（进行中的回合 / 子智能体 / 后台任务 / 定时提醒），
  默认焦点在「取消」，用户点「停止并归档」后调用
  `uiWorkspace.archiveSession(sessionId, { stopActivity: true })`；失败在框内显示通用错误提示。
- **权限对齐**：按钮是否显示走官方槽注入的 `useSessionAccess(sessionId, "workspace/archiveSession")`，
  远程只读/受限访问下不显示。
- **不改官方组件**：只注册 `conversation.session.header.actions`（按钮）与 `shell.overlay`（确认框 + toast）
  两个官方槽；确认框/toast 样式与焦点/Escape/Tab 行为照官方 Modal/Toast 简化实现，只使用 `--dsw-alias-*` 主题 token，
  不 `require` 任何 `@deepseek-ai/dsh-client-ui-*` 包。

## 已知边界

- 本插件自己的 toast 不走官方 workspace 的 keyed toast 槽（只提供撤销与文字提示），因此不会出现官方的
  「筛选已归档会话」快捷动作；文案提示用户去侧栏「全部对话（显示已归档）」恢复。
- 归档是隐藏而不是删除；可在侧栏「全部对话（显示已归档）」/仅显示已归档筛选中取消归档。
- 仅提供归档，不提供取消归档按钮（官方侧栏与右键菜单已有）。

## 声明

- 纯浏览器组件：宿主半边是空 `apply()`，`dsh.client.platform` 为 `web`。
- 随 `@gavinc-cn/dsh-plugins-ui` 组合下发：UI bundle 第 13 行（默认启用），也是该 bundle 的
  `optionalDependencies` 之一；**新增行需要重组合宿主**（改一次 profile patch 可免重启，见
  `doc_ai/spec/bundles/bundle-composition.md`）。
- 设计文档：`doc_ai/spec/ui/session-archive.md`。

## 开发

```bash
node --test test/session-archive.spec.mjs   # 13 项单测：注册形状 / 控制器 / activity / store / 按钮 / 确认弹层 / toast
```

## License

MIT

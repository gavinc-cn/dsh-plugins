# @gavinc-cn/dsh-archived-sessions

在 DSH Web GUI **左侧栏**新增全局面板入口「归档」，点击后在主区域按归档先后倒序列出归档会话。

## 行为

- **入口与位置**：注册官方 `sidebar.panellist`（`id: archived-sessions`、`order: 20`，排在「插件」`0` 与「自动化任务」`10` 之后）与同 id 的 `main` keyed 槽；`main` 的非 `conversation` key 不绑定 Session，承载的是全局数据。
- **排序**：严格按官方 `archivedSessionIds` 的逆序排列（数组尾部最新 ⇒ 列表第一行最新）。恢复后再归档会重新追加到尾部，因此排到最前；排序不依赖、也不会被归档时刻或会话更新时间重排。
- **分页**：「近期」默认显示最新 **20** 条，可点「加载更多」每次再加载 20 条；列表行数变化时官方快照自动刷新。
- **行内容**：标题（空白会话显示「（空会话）」，无标题回落 session id）、项目（所属工作区标题，否则会话 `cwd` 最后一段，否则「未分组」）、归档时刻、取消归档按钮。
- **归档时刻**：宿主侧监听官方 `workspace/session-archived` 事件，把新归档会话的时刻原子写入 `<dsh home>/archived-sessions/archive-times.json`，浏览器通过 `GET /api/dsh-archived-sessions/times` 读取。插件启用前的旧归档没有记录，显示「早于记录开始」；再次归档会覆盖为该次的时刻。宿主未运行/文件损坏/请求失败时列表仍按官方归档顺序显示，时间行显示——不阻塞列表。
- **取消归档**：行内调用官方 `uiWorkspace.unarchiveSession(sessionId)`（成功后该行随官方快照更新消失）；按钮按官方 `useSessionAccess(sessionId, "workspace/unarchiveSession")` 门控，失败显示通用错误文案。
- **不做删除/清理**：DSH 官方没有 Session 删除 API（`dsh-client-ui-workspace` 明确「没有 Session 删除」）；本插件只做列表与取消归档，不直接删除会话日志、投影缓存或工作区引用。

## 边界

- 只注册官方槽位（`sidebar.panellist` + `main`），不改官方组件；只 `require('react')`，样式只用 `--dsw-alias-*` / `--dsw-*` 主题 token。
- 不写官方 `workspace.json`、会话日志或投影缓存；归档顺序自始至终来自官方 `useWorkspaces` 快照。
- 归档时刻文件属于本插件自有数据，移除本行不会删除它；如需彻底移除，可手动删除 `<dsh home>/archived-sessions/`。
- 归档会话不能直接打开（官方限制）；本面板只提供取消归档。
- **新增 bundle 行与宿主代码需要重启 DSH 宿主（或重组合）后生效**；浏览器内容变更才可热替换。

## 开发

```bash
node --test test/host.spec.mjs test/client.spec.mjs   # 宿主记录器/路由 + 浏览器面板/排序/分页/权限
```

## License

MIT

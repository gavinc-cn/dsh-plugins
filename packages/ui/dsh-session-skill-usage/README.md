# @gavinc-cn/dsh-session-skill-usage

在 DSH Web GUI **会话头部**新增「技能」标签页：按加载次序列出**本会话每一次** skill 加载，
一行一次，包含轮次、时间、名称、来源与状态。数据只来自会话事件，不新增宿主投影、不读 DOM、
不改官方组件。

## 行为

- 来源覆盖三类：模型工具调用（标准模式 `tool/call`）、PTC 子调用（`tool/ptc-dispatch-start`，
  本机会话基本都是这种）、以及用户 `/name` 直接加载（`user/message` 且
  `source.kind === 'skill-invocation'`）。
- 状态回填：工具/PTC 调用按配对键回填 `ok` / `error`，没有结果事件时显示「进行中」；
  用户 `/name` 是注入上下文、没有结果事件，状态固定「已注入」。
- 轮次：事件自带 `data.turn` 的直接取，其余（PTC 子调用与用户注入不带）沿用最近一次轮次。
- 打开标签页时用 `session.loadOlder()` 补全会话历史（最多 200 页），期间显示「正在读取更早的
  会话历史…」；随后实时刷新。
- **子代理会话不计入**：每个子代理会话有自己的 eventSource，主会话看不到它加载的 skill。

## 实现约束

- 只注册官方 `conversation.view` 槽的一条视图（`id: 'skills'`、`order: 45`，排在「统计」之后），
  官方槽找不到本条目时界面与原来一致。
- 事件窗口是分页的：只扫已加载窗口会看到 0 行（本会话实测 skill 都在最早一页），所以必须补历史。
- `loadOlder()` 推进的是共享会话窗口（与官方「统计」同做法），打开本页会让对话视图也拥有更长的
  已加载历史。
- 行 id == 包名短名 == 目录名（`dsh-session-skill-usage`）。

## 声明

- 宿主半边是空 `apply()`：纯浏览器组件，`dsh.client.platform` 为 `web`。
- 随 `@gavinc-cn/dsh-plugins-ui` 的组合下发：UI bundle 第 12 行（默认启用），也是该 bundle 的
  `optionalDependencies` 之一；**新增行需要重启宿主**（行集合是启动时读的），客户端内容改动可热替换。

## 开发

```bash
node --test test/skill-usage.spec.mjs   # 9 项单测：注册形状 / 三种来源 / 状态回填 / 轮次继承 / 补历史
```

## License

MIT

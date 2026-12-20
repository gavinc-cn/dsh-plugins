# dsh-plugins —— @gavinc-cn 的 DSH 插件集

[DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness)（DSH）的自研插件：**26 个组件包** +
**2 个 bundle** + **1 个聚合元包**。本仓库是这些插件源码的真源，npm 上的包由这里的
`packages/<分组>/<包>/` 逐个发布。

> **版本说明（2026-12-20，第 16 轮）**：新增组件包 `dsh-session-archive@0.1.0` —— 会话页顶部（标题行
> agent 模式标签右侧）新增「归档」按钮，一键归档当前会话；会话仍在运行时先弹确认框、列出活动，确认后
> 停止并归档，成功 toast 提供「撤销」。新增组件包 `dsh-archived-sessions@0.1.0` —— 左侧栏新增「归档」
> 全局面板，按官方归档顺序倒序列出归档会话（默认最近 20 条、可加载更多），宿主监听归档事件记录归档时刻
> （启用前的旧归档标「早于记录开始」），行内支持「取消归档」、不提供删除。`dsh-turn-labels@0.8.0` 适配
> DSH 0.3.0 的左侧轮次导航：常驻文字轨从右侧移到会话区左侧，修复多轮会话整条导航消失。
> `dsh-session-skill-usage@0.1.1` 把时间列扩展为本地 `YYYY-MM-DD HH:MM:SS`（补日期，不参与排序）。
> `dsh-plugins-ui@0.4.0` 接入第 13/14 行（14 个组件、两 bundle 合计 22 行）；聚合元包 `dsh-plugins@0.2.10`
> 把 UI 依赖抬到 `^0.4.0`。本文顶部的包数已同步更新。
>
> **版本说明（2026-11-28，第 15 轮）**：新增组件包 `dsh-session-skill-usage@0.1.0` —— 会话头部多出
> 一个「技能」标签页，按加载次序列出**本会话每一次** skill 加载（轮次 / 时间 / 名称 / 来源 / 状态）；
> 打开时用 `session.loadOlder()` 补全会话历史，数据只来自会话事件，不新增宿主投影、不改官方组件。
> `dsh-git-guard@0.1.2` 修复「引号不闭合的命令被无条件拦截」：先按文本粗判，避免误伤带英文撇号的
> bash 注释 / `echo` / heredoc。`dsh-plugins-ui@0.2.0` 接入第 12 行（12 个组件、两 bundle 合计 20 行）；
> 聚合元包 `dsh-plugins@0.2.9` 把 UI 依赖抬到 `^0.2.0`。本文顶部的包数已同步更新。
>
> **版本说明（2026-11-25，第 14 轮）**：`dsh-patch-ask-expand@0.1.3` 按 DSH 0.2.2-rc.5 的压缩形态重写
> 补丁锚点，恢复“提问行默认展开”；`dsh-turn-labels@0.7.0` 的回答行改以会话事件为主口径，提问行折叠时
> 也能显示回答；`dsh-plugins-ui@0.1.9` 把这两个组件的依赖下限分别抬到 `^0.1.3` / `^0.7.0`。
>
> 2026-11-23 新增 `dsh-deepseek-account@0.1.1`（DeepSeek 官方余额与本机全部会话的北京时间当日消费），
> 接入 UI bundle；`dsh-feishu@0.1.1` 缩小侧栏入口占用宽度。本文顶部的包数已同步更新。
> 2026-11-18 新增 `dsh-patch-unsent-session@0.1.0`（写过草稿的未发送会话保留在侧栏，标题取草稿首行）
> 与 `dsh-patch-draft-attachment@0.1.0`（草稿里的截图/图片/文件跨会话与刷新保留）；两者接入 UI
> bundle，后者升至 0.1.6、变为 10 行，两 bundle 合计 **18 行**。本文顶部的包数已同步更新。
> 2026-10-29 新增 `dsh-prompt-recall@0.1.0`（`ArrowUp` 召回上一条真人提问，2026-11-01 增加
> `ArrowDown` 恢复原草稿）与 `dsh-feishu@0.1.0`（飞书私聊桥）；2026-10-30 新增
> `dsh-session-live-metrics@0.1.0`（近 1 分钟速度与费用）；三者接入 UI bundle，后者升至 0.1.5、变为 8 行。
> 2026-11-01 `dsh-autocommit` 的行与依赖从运行时 bundle 迁出（并入 `@gavinc-cn/touchstone-dsh`）
> ⇒ 运行时 bundle 变为 8 行，两 bundle 合计 **16 行**。

## 装什么、怎么装

| 想要什么 | 装哪个 | 装完得到 |
|---|---|---|
| 全都要 | `@gavinc-cn/dsh-plugins` | 25 个包：22 个组件 + 2 个 bundle + 元包自身（靠 `dependencies` 传递） |
| 只要 UI 那 14 个 | `@gavinc-cn/dsh-plugins-ui` | 15 个包：14 个面向 Web GUI 的组件 + bundle |
| 只要运行时那 8 个 | `@gavinc-cn/dsh-plugins-runtime` | 9 个包：8 个宿主侧组件 + bundle |

> **版本说明（2026-11-24，第 13 轮）**：首发 `dsh-deepseek-account@0.1.1`，状态栏显示
> DeepSeek 官方 API 余额与本机全部会话的北京时间当日 token 费用估算；启动只扫描当天候选会话，
> 之后增量更新。`dsh-feishu@0.1.1` 将侧栏底部动作改为按内容收缩，避免挤占相邻动作；
> `dsh-plugins-ui@0.1.8` 接入第 11 行；`dsh-plugins@0.2.8` 更新组件计数。
>
> **版本说明（2026-11-20，第 12 轮）**：两个 bundle 的组件依赖从 `dependencies` 改为
> `optionalDependencies`（`dsh-plugins-ui@0.1.7` / `dsh-plugins-runtime@0.1.13`；聚合元包
> `dsh-plugins@0.2.7`）：镜像缺某个组件时 pnpm 只跳过那一个，bundle 本体与其余组件照常安装。
> 代价是「装成功 ≠ 组件都在」—— 缺失行启动时只 warning、面板显示 failed，补装缺失包并重启宿主
> 即可恢复。`scripts/check-bundles.mjs` 的判据同步改为 `optionalDependencies`。
>
> **版本说明（2026-11-18，第 11 轮）**：① 新增组件包 `dsh-patch-unsent-session@0.1.0` —— 让侧栏继续
> 显示「写过草稿但还没发送」的 blank 会话，行标题取草稿首个非空行：宿主侧启动时对官方
> `dsh-client-ui-workspace` 的 client bundle 打两处幂等文本补丁（`sessionVisible()`、
> `displayTitle()`），不改 Session、不改草稿格式、不发网络请求。② 新增组件包
> `dsh-patch-draft-attachment@0.1.0` —— 让 composer 草稿里的截图/图片/文件在切换会话、刷新页面后
> 还能还原：同样是宿主侧幂等文本补丁（目标 `dsh-client-ui-conversation`），附件字节额外落
> localStorage 索引 + IndexedDB。③ `dsh-plugins-ui@0.1.6`（10 行：加上述两行、依赖与卡片描述）。
> ④ 聚合元包 `dsh-plugins@0.2.6`（组件数文案更新为 18 行）。
>
> 两个补丁包与 `dsh-patch-ask-expand` 机制相同：写官方包源文件（保留 `.orig` 备份），锚点对不上
> 就只记日志、不影响 dsh 启动。**新增行需要重启宿主**（行集合是启动时读的）。

> **版本说明（2026-10-25，第 9 轮）**：① 新增组件包 `dsh-sandbox-whitelist@0.2.0` —— 多根沙箱
> provider（Linux bwrap/Landlock；Windows 官方 windows-acl 受限令牌 + 写 SID ACE）：顶替官方
> `- id: sandbox` 行，把项目根 + 白名单根 + 临时区变成执行层可写根，其余只读；**默认停用**，
> 启用必须成对停用官方 `sandbox` 行。② 新增组件包 `dsh-fs-whitelist@0.1.1` —— `write`/`edit` 的
> 白名单根（fs fence，不是内核边界；跨平台）：顶替官方 `- id: fs-sandbox` 行；**默认停用**，
> 启用必须成对停用官方 `fs-sandbox` 行（只停官方行不挂本包会让 read/read_image/write/edit
> 四个工具一起消失）。③ `dsh-path-rules@0.2.0`：新增 `staticGate`（`false` 时写判定交给执行层
> 多根件、本插件只留黑名单与审批学习），删除 `preemptiveWhitelistEscalation`。④
> `dsh-write-guard@0.3.2`：判不出写目标的脚本读内容交当前会话模型判定，judge 失败写诊断日志。
> ⑤ `dsh-dim-text@0.2.0`：插件页组件行里可选 **高 / 中 / 低** 三档亮度。⑥
> `dsh-plugins-runtime@0.1.11`（9 行：加两个 provider 行、退役 `dsh-readonly-guard`；依赖
> `dsh-path-rules ^0.2.0` / `dsh-write-guard ^0.3.1` / `dsh-sandbox-whitelist ^0.2.0` /
> `dsh-fs-whitelist ^0.1.1`）。⑦ `dsh-plugins-ui@0.1.2`（依赖 `dsh-dim-text ^0.2.0`）。
> ⑧ 聚合元包 `dsh-plugins@0.2.4`（组件数文案更新）。
>
> `dsh-readonly-guard` 自 2026-10-24 起从运行时 bundle 退役（行与依赖移除）：bash 只读判定已由
> 第五档 `dsh-path-rules`、第六档 `dsh-write-guard`（按写入目标判、更精准）与原生沙箱覆盖；包本体
> 仍在本仓库 `packages/runtime/dsh-readonly-guard/`、npm 上的 0.1.0 也仍可单独安装，只是新装
> `dsh-plugins-runtime` 不再带上它。两个 bundle 合计 **14 行**（UI 5 + 运行时 9），上表包数已按
> 新的树更新。
>
> **版本说明（2026-10-21，第 8 轮）**：新增组件包 `dsh-write-guard@0.1.0`（首发）—— 第六权限模式
> 「完全权限（拦截）」的逐调用写入闸门：读任意文件放行；项目内（会话工作区根）与白名单目录写直通；
> 越界写弹框并把目录自动学进白名单；静态判不出写目标的 `bash`/`pwsh` 交当前会话模型判定（safe →
> 放行，unsafe/unknown → 带理由问用户）。**只在预设身份为 `write-guard` 时介入**，其余档位零影响；
> 插件停用 = 完全不拦截。随之 `dsh-path-rules@0.1.3` 新增 `./analyze` 等 subpath exports（行为不变，
> 供 write-guard 复用判定链）、`dsh-plugins-runtime@0.1.5` 加入第 8 行（依赖范围提到 `^0.1.3` 与
> `^0.1.0`）、聚合元包 `dsh-plugins@0.2.3` 更新组件数文案。上表包数是本仓库当前代码的形态。
>
> **版本说明（2026-10-18，第 6 轮）**：`dsh-path-rules@0.1.1` 新增 `autoWhitelist` —— 用户批准一次
> 沙箱升权写入后，把该目录记进自动白名单，同目录后续的升权请求由插件自动放行、不再弹框
> （**默认关闭**；状态文件在 `<dsh home>/path-rules/auto-whitelist.json`，可用 `autoWhitelistFile`
> 覆盖）。`dsh-plugins-runtime@0.1.3` 的 README 同步记录该参数，对 `dsh-path-rules` 的依赖范围提到
> `^0.1.1`；聚合元包 `dsh-plugins@0.2.2` 内容未变、不重发。
>
> **版本说明（2026-10-19，第 7 轮）**：`dsh-path-rules@0.1.2` 起，路径规则档成为 `workspace-write`
> 的**超集**：判不出读写的命令不再命令级拒绝，默认透传给沙箱按运行时拦截（`unanalyzable: pass`）；
> 白名单目录的写入会预置升权、一次成功且不弹框（`preemptiveWhitelistEscalation`）；判不出的命令
> 会对命令文本做黑名单粗检（`opaqueBlacklistScan`，黑名单「读」的唯一兜底）。回滚：`unanalyzable: deny`
> + `preemptiveWhitelistEscalation: false`。`dsh-plugins-runtime@0.1.4` 的 README 同步记录上述默认值
> 与参数，对 `dsh-path-rules` 的依赖范围提到 `^0.1.2`；聚合元包 `dsh-plugins@0.2.2` 内容未变、不重发。
>
> **版本说明（2026-10-18）**：`dsh-plugins-runtime@0.1.2` / `dsh-plugins@0.2.2` 起，新增组件包
> `dsh-path-rules@0.1.0`（首发）—— ① 运行时 bundle 用 `dsh-path-rules`（第五权限模式「路径规则」的
> 逐调用闸门）替换职责重叠的 `sandbox-path-allowlist`，后者**合并退役**：行与依赖移除，包本体仍留在
> 仓库 `packages/runtime/sandbox-path-allowlist/` 作回滚真源、npm 上也可单独安装；② 随 bundle 下发的
> 组件仍是 12 个（UI 5 + 运行时 7），上表包数不变。
>
> **版本说明（2026-10-16）**：`dsh-plugins-ui@0.1.1` / `dsh-plugins-runtime@0.1.1` 起 ——
> ① `kanban-board` 不再随 UI bundle 下发；② `dsh-patch-ask-expand` 从运行时 bundle 移到 UI bundle
> （它同时 bump 到 0.1.2），UI bundle 对 `dsh-turn-labels` 的依赖范围随之提到 `^0.6.1`
> （`dsh-turn-labels@0.6.x` 新增「提问条目直接显示用户回答」）。上表的包数是本仓库当前代码的形态。

```bash
npm i @gavinc-cn/dsh-plugins          # 或者 pnpm add
```

> **装下来 ≠ 已启用。** 还要把 **bundle 包名**写进目标 profile 的 `dsh.profile.bundles`
> 与 `dependencies` 两处，然后**重启宿主**：`bundles` 清单是启动时读的，改完不重启不生效。
> `dependencies` 那处决定 Plugins 面板里是否显示这张卡片。

```jsonc
// <profile>/package.json
{
  "dsh": { "profile": { "bundles": ["@gavinc-cn/dsh-plugins-ui", "@gavinc-cn/dsh-plugins-runtime"] } },
  "dependencies": {
    "@gavinc-cn/dsh-plugins-ui": "^0.1.0",
    "@gavinc-cn/dsh-plugins-runtime": "^0.1.0"
  }
}
```

## 包里有什么

### `@gavinc-cn/dsh-plugins-ui`（14 个，面向 Web GUI）

| 组件 | 说明 |
|---|---|
| `dsh-dim-text` | 文字梯度整体调暗（插件页组件行里可选 **高 / 中 / 低** 三档；走官方 `ctx.theme.overrideTokens` 扩展点，仅深色模式） |
| `dsh-session-unread-persist` | 会话列表「已完成未查看」绿点持久化到 localStorage：刷新/重开浏览器后仍在，点开会话照常消失 |
| `dsh-turn-labels` | 把左侧轮次刻度轨换成常驻文字：每轮一行显示提问，当前轮高亮，hover 预览，点击跳转；提问条目直接显示用户回答（蓝色区分、hover 出完整问答，读不到回答时退回原版小横杠） |
| `dsh-sidebar-width-persist` | 左侧边栏拖动宽度持久化：刷新后仍是上次的宽度，收起再展开不丢 |
| `dsh-session-live-metrics` | 状态栏显示最近 1 分钟 decode 加权输出速度，以及当前主 session 按 DeepSeek 实际模型、缓存桶与峰谷时段估算的 token 费用（不汇总子代理、不含 Search/Fetch）；含宿主 projection，新增后需重启 |
| `dsh-deepseek-account` | 状态栏显示 DeepSeek 官方 API 余额与本机全部会话（含子代理）的北京时间当日 token 费用估算；启动只扫描当天候选会话，之后增量更新；含宿主 routes，新增后需重启 |
| `dsh-prompt-recall` | 当前会话空输入框按 `ArrowUp` 召回上一条真人提问的完整文本；召回后按 `ArrowDown` 恢复原草稿。不自动发送 |
| `dsh-feishu` | 飞书私聊桥（Host + client 同包）：面板扫码配置应用、一次性绑定码绑定 open_id、每用户独立 DSH 会话、文本/图片/文件入站、答复与云文档出站、飞书内提问/审批双通道；仅私聊且仅插件自建会话 |
| `dsh-patch-ask-expand` | 让 `ask_user_question` 那一行默认展开。**宿主侧实现**：启动时对官方 client bundle 打幂等文本补丁（保留 `.orig` 备份，锚点对不上就跳过） |
| `dsh-patch-unsent-session` | 让侧栏继续显示写过草稿但还没发送的 blank 会话，行标题取草稿首个非空行（超 48 字符截断）。宿主侧幂等文本补丁（目标 `dsh-client-ui-workspace` 的 `client.js`），只读侧栏已有的数据 |
| `dsh-patch-draft-attachment` | 让 composer 草稿里的截图/图片/文件在切换会话、刷新页面后还在：宿主侧幂等文本补丁（目标 `dsh-client-ui-conversation`），附件字节额外持久化到 localStorage 索引 + IndexedDB 并在会话重建时还原 |
| `dsh-session-skill-usage` | 会话头部新增「技能」标签页：按加载次序列出本会话每一次 skill 加载（轮次 / 时间 / 名称 / 来源 / 状态）；覆盖标准模式 `tool/call`、PTC 子调用与用户 `/name` 三类来源，打开时补全会话历史；时间列带本地日期（`YYYY-MM-DD HH:MM:SS`），行序按事件顺序 |
| `dsh-session-archive` | 会话页顶部「归档」按钮：点击归档当前会话；会话仍在运行时先弹确认框（列出活动），确认后停止并归档，成功 toast 提供「撤销」；按钮显隐走官方 `workspace/archiveSession` 权限 |
| `dsh-archived-sessions` | 左侧栏「归档」全局面板（Host + client 同包）：按官方归档顺序倒序显示归档会话（默认最近 20 条、可加载更多）；宿主监听归档事件记录归档时刻（旧归档标「早于记录开始」），行内「取消归档」复用官方接口；不提供删除 |

> 归属判据自 2026-10-15 起是**「面向谁」**：三个 `dsh-patch-*` 的实现都跑在宿主侧，但效果是
> 纯 GUI 观感 ⇒ 归 UI bundle，免得只想装 UI 包的人发现不了它们。

> `@gavinc-cn/kanban-board`（任务看板）**不随本 bundle 下发**：包还在本仓库
> `packages/ui/kanban-board/`、npm 上也可单独安装，但装 `dsh-plugins-ui` 不会带上它。
> 要用就在 profile 的 `cordis.patch.yml` 里手写一条 insert（面板里不会有行/开关）。

### `@gavinc-cn/dsh-plugins-runtime`（8 个，宿主侧）

| 组件 | 说明 |
|---|---|
| `dsh-superpowers-priming` | 会话重开时补注入一次 superpowers 开场说明；已有则跳过，避免重复占上下文 |
| `dsh-memory` | 跨会话记忆：首次 prompt 注入两级记忆索引，回合结束按限流提示写入（记忆根 `~/.agents/memory`） |
| `dsh-git-guard` | git 归属守卫：拦下缺 agent 前缀的 commit、越界的 reset/amend/branch/worktree/merge/tag/config 等写操作 |
| `dsh-file-guard` | 文件漂移守卫：每轮收尾比对「本会话写过的文件」与磁盘，发现被外部覆盖/回退时提示（不自动改回） |
| `dsh-path-rules` | 第五权限模式「路径规则」的逐调用闸门：项目内可读写 / 项目外读允许·写审批 / 白名单直通 / 黑名单读写都审批 / bash·pwsh 只读放行；只在预设身份为 `path-rules` 时介入（2026-10-17 起承接退役的 `sandbox-path-allowlist` 白名单能力；2026-10-18 起 `autoWhitelist` 可把用户批准的升权写入目录自动记入白名单） |
| `dsh-write-guard` | 第六权限模式「完全权限（拦截）」的逐调用写入闸门：读任意文件 / 项目内 / 白名单写入直通；越界写入弹框确认并自动学习白名单；判不出的 `bash`·`pwsh` 交当前会话模型判定。只在预设身份为 `write-guard` 时介入（2026-10-21 新增），其余档位零影响；**插件停用 = 完全不拦截** |
| `dsh-sandbox-whitelist` | 多根沙箱 provider（方案 C）：顶替官方 `- id: sandbox` 行，把项目根 + 白名单根 + 临时区变成执行层可写根（Linux bwrap/Landlock；Windows 官方 windows-acl 受限令牌 + 写 SID ACE），其余只读；**默认停用**，启用必须成对停用官方 `sandbox` 行 |
| `dsh-fs-whitelist` | `write`/`edit` 的白名单根（fs fence，不是内核边界；跨平台）：顶替官方 `- id: fs-sandbox` 行，把白名单目录与自动学习白名单接进可写根；**默认停用**，启用必须成对停用官方 `fs-sandbox` 行（只停官方行不挂本包会让 read/read_image/write/edit 一起消失） |

> `@gavinc-cn/dsh-readonly-guard`（bash 只读闸门）**2026-10-24 起从运行时 bundle 退役**：
> 它判「命令像不像写操作」、不认预设身份、包内默认停用；bash 只读判定已由第五档
> `dsh-path-rules`、第六档 `dsh-write-guard`（按写入目标判、更精准）与原生沙箱覆盖，且它判
> 「非只读」时不调用 `next()`、会短路其后注册的闸门。包本体与 npm 上的 0.1.0 仍保留，可在
> profile 手写 insert 单独挂。

> `@gavinc-cn/dsh-autocommit`（自动提交守卫）**2026-11-01 起从本 bundle 迁出**：它属于
> Touchstone 的产品行为（看板卡片一轮结束/挂起时把本会话改动落成提交），已并进
> `@gavinc-cn/touchstone-dsh` 的 bundle patch 第二行（`id: dsh-autocommit`，
> `name: "@gavinc-cn/touchstone-dsh/autocommit"`）。**同一个行 id 全树只能出现一次**，
> 两边都带会判 `unaddressable` 并双份拦截；包本体与 npm 上的 0.1.2 仍保留，可在 profile
> 手写 insert 单独挂。

### `@gavinc-cn/dsh-plugins`（聚合元包）

自身**不是 bundle**（不含任何配置行，没有 `dsh.bundle`），只把上面两个 bundle 一起装上。
**不要把它写进 `dsh.profile.bundles`** —— 它没有 patch 层，宿主会判 `declares no dsh.bundle` 并跳过该层。

## 几个概念（别混）

| 概念 | 是什么 | 谁决定 |
|---|---|---|
| **包**（package） | npm 发布单位，一个目录一个 `package.json` | 本仓库 `packages/<分组>/<包>/` |
| **组件**（行） | Plugins 面板里某张 bundle 卡片内的一个独立开关 | 该 bundle 包 `cordis.patch.yml` 里的一条 `- insert:` |
| **整包开关** | 某个 bundle 是否参与组合 | profile `dsh.profile.bundles` |
| **行状态** | 某组件在本 profile 开/关 + 机器相关 config | profile 的 `cordis.patch.yml` 覆盖行（只写 `- id:`，不写 `insert`/`name`） |

## 目录结构

```
packages/
  ui/          15 个面向 Web GUI 的组件包（7 个纯浏览器组件；其中 dsh-feishu、
              dsh-session-live-metrics、dsh-deepseek-account 与 dsh-archived-sessions 为 Host + client 同包；3 个 dsh-patch-* 宿主侧实现；
              kanban-board 不随 bundle 下发）
  runtime/     11 个宿主（node）侧组件包（sandbox-path-allowlist、dsh-readonly-guard 与
               dsh-autocommit 不随本 bundle 下发）
  bundles/     dsh-plugins-ui（UI 14 行）/ dsh-plugins-runtime（运行时 8 行）/ dsh-plugins（聚合元包）
scripts/
  deploy-to-dsh.sh     把仓库铺到 dsh 实际加载的「共享活副本」~/.dsh/profiles/node_modules/@gavinc-cn/
  check-bundles.mjs    结构校验：行 id 全局唯一、行 ∈ optionalDependencies、目录名 = 包名短名
```

## 本地开发

```bash
node scripts/check-bundles.mjs               # 结构校验（改完 patch/依赖先跑它）
bash scripts/deploy-to-dsh.sh --dry-run      # 看会改哪些文件
bash scripts/deploy-to-dsh.sh                # 铺到共享活副本（patch 层热重载，无需重装/重启）
```

`--prune` 才删除「共享副本里有、仓库里没有」的文件（默认只报告不删）。

## 注意事项

1. **同一个行 id 在整棵组合树里只能出现一次**：profile 不要再 `insert` 一个 bundle 已经
   `insert` 的 id —— 同 id 两行会被判成 `unaddressable`，面板里既没开关也拨不动（且不报错）。
   要改行状态/config，只写不带 `insert`、不带 `name` 的覆盖行。`scripts/check-bundles.mjs` 会拦这类冲突。
2. **bundle 包名必须同时写进 profile 的 `dsh.profile.bundles` 与 `dependencies`**：前者决定是否作为
   配置层加载，后者决定面板里卡片是否显示（客户端按 `installed` 过滤，只看 `dependencies`）。
3. **`disabled` 的极性与直觉相反**：`disabled: true` = 停用，`disabled: false` = 启用。
4. **包间依赖写普通 semver**（如 `^0.1.0`），不要用 `workspace:` 协议。
5. **不要在 profile 目录里跑 `pnpm install`**：bundle 的组件依赖（`optionalDependencies`）会把组件包下载成 profile
   自己的副本（`<profile>/node_modules/@gavinc-cn/*`），按 Node 解析顺序盖住共享活副本里你改的那份源码。
6. 面板上组件行的标题/说明来自**组件包自己**的 `locale/*.json`，卡片标题/描述来自 **bundle 包**的
   `locale/*.json`；宿主每次列举都实时读盘（2026-10-15 实测）⇒ 改 `locale` 后刷新面板即可。

## 发布

顺序有硬依赖：**26 个组件包先发 → 两个 bundle → 聚合元包**（先发后面的会让别人 `pnpm add` 时解析失败；
其中 `dsh-sandbox-whitelist` 必须先于 `dsh-fs-whitelist`（后者依赖前者的 `./roots` subpath），
`dsh-path-rules` 必须先于 `dsh-write-guard`（依赖它的 subpath exports）与运行时 bundle；
两个 provider 是运行时 bundle 第 7/8 行的依赖，也须在 bundle 之前发）。

```bash
npm publish <tarball> --registry=https://registry.npmjs.org --access public
```

包内 `publishConfig` 已固化 registry 与 `access: public`；包之间的依赖一律写普通 semver
（`workspace:` 协议只在 pnpm 下会被改写，npm 解析不了）。发布前先跑 `node scripts/check-bundles.mjs`，
确认行 id 全局唯一、每行都写进了对应 bundle 的 `optionalDependencies`。

## 相关文档

各包自己的 README 见 `packages/<分组>/<包>/README.md`（也是随 npm 发布的那份）。

## License

MIT

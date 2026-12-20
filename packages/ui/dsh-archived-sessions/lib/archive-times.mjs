// @gavinc-cn/dsh-archived-sessions —— 归档时刻记录器（宿主半边）
//
// 目的：DSH 的 workspace.json 只保存归档顺序（archivedSessionIds），不保存归档时刻。
//       宿主侧监听官方 workspace/session-archived 事件，把新归档会话的归档时刻持久化到
//       插件自有文件，供浏览器侧「归档」面板展示；排序始终使用官方的 archivedSessionIds 逆序。
// 设计约束：
//   - 只记录插件启用后的归档事件；启用前的旧归档没有记录，界面显示「早于记录开始」；
//   - 事件监听器绝不能把异常抛回官方归档流程；持久化失败只告警并保留内存记录；
//   - 写入使用临时文件 + rename 原子替换，并按顺序排队，避免并发归档时丢失记录；
//   - 不修改官方 workspace.json / 会话日志 / 投影缓存，本文件是纯附属记录。
// 已知边界：DSH 不保存归档时刻，本记录不能还原启用前的归档时间；文件损坏时重新开始记录。
// 移除方式：停用本行后文件保留；如需彻底移除，删除 <dsh home>/archived-sessions/ 目录即可。

import { mkdir, readFile, rename, writeFile } from 'node:fs/promises'
import { homedir } from 'node:os'
import { dirname, join } from 'node:path'

export const ARCHIVE_TIMES_VERSION = 1
export const ARCHIVE_TIMES_DIR = 'archived-sessions'
export const ARCHIVE_TIMES_FILE = 'archive-times.json'

/**
 * 解析 DSH home：优先宿主注入的 `dshHomePath` 服务，其次 `$DSH_HOME`，最后 `~/.dsh`。
 * 与 dsh-write-guard / dsh-path-rules 的解析口径保持一致；任一来源不可用都继续回退。
 *
 * @param {object|null|undefined} ctx 插件上下文（只需 `ctx.get`；可为空）
 * @returns {string} DSH home 路径（非空）
 */
export function resolveDshHome(ctx) {
  const get = ctx?.get
  if (typeof get === 'function') {
    try {
      const provider = get.call(ctx, 'dshHomePath')
      if (typeof provider === 'function') {
        const home = provider()
        if (typeof home === 'string' && home.trim().length > 0) return home.trim()
      }
    } catch {
      // 宿主服务不可用 ⇒ 走环境变量/默认目录回退。
    }
  }
  const fromEnv = typeof process.env.DSH_HOME === 'string' ? process.env.DSH_HOME.trim() : ''
  if (fromEnv.length > 0) return fromEnv
  return join(homedir(), '.dsh')
}

/**
 * 插件自有归档时刻文件路径：`<dsh home>/archived-sessions/archive-times.json`。
 *
 * @param {object|null|undefined} ctx 插件上下文
 * @returns {string} 文件绝对路径
 */
export function archiveTimesPath(ctx) {
  return join(resolveDshHome(ctx), ARCHIVE_TIMES_DIR, ARCHIVE_TIMES_FILE)
}

/**
 * 解析持久化 JSON：格式损坏返回 null；不可用的单条记录丢弃。
 *
 * @param {string} text 文件内容
 * @returns {{ since: number|null, archivedAt: Map<string, number> }|null}
 */
export function parseArchiveTimes(text) {
  let parsed
  try {
    parsed = JSON.parse(text)
  } catch {
    return null
  }
  if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) return null
  const since = Number.isFinite(parsed.since) ? parsed.since : null
  const archivedAt = new Map()
  const raw = parsed.archivedAt
  if (raw !== null && typeof raw === 'object' && !Array.isArray(raw)) {
    for (const [sessionId, value] of Object.entries(raw)) {
      if (typeof sessionId === 'string' && sessionId.length > 0 && Number.isFinite(value)) {
        archivedAt.set(sessionId, value)
      }
    }
  }
  return { since, archivedAt }
}

/**
 * 创建归档时刻记录器。
 *
 * @param {object} options 选项
 * @param {string} options.filePath 持久化文件路径
 * @param {() => number} [options.now] 时钟（测试注入）
 * @param {(message: string, error?: unknown) => void} [options.warn] 告警出口
 * @param {object} [options.fs] 可替换的 fs 方法（测试注入；缺省用 node:fs/promises）
 * @returns {{ load: () => Promise<void>, record: (sessionId: string) => void, snapshot: () => { since: number|null, archivedAt: Record<string, number> }, flush: () => Promise<void>, dispose: () => Promise<void> }}
 */
export function createArchiveTimeRecorder({
  filePath,
  now = () => Date.now(),
  warn = (message, error) => console.warn(message, error),
  fs = { mkdir, readFile, rename, writeFile },
} = {}) {
  if (typeof filePath !== 'string' || filePath.length === 0) {
    throw new TypeError('archive-time recorder: filePath 不能为空')
  }
  let since = null
  const archivedAt = new Map()
  let disposed = false
  let persisting = false
  let dirty = false
  let persistChain = Promise.resolve()
  let tempSeq = 0

  /** 当前内存快照；返回普通对象以便路由 JSON 序列化。 */
  function snapshot() {
    return { since, archivedAt: Object.fromEntries(archivedAt) }
  }

  /** 开始一次串行持久化；期间新记录只置 dirty，由同一循环写入最新快照。 */
  function schedulePersist() {
    if (disposed) return
    dirty = true
    if (persisting) return
    persisting = true
    persistChain = persistChain.then(async () => {
      while (dirty) {
        dirty = false
        const body = JSON.stringify({
          version: ARCHIVE_TIMES_VERSION,
          since,
          archivedAt: Object.fromEntries(archivedAt),
        }) + '\n'
        const temp = filePath + '.tmp-' + String(process.pid) + '-' + String(++tempSeq)
        try {
          await fs.mkdir(dirname(filePath), { recursive: true })
          await fs.writeFile(temp, body, { encoding: 'utf8', mode: 0o600 })
          await fs.rename(temp, filePath)
        } catch (error) {
          warn('[dsh-archived-sessions] 写入归档时间文件失败', error)
        }
      }
      persisting = false
    })
  }

  /** 读取持久化记录；文件不存在/损坏时从当前时刻开始记录并落盘初始文件。 */
  async function load() {
    let text
    try {
      text = await fs.readFile(filePath, 'utf8')
    } catch (error) {
      if (error?.code !== 'ENOENT') warn('[dsh-archived-sessions] 读取归档时间文件失败', error)
      since = now()
      archivedAt.clear()
      schedulePersist()
      return
    }
    const parsed = parseArchiveTimes(text)
    if (parsed === null) {
      warn('[dsh-archived-sessions] 归档时间文件格式异常，重新开始记录', new Error('invalid archive-times.json'))
      since = now()
      archivedAt.clear()
      schedulePersist()
      return
    }
    since = parsed.since === null ? now() : parsed.since
    archivedAt.clear()
    for (const [sessionId, archivedAtMs] of parsed.archivedAt) archivedAt.set(sessionId, archivedAtMs)
  }

  /** 记录一个会话刚被归档；重复归档/重新归档会覆盖为该次时刻。 */
  function record(sessionId) {
    if (disposed) return
    if (typeof sessionId !== 'string' || sessionId.length === 0) return
    archivedAt.set(sessionId, now())
    schedulePersist()
  }

  /** 等待已排队写入完成（测试/卸载时使用）。 */
  async function flush() {
    await persistChain
  }

  /** 标记卸载并等待进行中的写入收口；之后的 record 不再生效。 */
  async function dispose() {
    disposed = true
    await persistChain
  }

  return { load, record, snapshot, flush, dispose }
}

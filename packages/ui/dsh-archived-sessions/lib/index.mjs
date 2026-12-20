// @gavinc-cn/dsh-archived-sessions —— 宿主入口
//
// 目的：监听官方 workspace/session-archived 事件，记录新归档会话的归档时刻，并通过
//       owner-only 路由把时间表提供给浏览器侧「归档」面板。
// 生效链路：UI bundle 行 → 宿主加载本入口 → recorder 读取/写入 <dsh home>/archived-sessions/archive-times.json
//           → 监听 workspace/session-archived → 浏览器 GET /api/dsh-archived-sessions/times。
// 设计约束：监听器内自吞异常，绝不阻断官方归档；路由/时间文件失败只告警，面板仍可显示列表
//           （旧/缺失时间显示为「早于记录开始」）；不读写官方归档集合，排序仍由官方数组决定。
// 卸载：ctx.effect 清理移除事件监听、路由与进行中的写入。

import { archiveTimesPath, createArchiveTimeRecorder } from './archive-times.mjs'
import { registerArchivedSessionRoutes } from './routes.mjs'

export const name = 'dsh-archived-sessions'
export const inject = ['connection']

/**
 * 创建记录器、加载已有时间表、注册事件监听与查询路由。
 *
 * @param {object} ctx 宿主 Cordis 上下文
 * @param {object} [config] 插件配置（当前无配置项）
 * @returns {Promise<void>}
 */
export async function apply(ctx, config = {}) {
  const recorder = createArchiveTimeRecorder({ filePath: archiveTimesPath(ctx) })
  await recorder.load()

  let disposeRoutes = () => {}
  try {
    disposeRoutes = registerArchivedSessionRoutes(ctx, recorder)
  } catch (error) {
    console.warn('[dsh-archived-sessions] 注册归档时间路由失败', error)
  }

  let disposeListener = () => {}
  try {
    disposeListener = ctx.on('workspace/session-archived', (payload) => {
      try {
        recorder.record(payload?.sessionId)
      } catch (error) {
        console.warn('[dsh-archived-sessions] 记录归档时刻失败', error)
      }
    })
  } catch (error) {
    console.warn('[dsh-archived-sessions] 监听归档事件失败', error)
  }

  await ctx.effect(async () => async () => {
    try {
      disposeListener?.()
    } catch {
      // 清理异常不影响后续清理。
    }
    try {
      disposeRoutes()
    } catch {
      // 清理异常不影响后续清理。
    }
    try {
      await recorder.dispose()
    } catch {
      // 卸载时写入失败只静默收口。
    }
  }, 'dsh-archived-sessions: recorder')
}

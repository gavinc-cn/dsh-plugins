// @gavinc-cn/dsh-archived-sessions —— 归档时刻查询路由（宿主半边）
//
// 目的：把宿主侧记录器内存中的 { since, archivedAt } 暴露给同源浏览器面板。
// 设计约束：owner-only 精确路由（与 dsh-deepseek-account 同用 ctx.connection.fetch.register）；
// 响应禁止缓存，只返回会话 id → 毫秒时间戳，不含日志正文或凭据；
// 注册失败由调用方决定是否告警，本模块在部分注册失败时逆序清理已注册项。

export const ARCHIVED_SESSIONS_ROUTE_PATHS = Object.freeze({
  times: '/api/dsh-archived-sessions/times',
})

/** 生成禁止缓存的 JSON 响应。 */
function json(body, status = 200) {
  return Response.json(body, { status, headers: { 'cache-control': 'no-store' } })
}

/**
 * 注册归档时刻查询路由。
 *
 * @param {object} ctx 宿主上下文，需要 `ctx.connection.fetch.register`
 * @param {{ snapshot: () => { since: number|null, archivedAt: Record<string, number> } }} recorder 记录器
 * @returns {() => void} 幂等清理器
 */
export function registerArchivedSessionRoutes(ctx, recorder) {
  const register = ctx?.connection?.fetch?.register
  if (typeof register !== 'function') throw new TypeError('ctx.connection.fetch.register 不可用')
  const disposers = []
  try {
    disposers.push(register({
      path: ARCHIVED_SESSIONS_ROUTE_PATHS.times,
      methods: ['GET'],
      requestBody: 'buffered',
      fetch: async () => json({ ok: true, ...recorder.snapshot() }),
    }))
  } catch (error) {
    for (const dispose of disposers.reverse()) dispose?.()
    throw error
  }
  let disposed = false
  return () => {
    if (disposed) return
    disposed = true
    for (const dispose of disposers.reverse()) dispose?.()
  }
}

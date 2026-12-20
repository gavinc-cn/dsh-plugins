// @gavinc-cn/dsh-archived-sessions —— 浏览器半（CJS 工厂格式，由客户端模块加载器加载）
//
// 目的：在左侧栏新增全局面板入口「归档」，点击后主区域显示归档会话列表：
//   - 按官方 archivedSessionIds 的逆序排列（尾部最新 ⇒ 列表第一行最新），不按时间重排；
//   - 默认显示最近 20 条，可「加载更多」；
//   - 归档时刻由宿主侧记录器提供（GET /api/dsh-archived-sessions/times），缺失的旧归档显示「早于记录开始」；
//   - 每行提供「取消归档」，复用官方 uiWorkspace.unarchiveSession；无删除/清理能力。
// 设计约束：
//   - 只注册官方 sidebar.panellist 与 main keyed 槽（与「插件」「自动化任务」面板同模式），不改官方组件；
//   - main 的非 conversation key 不绑定 Session，属于全局数据；
//   - 不 require 任何官方 client 包，只 require react；样式只用 --dsw-alias-* / --dsw-* 主题 token；
//   - 列表顺序只依赖官方 archivedSessionIds；宿主时间表只负责展示，不参与排序。
// 已知边界：DSH 官方不保存归档时刻；本面板显示的归档时刻仅覆盖宿主机记录器启用后的归档事件；
//           归档会话不能直接打开（官方限制），本面板只提供取消归档。
// 移除方式：在 Plugins 面板停用本行；宿主侧时间文件 <dsh home>/archived-sessions/archive-times.json 保留。

window.__ModuleLoader__.load({
  id: '@gavinc-cn/dsh-archived-sessions',
  factory: (require) => {
    var module = { exports: {} }
    var exports = module.exports
    Object.defineProperty(exports, Symbol.toStringTag, { value: 'Module' })

    const React = require('react')
    const h = React.createElement
    const NS = 'archived-sessions'
    const PANEL_ID = 'archived-sessions'
    const PAGE_SIZE = 20
    const PATHS = { times: '/api/dsh-archived-sessions/times' }

    const zh = {
      'panel.label': '归档',
      'page.title': '近期归档',
      'page.subtitle': '共 {count} 个归档会话，按归档时间倒序排列',
      'page.note': '归档时间自 {since} 起记录；更早的归档显示“早于记录开始”。',
      'page.empty': '暂无归档会话',
      'times.failed': '归档时间暂不可用，列表仍按归档顺序显示',
      'row.blank': '（空会话）',
      'row.ungrouped': '未分组',
      'row.timeUnknown': '早于记录开始',
      'row.timeUnknownTitle': '该会话归档于开启归档时间记录之前',
      'row.unarchive': '取消归档',
      'row.unarchiveAria': '取消归档“{title}”',
      'row.unarchiving': '正在取消归档…',
      'list.loadMore': '加载更多（还有 {remaining} 条）',
      'action.failed': '取消归档失败，请重试',
    }
    const en = {
      'panel.label': 'Archive',
      'page.title': 'Recently archived',
      'page.subtitle': '{count} archived sessions, newest archive first',
      'page.note': 'Archive times are recorded from {since}; older archives show “Before recording began”.',
      'page.empty': 'No archived sessions',
      'times.failed': 'Archive times are unavailable; the list still follows archive order.',
      'row.blank': '(Empty session)',
      'row.ungrouped': 'Ungrouped',
      'row.timeUnknown': 'Before recording began',
      'row.timeUnknownTitle': 'This session was archived before archive-time recording started',
      'row.unarchive': 'Unarchive',
      'row.unarchiveAria': 'Unarchive “{title}”',
      'row.unarchiving': 'Unarchiving…',
      'list.loadMore': 'Load more ({remaining} remaining)',
      'action.failed': 'Unarchive failed. Please try again.',
    }

    // 全局面板样式：只引用主题 token，深浅色自动跟随；窄屏时行改为纵向排列。
    const PAGE_CSS = [
      '.dsh-archived-sessions-page {',
      '  box-sizing: border-box;',
      '  height: 100%;',
      '  overflow: auto;',
      '  padding: 28px clamp(24px, 4vw, 48px) 48px;',
      '  color: var(--dsw-alias-label-primary);',
      '}',
      '.dsh-archived-sessions-inner { max-width: 880px; margin: 0 auto; }',
      '.dsh-archived-sessions-header { display: flex; align-items: flex-start; justify-content: space-between; gap: 16px; }',
      '.dsh-archived-sessions-title { margin: 0; font-size: 20px; line-height: 28px; font-weight: 600; }',
      '.dsh-archived-sessions-subtitle { margin: 4px 0 0; color: var(--dsw-alias-label-tertiary); font-size: 13px; line-height: 20px; }',
      '.dsh-archived-sessions-note { margin: 10px 0 0; color: var(--dsw-alias-label-tertiary); font-size: 12px; line-height: 18px; }',
      '.dsh-archived-sessions-error { margin: 10px 0 0; color: var(--dsw-alias-state-error-primary); font-size: 12px; line-height: 18px; }',
      '.dsh-archived-sessions-list { list-style: none; margin: 20px 0 0; padding: 0; border: 1px solid var(--dsw-alias-border-l1); border-radius: var(--dsw-radius-lg); background: var(--dsw-alias-bg-layer-1); overflow: hidden; }',
      '.dsh-archived-sessions-row { display: flex; align-items: center; gap: 16px; padding: 12px 16px; }',
      '.dsh-archived-sessions-row + .dsh-archived-sessions-row { border-top: 1px solid var(--dsw-alias-border-l1); }',
      '.dsh-archived-sessions-row-main { display: flex; flex-direction: column; gap: 2px; min-width: 0; flex: 1; }',
      '.dsh-archived-sessions-row-title { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 14px; line-height: 20px; }',
      '.dsh-archived-sessions-row-meta { display: flex; align-items: center; gap: 6px; min-width: 0; color: var(--dsw-alias-label-tertiary); font-size: 12px; line-height: 18px; }',
      '.dsh-archived-sessions-row-project { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }',
      '.dsh-archived-sessions-sep { flex: none; }',
      '.dsh-archived-sessions-time { flex: none; font-variant-numeric: tabular-nums; }',
      '.dsh-archived-sessions-time-unknown { flex: none; cursor: help; }',
      '.dsh-archived-sessions-unarchive, .dsh-archived-sessions-load-more {',
      '  box-sizing: border-box;',
      '  height: 28px;',
      '  padding: 0 10px;',
      '  border: 1px solid var(--dsw-alias-border-l3);',
      '  border-radius: var(--dsw-radius-sm);',
      '  background: transparent;',
      '  color: var(--dsw-alias-label-secondary);',
      '  font: inherit;',
      '  font-size: 12px;',
      '  line-height: 18px;',
      '  white-space: nowrap;',
      '  cursor: pointer;',
      '}',
      '.dsh-archived-sessions-unarchive { flex: none; }',
      '@media (hover: hover) {',
      '  .dsh-archived-sessions-unarchive:hover:not(:disabled), .dsh-archived-sessions-load-more:hover:not(:disabled) { background: var(--dsw-alias-interactive-bg-hover); color: var(--dsw-alias-label-primary); }',
      '}',
      '.dsh-archived-sessions-unarchive:focus-visible, .dsh-archived-sessions-load-more:focus-visible { outline: var(--dsw-focus-ring-width) solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary)); outline-offset: -2px; }',
      '.dsh-archived-sessions-unarchive:disabled, .dsh-archived-sessions-load-more:disabled { cursor: not-allowed; opacity: 0.55; }',
      '.dsh-archived-sessions-more { display: flex; justify-content: center; margin-top: 16px; }',
      '.dsh-archived-sessions-empty { display: flex; flex-direction: column; align-items: center; gap: 10px; margin-top: 40px; padding: 32px 16px; border: 1px dashed var(--dsw-alias-border-l2); border-radius: var(--dsw-radius-lg); color: var(--dsw-alias-label-tertiary); font-size: 13px; line-height: 20px; text-align: center; }',
      '.dsh-archived-sessions-empty svg { color: var(--dsw-alias-label-caption); }',
      '@media (max-width: 560px) {',
      '  .dsh-archived-sessions-row { align-items: flex-start; flex-direction: column; gap: 8px; }',
      '  .dsh-archived-sessions-unarchive { align-self: flex-end; }',
      '}',
    ].join('\n')

    /**
     * 把官方归档集合倒序：archivedSessionIds 尾部最新，列表需要最新在前。
     * 排序只依赖这个数组，不能用宿主记录的归档时刻或会话更新时间重排。
     * @param {unknown} archivedSessionIds - 官方 WorkspaceSnapshot.archivedSessionIds
     * @returns {string[]} 新数组（不修改官方快照）
     */
    function orderArchivedIds(archivedSessionIds) {
      if (!Array.isArray(archivedSessionIds)) return []
      return archivedSessionIds
        .filter((sessionId) => typeof sessionId === 'string' && sessionId.length > 0)
        .slice()
        .reverse()
    }

    /** 取路径最后一段，用作未注册工作区会话的项目名兜底。 */
    function basenameOf(path) {
      if (typeof path !== 'string' || path.length === 0) return ''
      const parts = path.split(/[\\/]+/).filter((part) => part.length > 0)
      return parts.length > 0 ? parts[parts.length - 1] : ''
    }

    /**
     * 把官方归档集合与客户端目录/工作区快照拼成列表行。
     * 标题缺失时回落到 session id；空白会话保留（由组件显示为「（空会话）」）；
     * 项目名优先取所属工作区标题，其次取会话 cwd 最后一段，都没有时由组件显示「未分组」。
     * @param {unknown} archivedSessionIds - 官方归档顺序（尾最新）
     * @param {object|null|undefined} workspaceSnapshot - useWorkspaces 快照
     * @param {object|null|undefined} sessionsById - useSessions 的 byId
     * @param {object|null|undefined} archivedAt - 宿主返回的 id → 毫秒时间表
     * @returns {Array<{sessionId: string, title: string, blank: boolean, project: string, archivedAt: number|null}>}
     */
    function buildArchiveRows(archivedSessionIds, workspaceSnapshot, sessionsById, archivedAt) {
      const ids = orderArchivedIds(archivedSessionIds)
      const workspaceBySession = new Map()
      const workspaces = Array.isArray(workspaceSnapshot?.items) ? workspaceSnapshot.items : []
      for (const workspace of workspaces) {
        if (workspace === null || typeof workspace !== 'object' || !Array.isArray(workspace.sessionIds)) continue
        for (const sessionId of workspace.sessionIds) {
          if (!workspaceBySession.has(sessionId)) workspaceBySession.set(sessionId, workspace)
        }
      }
      const times = archivedAt !== null && typeof archivedAt === 'object' ? archivedAt : {}
      const sessions = sessionsById !== null && typeof sessionsById === 'object' ? sessionsById : {}
      return ids.map((sessionId) => {
        const summary = sessions[sessionId]
        const workspace = workspaceBySession.get(sessionId)
        const cwd = typeof summary?.cwd === 'string' ? summary.cwd : ''
        const title = typeof summary?.displayTitle === 'string' && summary.displayTitle.length > 0
          ? summary.displayTitle
          : sessionId
        const project = typeof workspace?.title === 'string' && workspace.title.length > 0
          ? workspace.title
          : basenameOf(cwd)
        const time = times[sessionId]
        return {
          sessionId,
          title,
          blank: summary?.blank === true,
          project,
          archivedAt: Number.isFinite(time) ? time : null,
        }
      })
    }

    /** 本地时间 YYYY-MM-DD HH:MM；缺失时间返回空串。仅展示，不参与排序。 */
    function formatArchiveTime(ms) {
      if (!Number.isFinite(ms)) return ''
      const date = new Date(ms)
      const pad = (value) => String(value).padStart(2, '0')
      return String(date.getFullYear()) + '-' + pad(date.getMonth() + 1) + '-' + pad(date.getDate())
        + ' ' + pad(date.getHours()) + ':' + pad(date.getMinutes())
    }

    /** same-origin 请求宿主时间表；错误只保留固定文案，不反射服务端正文。 */
    async function requestArchiveTimes() {
      const response = await globalThis.fetch(PATHS.times, {
        method: 'GET',
        credentials: 'same-origin',
        headers: { accept: 'application/json' },
      })
      if (response?.ok !== true) throw new Error('archive times unavailable')
      const payload = await response.json()
      if (payload?.ok !== true || payload.archivedAt === null
        || typeof payload.archivedAt !== 'object' || Array.isArray(payload.archivedAt)) {
        throw new Error('archive times malformed')
      }
      const archivedAt = {}
      for (const [sessionId, value] of Object.entries(payload.archivedAt)) {
        if (typeof sessionId === 'string' && sessionId.length > 0 && Number.isFinite(value)) {
          archivedAt[sessionId] = value
        }
      }
      return { since: Number.isFinite(payload.since) ? payload.since : null, archivedAt }
    }

    /** 侧栏面板图标（也用于列表空状态）；颜色继承 currentColor。 */
    function ArchiveIcon({ size }) {
      const edge = Number.isFinite(size) ? size : 16
      return h('svg', {
        width: edge,
        height: edge,
        viewBox: '0 0 16 16',
        fill: 'none',
        'aria-hidden': 'true',
        focusable: 'false',
      },
        h('rect', { x: 1.75, y: 2.25, width: 12.5, height: 3, rx: 1, stroke: 'currentColor', strokeWidth: 1.25 }),
        h('path', { d: 'M3 5.25v6.5c0 .83.67 1.5 1.5 1.5h7c.83 0 1.5-.67 1.5-1.5v-6.5', stroke: 'currentColor', strokeWidth: 1.25, strokeLinecap: 'round' }),
        h('path', { d: 'M6.25 8.25h3.5', stroke: 'currentColor', strokeWidth: 1.25, strokeLinecap: 'round' }))
    }

    /** 单行：标题 + 项目/归档时刻 + 取消归档；权限按官方 useSessionAccess 门控。 */
    function ArchivedSessionRow({ row, t, busy, pending, useSessionAccess, onUnarchive }) {
      const canUnarchive = useSessionAccess(row.sessionId, 'workspace/unarchiveSession')
      const title = row.blank ? t('row.blank') : row.title
      const project = row.project.length > 0 ? row.project : t('row.ungrouped')
      const timeNode = row.archivedAt === null
        ? h('span', {
            className: 'dsh-archived-sessions-time-unknown',
            title: t('row.timeUnknownTitle'),
          }, t('row.timeUnknown'))
        : h('time', {
            className: 'dsh-archived-sessions-time',
            dateTime: new Date(row.archivedAt).toISOString(),
          }, formatArchiveTime(row.archivedAt))
      return h('li', { className: 'dsh-archived-sessions-row', 'data-archived-sessions-row': row.sessionId },
        h('div', { className: 'dsh-archived-sessions-row-main' },
          h('div', { className: 'dsh-archived-sessions-row-title', title }, title),
          h('div', { className: 'dsh-archived-sessions-row-meta' },
            h('span', { className: 'dsh-archived-sessions-row-project', title: row.project }, project),
            h('span', { className: 'dsh-archived-sessions-sep', 'aria-hidden': 'true' }, '·'),
            timeNode)),
        canUnarchive
          ? h('button', {
              type: 'button',
              className: 'dsh-archived-sessions-unarchive',
              'data-archived-sessions-unarchive': row.sessionId,
              'aria-label': t('row.unarchiveAria', { title }),
              disabled: busy,
              onClick: () => onUnarchive(row.sessionId),
            }, pending ? t('row.unarchiving') : t('row.unarchive'))
          : null)
    }

    /** 全局面板主体：读取官方归档/会话/工作区快照与宿主时间表，渲染可加载更多的倒序列表。 */
    function ArchivedSessionsPanel({ t, useWorkspaces, useSessions, useSessionAccess, unarchiveSession }) {
      const workspaceSnapshot = useWorkspaces((snapshot) => snapshot ?? null)
      const sessionsById = useSessions((state) => state?.byId)
      const archivedIds = Array.isArray(workspaceSnapshot?.archivedSessionIds) ? workspaceSnapshot.archivedSessionIds : []
      const archivedKey = archivedIds.join('|')
      const [limit, setLimit] = React.useState(PAGE_SIZE)
      const [times, setTimes] = React.useState({ since: null, archivedAt: {}, failed: false })
      const [pendingId, setPendingId] = React.useState(null)
      const [actionFailed, setActionFailed] = React.useState(false)

      // 归档集合变化时重取时间表：面板打开期间新归档的会话能拿到时间，取消归档后也不必留旧行。
      React.useEffect(() => {
        let alive = true
        requestArchiveTimes().then((next) => {
          if (!alive) return
          setTimes({ since: next.since, archivedAt: next.archivedAt, failed: false })
        }).catch(() => {
          if (!alive) return
          setTimes((current) => ({ ...current, failed: true }))
        })
        return () => { alive = false }
      }, [archivedKey])

      const rows = buildArchiveRows(archivedIds, workspaceSnapshot, sessionsById, times.archivedAt)
      const visibleRows = rows.slice(0, limit)
      const remaining = rows.length - visibleRows.length
      const busy = pendingId !== null

      async function handleUnarchive(sessionId) {
        if (busy) return
        setActionFailed(false)
        setPendingId(sessionId)
        try {
          await unarchiveSession(sessionId)
        } catch (error) {
          console.warn('[dsh-archived-sessions] 取消归档失败', error)
          setActionFailed(true)
        } finally {
          setPendingId(null)
        }
      }

      return h('div', { className: 'dsh-archived-sessions-page', 'data-archived-sessions-page': '' },
        h('style', null, PAGE_CSS),
        h('div', { className: 'dsh-archived-sessions-inner' },
          h('header', { className: 'dsh-archived-sessions-header' },
            h('div', null,
              h('h1', { className: 'dsh-archived-sessions-title' }, t('page.title')),
              h('p', { className: 'dsh-archived-sessions-subtitle' }, t('page.subtitle', { count: rows.length })))),
          times.since !== null
            ? h('p', { className: 'dsh-archived-sessions-note' }, t('page.note', { since: formatArchiveTime(times.since) }))
            : null,
          times.failed
            ? h('p', { className: 'dsh-archived-sessions-error', role: 'status' }, t('times.failed'))
            : null,
          actionFailed
            ? h('p', { className: 'dsh-archived-sessions-error', role: 'alert' }, t('action.failed'))
            : null,
          rows.length === 0
            ? h('div', { className: 'dsh-archived-sessions-empty' },
                h(ArchiveIcon, { size: 32 }),
                h('span', null, t('page.empty')))
            : h('ul', { className: 'dsh-archived-sessions-list', 'aria-label': t('page.title') },
                visibleRows.map((row) => h(ArchivedSessionRow, {
                  key: row.sessionId,
                  row,
                  t,
                  busy,
                  pending: pendingId === row.sessionId,
                  useSessionAccess,
                  onUnarchive: handleUnarchive,
                }))),
          remaining > 0
            ? h('div', { className: 'dsh-archived-sessions-more' },
                h('button', {
                  type: 'button',
                  className: 'dsh-archived-sessions-load-more',
                  'data-archived-sessions-load-more': '',
                  onClick: () => setLimit((current) => current + PAGE_SIZE),
                }, t('list.loadMore', { remaining })))
            : null))
    }

    /** 注册词典、侧栏全局面板入口（order 20）与同 id 的主区域面板。 */
    function apply(ctx) {
      ctx.effect(() => ctx.locale.register(NS, { zh, en }), 'archived-sessions: dictionaries')
      const t = ctx.locale.bind(NS)
      ctx.slots.inject('sidebar.panellist', () => ctx.slots.register({
        name: 'sidebar.panellist',
        id: PANEL_ID,
        order: 20,
        label: () => t('panel.label'),
        locale: NS,
      }, ArchiveIcon))
      ctx.slots.inject('main', () => ctx.slots.register({
        name: 'main',
        key: PANEL_ID,
        locale: NS,
        inject: () => ({
          unarchiveSession: (sessionId) => ctx.uiWorkspace.unarchiveSession(sessionId),
        }),
      }, ArchivedSessionsPanel))
    }

    exports.apply = apply
    exports.inject = ['locale', 'slots', 'uiWorkspace']
    exports.PANEL_ID = PANEL_ID
    exports.PAGE_SIZE = PAGE_SIZE
    exports.orderArchivedIds = orderArchivedIds
    exports.buildArchiveRows = buildArchiveRows
    exports.formatArchiveTime = formatArchiveTime
    exports.requestArchiveTimes = requestArchiveTimes
    return module.exports
  },
})

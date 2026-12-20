/**
 * 会话 skill 用量 — 浏览器半：注册「技能」会话标签页（conversation.view）。
 *
 * 目的 / 设计约束：
 *  - 只读会话事件（binding.eventSource）：tool/call（标准模式）、tool/ptc-dispatch-start
 *    （PTC 子调用）、user/message 且 source.kind=skill-invocation（用户 /name）；
 *  - 逐次流水：一次加载一行，按事件流顺序（seq 升序，从旧到新）排列，不按时间列重排；
 *    结果用 tool/result / tool/ptc-dispatch 回填状态；
 *  - 事件窗口是分页的：首次订阅时用 session.loadOlder() 把历史补全（最多 MAX_PAGES 页），
 *    期间 loading=true，视图显示「正在读取更早的会话历史…」；
 *  - 轮次取自事件本身：tool/call 带 data.turn，其余事件（PTC 子调用、用户 /name 注入）
 *    沿用此前最近一次 turn/start / step/start / tool/call 的轮次；
 *  - 子代理会话里加载的 skill 不计入（各自独立的 session）；
 *  - 不改官方组件，只往官方扩展点注册一个 conversation.view 条目（排在「统计」之后）。
 *
 * 已知边界：status 为 running 表示窗口里还没有对应结果事件（可能在跑，也可能是被中断）；
 * 只按事件顺序展示，不做按时间列重排；时间列带本地日期，跨天的会话不会看起来倒序。
 */

window.__ModuleLoader__.load({
  id: '@gavinc-cn/dsh-session-skill-usage',
  factory: (require) => {
    var module = { exports: {} }
    var exports = module.exports
    Object.defineProperty(exports, Symbol.toStringTag, { value: 'Module' })

    const React = require('react')
    const h = React.createElement
    const NS = 'session-skill-usage'
    const MAX_PAGES = 200

    const zh = {
      'view.label': '技能',
      'view.title': '本会话的 skill 加载记录',
      'view.summary': '{total} 次 · {distinct} 个不同 skill',
      'view.loading': '正在读取更早的会话历史…',
      'view.column.turn': '轮次',
      'view.column.time': '时间',
      'view.column.name': '名称',
      'view.column.source': '来源',
      'view.column.status': '状态',
      'view.empty': '本会话还没有加载过 skill。',
      'view.note': '数据来自本会话事件：tool/call（标准模式）、tool/ptc-dispatch-start（PTC 子调用）、user/message 且 source.kind=skill-invocation（用户 /name）。打开本页时会把会话历史补全再统计；子代理会话里的 skill 不计入。状态为「进行中」表示窗口里还没有对应的结果事件。',
      'source.model': '模型调用',
      'source.ptc': 'PTC 子调用',
      'source.user': '用户 /name',
      'status.ok': '已完成',
      'status.error': '失败',
      'status.running': '进行中',
      'status.applied': '已注入',
    }
    const en = {
      'view.label': 'Skills',
      'view.title': 'Skill loads in this session',
      'view.summary': '{total} load(s) · {distinct} distinct skill(s)',
      'view.loading': 'Loading earlier session history…',
      'view.column.turn': 'Turn',
      'view.column.time': 'Time',
      'view.column.name': 'Name',
      'view.column.source': 'Source',
      'view.column.status': 'Status',
      'view.empty': 'No skill has been loaded in this session yet.',
      'view.note': 'Sources: tool/call (standard), tool/ptc-dispatch-start (PTC subcall), user/message with source.kind=skill-invocation (user /name). Opening this view pages the whole session history in first; skills loaded by subagent sessions are excluded. “Running” means no result event is in the window yet.',
      'source.model': 'model call',
      'source.ptc': 'PTC subcall',
      'source.user': 'user /name',
      'status.ok': 'Done',
      'status.error': 'Failed',
      'status.running': 'Running',
      'status.applied': 'Injected',
    }

    const NUM = { fontVariantNumeric: 'tabular-nums', textAlign: 'left' }
    const CELL = { fontSize: 13, color: 'var(--dsw-alias-label-secondary)', minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }
    const GRID = { display: 'grid', gridTemplateColumns: '64px 168px minmax(140px, 1fr) 140px 76px', columnGap: 16, alignItems: 'center' }
    const HEAD_ROW = { ...GRID, padding: '8px 0', borderBottom: '1px solid var(--dsw-alias-border-l1)' }
    const ROW = { ...GRID, padding: '9px 0', borderBottom: '1px solid var(--dsw-alias-border-l1)' }
    const STATUS_COLOR = {
      ok: 'var(--dsw-alias-label-secondary)',
      error: 'var(--dsw-alias-state-error-primary)',
      running: 'var(--dsw-alias-label-tertiary)',
      applied: 'var(--dsw-alias-label-secondary)',
    }

    /** 事件里的 arguments 有两种形态：tool/call 是 JSON 字符串，PTC dispatch 已是对象。 */
    function parseArguments(raw) {
      if (typeof raw !== 'string') return raw
      try {
        return JSON.parse(raw)
      } catch {
        return null
      }
    }

    /**
     * 从一条会话事件取出一次 skill 加载的名称、来源与配对键。
     * @param {unknown} event - 会话事件。
     * @returns {{name: string, source: 'model'|'ptc'|'user', key: string|null}|null}
     *   不是 skill 加载时返回 null；key 是回填结果用的 callId/subCallId，用户 /name 没有结果事件故为 null。
     */
    function skillOf(event) {
      if (event === null || typeof event !== 'object') return null
      const data = event.data
      if (data === null || typeof data !== 'object') return null
      if (event.type === 'tool/call' || event.type === 'tool/ptc-dispatch-start') {
        if (data.name !== 'skill') return null
        const args = parseArguments(data.arguments)
        const name = args !== null && typeof args.name === 'string' ? args.name : null
        if (name === null) return null
        const key = event.type === 'tool/call'
          ? (data.callId === undefined ? null : String(data.callId))
          : (data.subCallId === undefined ? null : String(data.subCallId))
        return { name, source: event.type === 'tool/call' ? 'model' : 'ptc', key }
      }
      if (event.type === 'user/message' && data.source?.kind === 'skill-invocation') {
        const name = typeof data.source.name === 'string' ? data.source.name : null
        return name === null ? null : { name, source: 'user', key: null }
      }
      return null
    }

    /** 取事件的轮次：turn/start、step/start、tool/call 都带 data.turn。 */
    function turnOf(event) {
      const turn = event?.data?.turn
      return Number.isInteger(turn) ? turn : null
    }

    /**
     * 把已加载的事件窗口折成逐次流水（按事件顺序，一次加载一行）。
     * @param {ReadonlyArray<{event?: unknown}>} entries - eventSource 的 entries。
     * @returns {Array<{key: string, seq: number|null, turn: number|null, time: number|null,
     *   name: string, source: string, status: 'ok'|'error'|'running'|'applied'}>}
     */
    function foldSkillUsage(entries) {
      const rows = []
      if (!Array.isArray(entries)) return rows
      let currentTurn = null
      for (const entry of entries) {
        const event = entry?.event
        if (event === null || typeof event !== 'object') continue
        const eventTurn = turnOf(event)
        if (eventTurn !== null) currentTurn = eventTurn
        const hit = skillOf(event)
        if (hit === null) continue
        rows.push({
          key: hit.key === null ? 'seq:' + String(event.seq) : hit.key,
          seq: Number.isInteger(event.seq) ? event.seq : null,
          turn: eventTurn === null ? currentTurn : eventTurn,
          time: Number.isFinite(event.time) ? event.time : null,
          name: hit.name,
          source: hit.source,
          status: hit.source === 'user' ? 'applied' : 'running',
        })
      }
      // 第二遍回填结果：tool/result 按 callId、tool/ptc-dispatch 按 subCallId。
      const byKey = new Map()
      for (const row of rows) byKey.set(row.key, row)
      for (const entry of entries) {
        const event = entry?.event
        if (event === null || typeof event !== 'object') continue
        const data = event.data
        if (data === null || typeof data !== 'object') continue
        if (event.type === 'tool/result') {
          const callId = data.message?.source?.callId ?? data.callId
          const row = callId === undefined ? undefined : byKey.get(String(callId))
          if (row !== undefined) row.status = data.message?.isError === true ? 'error' : 'ok'
          continue
        }
        if (event.type === 'tool/ptc-dispatch') {
          const row = data.subCallId === undefined ? undefined : byKey.get(String(data.subCallId))
          if (row !== undefined) row.status = data.isError === true ? 'error' : 'ok'
        }
      }
      return rows
    }

    /** 本地 YYYY-MM-DD HH:MM:SS；没有时间戳时给破折号。只用于展示，不参与排序。 */
    function formatDateTime(timeMs) {
      if (!Number.isFinite(timeMs)) return '—'
      const date = new Date(timeMs)
      const pad = (value) => String(value).padStart(2, '0')
      return String(date.getFullYear()).padStart(4, '0') + '-' + pad(date.getMonth() + 1) + '-' + pad(date.getDate())
        + ' ' + pad(date.getHours()) + ':' + pad(date.getMinutes()) + ':' + pad(date.getSeconds())
    }

    /**
     * per-session 只读 store（给 useSyncExternalStore 用）。
     * - 折叠结果按 eventSource 的 revision 缓存，窗口被替换或追加时自动追上；
     * - 第一次订阅时用 session.loadOlder() 把历史补全（每页 resync 一次），补完才关掉 loading。
     * @param {object} ctx - 客户端根上下文（只用 ctx.sessions）。
     * @param {string} sessionId - 会话 id。
     * @returns {{subscribe: Function, getSnapshot: Function, dispose: Function}}
     */
    function createSkillStore(ctx, sessionId) {
      const listeners = new Set()
      let rows = []
      let loading = false
      let state = { rows, loading }
      let revision = null
      let stop = null
      let started = false
      let disposed = false

      const feedOf = () => ctx.sessions.binding(sessionId)?.eventSource
      const emit = () => {
        for (const listener of [...listeners]) {
          try {
            listener()
          } catch (error) {
            console.warn('[session-skill-usage] listener failed:', error)
          }
        }
      }
      const sync = () => {
        const feed = feedOf()
        if (feed === undefined || typeof feed.getSnapshot !== 'function') return
        const snapshot = feed.getSnapshot()
        if (snapshot === undefined || snapshot === null) return
        const next = snapshot.revision !== undefined ? snapshot.revision : (snapshot.entries?.length ?? 0)
        if (next === revision) return
        revision = next
        rows = foldSkillUsage(snapshot.entries)
      }
      const settle = () => {
        if (state.rows !== rows || state.loading !== loading) state = { rows, loading }
        emit()
      }
      const drain = async () => {
        const binding = ctx.sessions.binding(sessionId)
        const session = binding?.session
        if (session === undefined || typeof session.loadOlder !== 'function') {
          sync()
          settle()
          return
        }
        loading = true
        sync()
        settle()
        for (let page = 0; page < MAX_PAGES && !disposed; page += 1) {
          const before = feedOf()?.getSnapshot()
          if (before === undefined || before.hasMore !== true) break
          await session.loadOlder()
          if (disposed) return
          const after = feedOf()?.getSnapshot()
          if (after === undefined || after.revision === before.revision) break
          sync()
          settle()
        }
        loading = false
        sync()
        settle()
      }
      const attach = () => {
        const feed = feedOf()
        if (feed === undefined || typeof feed.subscribe !== 'function') return false
        stop = feed.subscribe(() => {
          sync()
          settle()
        })
        sync()
        settle()
        return true
      }

      return {
        subscribe(listener) {
          listeners.add(listener)
          if (!started) {
            started = true
            if (attach()) void drain()
          }
          return () => {
            listeners.delete(listener)
          }
        },
        getSnapshot() {
          return state
        },
        dispose() {
          disposed = true
          if (typeof stop === 'function') stop()
          stop = null
          listeners.clear()
        },
      }
    }

    /** 「技能」标签页：逐次流水表 + 口径说明。 */
    function SkillsView({ store, t }) {
      const view = React.useSyncExternalStore(store.subscribe, store.getSnapshot)
      const rows = view.rows
      const distinct = new Set(rows.map((row) => row.name)).size
      const header = ['turn', 'time', 'name', 'source', 'status'].map((key) =>
        h('span', { key, role: 'columnheader', style: NUM }, t('view.column.' + key)))
      return h('div', {
        'data-skill-view': '',
        style: { padding: '18px 24px 36px', maxWidth: 980, color: 'var(--dsw-alias-label-primary)' },
      },
        h('div', { style: { display: 'flex', alignItems: 'baseline', gap: 10, marginBottom: 14 } },
          h('span', { style: { fontSize: 14, fontWeight: 600 } }, t('view.title')),
          h('span', { style: { ...NUM, fontSize: 12, color: 'var(--dsw-alias-label-tertiary)' } },
            t('view.summary', { total: rows.length, distinct })),
          view.loading
            ? h('span', { style: { fontSize: 12, color: 'var(--dsw-alias-label-tertiary)' } }, t('view.loading'))
            : null),
        rows.length === 0
          ? h('div', { style: { fontSize: 13, color: 'var(--dsw-alias-label-tertiary)', padding: '18px 0' } }, t('view.empty'))
          : h('div', { role: 'table', style: { borderTop: '1px solid var(--dsw-alias-border-l1)' } },
              h('div', { role: 'row', style: HEAD_ROW }, ...header),
              ...rows.map((row) => h('div', {
                key: row.key,
                role: 'row',
                style: ROW,
                'data-skill-row': String(row.seq),
                'data-skill-name': row.name,
                'data-skill-status': row.status,
              },
                h('span', { role: 'cell', style: NUM }, row.turn === null ? '—' : String(row.turn)),
                h('span', { role: 'cell', style: NUM }, formatDateTime(row.time)),
                h('span', { role: 'cell', style: { ...CELL, color: 'var(--dsw-alias-label-primary)' } }, row.name),
                h('span', { role: 'cell', style: CELL }, t('source.' + row.source)),
                h('span', { role: 'cell', style: { ...CELL, color: STATUS_COLOR[row.status] } }, t('status.' + row.status))))),
        h('div', { style: { marginTop: 16, fontSize: 12, lineHeight: 1.7, color: 'var(--dsw-alias-label-tertiary)' } }, t('view.note')),
      )
    }

    /** 注册词典与「技能」视图条目（order 45 → 排在「统计」=40 之后）。 */
    function apply(ctx) {
      ctx.effect(() => ctx.locale.register(NS, { zh, en }), 'session-skill-usage: dictionaries')
      const t = ctx.locale.bind(NS)
      ctx.slots.inject('conversation.view', () => ctx.slots.register({
        name: 'conversation.view',
        id: 'skills',
        order: 45,
        locale: NS,
        label: () => t('view.label'),
        inject: (sessionId) => ({ store: createSkillStore(ctx, sessionId) }),
      }, SkillsView))
    }

    exports.apply = apply
    exports.inject = ['locale', 'slots', 'sessions']
    exports.foldSkillUsage = foldSkillUsage
    exports.skillOf = skillOf
    exports.formatDateTime = formatDateTime
    return module.exports
  },
})

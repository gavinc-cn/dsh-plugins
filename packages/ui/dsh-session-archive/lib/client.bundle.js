/**
 * 会话页归档按钮 —— 浏览器半（CJS 工厂格式，由客户端模块加载器加载）。
 *
 * 目的 / 设计约束：
 *  - 在会话头部标题行（官方 conversation.session.header.actions 槽）加一个「归档」按钮，
 *    排在 agent-preset 标签之后；点击归档当前会话。
 *  - 归档动作复用官方 uiWorkspace.archiveSession(sessionId)：成功时官方会更新归档集合并
 *    清空主视图；失败时抛 WorkspaceArchiveError（rpcError.code = workspace/session-active）
 *    表示会话仍有进行中的工作。
 *  - 会话在运行时先弹自绘确认框（shell.overlay 槽，不加载官方 client-ui-primitives），
 *    确认后调 uiWorkspace.archiveSession(sessionId, { stopActivity: true })。
 *  - 按钮可见性遵循官方 remote-access 判定：useSessionAccess(sessionId, "workspace/archiveSession")。
 *  - 不读 DOM、不改官方组件；只向官方槽注册按钮与确认弹层。
 *
 * 已知边界：归档成功后的「已归档 + 撤销」提示条属于官方 workspace 插件内部 toast，本组件
 * 不重复实现；会话从主视图消失即为归档成功的反馈。
 *
 * 设计文档：doc_ai/spec/ui/session-archive.md
 */
window.__ModuleLoader__.load({
  id: '@gavinc-cn/dsh-session-archive',
  factory: (require) => {
    var module = { exports: {} }
    var exports = module.exports
    Object.defineProperty(exports, Symbol.toStringTag, { value: 'Module' })

    const React = require('react')
    const h = React.createElement
    const NS = 'session-archive'

    const zh = {
      'button.label': '归档',
      'button.title': '归档当前会话',
      'button.aria': '归档当前会话',
      'dialog.title': '停止并归档此会话？',
      'dialog.desc': '“{title}”仍有正在进行的工作。归档会先停止这些工作；之后可在侧栏筛选“全部对话（显示已归档）”中恢复会话，被停止的工作不会自动继续。',
      'dialog.activity': '将被停止的工作',
      'dialog.activity.turn': '进行中的回合',
      'dialog.activity.subagent.one': '{n} 个运行中的子智能体：{names}',
      'dialog.activity.subagent.other': '{n} 个运行中的子智能体：{names}',
      'dialog.activity.job.one': '{n} 个后台任务：{names}',
      'dialog.activity.job.other': '{n} 个后台任务：{names}',
      'dialog.activity.schedule.one': '{n} 条定时提醒：{names}',
      'dialog.activity.schedule.other': '{n} 条定时提醒：{names}',
      'dialog.activity.other.one': '{n} 项其他工作（{kind}）',
      'dialog.activity.other.other': '{n} 项其他工作（{kind}）',
      'dialog.activity.separator': '、',
      'dialog.pending': '正在停止并归档…',
      'dialog.cancel': '取消',
      'dialog.confirm': '停止并归档',
      'dialog.close': '关闭',
      'dialog.error': '归档失败，请重试',
      'toast.archived.prefix': '会话已归档，可',
      'toast.stoppedAndArchived.prefix': '已停止并归档，可',
      'toast.undo': '撤销',
      'toast.archived.suffix': '，或在侧栏筛选“全部对话（显示已归档）”中恢复会话。',
      'toast.failed': '归档失败，请重试',
      'toast.undoFailed': '取消归档失败，请重试',
    }
    const en = {
      'button.label': 'Archive',
      'button.title': 'Archive current session',
      'button.aria': 'Archive current session',
      'dialog.title': 'Stop and archive this session?',
      'dialog.desc': '“{title}” still has work in progress. Archiving stops it first; you can restore the session later from the “All conversations (show archived)” filter in the sidebar, and the stopped work will not resume on its own.',
      'dialog.activity': 'Work that will be stopped',
      'dialog.activity.turn': 'The turn in progress',
      'dialog.activity.subagent.one': '{n} running subagent: {names}',
      'dialog.activity.subagent.other': '{n} running subagents: {names}',
      'dialog.activity.job.one': '{n} background job: {names}',
      'dialog.activity.job.other': '{n} background jobs: {names}',
      'dialog.activity.schedule.one': '{n} scheduled reminder: {names}',
      'dialog.activity.schedule.other': '{n} scheduled reminders: {names}',
      'dialog.activity.other.one': '{n} other item of work ({kind})',
      'dialog.activity.other.other': '{n} other items of work ({kind})',
      'dialog.activity.separator': ', ',
      'dialog.pending': 'Stopping and archiving…',
      'dialog.cancel': 'Cancel',
      'dialog.confirm': 'Stop and archive',
      'dialog.close': 'Close',
      'dialog.error': 'Archive failed. Please try again.',
      'toast.archived.prefix': 'Session archived. You can ',
      'toast.stoppedAndArchived.prefix': 'Stopped and archived. You can ',
      'toast.undo': 'Undo',
      'toast.archived.suffix': ', or restore it from “All conversations (show archived)” in the sidebar.',
      'toast.failed': 'Archive failed. Please try again.',
      'toast.undoFailed': 'Unarchive failed. Please try again.',
    }

    // 归档成功 toast 的停留与淡出时长（对齐官方归档 toast：6s 停留 + 1s 淡出）。
    const NOTICE_HOLD_MS = 6000
    const NOTICE_FADE_MS = 1000

    // 会话头部触发按钮：外观对齐 AgentPresetLabel（12px / 20px 行高、透明底、hover 态）。
    const TRIGGER_CSS = [
      '.dsh-session-archive-trigger {',
      '  box-sizing: border-box;',
      '  display: inline-flex;',
      '  align-items: center;',
      '  gap: 6px;',
      '  height: 24px;',
      '  padding: 0 8px;',
      '  border: none;',
      '  border-radius: var(--dsw-radius-sm);',
      '  background: transparent;',
      '  color: var(--dsw-alias-label-secondary);',
      '  font: inherit;',
      '  font-size: 12px;',
      '  line-height: 20px;',
      '  white-space: nowrap;',
      '  cursor: pointer;',
      '}',
      '@media (hover: hover) {',
      '  .dsh-session-archive-trigger:hover:not(:disabled) {',
      '    background: var(--dsw-alias-interactive-bg-hover);',
      '    color: var(--dsw-alias-label-primary);',
      '  }',
      '}',
      '.dsh-session-archive-trigger:active:not(:disabled) {',
      '  background: var(--dsw-alias-interactive-bg-active);',
      '}',
      '.dsh-session-archive-trigger:focus-visible {',
      '  outline: var(--dsw-focus-ring-width) solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary));',
      '  outline-offset: -2px;',
      '}',
      '.dsh-session-archive-trigger:disabled {',
      '  cursor: not-allowed;',
      '  opacity: 0.5;',
      '}',
      '.dsh-session-archive-trigger svg {',
      '  flex: none;',
      '}',
    ].join('\n')

    // 运行中确认弹层：样式与行为参照官方 Modal / Button（只抄布局与 token，不引用官方 client 包）。
    const DIALOG_CSS = [
      '.dsh-session-archive-root {',
      '  position: fixed;',
      '  inset: 0;',
      '  z-index: 1000;',
      '  display: flex;',
      '  align-items: center;',
      '  justify-content: center;',
      '  padding: max(24px, var(--dsh-frame-overlay-top, 24px)) 24px;',
      '  box-sizing: border-box;',
      '  pointer-events: auto;',
      '}',
      '.dsh-session-archive-mask {',
      '  position: absolute;',
      '  inset: var(--dsh-frame-chrome-top, 0px) 0 0;',
      '  background: var(--dsw-alias-bg-mask-1);',
      '  backdrop-filter: var(--dsw-mask-blur);',
      '  animation: dsh-session-archive-enter var(--ds-transition-duration) var(--ds-ease-in-out);',
      '}',
      '.dsh-session-archive-dialog {',
      '  box-sizing: border-box;',
      '  position: relative;',
      '  z-index: 1;',
      '  display: flex;',
      '  flex-direction: column;',
      '  gap: 20px;',
      '  width: min(380px, 100%);',
      '  max-height: 100%;',
      '  padding: 0 0 24px;',
      '  overflow: hidden;',
      '  border: 0;',
      '  border-radius: var(--dsw-radius-panel);',
      '  background: var(--dsw-alias-bg-layer-2);',
      '  box-shadow: var(--dsw-elevation-prominent);',
      '  color: var(--dsw-alias-label-primary);',
      '  animation: dsh-session-archive-enter var(--ds-transition-duration) var(--ds-ease-in-out);',
      '}',
      '@keyframes dsh-session-archive-enter {',
      '  from { opacity: 0; }',
      '  to { opacity: 1; }',
      '}',
      '@media (prefers-reduced-motion: reduce) {',
      '  .dsh-session-archive-mask, .dsh-session-archive-dialog { animation: none; }',
      '}',
      '.dsh-session-archive-dialog:focus {',
      '  outline: none;',
      '}',
      '.dsh-session-archive-content {',
      '  display: flex;',
      '  flex-direction: column;',
      '  width: 100%;',
      '}',
      '.dsh-session-archive-header {',
      '  display: flex;',
      '  align-items: center;',
      '  justify-content: space-between;',
      '  gap: 8px;',
      '  padding: 22px 24px 12px;',
      '}',
      '.dsh-session-archive-title {',
      '  margin: 0;',
      '  font-size: 16px;',
      '  line-height: 24px;',
      '  font-weight: 500;',
      '  color: var(--dsw-alias-label-primary);',
      '}',
      '.dsh-session-archive-close {',
      '  flex: none;',
      '  display: inline-flex;',
      '  align-items: center;',
      '  justify-content: center;',
      '  width: 28px;',
      '  height: 28px;',
      '  padding: 0;',
      '  border: none;',
      '  border-radius: var(--dsw-radius-sm);',
      '  background: transparent;',
      '  cursor: pointer;',
      '  color: var(--dsw-alias-label-secondary);',
      '}',
      '@media (hover: hover) {',
      '  .dsh-session-archive-close:hover:not(:disabled) {',
      '    background: var(--dsw-alias-interactive-bg-hover);',
      '  }',
      '}',
      '.dsh-session-archive-close:focus-visible {',
      '  outline: var(--dsw-focus-ring-width) solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary));',
      '  outline-offset: -2px;',
      '}',
      '.dsh-session-archive-close:disabled {',
      '  cursor: not-allowed;',
      '  opacity: 0.4;',
      '}',
      '.dsh-session-archive-desc {',
      '  margin: 0;',
      '  padding: 0 24px;',
      '  font-size: 14px;',
      '  line-height: 22px;',
      '  color: var(--dsw-alias-label-primary);',
      '}',
      '.dsh-session-archive-body {',
      '  display: flex;',
      '  flex-direction: column;',
      '  gap: 8px;',
      '  margin-top: 20px;',
      '  padding: 0 24px;',
      '}',
      '.dsh-session-archive-activity {',
      '  margin: 0;',
      '  padding-left: 18px;',
      '  color: var(--dsw-alias-label-primary);',
      '  font-size: 13px;',
      '  line-height: 20px;',
      '}',
      '.dsh-session-archive-status {',
      '  color: var(--dsw-alias-label-secondary);',
      '  font-size: 12px;',
      '  line-height: 18px;',
      '}',
      '.dsh-session-archive-error {',
      '  color: var(--dsw-alias-state-error-primary);',
      '  font-size: 12px;',
      '  line-height: 18px;',
      '}',
      '.dsh-session-archive-footer {',
      '  display: flex;',
      '  align-items: center;',
      '  justify-content: flex-end;',
      '  gap: 8px;',
      '  padding: 0 24px;',
      '}',
      '.dsh-session-archive-action {',
      '  box-sizing: border-box;',
      '  display: inline-flex;',
      '  align-items: center;',
      '  justify-content: center;',
      '  gap: 4px;',
      '  height: 36px;',
      '  padding: 0 14px;',
      '  border: none;',
      '  border-radius: var(--dsw-radius-md);',
      '  cursor: pointer;',
      '  font-size: 14px;',
      '  line-height: 22px;',
      '  color: var(--dsw-alias-label-primary);',
      '  background: transparent;',
      '}',
      '.dsh-session-archive-action-outline {',
      '  border: 0.5px solid transparent;',
      '  box-shadow: inset 0 0 0 var(--dsh-hairline-width, 0.5px) var(--dsh-button-outline-color, var(--dsw-alias-border-l3));',
      '}',
      '@media (hover: hover) {',
      '  .dsh-session-archive-action-outline:hover:not(:disabled) {',
      '    background: var(--dsw-alias-interactive-bg-hover);',
      '  }',
      '}',
      '.dsh-session-archive-action:disabled {',
      '  cursor: not-allowed;',
      '  opacity: 0.4;',
      '}',
      '.dsh-session-archive-action:focus-visible {',
      '  outline: var(--dsw-focus-ring-width) solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary));',
      '  outline-offset: -2px;',
      '}',
      '.dsh-session-archive-action-danger:not(:disabled) {',
      '  color: var(--dsw-alias-state-error-primary);',
      '}',
    ].join('\n')

    // 归档成功/失败 toast：布局与配色参照官方 Toast 原语（顶部居中、始终深色底、只动作文字可点）。
    const TOAST_CSS = [
      '.dsh-session-archive-toast {',
      '  position: fixed;',
      '  top: 40px;',
      '  left: 50%;',
      '  z-index: 1100;',
      '  pointer-events: none;',
      '  display: flex;',
      '  align-items: center;',
      '  gap: 10px;',
      '  width: max-content;',
      '  max-width: min(640px, calc(100vw - 48px));',
      '  padding: 12px 16px;',
      '  border-radius: var(--dsw-radius-lg);',
      '  background: var(--dsw-alias-toast-bg);',
      '  color: var(--dsw-alias-toast-label);',
      '  font-size: 14px;',
      '  line-height: 22px;',
      '  box-shadow: var(--dsw-shadow-lv3);',
      '  transform: translateX(-50%);',
      '  animation: dsh-session-archive-toast-in 160ms ease-out, dsh-session-archive-toast-fade 1000ms ease var(--dsh-toast-hold, 6000ms) forwards;',
      '}',
      '.dsh-session-archive-toast-icon {',
      '  display: grid;',
      '  place-items: center;',
      '  flex: none;',
      '  color: var(--dsw-alias-state-success-primary);',
      '}',
      '.dsh-session-archive-toast-text {',
      '  min-width: 0;',
      '}',
      '.dsh-session-archive-toast-action {',
      '  display: inline;',
      '  padding: 0;',
      '  border: 0;',
      '  background: none;',
      '  color: var(--dsw-alias-toast-action);',
      '  font: inherit;',
      '  cursor: pointer;',
      '  margin-inline: 3px;',
      '  pointer-events: auto;',
      '}',
      '@media (hover: hover) {',
      '  .dsh-session-archive-toast-action:hover {',
      '    opacity: 0.8;',
      '  }',
      '}',
      '.dsh-session-archive-toast-action:focus-visible {',
      '  outline: var(--dsw-focus-ring-width) solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary));',
      '  outline-offset: 2px;',
      '}',
      '@keyframes dsh-session-archive-toast-in {',
      '  from {',
      '    opacity: 0;',
      '    transform: translate(-50%, -6px);',
      '  }',
      '  to {',
      '    opacity: 1;',
      '    transform: translate(-50%, 0);',
      '  }',
      '}',
      '@keyframes dsh-session-archive-toast-fade {',
      '  to {',
      '    opacity: 0;',
      '    visibility: hidden;',
      '  }',
      '}',
      '@media (prefers-reduced-motion: reduce) {',
      '  .dsh-session-archive-toast {',
      '    animation: dsh-session-archive-toast-fade 1000ms ease var(--dsh-toast-hold, 6000ms) forwards;',
      '  }',
      '}',
    ].join('\n')

    /**
     * 极简快照 store：给 slot 的 hooks（archiveRequest / archiveNotice）与弹层/toast 订阅用。
     * set 每次换新快照对象，订阅方据此重渲染；同一值重复设置不触发。
     * @returns {{ getSnapshot: () => object|null, subscribe: (listener: Function) => Function, set: (value: object|null) => void }}
     */
    function createStore() {
      let value = null
      const listeners = new Set()
      const emit = () => {
        for (const listener of [...listeners]) {
          try {
            listener()
          } catch (error) {
            console.warn('[session-archive] listener failed:', error)
          }
        }
      }
      return {
        getSnapshot: () => value,
        subscribe: (listener) => {
          listeners.add(listener)
          return () => { listeners.delete(listener) }
        },
        set: (next) => {
          if (value === next) return
          value = next
          emit()
        },
      }
    }

    /**
     * 识别「会话仍有进行中的工作」这一特定拒绝：官方 uiWorkspace.archiveSession 失败时抛出
     * WorkspaceArchiveError，其 rpcError.code 为 workspace/session-active，details.activity 列出活动。
     * @param {unknown} reason - 捕获到的异常。
     * @returns {{ activity: unknown[] } | null} 命中时返回 activity（缺省空数组），否则 null。
     */
    function activeArchiveRefusal(reason) {
      if (!(reason instanceof Error) || reason.name !== 'WorkspaceArchiveError') return null
      const rpcError = reason.rpcError
      if (rpcError === null || typeof rpcError !== 'object' || rpcError.code !== 'workspace/session-active') return null
      const activity = rpcError.details?.activity
      return { activity: Array.isArray(activity) ? activity : [] }
    }

    /**
     * 归档动作控制器：把 uiWorkspace 的调用、运行中拒绝落到确认框、成功/失败提示与撤销集中在一处。
     * @param {object} deps
     * @param {{ archiveSession: (sessionId: string, options?: object) => Promise<unknown> }} deps.uiWorkspace - 官方工作区导航服务。
     * @param {{ unarchiveSession: (sessionId: string) => Promise<unknown> }} deps.uiWorkspace - 撤销归档用。
     * @param {{ list: { getSnapshot: () => { byId?: Record<string, { displayTitle?: string }> } } }} deps.sessions - 会话列表。
     * @param {ReturnType<typeof createStore>} deps.store - 确认框请求 store。
     * @param {ReturnType<typeof createStore>} deps.noticeStore - 归档结果 toast store。
     * @param {(message: string, reason: unknown) => void} [deps.warn] - 非预期失败日志。
     * @returns {{ archive: (sessionId: string) => Promise<boolean>, stopAndArchive: (sessionId: string) => Promise<{ ok: boolean }>, closeDialog: () => void, dismissNotice: () => void, undoArchive: (sessionId: string) => Promise<boolean> }}
     */
    function createArchiveActions({ uiWorkspace, sessions, store, noticeStore, warn = console.warn }) {
      const titleOf = (sessionId) => {
        const summary = sessions.list.getSnapshot()?.byId?.[sessionId]
        return typeof summary?.displayTitle === 'string' && summary.displayTitle !== '' ? summary.displayTitle : sessionId
      }
      let noticeSeq = 0
      const showNotice = (kind, sessionId) => {
        noticeSeq += 1
        noticeStore.set({ seq: noticeSeq, kind, ...sessionId === undefined ? {} : { sessionId } })
      }
      return {
        /** 先按「不打断」方式归档；只在官方判定会话仍在运行时打开确认框，其他失败给 toast。 */
        async archive(sessionId) {
          try {
            await uiWorkspace.archiveSession(sessionId)
            showNotice('archived', sessionId)
            return true
          } catch (reason) {
            const refusal = activeArchiveRefusal(reason)
            if (refusal === null) {
              warn('[session-archive] archive rejected:', reason)
              showNotice('failed')
              return false
            }
            store.set({ sessionId, displayTitle: titleOf(sessionId), activity: refusal.activity })
            return false
          }
        },
        /** 确认框里的「停止并归档」：先停活动再归档；成功后清请求并提示，失败保留弹层展示通用错误。 */
        async stopAndArchive(sessionId) {
          try {
            await uiWorkspace.archiveSession(sessionId, { stopActivity: true })
            store.set(null)
            showNotice('stoppedAndArchived', sessionId)
            return { ok: true }
          } catch (reason) {
            warn('[session-archive] stop-and-archive rejected:', reason)
            return { ok: false }
          }
        },
        /** 关闭确认框（取消 / Esc / 点遮罩）。 */
        closeDialog() {
          store.set(null)
        },
        /** 关闭归档结果 toast（超时自动或点撤销成功后）。 */
        dismissNotice() {
          noticeStore.set(null)
        },
        /** toast 上的「撤销」：调用官方取消归档；成功后关掉 toast，失败改用失败提示。 */
        async undoArchive(sessionId) {
          try {
            await uiWorkspace.unarchiveSession(sessionId)
            noticeStore.set(null)
            return true
          } catch (reason) {
            warn('[session-archive] unarchive rejected:', reason)
            showNotice('undoFailed')
            return false
          }
        },
      }
    }

    /**
     * 把一条官方 activity 描述渲染成一行本地化文本（对齐官方 workspace 的 activityLine）。
     * @param {{ kind?: string, items?: Array<{ id?: string, label?: string }> }} entry - 官方 activity 条目。
     * @param {(key: string, args?: object) => string} t - 本插件词典绑定。
     * @returns {string} 例如「1 个后台任务：build」。
     */
    function activityLine(entry, t) {
      const items = Array.isArray(entry?.items) ? entry.items : []
      const n = items.length
      const names = items.map((item) => item?.label ?? item?.id ?? '').join(t('dialog.activity.separator'))
      const plural = n === 1 ? 'one' : 'other'
      switch (entry?.kind) {
        case 'turn': return t('dialog.activity.turn')
        case 'subagent': return t('dialog.activity.subagent.' + plural, { n, names })
        case 'job': return t('dialog.activity.job.' + plural, { n, names })
        case 'schedule': return t('dialog.activity.schedule.' + plural, { n, names })
        default: return t('dialog.activity.other.' + plural, { kind: String(entry?.kind ?? 'other'), n })
      }
    }

    /** 归档图标（路径抄自官方 archive-outline 图标，16×16 / 1px 描边）。 */
    function ArchiveIcon() {
      return h('svg', { width: 14, height: 14, viewBox: '0 0 16 16', fill: 'none', stroke: 'currentColor', strokeWidth: 1, 'aria-hidden': 'true' },
        h('path', { d: 'M13.5 2.5H2.5C1.94772 2.5 1.5 2.94772 1.5 3.5V4.5C1.5 5.05228 1.94772 5.5 2.5 5.5H13.5C14.0523 5.5 14.5 5.05228 14.5 4.5V3.5C14.5 2.94772 14.0523 2.5 13.5 2.5Z' }),
        h('path', { d: 'M2.5 5.5V13.5C2.5 13.7652 2.60536 14.0196 2.79289 14.2071C2.98043 14.3946 3.23478 14.5 3.5 14.5H12.5C12.7652 14.5 13.0196 14.3946 13.2071 14.2071C13.3946 14.0196 13.5 13.7652 13.5 13.5V5.5' }),
        h('path', { d: 'M6.5 9.5H9.5' }))
    }

    /** 关闭图标（弹层标题栏右上角 ×）。 */
    function CloseIcon() {
      return h('svg', { width: 14, height: 14, viewBox: '0 0 16 16', fill: 'none', stroke: 'currentColor', strokeWidth: 1, 'aria-hidden': 'true' },
        h('path', { d: 'M3.5 3.5L12.5 12.5M12.5 3.5L3.5 12.5' }))
    }

    /** 成功图标（圆圈 + 对勾，用于归档成功 toast）。 */
    function SuccessIcon() {
      return h('svg', { width: 16, height: 16, viewBox: '0 0 16 16', fill: 'none', stroke: 'currentColor', strokeWidth: 1.2, 'aria-hidden': 'true' },
        h('circle', { cx: 8, cy: 8, r: 6.5 }),
        h('path', { d: 'M5 8.2L7.1 10.3L11.2 6.1' }))
    }

    /**
     * 会话头部「归档」按钮：permission 不足时直接不渲染；点击一次后禁用至归档请求结束。
     * sessionId / t / useSessionAccess 由会话作用域槽自动注入，archive 由本插件 inject 提供。
     */
    function ArchiveSessionButton({ sessionId, t, useSessionAccess, archive }) {
      const [busy, setBusy] = React.useState(false)
      const canArchive = useSessionAccess(sessionId, 'workspace/archiveSession')
      const onClick = React.useCallback(() => {
        if (busy) return
        setBusy(true)
        Promise.resolve(archive(sessionId)).finally(() => setBusy(false))
      }, [archive, busy, sessionId])
      if (!canArchive) return null
      return h(React.Fragment, null,
        h('style', { key: 'style' }, TRIGGER_CSS),
        h('button', {
          key: 'button',
          type: 'button',
          className: 'dsh-session-archive-trigger',
          'data-session-archive-trigger': '',
          title: t('button.title'),
          'aria-label': t('button.aria'),
          disabled: busy,
          onClick,
        }, h(ArchiveIcon), h('span', null, t('button.label'))))
    }

    /**
     * 归档结果 toast：顶部居中提示 + 可选「撤销」；成功类 6s 自动消失，失败类由下一次操作/超时替换。
     */
    function ArchiveToast({ notice, undoArchive, dismissNotice, t }) {
      const dismissRef = React.useRef(dismissNotice)
      dismissRef.current = dismissNotice
      React.useEffect(() => {
        const timer = setTimeout(() => { dismissRef.current() }, NOTICE_HOLD_MS + NOTICE_FADE_MS)
        return () => { clearTimeout(timer) }
      }, [notice.seq])
      const success = notice.kind === 'archived' || notice.kind === 'stoppedAndArchived'
      if (!success) {
        return h('div', {
          className: 'dsh-session-archive-toast',
          role: 'alert',
          style: { '--dsh-toast-hold': NOTICE_HOLD_MS + 'ms' },
        },
          h('style', null, TOAST_CSS),
          h('span', { className: 'dsh-session-archive-toast-text' }, t(notice.kind === 'undoFailed' ? 'toast.undoFailed' : 'toast.failed')))
      }
      return h('div', {
        className: 'dsh-session-archive-toast',
        role: 'status',
        style: { '--dsh-toast-hold': NOTICE_HOLD_MS + 'ms' },
      },
        h('style', null, TOAST_CSS),
        h('span', { className: 'dsh-session-archive-toast-icon', 'aria-hidden': 'true' }, h(SuccessIcon)),
        h('span', { className: 'dsh-session-archive-toast-text' },
          t(notice.kind === 'archived' ? 'toast.archived.prefix' : 'toast.stoppedAndArchived.prefix'),
          h('button', {
            type: 'button',
            className: 'dsh-session-archive-toast-action',
            onClick: () => { undoArchive(notice.sessionId) },
          }, t('toast.undo')),
          t('toast.archived.suffix')))
    }

    /** 弹层入口：按 store 挂确认框与归档结果 toast（两者可为空）。 */
    function ArchiveOverlay({ useArchiveRequest, useArchiveNotice, stopAndArchive, closeArchiveDialog, undoArchive, dismissNotice, t }) {
      const request = useArchiveRequest((pending) => pending)
      const notice = useArchiveNotice((pending) => pending)
      if (request === null && notice === null) return null
      return h(React.Fragment, null,
        request === null ? null : h(ArchiveConfirmDialog, {
          key: request.sessionId,
          request,
          stopAndArchive,
          closeDialog: closeArchiveDialog,
          t,
        }),
        notice === null ? null : h(ArchiveToast, {
          key: notice.seq,
          notice,
          undoArchive,
          dismissNotice,
          t,
        }))
    }

    /**
     * 运行中确认表单：确认后调用 stopAndArchive；处理焦点（打开聚焦取消按钮、关闭归还焦点）、
     * Escape 关闭与 Tab 循环（仅在本弹层内，行为对齐官方 Modal 的简化版）。
     */
    function ArchiveConfirmDialog({ request, stopAndArchive, closeDialog, t }) {
      const [archiving, setArchiving] = React.useState(false)
      const [error, setError] = React.useState(null)
      const dialogRef = React.useRef(null)
      const closeRef = React.useRef(() => {})
      const close = React.useCallback(() => {
        if (archiving) return
        closeDialog()
      }, [archiving, closeDialog])
      closeRef.current = close
      const confirm = React.useCallback(() => {
        if (archiving) return
        setArchiving(true)
        setError(null)
        Promise.resolve(stopAndArchive(request.sessionId)).then((result) => {
          if (result?.ok === true) return
          setArchiving(false)
          setError(true)
        }, () => {
          setArchiving(false)
          setError(true)
        })
      }, [archiving, request.sessionId, stopAndArchive])
      React.useEffect(() => {
        const element = dialogRef.current
        if (element === null) return undefined
        const doc = element.ownerDocument
        const previous = doc.activeElement
        const focusable = 'button:not(:disabled)'
        const initial = element.querySelector('[data-modal-autofocus]') ?? element.querySelector(focusable) ?? element
        initial.focus()
        const onKeyDown = (event) => {
          if (event.defaultPrevented || event.ctrlKey || event.altKey || event.metaKey) return
          if (event.key === 'Escape' && !event.shiftKey) {
            event.preventDefault()
            if (!event.repeat) closeRef.current()
            return
          }
          if (event.key !== 'Tab') return
          const items = [...element.querySelectorAll(focusable)]
          if (items.length === 0) {
            event.preventDefault()
            element.focus()
            return
          }
          const first = items[0]
          const last = items[items.length - 1]
          const atEdge = event.shiftKey ? doc.activeElement === first : doc.activeElement === last
          if (doc.activeElement === element || !element.contains(doc.activeElement) || atEdge) {
            event.preventDefault()
            const target = event.shiftKey ? last : first
            target.focus()
          }
        }
        doc.addEventListener('keydown', onKeyDown)
        return () => {
          doc.removeEventListener('keydown', onKeyDown)
          if (previous instanceof HTMLElement && previous.isConnected) previous.focus()
        }
      }, [])
      return h('div', {
        className: 'dsh-session-archive-root',
        'data-session-archive-dialog': '',
      },
        h('style', null, DIALOG_CSS),
        h('div', { className: 'dsh-session-archive-mask', 'aria-hidden': 'true', onClick: close }),
        h('div', {
          ref: dialogRef,
          tabIndex: -1,
          className: 'dsh-session-archive-dialog',
          role: 'dialog',
          'aria-modal': 'true',
          'aria-label': t('dialog.title'),
        },
          h('div', { className: 'dsh-session-archive-content' },
            h('div', { className: 'dsh-session-archive-header' },
              h('h2', { className: 'dsh-session-archive-title' }, t('dialog.title')),
              h('button', {
                type: 'button',
                className: 'dsh-session-archive-close',
                'aria-label': t('dialog.close'),
                disabled: archiving,
                onClick: close,
              }, h(CloseIcon))),
            h('p', { className: 'dsh-session-archive-desc' }, t('dialog.desc', { title: request.displayTitle })),
            (Array.isArray(request.activity) && request.activity.length > 0) || archiving || error !== null
              ? h('div', { className: 'dsh-session-archive-body' },
                  Array.isArray(request.activity) && request.activity.length > 0
                    ? h('ul', { className: 'dsh-session-archive-activity', 'aria-label': t('dialog.activity') },
                        ...request.activity.map((entry, index) => h('li', { key: String(entry?.kind ?? 'other') + '-' + String(index) }, activityLine(entry, t))))
                    : null,
                  archiving ? h('div', { className: 'dsh-session-archive-status', role: 'status' }, t('dialog.pending')) : null,
                  error !== null ? h('div', { className: 'dsh-session-archive-error', role: 'alert' }, t('dialog.error')) : null)
              : null),
          h('div', { className: 'dsh-session-archive-footer' },
            h('button', {
              type: 'button',
              className: 'dsh-session-archive-action dsh-session-archive-action-outline',
              'data-modal-autofocus': '',
              disabled: archiving,
              onClick: close,
}, t('dialog.cancel')),
            h('button', {
              type: 'button',
              className: 'dsh-session-archive-action dsh-session-archive-action-outline dsh-session-archive-action-danger',
              disabled: archiving,
              onClick: confirm,
}, t('dialog.confirm')))))
    }

    /**
     * 注册词典、会话头归档按钮与运行中确认弹层。
     * @param {object} ctx - 客户端根上下文（经 exports.inject 声明 locale/slots/uiWorkspace/sessions 依赖）。
     */
    function apply(ctx) {
      ctx.effect(() => ctx.locale.register(NS, { zh, en }), 'session-archive: dictionaries')
      const store = createStore()
      const noticeStore = createStore()
      const actions = createArchiveActions({
        uiWorkspace: ctx.uiWorkspace,
        sessions: ctx.sessions,
        store,
        noticeStore,
        warn: (message, reason) => console.warn(message, reason),
      })
      ctx.slots.inject('conversation.session.header.actions', () => ctx.slots.register({
        name: 'conversation.session.header.actions',
        id: 'session-archive',
        order: 0,
        locale: NS,
        inject: () => ({ archive: actions.archive }),
      }, ArchiveSessionButton))
      ctx.slots.inject('shell.overlay', () => ctx.slots.register({
        name: 'shell.overlay',
        id: 'session-archive',
        locale: NS,
        inject: () => ({
          hooks: { archiveRequest: store, archiveNotice: noticeStore },
          stopAndArchive: actions.stopAndArchive,
          closeArchiveDialog: actions.closeDialog,
          undoArchive: actions.undoArchive,
          dismissNotice: actions.dismissNotice,
        }),
      }, ArchiveOverlay))
    }

    exports.apply = apply
    exports.inject = ['locale', 'slots', 'uiWorkspace', 'sessions']
    exports.createStore = createStore
    exports.activeArchiveRefusal = activeArchiveRefusal
    exports.createArchiveActions = createArchiveActions
    exports.activityLine = activityLine
    return module.exports
  },
})

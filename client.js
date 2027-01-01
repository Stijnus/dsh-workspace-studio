/**
 * Browser half of dsh-workspace-studio.
 *
 * One client module carries both surfaces: the conversation moves dialogs and
 * the sidebar workspace sections. They are built as two independent installers
 * so a failure in the DOM-level section layer cannot take down the move/delete
 * actions, and vice versa.
 */

window.__ModuleLoader__.load({
  id: 'dsh-workspace-studio',
  factory(require) {
    const createMoves = (require) => {

    const React = require('react')
    const h = React.createElement
    const ReactDOM = require('react-dom')

    const NS = 'workspace-studio'
    const ENDPOINT = '/api/workspace-studio/move'
    const ORGANIZE_ENDPOINT = '/api/workspace-studio/organize'
    const DELETE_ENDPOINT = '/api/workspace-studio/delete-session'
    const VERSION_ENDPOINT = '/api/workspace-studio/version'
    const ORGANIZER_ENDPOINT = '/api/workspace-studio/organizer'
    const PACKAGE_NAME = 'dsh-workspace-studio'
    const ORGANIZER_INTERVALS = [60, 180, 360, 720, 1440]
    const OVERLAY_SLOT = 'shell.overlay'
    const MOVE_ORDER = 350
    const DELETE_ORDER = 700
    const ORGANIZE_ORDER = 150
    const ORGANIZE_ALL_ORDER = 40
    const MOVE_ICON = 'workspace-studio.move'
    const DELETE_ICON = 'workspace-studio.delete'
    const ORGANIZE_ICON = 'workspace-studio.organize'

    /** Quiet, user-initiated suite star link. */
    const STAR_SUITE_URL = 'https://github.com/Stijnus?tab=repositories&q=dsh'

    const DICTIONARIES = {
      en: {
        'menu.label': 'Move to workspace…',
        'organize.menu': 'Organize conversations…',
        'organize.menuAll': 'Organize all conversations…',
        'organize.title': 'Organize conversations',
        'organize.description':
          'Group current conversations into project workspaces by their folders and titles. Review the plan below — nothing moves until you confirm.',
        'organize.scope': 'Only conversations in “{title}” are considered.',
        'organize.loading': 'Scanning conversations…',
        'organize.empty': 'No conversation can be grouped automatically here.',
        'organize.summary':
          '{considered} conversations · {moves} to move · {create} workspace(s) to create · {reuse} to reuse · {stays} stay put',
        'organize.create': 'CREATE',
        'organize.reuse': 'REUSE',
        'organize.move': 'move',
        'organize.attach': 'attach',
        'organize.sessions': '{count} conversations',
        'organize.stays': '{count} conversations stay where they are.',
        'organize.selectAll': 'Select all',
        'organize.confirm': 'Organize {count}',
        'organize.applying': 'Organizing…',
        'organize.noSelection': 'Select at least one workspace.',
        'organize.applyFailed': '{count} conversation(s) could not be moved: {detail}',
        'organize.applyError': 'The selection could not be organized.',
        'organize.planFailed': 'The organization plan could not be loaded.',
        'organize.done': 'Organized {count} conversations.',
        'delete.menu': 'Delete conversation…',
        'delete.title': 'Delete conversation',
        'delete.description': 'Permanently delete “{title}”?',
        'delete.warning':
          'This removes the session log from disk and cannot be undone. Archive the conversation instead if you might need it later.',
        'delete.confirm': 'Delete',
        'delete.deleting': 'Deleting…',
        'delete.errorLive': 'This conversation is currently open. Close it, then try again.',
        'delete.errorNotFound': 'That conversation no longer exists.',
        'delete.errorSubagent': 'A subagent conversation cannot be deleted on its own.',
        'delete.errorUnreadable': 'The conversation log cannot be read, so it was not deleted.',
        'delete.errorFailed': 'The conversation could not be deleted.',
        'delete.errorForbidden': 'This caller may not delete conversations.',
        'delete.errorBusy': 'Another move or delete is already running for this conversation.',
        'delete.errorUnsafe': 'The stored conversation log could not be safely located, so it was not deleted.',
        'delete.errorUnmaterialized': 'This conversation has no stored log yet.',
        'delete.errorPartial': 'The log could not be removed and the conversation grouping may have changed. Reload the sidebar.',
        'dialog.title': 'Move to workspace',
        'dialog.description':
          'Copy “{title}” into another workspace. It continues there as a new conversation; the original is archived and can be restored.',
        'dialog.untitled': 'this conversation',
        'dialog.target': 'Target workspace',
        'dialog.empty': 'There is no other workspace yet. Create one below.',
        'dialog.create': 'New workspace…',
        'dialog.createBusy': 'Choosing folder…',
        'dialog.copyNote': 'The full history and title are kept. The moved conversation gets a new session ID.',
        'dialog.close': 'Close',
        cancel: 'Cancel',
        starSuite: 'Star the suite',
        starSuiteTitle: 'Star the Stijnus DSH plugin suite on GitHub',
        confirm: 'Move',
        moving: 'Moving…',
        'error.unauthorized': 'This browser is not signed in to the harness.',
        'error.forbidden': 'This caller may not move conversations.',
        'error.invalid': 'The move request was rejected as invalid.',
        'error.sessionNotFound': 'That conversation no longer exists.',
        'error.workspaceNotFound': 'That workspace no longer exists.',
        'error.noOrigin': 'This conversation records no starting directory, so it cannot be placed in a workspace.',
        'error.subagent': 'A subagent conversation cannot be moved.',
        'error.blank': 'This conversation has no history yet.',
        'error.archived': 'This conversation is archived. Restore it first.',
        'error.sameWorkspace': 'This conversation is already in that workspace.',
        'error.workspaceMissing': 'The target workspace folder is not available.',
        'error.noPicker': 'This build cannot open a folder picker, so a workspace cannot be created here.',
        'error.createWorkspace': 'The folder could not be added as a workspace.',
        'error.newWorkspaceIsCurrent': 'That folder is already this conversation\u2019s workspace.',
        'error.failed': 'The conversation could not be moved.',
        'error.unknown': 'The conversation could not be moved.',
        'error.network': 'The harness could not be reached. Try again.',
        'error.sessionActive':
          'The conversation still has running work: {activity}. Stop it, then try again.',
        'error.sessionActivePlain': 'The conversation still has running work. Stop it, then try again.',
        'activity.turn': 'a running turn',
        'activity.subagent': 'running subagents',
        'activity.job': 'background jobs',
        'activity.schedule': 'scheduled tasks',
        summary: 'Sidebar sections, organizer schedule, and version status.',
        'settings.loading': 'Loading organizer settings…',
        'settings.loadFailed': 'Organizer settings could not be loaded.',
        'settings.retry': 'Retry',
        'settings.intro': 'Automatic passes let the AI organizer tidy the sidebar sections in the background.',
        'settings.enabled': 'Automatic organizer passes',
        'settings.enabledNote': 'An AI pass reviews your workspaces and files them into sections from the default model.',
        'settings.interval': 'Check every',
        'settings.intervalNote': 'Automatic passes only run when the sidebar changed.',
        'settings.interval.hour': 'Every hour',
        'settings.interval.3hours': 'Every 3 hours',
        'settings.interval.6hours': 'Every 6 hours',
        'settings.interval.12hours': 'Every 12 hours',
        'settings.interval.day': 'Every day',
        'settings.protectPinned': 'Keep the Pinned section untouched',
        'settings.protectPinnedNote': 'Workspaces you filed under Pinned stay there and are never reassigned.',
        'settings.sectionsNote': 'Sections, icons and auto-placement rules are edited with the pencil button next to the Workspaces header.',
        'settings.saving': 'Saving…',
        'settings.saved': 'Saved',
        'settings.saveFailed': 'Could not save. Try again.',
        versionTitle: 'Version information',
        versionRailTitle: 'Latest release',
        versionCheck: 'Check again',
        versionChecking: 'Checking…',
        versionUpToDate: 'Up to date',
        versionAvailable: 'Update available: {version}',
        versionAhead: 'Ahead of npm',
        versionAheadDetail: 'This local copy ({current}) is newer than the latest release ({latest}).',
        versionUnpublished: 'Not published on npm',
        versionUnpublishedDetail: 'There is no release to compare with this build.',
        versionUnreachable: 'Couldn’t check for updates',
        versionUnreachableDetail: 'The npm registry could not be reached. Try again later.',
        versionUnknown: 'Couldn’t compare versions',
        versionUnknownDetail: 'Installed {current}, latest {latest}.',
        versionLastChecked: 'Last checked at {time}',
        versionCurrent: 'Current version',
        versionLatest: 'Latest version',
        versionRelease: 'View release',
        versionLinkedNote: 'This copy is linked from a local folder. Update its git checkout to pick up a new release.',
      },
      zh: {
        'menu.label': '移动到工作区…',
        'organize.menu': '自动整理会话…',
        'organize.menuAll': '整理全部会话…',
        'organize.title': '自动整理会话',
        'organize.description':
          '按文件夹与标题将当前会话归入对应的项目工作区。请先检查下面的计划，确认之前不会移动任何内容。',
        'organize.scope': '仅考虑“{title}”中的会话。',
        'organize.loading': '正在扫描会话…',
        'organize.empty': '这里没有可自动整理的会话。',
        'organize.summary':
          '{considered} 个会话 · {moves} 个将移动 · 新建 {create} 个工作区 · 复用 {reuse} 个 · {stays} 个保持不变',
        'organize.create': '新建',
        'organize.reuse': '复用',
        'organize.move': '移动',
        'organize.attach': '直接归入',
        'organize.sessions': '{count} 个会话',
        'organize.stays': '{count} 个会话保持原位。',
        'organize.selectAll': '全选',
        'organize.confirm': '整理 {count} 个',
        'organize.applying': '正在整理…',
        'organize.noSelection': '请至少选择一个工作区。',
        'organize.applyFailed': '{count} 个会话无法移动：{detail}',
        'organize.applyError': '无法整理所选内容。',
        'organize.planFailed': '无法加载整理计划。',
        'organize.done': '已整理 {count} 个会话。',
        'delete.menu': '删除会话…',
        'delete.title': '删除会话',
        'delete.description': '永久删除“{title}”？',
        'delete.warning': '这会从磁盘中移除会话日志，且无法撤销。如果以后可能用到，请改用归档。',
        'delete.confirm': '删除',
        'delete.deleting': '正在删除…',
        'delete.errorLive': '该会话当前处于打开状态。请先关闭后再试。',
        'delete.errorNotFound': '该会话已不存在。',
        'delete.errorSubagent': '子代理会话不能单独删除。',
        'delete.errorUnreadable': '无法读取会话日志，因此未删除。',
        'delete.errorFailed': '无法删除该会话。',
        'delete.errorForbidden': '当前调用方无权删除会话。',
        'delete.errorBusy': '该会话已有其他移动或删除操作正在进行。',
        'delete.errorUnsafe': '无法安全定位该会话的日志，因此未删除。',
        'delete.errorUnmaterialized': '该会话还没有已存储的日志。',
        'delete.errorPartial': '无法移除日志，且会话的工作区分组可能已改变。请刷新侧边栏。',
        'dialog.title': '移动到工作区',
        'dialog.description': '将“{title}”复制到另一个工作区。它会在那里作为新会话继续，原会话会被归档并可恢复。',
        'dialog.untitled': '此会话',
        'dialog.target': '目标工作区',
        'dialog.empty': '还没有其他工作区。可在下方新建一个。',
        'dialog.create': '新建工作区…',
        'dialog.createBusy': '正在选择文件夹…',
        'dialog.copyNote': '完整历史与标题会保留，移动后的会话会获得新的会话 ID。',
        'dialog.close': '关闭',
        cancel: '取消',
        starSuite: '为插件套件点星',
        starSuiteTitle: '在 GitHub 上为 Stijnus 的 DSH 插件套件点星',
        confirm: '移动',
        moving: '正在移动…',
        'error.unauthorized': '当前浏览器尚未登录 Harness。',
        'error.forbidden': '当前调用方无权移动会话。',
        'error.invalid': '移动请求无效，已被拒绝。',
        'error.sessionNotFound': '该会话已不存在。',
        'error.workspaceNotFound': '该工作区已不存在。',
        'error.noOrigin': '该会话没有记录起始目录，无法放入工作区。',
        'error.subagent': '子代理会话无法移动。',
        'error.blank': '该会话还没有历史记录。',
        'error.archived': '该会话已归档，请先恢复。',
        'error.sameWorkspace': '该会话已在目标工作区中。',
        'error.workspaceMissing': '目标工作区文件夹不可用。',
        'error.noPicker': '此构建无法打开文件夹选择器，因此无法在此新建工作区。',
        'error.createWorkspace': '该文件夹无法添加为工作区。',
        'error.newWorkspaceIsCurrent': '该文件夹已经是此会话所在的工作区。',
        'error.failed': '无法移动该会话。',
        'error.unknown': '无法移动该会话。',
        'error.network': '无法连接到 Harness，请重试。',
        'error.sessionActive': '该会话仍有运行中的工作：{activity}。请先停止后再试。',
        'error.sessionActivePlain': '该会话仍有运行中的工作。请先停止后再试。',
        'activity.turn': '运行中的回合',
        'activity.subagent': '运行中的子代理',
        'activity.job': '后台任务',
        'activity.schedule': '定时任务',
        summary: '侧边栏分区、整理器计划与版本状态。',
        'settings.loading': '正在加载整理器设置…',
        'settings.loadFailed': '无法加载整理器设置。',
        'settings.retry': '重试',
        'settings.intro': '自动整理会让 AI 整理器在后台整理侧边栏分区。',
        'settings.enabled': '自动整理',
        'settings.enabledNote': 'AI 整理使用默认模型检查工作区并将其归入分区。',
        'settings.interval': '检查间隔',
        'settings.intervalNote': '只有侧边栏发生变化时才会运行自动整理。',
        'settings.interval.hour': '每小时',
        'settings.interval.3hours': '每 3 小时',
        'settings.interval.6hours': '每 6 小时',
        'settings.interval.12hours': '每 12 小时',
        'settings.interval.day': '每天',
        'settings.protectPinned': '保留 Pinned 分区不变',
        'settings.protectPinnedNote': '归入 Pinned 的工作区会留在原处，不会被重新分配。',
        'settings.sectionsNote': '分区、图标和自动归位规则通过 Workspaces 标题旁的铅笔按钮编辑。',
        'settings.saving': '正在保存…',
        'settings.saved': '已保存',
        'settings.saveFailed': '保存失败，请重试。',
        versionTitle: '版本信息',
        versionRailTitle: '最新发布',
        versionCheck: '重新检查',
        versionChecking: '正在检查…',
        versionUpToDate: '已是最新版本',
        versionAvailable: '有新版本：{version}',
        versionAhead: '领先于 npm 版本',
        versionAheadDetail: '本地副本（{current}）比最新发布版本（{latest}）更新。',
        versionUnpublished: '尚未发布到 npm',
        versionUnpublishedDetail: '没有可与此构建比较的发布版本。',
        versionUnreachable: '无法检查更新',
        versionUnreachableDetail: '无法连接 npm registry，请稍后重试。',
        versionUnknown: '无法比较版本',
        versionUnknownDetail: '已安装 {current}，最新 {latest}。',
        versionLastChecked: '上次检查于 {time}',
        versionCurrent: '当前版本',
        versionLatest: '最新版本',
        versionRelease: '查看发布',
        versionLinkedNote: '此副本从本地文件夹链接。请更新其 git 检出以获取新版本。',
      },
    }

    const ERROR_KEYS = {
      unauthorized: 'error.unauthorized',
      forbidden: 'error.forbidden',
      'invalid-body': 'error.invalid',
      'unsupported-media-type': 'error.invalid',
      'method-not-allowed': 'error.invalid',
      'session-not-found': 'error.sessionNotFound',
      'workspace-not-found': 'error.workspaceNotFound',
      'no-origin': 'error.noOrigin',
      'subagent-session': 'error.subagent',
      'blank-session': 'error.blank',
      'already-archived': 'error.archived',
      'same-workspace': 'error.sameWorkspace',
      'workspace-missing': 'error.workspaceMissing',
      'move-failed': 'error.failed',
    }

    const ACTIVITY_KEYS = {
      turn: 'activity.turn',
      subagent: 'activity.subagent',
      job: 'activity.job',
      schedule: 'activity.schedule',
    }

    // The menu unmounts with its popup, so the dialog request lives at module
    // scope and the shell overlay entry renders it.
    let moveRequest = null
    const requestListeners = new Set()

    function openMoveDialog(sessionId, displayTitle) {
      moveRequest = { sessionId, displayTitle, nonce: `${Date.now()}-${Math.random()}` }
      for (const listener of requestListeners) listener(moveRequest)
    }

    function closeMoveDialog() {
      moveRequest = null
      for (const listener of requestListeners) listener(null)
    }

    function useMoveRequest() {
      const [current, setCurrent] = React.useState(moveRequest)
      React.useEffect(() => {
        requestListeners.add(setCurrent)
        setCurrent(moveRequest)
        return () => {
          requestListeners.delete(setCurrent)
        }
      }, [])
      return current
    }

    const BACKDROP_STYLE = {
      position: 'fixed',
      inset: 0,
      zIndex: 40,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '16px',
      background: 'rgba(0, 0, 0, 0.4)',
      pointerEvents: 'auto',
    }

    const CARD_STYLE = {
      display: 'flex',
      flexDirection: 'column',
      gap: '12px',
      width: 'min(460px, calc(100vw - 32px))',
      maxHeight: 'calc(100vh - 64px)',
      boxSizing: 'border-box',
      padding: '20px',
      borderRadius: '12px',
      border: '0.5px solid var(--dsw-alias-border-l2)',
      background: 'var(--dsw-alias-bg-overlay)',
      color: 'var(--dsw-alias-label-primary)',
      boxShadow: '0 16px 48px rgba(0, 0, 0, 0.28)',
    }

    const TITLE_STYLE = { margin: 0, fontSize: '16px', lineHeight: '24px', fontWeight: 600 }
    const DESCRIPTION_STYLE = {
      margin: 0,
      fontSize: '13px',
      lineHeight: '20px',
      color: 'var(--dsw-alias-label-secondary)',
    }
    const LIST_STYLE = {
      display: 'flex',
      flexDirection: 'column',
      gap: '4px',
      overflowY: 'auto',
      maxHeight: '38vh',
      padding: '2px',
      margin: '0 -2px',
    }
    const OPTION_STYLE = {
      display: 'flex',
      alignItems: 'center',
      gap: '10px',
      padding: '8px 10px',
      borderRadius: '8px',
      border: '0.5px solid transparent',
      cursor: 'pointer',
    }
    const OPTION_SELECTED_STYLE = {
      borderColor: 'var(--dsw-alias-brand-primary)',
      background: 'var(--dsw-alias-bg-layer-2)',
    }
    const OPTION_TITLE_STYLE = { fontSize: '13px', lineHeight: '20px', fontWeight: 500 }
    const OPTION_PATH_STYLE = {
      fontSize: '12px',
      lineHeight: '18px',
      color: 'var(--dsw-alias-label-secondary)',
      opacity: 0.75,
      overflow: 'hidden',
      textOverflow: 'ellipsis',
      whiteSpace: 'nowrap',
    }
    const EMPTY_STYLE = {
      margin: 0,
      padding: '10px 2px',
      fontSize: '13px',
      lineHeight: '20px',
      color: 'var(--dsw-alias-label-secondary)',
    }
    const CREATE_BUTTON_STYLE = {
      display: 'flex',
      alignItems: 'center',
      gap: '8px',
      width: '100%',
      boxSizing: 'border-box',
      marginTop: '2px',
      padding: '7px 10px',
      borderRadius: '8px',
      border: '0.5px dashed var(--dsw-alias-border-l2)',
      background: 'transparent',
      color: 'var(--dsw-alias-label-secondary)',
      font: 'inherit',
      fontSize: '13px',
      lineHeight: '20px',
      textAlign: 'left',
      cursor: 'pointer',
    }
    const NOTE_STYLE = {
      margin: 0,
      fontSize: '12px',
      lineHeight: '18px',
      color: 'var(--dsw-alias-label-secondary)',
      opacity: 0.85,
    }
    const ERROR_STYLE = {
      margin: 0,
      padding: '8px 10px',
      borderRadius: '8px',
      border: '0.5px solid var(--dsw-alias-state-error-primary)',
      fontSize: '13px',
      lineHeight: '20px',
      color: 'var(--dsw-alias-state-error-primary)',
    }
    const DONE_STYLE = {
      margin: 0,
      fontSize: '13px',
      lineHeight: '20px',
      color: 'var(--dsw-alias-label-primary)',
    }
    const FOOTER_STYLE = {
      display: 'flex',
      justifyContent: 'flex-end',
      gap: '8px',
      paddingTop: '4px',
    }
    const BUTTON_BASE = {
      font: 'inherit',
      fontSize: '13px',
      lineHeight: '20px',
      padding: '6px 14px',
      borderRadius: '8px',
      cursor: 'pointer',
    }
    const BUTTON_SECONDARY = {
      ...BUTTON_BASE,
      border: '0.5px solid var(--dsw-alias-border-l2)',
      background: 'transparent',
      color: 'var(--dsw-alias-label-primary)',
    }
    const BUTTON_PRIMARY = {
      ...BUTTON_BASE,
      border: '0.5px solid transparent',
      background: 'var(--dsw-alias-brand-primary)',
      color: '#ffffff',
    }
    const BUTTON_DISABLED = { opacity: 0.5, cursor: 'default' }

    /** Folder-with-arrow glyph for the menu row. */
    function MoveIcon() {
      return h(
        'svg',
        {
          width: 16,
          height: 16,
          viewBox: '0 0 16 16',
          fill: 'none',
          stroke: 'currentColor',
          strokeWidth: 1.3,
          strokeLinecap: 'round',
          strokeLinejoin: 'round',
          'aria-hidden': true,
          style: { display: 'block', flex: 'none' },
        },
        h('path', { d: 'M1.75 4.25a1 1 0 0 1 1-1h2.9l1.2 1.4h5.4a1 1 0 0 1 1 1v6.1a1 1 0 0 1-1 1H2.75a1 1 0 0 1-1-1z' }),
        h('path', { d: 'M6.1 7.9h3.6' }),
        h('path', { d: 'M8.3 6.3 9.9 7.9 8.3 9.5' }),
      )
    }

    /** Plus glyph for the create-workspace row. */
    function PlusIcon() {
      return h(
        'svg',
        {
          width: 16,
          height: 16,
          viewBox: '0 0 16 16',
          fill: 'none',
          stroke: 'currentColor',
          strokeWidth: 1.4,
          strokeLinecap: 'round',
          'aria-hidden': true,
          style: { display: 'block', flex: 'none' },
        },
        h('path', { d: 'M8 3.25v9.5' }),
        h('path', { d: 'M3.25 8h9.5' }),
      )
    }

    /**
     * The shell overlay entry: nothing while no move is pending, otherwise one
     * picker keyed by request so a new request starts clean state.
     * @param props - overlay share, the raise hook's value, and the settled move.
     * @returns the open dialog, or null.
     */
    function MoveDialogEntry({ useWorkspaces, t, onMoved, pickDirectory, createWorkspace }) {
      const request = useMoveRequest()
      if (request === null) return null
      return h(MoveDialog, {
        key: `${request.sessionId}:${request.nonce}`,
        request,
        useWorkspaces,
        t,
        onClose: closeMoveDialog,
        onMoved,
        pickDirectory,
        createWorkspace,
      })
    }

    /**
     * One move request's dialog: pick a target Workspace, confirm, report a
     * failure inline. Escape and the backdrop close it while idle. A folder
     * can be registered as a new Workspace from here through the composed
     * directory picker.
     * @param props - request, Workspaces Hook, locale, close, success hop, and
     *   the directory-pick/create callbacks.
     * @returns the dialog.
     */
    function MoveDialog({ request, useWorkspaces, t, onClose, onMoved, pickDirectory, createWorkspace }) {
      const workspaces = useWorkspaces((snapshot) => snapshot.items)
      const options = workspaces.filter((workspace) => !workspace.sessionIds.includes(request.sessionId))
      const [selected, setSelected] = React.useState(options[0]?.workspaceId ?? null)
      const [busy, setBusy] = React.useState(false)
      const [creating, setCreating] = React.useState(false)
      const [error, setError] = React.useState(null)
      const cardRef = React.useRef(null)
      const restoreFocusRef = React.useRef(null)
      const optionKey = options.map((workspace) => workspace.workspaceId).join('|')

      React.useEffect(() => {
        setSelected((current) => {
          if (current !== null && options.some((workspace) => workspace.workspaceId === current)) return current
          return options[0]?.workspaceId ?? null
        })
      }, [optionKey])

      React.useEffect(() => {
        restoreFocusRef.current = typeof document === 'undefined' ? null : document.activeElement
        const card = cardRef.current
        const initial = card?.querySelector('[data-autofocus]') ?? card?.querySelector('button')
        initial?.focus()
        return () => {
          const previous = restoreFocusRef.current
          if (previous !== null && typeof previous.focus === 'function') {
            try {
              previous.focus()
            } catch {
              // The row that opened the menu may have moved or unmounted.
            }
          }
        }
      }, [])

      React.useEffect(() => {
        if (busy || typeof document === 'undefined') return undefined
        const onKeyDown = (event) => {
          if (event.key !== 'Escape') return
          event.preventDefault()
          event.stopPropagation()
          onClose()
        }
        document.addEventListener('keydown', onKeyDown, true)
        return () => document.removeEventListener('keydown', onKeyDown, true)
      }, [busy, creating, onClose])

      const close = () => {
        if (busy || creating) return
        onClose()
      }

      const confirm = async () => {
        if (busy || creating || selected === null) return
        setBusy(true)
        setError(null)
        try {
          const response = await fetch(ENDPOINT, {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({ sessionId: request.sessionId, workspaceId: selected }),
          })
          const payload = await response.json().catch(() => null)
          if (!response.ok || payload?.ok !== true) {
            setBusy(false)
            setError(describeFailure(payload, t))
            return
          }
          setBusy(false)
          onMoved(payload)
        } catch (reason) {
          setBusy(false)
          setError(t('error.network'))
        }
      }

      const createAndSelect = async () => {
        if (busy || creating) return
        if (typeof pickDirectory !== 'function' || typeof createWorkspace !== 'function') {
          setError(t('error.noPicker'))
          return
        }
        setCreating(true)
        setError(null)
        try {
          const path = await pickDirectory()
          if (typeof path !== 'string' || path === '') {
            setCreating(false)
            return
          }
          const workspace = await createWorkspace({ path })
          setCreating(false)
          if (workspace === undefined || workspace === null || typeof workspace.workspaceId !== 'string') {
            setError(t('error.createWorkspace'))
            return
          }
          if (Array.isArray(workspace.sessionIds) && workspace.sessionIds.includes(request.sessionId)) {
            setError(t('error.newWorkspaceIsCurrent'))
            return
          }
          setSelected(workspace.workspaceId)
        } catch (reason) {
          setCreating(false)
          setError(t('error.createWorkspace'))
        }
      }

      const trapTab = (event) => {
        if (event.key !== 'Tab') return
        const card = cardRef.current
        if (card === null) return
        const focusable = [...card.querySelectorAll('button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])')]
        if (focusable.length === 0) return
        const first = focusable[0]
        const last = focusable[focusable.length - 1]
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault()
          last.focus()
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault()
          first.focus()
        }
      }

      const titleText = typeof request.displayTitle !== 'string' || request.displayTitle === '' ? t('dialog.untitled') : request.displayTitle
      const idle = !busy && !creating
      const blocked = !idle || selected === null

      return h(
        'div',
        {
          style: BACKDROP_STYLE,
          onMouseDown: (event) => {
            if (event.target === event.currentTarget) close()
          },
        },
        h(
          'div',
          {
            ref: cardRef,
            role: 'dialog',
            'aria-modal': 'true',
            'aria-labelledby': 'workspace-studio-title',
            'aria-describedby': 'workspace-studio-description',
            style: CARD_STYLE,
            onKeyDown: trapTab,
          },
          h('h2', { id: 'workspace-studio-title', style: TITLE_STYLE }, t('dialog.title')),
          h(
            'p',
            { id: 'workspace-studio-description', style: DESCRIPTION_STYLE },
            t('dialog.description').replace('{title}', titleText),
          ),
          h(
            'div',
            { role: 'radiogroup', 'aria-label': t('dialog.target'), style: LIST_STYLE },
            options.length === 0
              ? h('p', { style: EMPTY_STYLE }, t('dialog.empty'))
              : options.map((workspace, index) =>
                  h(
                    'label',
                    {
                      key: workspace.workspaceId,
                      style:
                        selected === workspace.workspaceId
                          ? { ...OPTION_STYLE, ...OPTION_SELECTED_STYLE }
                          : OPTION_STYLE,
                    },
                    h('input', {
                      type: 'radio',
                      name: 'workspace-studio-target',
                      value: workspace.workspaceId,
                      checked: selected === workspace.workspaceId,
                      disabled: busy || creating,
                      ...(index === 0 ? { 'data-autofocus': true } : {}),
                      onChange: () => setSelected(workspace.workspaceId),
                      style: { flex: 'none', accentColor: 'var(--dsw-alias-brand-primary)' },
                    }),
                    h(
                      'span',
                      { style: { display: 'flex', flexDirection: 'column', gap: '1px', minWidth: 0 } },
                      h('span', { style: OPTION_TITLE_STYLE }, workspace.title),
                      h('span', { style: OPTION_PATH_STYLE }, workspace.path),
                    ),
                  ),
                ),
          ),
          h(
            'button',
            {
              type: 'button',
              style: busy || creating ? { ...CREATE_BUTTON_STYLE, ...BUTTON_DISABLED } : CREATE_BUTTON_STYLE,
              disabled: busy || creating,
              onClick: createAndSelect,
            },
            h(PlusIcon),
            h('span', null, creating ? t('dialog.createBusy') : t('dialog.create')),
          ),
          error === null ? null : h('div', { role: 'alert', style: ERROR_STYLE }, error),
          h('p', { style: NOTE_STYLE }, t('dialog.copyNote')),
          h(
            'div',
            { style: FOOTER_STYLE },
          h(
            'a',
            {
              href: STAR_SUITE_URL,
              target: '_blank',
              rel: 'noopener noreferrer',
              title: t('starSuiteTitle'),
              style: { marginRight: 'auto', alignSelf: 'center', fontSize: '12px', lineHeight: '18px', color: 'var(--dsw-alias-link)', textDecoration: 'none' },
            },
            '\u2605 ' + t('starSuite'),
          ),
            h(
              'button',
              {
                type: 'button',
                style: { ...BUTTON_SECONDARY, ...(busy || creating ? BUTTON_DISABLED : {}) },
                disabled: busy || creating,
                onClick: close,
              },
              t('cancel'),
            ),
            h(
              'button',
              {
                type: 'button',
                style: { ...BUTTON_PRIMARY, ...(blocked ? BUTTON_DISABLED : {}) },
                disabled: blocked,
                onClick: confirm,
              },
              busy ? t('moving') : t('confirm'),
            ),
          ),
        ),
      )
    }

    // The organize request lives at module scope for the same reason as the
    // move dialog: the workspace menu unmounts with its popup.
    let organizeRequest = null
    const organizeListeners = new Set()

    function openOrganizeDialog(scope) {
      organizeRequest = {
        workspaceId: typeof scope?.workspaceId === 'string' ? scope.workspaceId : null,
        title: typeof scope?.title === 'string' ? scope.title : '',
        nonce: `${Date.now()}-${Math.random()}`,
      }
      for (const listener of organizeListeners) listener(organizeRequest)
    }

    function closeOrganizeDialog() {
      organizeRequest = null
      for (const listener of organizeListeners) listener(null)
    }

    function useOrganizeRequest() {
      const [current, setCurrent] = React.useState(organizeRequest)
      React.useEffect(() => {
        organizeListeners.add(setCurrent)
        setCurrent(organizeRequest)
        return () => {
          organizeListeners.delete(setCurrent)
        }
      }, [])
      return current
    }

    const ORGANIZE_SCOPE_STYLE = {
      margin: 0,
      fontSize: '12px',
      lineHeight: '18px',
      color: 'var(--dsw-alias-label-secondary)',
    }
    const ORGANIZE_SUMMARY_STYLE = {
      margin: 0,
      fontSize: '12px',
      lineHeight: '18px',
      color: 'var(--dsw-alias-label-secondary)',
    }
    const ORGANIZE_LIST_STYLE = {
      display: 'flex',
      flexDirection: 'column',
      gap: '6px',
      overflowY: 'auto',
      maxHeight: '44vh',
      paddingRight: '2px',
    }
    const ORGANIZE_GROUP_STYLE = {
      display: 'flex',
      flexDirection: 'column',
      gap: '3px',
      padding: '8px 10px',
      borderRadius: '8px',
      border: '0.5px solid var(--dsw-alias-border-l2)',
    }
    const ORGANIZE_GROUP_HEADER_STYLE = {
      display: 'flex',
      alignItems: 'center',
      gap: '8px',
      cursor: 'pointer',
      minWidth: 0,
    }
    const ORGANIZE_BADGE_STYLE = {
      flex: 'none',
      fontSize: '10px',
      lineHeight: '16px',
      letterSpacing: '0.04em',
      padding: '0 5px',
      borderRadius: '999px',
      border: '0.5px solid var(--dsw-alias-border-l2)',
      color: 'var(--dsw-alias-label-secondary)',
    }
    const ORGANIZE_BADGE_CREATE_STYLE = {
      color: 'var(--dsw-alias-brand-primary)',
      borderColor: 'var(--dsw-alias-brand-primary)',
    }
    const ORGANIZE_GROUP_TITLE_STYLE = {
      fontSize: '13px',
      lineHeight: '20px',
      fontWeight: 500,
      minWidth: 0,
      overflow: 'hidden',
      textOverflow: 'ellipsis',
      whiteSpace: 'nowrap',
    }
    const ORGANIZE_GROUP_COUNT_STYLE = {
      marginLeft: 'auto',
      flex: 'none',
      fontSize: '12px',
      lineHeight: '18px',
      color: 'var(--dsw-alias-label-secondary)',
    }
    const ORGANIZE_GROUP_PATH_STYLE = {
      fontSize: '11px',
      lineHeight: '16px',
      color: 'var(--dsw-alias-label-secondary)',
      opacity: 0.7,
      paddingLeft: '24px',
      overflow: 'hidden',
      textOverflow: 'ellipsis',
      whiteSpace: 'nowrap',
    }
    const ORGANIZE_SESSION_STYLE = {
      display: 'flex',
      alignItems: 'baseline',
      gap: '6px',
      paddingLeft: '24px',
      fontSize: '12px',
      lineHeight: '18px',
      color: 'var(--dsw-alias-label-secondary)',
    }
    const ORGANIZE_MODE_STYLE = {
      flex: 'none',
      fontSize: '10px',
      lineHeight: '15px',
      padding: '0 5px',
      borderRadius: '999px',
      border: '0.5px solid var(--dsw-alias-border-l2)',
      color: 'var(--dsw-alias-label-secondary)',
    }
    const ORGANIZE_STAYS_STYLE = {
      margin: 0,
      fontSize: '12px',
      lineHeight: '18px',
      color: 'var(--dsw-alias-label-secondary)',
      opacity: 0.85,
    }
    const ORGANIZE_SELECT_ALL_STYLE = {
      display: 'flex',
      alignItems: 'center',
      gap: '8px',
      fontSize: '12px',
      lineHeight: '18px',
      color: 'var(--dsw-alias-label-secondary)',
      cursor: 'pointer',
    }

    /** Stacked-layers glyph for the organize row. */
    function OrganizeIcon() {
      return h(
        'svg',
        {
          width: 16,
          height: 16,
          viewBox: '0 0 16 16',
          fill: 'none',
          stroke: 'currentColor',
          strokeWidth: 1.3,
          strokeLinecap: 'round',
          strokeLinejoin: 'round',
          'aria-hidden': true,
          style: { display: 'block', flex: 'none' },
        },
        h('path', { d: 'M8 2.5 13.5 5 8 7.5 2.5 5z' }),
        h('path', { d: 'M2.5 8 8 10.5 13.5 8' }),
        h('path', { d: 'M2.5 11 8 13.5 13.5 11' }),
      )
    }

    /**
     * The `shell.overlay` entry for the organization preview.
     * @param props - locale.
     * @returns the open dialog, or null.
     */
    function OrganizeDialogEntry({ t }) {
      const request = useOrganizeRequest()
      if (request === null) return null
      return h(OrganizeDialog, { key: request.nonce, t, scope: request })
    }

    /**
     * Fetch the dry-run plan, let the user select workspace groups, then apply
     * the selection. Nothing changes until Organize is confirmed.
     * @param props - locale.
     * @returns the organization dialog.
     */
    function OrganizeDialog({ t, scope }) {
      const [loading, setLoading] = React.useState(true)
      const [plan, setPlan] = React.useState(null)
      const [selected, setSelected] = React.useState(() => new Set())
      const [applying, setApplying] = React.useState(false)
      const [error, setError] = React.useState(null)
      const [done, setDone] = React.useState(null)
      const cardRef = React.useRef(null)
      const restoreFocusRef = React.useRef(null)

      React.useEffect(() => {
        restoreFocusRef.current = typeof document === 'undefined' ? null : document.activeElement
        const card = cardRef.current
        const initial = card?.querySelector('[data-autofocus]') ?? card?.querySelector('button')
        initial?.focus()
        return () => {
          const previous = restoreFocusRef.current
          if (previous !== null && typeof previous.focus === 'function') {
            try {
              previous.focus()
            } catch {
              // The workspace row may have moved or unmounted.
            }
          }
        }
      }, [])

      const requestError = (payload, fallbackKey) => {
        const key = ERROR_KEYS[typeof payload?.code === 'string' ? payload.code : '']
        return key === undefined ? t(fallbackKey) : t(key)
      }

      React.useEffect(() => {
        const controller = typeof AbortController === 'function' ? new AbortController() : undefined
        let cancelled = false
        ;(async () => {
          try {
            const response = await fetch(ORGANIZE_ENDPOINT, {
              method: 'POST',
              headers: { 'content-type': 'application/json' },
              body: JSON.stringify(scope.workspaceId === null ? { mode: 'plan' } : { mode: 'plan', workspaceId: scope.workspaceId }),
              ...(controller === undefined ? {} : { signal: controller.signal }),
            })
            const payload = await response.json().catch(() => null)
            if (cancelled) return
            if (!response.ok || payload?.ok !== true) {
              setError(requestError(payload, 'organize.planFailed'))
              setLoading(false)
              return
            }
            setPlan(payload.plan)
            setSelected(new Set((payload.plan?.targets ?? []).map((target) => target.path)))
            setLoading(false)
          } catch (reason) {
            if (cancelled) return
            setError(t('error.network'))
            setLoading(false)
          }
        })()
        return () => {
          cancelled = true
          controller?.abort()
        }
      }, [])

      React.useEffect(() => {
        if (applying || typeof document === 'undefined') return undefined
        const onKeyDown = (event) => {
          if (event.key !== 'Escape') return
          event.preventDefault()
          event.stopPropagation()
          closeOrganizeDialog()
        }
        document.addEventListener('keydown', onKeyDown, true)
        return () => document.removeEventListener('keydown', onKeyDown, true)
      }, [applying])

      const close = () => {
        if (applying) return
        closeOrganizeDialog()
      }

      const trapTab = (event) => {
        if (event.key !== 'Tab' || typeof document === 'undefined') return
        const card = cardRef.current
        if (card === null) return
        const focusable = [...card.querySelectorAll('button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])')]
        if (focusable.length === 0) return
        const first = focusable[0]
        const last = focusable[focusable.length - 1]
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault()
          last.focus()
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault()
          first.focus()
        }
      }

      const targets = plan?.targets ?? []
      const selectedTargets = targets.filter((target) => selected.has(target.path))
      const selectedSessions = selectedTargets.reduce((sum, target) => sum + target.sessions.length, 0)
      const allSelected = targets.length > 0 && selectedTargets.length === targets.length

      const toggle = (targetPath) => {
        setSelected((current) => {
          const next = new Set(current)
          if (next.has(targetPath)) next.delete(targetPath)
          else next.add(targetPath)
          return next
        })
      }

      const toggleAll = () => {
        setSelected(allSelected ? new Set() : new Set(targets.map((target) => target.path)))
      }

      const apply = async () => {
        if (applying) return
        if (selectedTargets.length === 0) {
          setError(t('organize.noSelection'))
          return
        }
        setApplying(true)
        setError(null)
        try {
          const response = await fetch(ORGANIZE_ENDPOINT, {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({
              mode: 'apply',
              targets: selectedTargets.map((target) => ({
                path: target.path,
                sessionIds: target.sessions.map((session) => session.sessionId),
              })),
            }),
          })
          const payload = await response.json().catch(() => null)
          if (!response.ok || payload?.ok !== true) {
            setApplying(false)
            setError(requestError(payload, 'organize.applyError'))
            return
          }
          const results = payload.sessions ?? []
          const moved = new Set(results.filter((session) => session.ok === true).map((session) => session.sessionId))
          if (moved.size > 0) {
            // Drop the conversations that already moved so a retry after a
            // partial failure never repeats an archived original.
            setPlan((current) => {
              if (current === null) return current
              const targets = current.targets
                .map((target) => ({ ...target, sessions: target.sessions.filter((session) => !moved.has(session.sessionId)) }))
                .filter((target) => target.sessions.length > 0)
              return {
                ...current,
                targets,
                summary: {
                  ...current.summary,
                  moves: targets.reduce((sum, target) => sum + target.sessions.length, 0),
                  targets: targets.length,
                  create: targets.filter((target) => target.action === 'create').length,
                  reuse: targets.filter((target) => target.action === 'reuse').length,
                },
              }
            })
          }
          const failures = results.filter((session) => session.ok !== true)
          if (failures.length > 0) {
            setApplying(false)
            const detail = failures.slice(0, 3).map((session) => describeFailure(session, t)).join('; ')
            setError(t('organize.applyFailed').replace('{count}', String(failures.length)).replace('{detail}', detail))
            return
          }
          setApplying(false)
          setDone(moved.size)
          setError(null)
        } catch (reason) {
          setApplying(false)
          setError(t('error.network'))
        }
      }

      const sessionCountLabel = (count) => t('organize.sessions').replace('{count}', String(count))

      return h(
        'div',
        {
          style: BACKDROP_STYLE,
          onMouseDown: (event) => {
            if (event.target === event.currentTarget) close()
          },
        },
        h(
          'div',
          {
            ref: cardRef,
            role: 'dialog',
            'aria-modal': 'true',
            'aria-labelledby': 'organize-title',
            'aria-describedby': scope.title === '' ? 'organize-description' : 'organize-description organize-scope',
            style: { ...CARD_STYLE, width: 'min(620px, calc(100vw - 32px))' },
            onKeyDown: trapTab,
          },
          h('h2', { id: 'organize-title', style: TITLE_STYLE }, t('organize.title')),
          h('p', { id: 'organize-description', style: DESCRIPTION_STYLE }, t('organize.description')),
          scope.title === ''
            ? null
            : h('p', { id: 'organize-scope', style: ORGANIZE_SCOPE_STYLE }, t('organize.scope').replace('{title}', scope.title)),
          loading ? h('p', { style: DESCRIPTION_STYLE }, t('organize.loading')) : null,
          !loading && plan === null ? h('div', { role: 'alert', style: ERROR_STYLE }, error ?? t('organize.planFailed')) : null,
          !loading && plan !== null
            ? h(
                'div',
                { style: { display: 'flex', flexDirection: 'column', gap: '10px', minHeight: 0 } },
                done === null ? h(
                  'p',
                  { style: ORGANIZE_SUMMARY_STYLE },
                  t('organize.summary')
                    .replace('{considered}', String(plan.summary.considered))
                    .replace('{moves}', String(plan.summary.moves))
                    .replace('{create}', String(plan.summary.create))
                    .replace('{reuse}', String(plan.summary.reuse))
                    .replace('{stays}', String(plan.summary.stays)),
                ) : null,
                done === null && targets.length === 0
                  ? h('p', { style: EMPTY_STYLE }, t('organize.empty'))
                  : null,
                done === null && targets.length > 0
                  ? h(
                      'label',
                      { style: ORGANIZE_SELECT_ALL_STYLE },
                      h('input', {
                        type: 'checkbox',
                        checked: allSelected,
                        disabled: applying,
                        onChange: toggleAll,
                        style: { flex: 'none', accentColor: 'var(--dsw-alias-brand-primary)' },
                      }),
                      h('span', null, t('organize.selectAll')),
                    )
                  : null,
                done === null && targets.length > 0
                  ? h(
                      'div',
                      { style: ORGANIZE_LIST_STYLE },
                      targets.map((target) =>
                        h(
                          'div',
                          { key: target.path, style: ORGANIZE_GROUP_STYLE },
                          h(
                            'label',
                            { style: ORGANIZE_GROUP_HEADER_STYLE },
                            h('input', {
                              type: 'checkbox',
                              checked: selected.has(target.path),
                              disabled: applying,
                              onChange: () => toggle(target.path),
                              style: { flex: 'none', margin: 0, accentColor: 'var(--dsw-alias-brand-primary)' },
                            }),
                            h('span', {
                              style:
                                target.action === 'create'
                                  ? { ...ORGANIZE_BADGE_STYLE, ...ORGANIZE_BADGE_CREATE_STYLE }
                                  : ORGANIZE_BADGE_STYLE,
                            }, target.action === 'create' ? t('organize.create') : t('organize.reuse')),
                            h('span', { style: ORGANIZE_GROUP_TITLE_STYLE }, target.title),
                            h('span', { style: ORGANIZE_GROUP_COUNT_STYLE }, sessionCountLabel(target.sessions.length)),
                          ),
                          h('span', { style: ORGANIZE_GROUP_PATH_STYLE }, target.path),
                          ...target.sessions.slice(0, 8).map((session) =>
                            h(
                              'span',
                              { key: session.sessionId, style: ORGANIZE_SESSION_STYLE },
                              h('span', { style: ORGANIZE_MODE_STYLE }, session.mode === 'attach' ? t('organize.attach') : t('organize.move')),
                              h('span', { style: { minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' } }, session.title || session.sessionId),
                              session.currentWorkspace === null
                                ? null
                                : h('span', { style: { flex: 'none', opacity: 0.7 } }, '· ' + session.currentWorkspace.title),
                            ),
                          ),
                          target.sessions.length > 8
                            ? h('span', { style: ORGANIZE_GROUP_PATH_STYLE }, '+' + String(target.sessions.length - 8))
                            : null,
                        ),
                      ),
                    )
                  : null,
                done === null && plan.summary.stays > 0
                  ? h('p', { style: ORGANIZE_STAYS_STYLE }, t('organize.stays').replace('{count}', String(plan.summary.stays)))
                  : null,
                error === null ? null : h('div', { role: 'alert', style: ERROR_STYLE }, error),
                done === null ? null : h('div', { role: 'status', style: DONE_STYLE }, t('organize.done').replace('{count}', String(done))),
              )
            : null,
          h(
            'div',
            { style: FOOTER_STYLE },
            h(
              'button',
              {
                type: 'button',
                'data-autofocus': true,
                style: { ...BUTTON_SECONDARY, ...(applying ? BUTTON_DISABLED : {}) },
                disabled: applying,
                onClick: close,
              },
              done === null ? t('cancel') : t('dialog.close'),
            ),
            done === null
              ? h(
                  'button',
                  {
                    type: 'button',
                    style: { ...BUTTON_PRIMARY, ...(applying || loading || selectedSessions === 0 ? BUTTON_DISABLED : {}) },
                    disabled: applying || loading || selectedSessions === 0,
                    onClick: apply,
                  },
                  applying ? t('organize.applying') : t('organize.confirm').replace('{count}', String(selectedSessions)),
                )
              : null,
          ),
        ),
      )
    }

    // Delete confirmation request, raised from the row menu.
    let deleteRequest = null
    const deleteListeners = new Set()

    function openDeleteDialog(sessionId, displayTitle) {
      deleteRequest = { sessionId, displayTitle, nonce: `${Date.now()}-${Math.random()}` }
      for (const listener of deleteListeners) listener(deleteRequest)
    }

    function closeDeleteDialog() {
      deleteRequest = null
      for (const listener of deleteListeners) listener(null)
    }

    function useDeleteRequest() {
      const [current, setCurrent] = React.useState(deleteRequest)
      React.useEffect(() => {
        deleteListeners.add(setCurrent)
        setCurrent(deleteRequest)
        return () => {
          deleteListeners.delete(setCurrent)
        }
      }, [])
      return current
    }

    const DELETE_BUTTON_STYLE = {
      ...BUTTON_BASE,
      border: '0.5px solid var(--dsw-alias-state-error-primary)',
      background: 'transparent',
      color: 'var(--dsw-alias-state-error-primary)',
    }
    const DELETE_WARNING_STYLE = {
      margin: 0,
      fontSize: '12px',
      lineHeight: '18px',
      color: 'var(--dsw-alias-state-error-primary)',
    }
    const DELETE_META_STYLE = {
      margin: 0,
      fontSize: '11px',
      lineHeight: '16px',
      color: 'var(--dsw-alias-label-secondary)',
      opacity: 0.8,
      wordBreak: 'break-all',
    }

    /** Trash-can glyph for the destructive row. */
    function DeleteIcon() {
      return h(
        'svg',
        {
          width: 16,
          height: 16,
          viewBox: '0 0 16 16',
          fill: 'none',
          stroke: 'currentColor',
          strokeWidth: 1.3,
          strokeLinecap: 'round',
          strokeLinejoin: 'round',
          'aria-hidden': true,
          style: { display: 'block', flex: 'none' },
        },
        h('path', { d: 'M2.75 4.5h10.5' }),
        h('path', { d: 'M6 4.5V3.25h4V4.5' }),
        h('path', { d: 'M4 4.5l.55 8.1a1 1 0 0 0 1 .9h4.9a1 1 0 0 0 1-.9L12 4.5' }),
        h('path', { d: 'M6.6 7v4M9.4 7v4' }),
      )
    }

    /**
     * The `shell.overlay` entry for the delete confirmation.
     * @param props - locale.
     * @returns the open confirmation, or null.
     */
    function DeleteDialogEntry({ t }) {
      const request = useDeleteRequest()
      if (request === null) return null
      return h(DeleteDialog, { key: `${request.sessionId}:${request.nonce}`, request, t })
    }

    /**
     * One delete confirmation: states the destruction clearly, then removes the
     * log only after the user confirms. Failures stay inline.
     * @param props - request and locale.
     * @returns the confirmation dialog.
     */
    function DeleteDialog({ request, t }) {
      const [busy, setBusy] = React.useState(false)
      const [error, setError] = React.useState(null)
      const cardRef = React.useRef(null)

      React.useEffect(() => {
        if (busy || typeof document === 'undefined') return undefined
        const onKeyDown = (event) => {
          if (event.key !== 'Escape') return
          event.preventDefault()
          event.stopPropagation()
          closeDeleteDialog()
        }
        document.addEventListener('keydown', onKeyDown, true)
        return () => document.removeEventListener('keydown', onKeyDown, true)
      }, [busy])

      const close = () => {
        if (busy) return
        closeDeleteDialog()
      }

      const confirm = async () => {
        if (busy) return
        setBusy(true)
        setError(null)
        try {
          const response = await fetch(DELETE_ENDPOINT, {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({ sessionId: request.sessionId }),
          })
          const payload = await response.json().catch(() => null)
          if (!response.ok || payload?.ok !== true) {
            setBusy(false)
            const code = typeof payload?.code === 'string' ? payload.code : ''
            const keys = {
              'session-live': 'delete.errorLive',
              'session-busy': 'delete.errorBusy',
              'session-not-found': 'delete.errorNotFound',
              'subagent-session': 'delete.errorSubagent',
              'session-unreadable': 'delete.errorUnreadable',
              'session-unmaterialized': 'delete.errorUnmaterialized',
              'delete-unsafe-path': 'delete.errorUnsafe',
              'invalid-session-id': 'delete.errorFailed',
              'delete-failed': payload?.restored === false ? 'delete.errorPartial' : 'delete.errorFailed',
              unauthorized: 'error.unauthorized',
              forbidden: 'delete.errorForbidden',
            }
            setError(keys[code] === undefined ? t('delete.errorFailed') : t(keys[code]))
            return
          }
          setBusy(false)
          closeDeleteDialog()
        } catch (reason) {
          setBusy(false)
          setError(t('error.network'))
        }
      }

      const titleText = typeof request.displayTitle !== 'string' || request.displayTitle === '' ? t('dialog.untitled') : request.displayTitle

      return h(
        'div',
        {
          style: BACKDROP_STYLE,
          onMouseDown: (event) => {
            if (event.target === event.currentTarget) close()
          },
        },
        h(
          'div',
          {
            ref: cardRef,
            role: 'alertdialog',
            'aria-modal': 'true',
            'aria-labelledby': 'delete-title',
            'aria-describedby': 'delete-description',
            style: CARD_STYLE,
          },
          h('h2', { id: 'delete-title', style: TITLE_STYLE }, t('delete.title')),
          h('p', { id: 'delete-description', style: { ...DESCRIPTION_STYLE, color: 'var(--dsw-alias-label-primary)' } }, t('delete.description').replace('{title}', titleText)),
          h('p', { style: DELETE_META_STYLE }, request.sessionId),
          h('p', { style: DELETE_WARNING_STYLE }, t('delete.warning')),
          error === null ? null : h('div', { role: 'alert', style: ERROR_STYLE }, error),
          h(
            'div',
            { style: FOOTER_STYLE },
            h(
              'button',
              {
                type: 'button',
                style: { ...BUTTON_SECONDARY, ...(busy ? BUTTON_DISABLED : {}) },
                disabled: busy,
                onClick: close,
                autoFocus: true,
              },
              t('cancel'),
            ),
            h(
              'button',
              {
                type: 'button',
                style: { ...DELETE_BUTTON_STYLE, ...(busy ? BUTTON_DISABLED : {}) },
                disabled: busy,
                onClick: confirm,
              },
              busy ? t('delete.deleting') : t('delete.confirm'),
            ),
          ),
        ),
      )
    }

    /** One failure response as localized text. */
    function describeFailure(payload, t) {
      const code = typeof payload?.code === 'string' ? payload.code : ''
      if (code === 'session-active') {
        const activity = describeActivity(payload?.activity, t)
        return activity === '' ? t('error.sessionActivePlain') : t('error.sessionActive').replace('{activity}', activity)
      }
      const key = ERROR_KEYS[code]
      if (key !== undefined) return t(key)
      if (typeof payload?.message === 'string' && payload.message !== '') return payload.message
      return t('error.unknown')
    }

    /** Name the work a refused move reported, when the Host supplied it. */
    function describeActivity(activity, t) {
      if (!Array.isArray(activity) || activity.length === 0) return ''
      const parts = []
      for (const entry of activity) {
        const kind = typeof entry?.kind === 'string' ? entry.kind : ''
        const kindKey = ACTIVITY_KEYS[kind]
        const label = kindKey === undefined ? kind : t(kindKey)
        const items = Array.isArray(entry?.items) ? entry.items : []
        const names = items
          .map((item) => (typeof item?.label === 'string' && item.label !== '' ? item.label : typeof item?.id === 'string' ? item.id : ''))
          .filter((name) => name !== '')
        parts.push(names.length === 0 ? label : `${label} (${names.slice(0, 3).join(', ')})`)
      }
      return parts.join(', ')
    }



    const VERSION_CSS = [
      '.wstudio-version{display:flex;flex-direction:column;gap:12px;min-width:0;max-width:720px;margin-top:24px;padding-top:20px;border-top:.5px solid var(--dsw-alias-border-l2)}',
      '.wstudio-version__head{display:flex;align-items:center;justify-content:space-between;gap:12px}',
      '.wstudio-version__title{margin:0;font-size:13px;font-weight:600;line-height:20px;color:var(--dsw-alias-label-primary)}',
      '.wstudio-version__check{display:inline-flex;align-items:center;gap:6px;flex:0 0 auto;padding:4px 8px;border:0;border-radius:6px;background:transparent;color:var(--dsw-alias-label-primary);font:inherit;font-size:12px;line-height:18px;cursor:pointer}',
      '.wstudio-version__check:disabled{opacity:.5;cursor:default}',
      '.wstudio-version__check:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:2px}',
      '.wstudio-version__panel{display:flex;align-items:center;gap:12px;padding:12px 14px;border:.5px solid var(--dsw-alias-border-l2);border-radius:12px;background:var(--dsw-alias-bg-layer-2)}',
      '.wstudio-version__glyph{display:inline-flex;align-items:center;justify-content:center;flex:0 0 auto;width:28px;height:28px;border-radius:50%;background:color-mix(in srgb,var(--dsw-alias-state-success-primary) 14%,transparent);color:var(--dsw-alias-state-success-primary)}',
      '.wstudio-version__glyph[data-tone="info"]{background:color-mix(in srgb,var(--dsw-alias-brand-primary) 14%,transparent);color:var(--dsw-alias-brand-primary)}',
      '.wstudio-version__glyph[data-tone="warn"]{background:color-mix(in srgb,var(--dsw-alias-state-warn-primary) 16%,transparent);color:var(--dsw-alias-state-warn-primary)}',
      '.wstudio-version__glyph[data-tone="error"]{background:color-mix(in srgb,var(--dsw-alias-state-error-primary) 14%,transparent);color:var(--dsw-alias-state-error-primary)}',
      '.wstudio-version__text{display:grid;gap:2px;min-width:0}',
      '.wstudio-version__status{font-size:13px;font-weight:500;line-height:20px;color:var(--dsw-alias-label-primary)}',
      '.wstudio-version__sub{font-size:11px;line-height:16px;color:var(--dsw-alias-label-secondary)}',
      '.wstudio-version__facts{display:flex;flex-wrap:wrap;gap:12px 40px;margin:0}',
      '.wstudio-version__fact{display:grid;gap:2px}',
      '.wstudio-version__fact dt{font-size:11px;line-height:16px;color:var(--dsw-alias-label-secondary)}',
      '.wstudio-version__fact dd{margin:0;font-size:13px;line-height:20px;color:var(--dsw-alias-label-primary);font-variant-numeric:tabular-nums}',
      '.wstudio-version__footer{display:grid;gap:6px}',
      '.wstudio-version__link{justify-self:start;font-size:12px;line-height:18px;color:var(--dsw-alias-brand-primary);text-decoration:none}',
      '.wstudio-version__note{margin:0;font-size:12px;line-height:18px;color:var(--dsw-alias-label-secondary)}',
      '.wstudio-version__spinner{box-sizing:border-box;width:14px;height:14px;border:2px solid var(--dsw-alias-state-idle-primary,var(--dsw-alias-border-l2));border-top-color:var(--dsw-alias-label-primary);border-radius:50%;animation:wstudio-version-spin .8s linear infinite}',
      '@keyframes wstudio-version-spin{to{transform:rotate(360deg)}}',
      '@media (hover:hover){.wstudio-version__check:hover:not(:disabled){background:var(--dsw-alias-bg-layer-2)}.wstudio-version__link:hover{text-decoration:underline}}',
      '@media (prefers-reduced-motion:reduce){.wstudio-version__spinner{animation:none}}',
      '.wstudio-version--rail{max-width:none;margin-top:0;padding-top:0;border-top:0;gap:10px}',
    ].join('')

    const SETTINGS_CSS = [
      '.wstudio-settings{display:grid;gap:14px;max-width:720px;min-width:0}',
      '.wstudio-settings__intro{margin:0;font-size:12px;line-height:18px;color:var(--dsw-alias-label-secondary)}',
      '.wstudio-settings__rows{display:grid;gap:8px}',
      '.wstudio-settings__row{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px 24px;padding:10px 12px;border:.5px solid var(--dsw-alias-border-l2);border-radius:10px;background:var(--dsw-alias-bg-layer-2)}',
      '.wstudio-settings__label{display:grid;gap:2px;min-width:0}',
      '.wstudio-settings__title{font-size:13px;font-weight:500;line-height:20px;color:var(--dsw-alias-label-primary)}',
      '.wstudio-settings__desc{font-size:11px;line-height:16px;color:var(--dsw-alias-label-secondary)}',
      '.wstudio-settings__note{margin:0;font-size:12px;line-height:18px;color:var(--dsw-alias-label-secondary)}',
      '.wstudio-settings__status{min-height:18px;font-size:12px;line-height:18px;color:var(--dsw-alias-label-secondary)}',
      '.wstudio-settings__error{display:flex;align-items:center;gap:8px;flex-wrap:wrap;padding:10px 12px;border:.5px solid var(--dsw-alias-state-error-primary);border-radius:10px;color:var(--dsw-alias-state-error-primary);font-size:13px;line-height:20px}',
      '.wstudio-settings select{box-sizing:border-box;min-height:32px;padding:4px 8px;border:1px solid var(--dsw-alias-border-l2);border-radius:6px;background:var(--dsw-alias-fill-l3);color:var(--dsw-alias-label-primary);font:inherit;font-size:12px}',
      '.wstudio-settings select:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:2px}',
      '.wstudio-settings__button{box-sizing:border-box;min-height:30px;padding:4px 10px;border:1px solid var(--dsw-alias-border-l2);border-radius:6px;background:var(--dsw-alias-fill-l3);color:var(--dsw-alias-label-primary);font:inherit;font-size:12px;cursor:pointer}',
      '.wstudio-settings__button:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:2px}',
      '.wstudio-switch{box-sizing:border-box;position:relative;flex:0 0 auto;width:36px;height:20px;padding:2px;border:0;border-radius:999px;background:var(--dsw-alias-border-l3);cursor:pointer}',
      '.wstudio-switch[aria-checked="true"]{background:var(--dsw-alias-brand-primary)}',
      '.wstudio-switch:disabled{cursor:default;opacity:.5}',
      '.wstudio-switch:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:2px}',
      '.wstudio-switch__thumb{display:block;width:16px;height:16px;border-radius:50%;background:var(--dsw-alias-label-primary-foreground);transition:transform .12s}',
      '.wstudio-switch[aria-checked="false"] .wstudio-switch__thumb{background:var(--dsw-alias-switch-thumb)}',
      '.wstudio-switch[aria-checked="true"] .wstudio-switch__thumb{transform:translate(16px)}',
      '@media (prefers-reduced-motion:reduce){.wstudio-switch__thumb{transition:none}}',
      '.wstudio-settings__star{justify-self:start;font-size:12px;line-height:18px;color:var(--dsw-alias-link);text-decoration:none}',
    ].join('')

    function pad2(value) {
      return String(value).padStart(2, '0')
    }

    /** Local wall-clock time of a check, as 24-hour HH:MM. */
    function formatCheckedAt(milliseconds) {
      const date = new Date(milliseconds)
      return pad2(date.getHours()) + ':' + pad2(date.getMinutes())
    }

    /** Fill `{name}` placeholders in one localized message. */
    function localized(t, key, values) {
      let message = t(key)
      for (const name of Object.keys(values ?? {})) message = message.split('{' + name + '}').join(String(values[name]))
      return message
    }

    const ORGANIZER_DEFAULTS = { enabled: true, intervalMinutes: 360, protectPinned: true }

    function normalizeOrganizerSettings(value) {
      const source = value !== null && typeof value === 'object' ? value : {}
      const rawInterval = Number(source.intervalMinutes)
      const intervalMinutes = Number.isFinite(rawInterval)
        ? Math.min(1440, Math.max(60, Math.round(rawInterval)))
        : ORGANIZER_DEFAULTS.intervalMinutes
      return {
        enabled: source.enabled !== false,
        intervalMinutes,
        protectPinned: source.protectPinned !== false,
      }
    }

    function intervalLabelKey(minutes) {
      if (minutes <= 60) return 'settings.interval.hour'
      if (minutes <= 180) return 'settings.interval.3hours'
      if (minutes <= 360) return 'settings.interval.6hours'
      if (minutes <= 720) return 'settings.interval.12hours'
      return 'settings.interval.day'
    }

    function StudioSwitch({ checked, label, onChange, disabled }) {
      return h('button', {
        type: 'button',
        role: 'switch',
        'aria-checked': checked === true ? 'true' : 'false',
        'aria-label': label,
        className: 'wstudio-switch',
        disabled: disabled === true,
        onClick: () => onChange(checked !== true),
      }, h('span', { className: 'wstudio-switch__thumb', 'aria-hidden': 'true' }))
    }

    /**
     * Organizer preferences on My Plugins -> Workspace studio -> Settings. The
     * same fields as the AI organizer tab, saved through the same organizer
     * route into plugin-data organizer.json, so both surfaces stay in sync.
     */
    function WorkspaceStudioSettings({ t }) {
      const [config, setConfig] = React.useState(null)
      const [failed, setFailed] = React.useState(false)
      const [saving, setSaving] = React.useState(false)
      const [message, setMessage] = React.useState('')
      const sequence = React.useRef(0)
      const busyRef = React.useRef(false)

      async function load() {
        const current = ++sequence.current
        setFailed(false)
        try {
          const response = await fetch(ORGANIZER_ENDPOINT, { cache: 'no-store', credentials: 'same-origin' })
          if (!response.ok) throw new Error('HTTP ' + response.status)
          const body = await response.json()
          if (current !== sequence.current) return
          setConfig(normalizeOrganizerSettings(body?.config))
        } catch {
          if (current !== sequence.current) return
          setFailed(true)
        }
      }

      React.useEffect(() => {
        void load()
        return () => { sequence.current += 1 }
      }, [])

      async function save(patch) {
        if (busyRef.current || config === null) return
        const previous = config
        busyRef.current = true
        setSaving(true)
        setMessage('')
        setConfig({ ...config, ...patch })
        try {
          const response = await fetch(ORGANIZER_ENDPOINT, {
            method: 'PUT',
            credentials: 'same-origin',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify(patch),
          })
          const body = await response.json().catch(() => null)
          if (!response.ok || body === null) throw new Error(body?.error ?? ('HTTP ' + response.status))
          setConfig(normalizeOrganizerSettings(body?.config))
          setMessage('settings.saved')
        } catch {
          setConfig(previous)
          setMessage('settings.saveFailed')
        } finally {
          busyRef.current = false
          setSaving(false)
        }
      }

      function settingRow(titleKey, noteKey, control) {
        return h('div', { className: 'wstudio-settings__row' },
          h('div', { className: 'wstudio-settings__label' },
            h('span', { className: 'wstudio-settings__title' }, t(titleKey)),
            h('span', { className: 'wstudio-settings__desc' }, t(noteKey)),
          ),
          control,
        )
      }

      let content
      if (failed) {
        content = h('div', { className: 'wstudio-settings__error', role: 'alert' },
          h('span', null, t('settings.loadFailed')),
          h('button', { type: 'button', className: 'wstudio-settings__button', onClick: () => { void load() } }, t('settings.retry')),
        )
      } else if (config === null) {
        content = h('p', { className: 'wstudio-settings__note', role: 'status' }, t('settings.loading'))
      } else {
        const options = ORGANIZER_INTERVALS.includes(config.intervalMinutes)
          ? ORGANIZER_INTERVALS
          : [config.intervalMinutes, ...ORGANIZER_INTERVALS]
        content = h('div', { className: 'wstudio-settings__rows' },
          settingRow('settings.enabled', 'settings.enabledNote',
            h(StudioSwitch, {
              checked: config.enabled,
              label: t('settings.enabled'),
              disabled: saving,
              onChange: (next) => { void save({ enabled: next }) },
            }),
          ),
          settingRow('settings.interval', 'settings.intervalNote',
            h('select', {
              'aria-label': t('settings.interval'),
              value: String(config.intervalMinutes),
              disabled: saving,
              onChange: (event) => { void save({ intervalMinutes: Number(event.target.value) }) },
            },
              ...options.map((minutes) => h('option', { key: String(minutes), value: String(minutes) }, t(intervalLabelKey(minutes)))),
            ),
          ),
          settingRow('settings.protectPinned', 'settings.protectPinnedNote',
            h(StudioSwitch, {
              checked: config.protectPinned,
              label: t('settings.protectPinned'),
              disabled: saving,
              onChange: (next) => { void save({ protectPinned: next }) },
            }),
          ),
        )
      }

      return h('div', { className: 'wstudio-settings', 'data-workspace-studio-settings': '' },
        h('style', null, SETTINGS_CSS),
        h('p', { className: 'wstudio-settings__intro' }, t('settings.intro')),
        content,
        h('p', { className: 'wstudio-settings__note' }, t('settings.sectionsNote')),
        h('div', { className: 'wstudio-settings__status', role: 'status' }, message === '' ? (saving ? t('settings.saving') : '') : t(message)),
        h('a', {
          href: STAR_SUITE_URL,
          target: '_blank',
          rel: 'noopener noreferrer',
          title: t('starSuiteTitle'),
          className: 'wstudio-settings__star',
        }, '\u2605 ' + t('starSuite')),
      )
    }

    /** Inline refresh glyph; built when rendered so the module factory never calls h at load time. */
    function RefreshGlyph() {
      return h('svg', { viewBox: '0 0 16 16', width: 13, height: 13, fill: 'none', stroke: 'currentColor', strokeWidth: 1.5, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': 'true' },
        h('path', { d: 'M13 8a5 5 0 1 1-1.5-3.6' }),
        h('path', { d: 'M13.4 2.8v3h-3' }),
      )
    }

    const VERSION_GLYPH_PATHS = {
      ok: [['path', { key: 'check', d: 'M3.2 8.4l3 3 6.6-6.8' }]],
      info: [
        ['path', { key: 'shaft', d: 'M8 2.6v8.2' }],
        ['path', { key: 'head', d: 'M4.8 7.6L8 10.8l3.2-3.2' }],
        ['path', { key: 'base', d: 'M3 13.4h10' }],
      ],
      warn: [
        ['path', { key: 'triangle', d: 'M8 2.4l6 10.4H2z' }],
        ['path', { key: 'mark', d: 'M8 6.2v3.4' }],
        ['circle', { key: 'dot', cx: 8, cy: 11.6, r: 0.6, fill: 'currentColor', stroke: 'none' }],
      ],
      error: [
        ['circle', { key: 'circle', cx: 8, cy: 8, r: 5.6 }],
        ['path', { key: 'x1', d: 'M5.8 5.8l4.4 4.4' }],
        ['path', { key: 'x2', d: 'M10.2 5.8l-4.4 4.4' }],
      ],
    }

    function VersionGlyph({ tone }) {
      const paths = VERSION_GLYPH_PATHS[tone] ?? VERSION_GLYPH_PATHS.warn
      return h('span', { className: 'wstudio-version__glyph', 'data-tone': tone, 'aria-hidden': 'true' },
        h('svg', { viewBox: '0 0 16 16', width: 14, height: 14, fill: 'none', stroke: 'currentColor', strokeWidth: 1.6, strokeLinecap: 'round', strokeLinejoin: 'round' },
          ...paths.map(([type, props]) => h(type, props))),
      )
    }

    /**
     * Version information on the bundle's Plugins page. The Host asks npm for
     * the latest release; this card compares it with the running package and
     * lets the user ask again. A linked local copy is never replaced here.
     */
    function VersionInformation({ t, variant }) {
      const rail = variant === 'rail'
      const [result, setResult] = React.useState(null)
      const [failed, setFailed] = React.useState(false)
      const [busy, setBusy] = React.useState(true)
      const sequence = React.useRef(0)

      async function load(refresh) {
        const current = ++sequence.current
        setBusy(true)
        setFailed(false)
        try {
          const response = await fetch(VERSION_ENDPOINT + (refresh ? '?refresh=1' : ''), { headers: { accept: 'application/json' } })
          if (!response.ok) throw new Error('HTTP ' + response.status)
          const value = await response.json()
          if (current !== sequence.current) return
          setResult(value)
        } catch {
          if (current !== sequence.current) return
          setFailed(true)
        } finally {
          if (current === sequence.current) setBusy(false)
        }
      }

      React.useEffect(() => {
        void load(false)
        return () => { sequence.current += 1 }
      }, [])

      let tone = 'ok'
      let title = t('versionChecking')
      let sub = null
      const checkedAt = result !== null && typeof result === 'object' && Number.isFinite(result.checkedAt)
        ? formatCheckedAt(result.checkedAt)
        : null
      if (failed) {
        tone = 'error'
        title = t('versionUnreachable')
        sub = t('versionUnreachableDetail')
      } else if (result !== null && typeof result === 'object') {
        if (result.status === 'update-available') {
          tone = 'info'
          title = localized(t, 'versionAvailable', { version: result.latest })
          sub = checkedAt === null ? null : localized(t, 'versionLastChecked', { time: checkedAt })
        } else if (result.status === 'ahead') {
          tone = 'info'
          title = t('versionAhead')
          sub = localized(t, 'versionAheadDetail', { current: result.current, latest: result.latest })
        } else if (result.status === 'unpublished') {
          tone = 'warn'
          title = t('versionUnpublished')
          sub = t('versionUnpublishedDetail')
        } else if (result.status === 'unknown') {
          tone = 'warn'
          title = t('versionUnknown')
          sub = localized(t, 'versionUnknownDetail', { current: result.current, latest: result.latest })
        } else if (result.status === 'unreachable') {
          tone = 'error'
          title = t('versionUnreachable')
          sub = t('versionUnreachableDetail')
        } else {
          title = t('versionUpToDate')
          sub = checkedAt === null ? null : localized(t, 'versionLastChecked', { time: checkedAt })
        }
      }

      const facts = result !== null && typeof result === 'object'
        && (rail ? typeof result.latest === 'string' : typeof result.current === 'string')
        ? h('dl', { className: 'wstudio-version__facts' },
          rail ? null : h('div', { className: 'wstudio-version__fact' }, h('dt', null, t('versionCurrent')), h('dd', null, result.current)),
          typeof result.latest === 'string'
            ? h('div', { className: 'wstudio-version__fact' }, h('dt', null, t('versionLatest')), h('dd', null, result.latest))
            : null,
          )
        : null
      const footer = result !== null && typeof result === 'object' && result.status === 'update-available'
        ? h('div', { className: 'wstudio-version__footer' },
          typeof result.releaseUrl === 'string'
            ? h('a', { className: 'wstudio-version__link', href: result.releaseUrl, target: '_blank', rel: 'noopener noreferrer' }, t('versionRelease'))
            : null,
          h('p', { className: 'wstudio-version__note' }, t('versionLinkedNote')),
          )
        : null

      return h('div', {
        className: rail ? 'wstudio-version wstudio-version--rail' : 'wstudio-version',
        'data-plugin-version-check': busy && result === null ? 'checking' : failed ? 'error' : (result?.status ?? 'unknown'),
      },
        h('style', null, VERSION_CSS),
        h('div', { className: 'wstudio-version__head' },
          h('h4', { className: 'wstudio-version__title' }, t(rail ? 'versionRailTitle' : 'versionTitle')),
          h('button', { type: 'button', className: 'wstudio-version__check', disabled: busy, onClick: () => { void load(true) } },
            h(RefreshGlyph),
            h('span', null, busy ? t('versionChecking') : t('versionCheck')),
          ),
        ),
        h('div', { className: 'wstudio-version__panel', role: 'status', 'aria-live': 'polite' },
          busy && result === null
            ? h('span', { className: 'wstudio-version__spinner', 'aria-hidden': 'true' })
            : h(VersionGlyph, { tone }),
          h('div', { className: 'wstudio-version__text' },
            h('span', { className: 'wstudio-version__status' }, title),
            sub === null ? null : h('span', { className: 'wstudio-version__sub' }, sub),
          ),
        ),
        facts,
        footer,
      )
    }

    const VERSION_RAIL_SELECTOR = '[data-plugin-detail="' + PACKAGE_NAME + '"] [data-package-info]'

    /**
     * The plugin page owns the right-hand version rail but declares no slot inside
     * it. Mount the status card as the rail's last child, after the native version
     * facts, so it stays beside the settings instead of scrolling below the form.
     */
    function VersionRail({ t }) {
      const [mount, setMount] = React.useState(null)
      React.useEffect(() => {
        if (typeof document === 'undefined' || typeof document.querySelector !== 'function') return undefined
        const aside = document.querySelector(VERSION_RAIL_SELECTOR)
        if (aside === null || typeof aside.append !== 'function') return undefined
        const container = document.createElement('div')
        container.className = 'wstudio-version-rail'
        container.setAttribute('data-plugin-version-rail', '')
        aside.append(container)
        setMount(container)
        return () => { container.remove() }
      }, [])
      if (mount === null) return null
      return ReactDOM.createPortal(h(VersionInformation, { t, variant: 'rail' }), mount)
    }


    return {
      inject: ['slots', 'locale', 'contextMenus'],
      apply(ctx) {
        const t = ctx.locale.bind(NS)
        ctx.effect(() => ctx.locale.register(NS, DICTIONARIES))
        const uiWorkspace = ctx.get('uiWorkspace')
        const workspacesService = ctx.get('workspaces')
        const workspaceList = workspacesService?.list
        const pickDirectory =
          uiWorkspace !== undefined && typeof uiWorkspace.pickDirectory === 'function'
            ? () => uiWorkspace.pickDirectory()
            : null
        const createWorkspace =
          workspacesService !== undefined && typeof workspacesService.create === 'function'
            ? (input) => workspacesService.create(input)
            : null
        const onMoved = (payload) => {
          closeMoveDialog()
          if (uiWorkspace === undefined || typeof payload?.sessionId !== 'string') return
          try {
            uiWorkspace.openSession(payload.sessionId)
          } catch {
            // The sidebar still shows the moved row; navigation is a convenience.
          }
        }
        const archivedSessions = () => workspaceList?.getSnapshot().archivedSessionIds ?? []
        const isGrouped = (sessionId) => (workspaceList?.getSnapshot().items ?? [])
          .some((workspace) => workspace.sessionIds.includes(sessionId))

        ctx.slots.inject('contextMenu.icon', () =>
          ctx.slots.register({ name: 'contextMenu.icon', key: MOVE_ICON }, MoveIcon),
        )
        ctx.slots.inject('contextMenu.icon', () =>
          ctx.slots.register({ name: 'contextMenu.icon', key: DELETE_ICON }, DeleteIcon),
        )
        ctx.slots.inject('contextMenu.icon', () =>
          ctx.slots.register({ name: 'contextMenu.icon', key: ORGANIZE_ICON }, OrganizeIcon),
        )

        // The shared structured menu is the supported action surface in current
        // Harness builds: session actions for a conversation, workspace actions
        // for the folder-level Organize entry point.
        if (ctx.contextMenus !== undefined) {
          ctx.effect(() => ctx.contextMenus.register({
            id: 'workspace-studio.move',
            target: 'session',
            order: MOVE_ORDER,
            observe: () => workspaceList === undefined ? [ctx.locale] : [ctx.locale, workspaceList],
            resolve: (target) => archivedSessions().includes(target.sessionId) ? [] : [{
              id: 'move',
              label: t('menu.label'),
              icon: { key: MOVE_ICON },
              run: () => openMoveDialog(target.sessionId, target.displayTitle),
            }],
          }), 'workspace-studio: move menu')

          ctx.effect(() => ctx.contextMenus.register({
            id: 'workspace-studio.delete',
            target: 'session',
            order: DELETE_ORDER,
            observe: () => [ctx.locale],
            resolve: (target) => [{
              id: 'delete',
              label: t('delete.menu'),
              icon: { key: DELETE_ICON },
              danger: true,
              separatorBefore: true,
              afterContent: true,
              run: () => openDeleteDialog(target.sessionId, target.displayTitle),
            }],
          }), 'workspace-studio: delete menu')

          ctx.effect(() => ctx.contextMenus.register({
            id: 'workspace-studio.organize',
            target: 'workspace',
            order: ORGANIZE_ORDER,
            observe: () => workspaceList === undefined ? [ctx.locale] : [ctx.locale, workspaceList],
            resolve: (target) => [{
              id: 'organize',
              label: t('organize.menu'),
              icon: { key: ORGANIZE_ICON },
              run: () => openOrganizeDialog({ workspaceId: String(target.workspaceId), title: target.displayTitle }),
            }],
          }), 'workspace-studio: organize menu')

          ctx.effect(() => ctx.contextMenus.register({
            id: 'workspace-studio.organize-all',
            target: 'session',
            order: ORGANIZE_ALL_ORDER,
            observe: () => workspaceList === undefined ? [ctx.locale] : [ctx.locale, workspaceList],
            resolve: (target) => isGrouped(target.sessionId) || archivedSessions().includes(target.sessionId) ? [] : [{
              id: 'organize-all',
              label: t('organize.menuAll'),
              icon: { key: ORGANIZE_ICON },
              run: () => openOrganizeDialog(),
            }],
          }), 'workspace-studio: organize all menu')
        }

        ctx.slots.inject(OVERLAY_SLOT, () =>
          ctx.slots.register(
            {
              name: OVERLAY_SLOT,
              id: 'workspace-studio.dialog',
              locale: NS,
            },
            (slotProps) => h(MoveDialogEntry, { ...slotProps, onMoved, pickDirectory, createWorkspace }),
          ),
        )

        ctx.slots.inject(OVERLAY_SLOT, () =>
          ctx.slots.register(
            {
              name: OVERLAY_SLOT,
              id: 'workspace-studio.organize',
              locale: NS,
            },
            OrganizeDialogEntry,
          ),
        )

        ctx.slots.inject(OVERLAY_SLOT, () =>
          ctx.slots.register(
            {
              name: OVERLAY_SLOT,
              id: 'workspace-studio.delete',
              locale: NS,
            },
            DeleteDialogEntry,
          ),
        )

        // My Plugins -> Workspace studio -> Settings: the organizer preferences
        // the sidebar editor already uses, saved through the same host route.
        ctx.slots.inject('plugins.bundle.config', () => ctx.slots.register(
          { name: 'plugins.bundle.config', key: PACKAGE_NAME },
          (props) => props?.view === 'summary' ? h('span', null, t('summary')) : h(WorkspaceStudioSettings, { t }),
        ))
        // Version status beside the settings for this locally linked bundle.
        ctx.slots.inject('plugins.bundle.settings', () => ctx.slots.register(
          { name: 'plugins.bundle.settings', id: 'workspace-studio-version', order: 60, label: () => t('versionTitle') },
          (props) => props?.subject?.pkg?.name === PACKAGE_NAME ? h(VersionRail, { t }) : null,
        ))
      },
    }
    }

    const createSections = () => {


		/**
		 * Browser half of workspace-studio.
		 *
		 * The native Workspaces region has no concept of named groups, so this
		 * plugin arranges the existing workspace rows into sections and keeps
		 * them arranged while React re-renders (session status, expansion,
		 * search). It never clones or replaces a workspace row: rows stay the
		 * host's own nodes, so opening, renaming and dragging still work.
		 *
		 * The section plan is owned by the host (profile plugin-data) and is
		 * edited through the dialog opened from the pencil button in the
		 * Workspaces header.
		 */

		const ENDPOINT = "/api/workspace-studio/sections";
		const HEADER_ATTR = "data-dsh-sections-header";
		const STYLE_ID = "workspace-studio-styles";
		/*
		 * Browser storage namespace. The pre-merge sidebar plugin wrote
		 * `dsh.sidebar-sections.*`; each read falls back to the old key once and
		 * rewrites it under the current namespace, so an upgrade keeps the
		 * remembered collapse state without leaving two namespaces behind.
		 */
		const STORAGE_PREFIX = "dsh.workspace-studio.";
		const LEGACY_STORAGE_PREFIX = "dsh.sidebar-sections.";
		const COLLAPSE_KEY = STORAGE_PREFIX + "collapsed.v1";
		const CACHE_KEY = STORAGE_PREFIX + "plan.v1";
		const BRANCH_KEY = STORAGE_PREFIX + "branches.v1";
		const BRANCH_PARENT_KEY = STORAGE_PREFIX + "branch-parents.v1";
		const FORK_HOOK = Symbol("workspace-studio.fork-hook");
		const FORK_DESIGN = "B";
		const FORK_COLLAPSE_KEY = STORAGE_PREFIX + "forks-collapsed.v1";
		const FORK_ICON =
			'<svg viewBox="0 0 12 12" width="12" height="12" fill="none" aria-hidden="true"><path d="M6 3.1v1.9c0 1.5-1.5 2.2-3 2.6M6 5c0 1.5 1.5 2.2 3 2.6" stroke="currentColor" stroke-width="1.25" stroke-linecap="round"/><circle cx="6" cy="1.9" r="1.25" fill="currentColor"/><circle cx="3" cy="9.1" r="1.25" fill="currentColor"/><circle cx="9" cy="9.1" r="1.25" fill="currentColor"/></svg>';
		const BRANCH_ENDPOINT = "/api/workspace-studio/branch";
		const ATTACH_ENDPOINT = "/api/workspace-studio/attach";
		const ORGANIZER_ENDPOINT = "/api/workspace-studio/organizer";
		const ORGANIZER_RUN_ENDPOINT = "/api/workspace-studio/organizer/run";
		const ORGANIZER_UNDO_ENDPOINT = "/api/workspace-studio/organizer/undo";
		const ORGANIZER_INTERVALS = [60, 180, 360, 720, 1440];
		const PLAN_SYNC_MS = 8000;
		const ORGANIZER_REFRESH_MS = 6000;
		const APPLY_DELAY = 150;
		const FALLBACK_INTERVAL = 2000;
		const RETRY_DELAY = 8000;

		const CSS = `
[${HEADER_ATTR}]{box-sizing:border-box;display:flex;align-items:center;gap:6px;height:28px;margin:6px 0 2px;padding:0 9px;border-radius:6px;font-family:inherit;font-size:11px;font-weight:600;line-height:1;letter-spacing:.08em;text-transform:uppercase;color:var(--dsw-alias-label-tertiary,#8b8f98);cursor:pointer;user-select:none;outline:none}
[${HEADER_ATTR}]:hover{background:var(--dsw-alias-interactive-bg-hover,rgba(127,127,127,.10));color:var(--dsw-alias-label-secondary,#b9bec6)}
[${HEADER_ATTR}]:focus-visible{outline:2px solid var(--dsw-alias-state-business-primary,#4d6bfe);outline-offset:-2px}
[${HEADER_ATTR}] .dsh-sections-caret{flex:none;width:10px;opacity:.7;transition:transform .12s ease}
[${HEADER_ATTR}][data-open="false"] .dsh-sections-caret{transform:rotate(-90deg)}
[${HEADER_ATTR}] .dsh-sections-name{overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
[${HEADER_ATTR}] .dsh-sections-count{margin-left:auto;font-weight:500;letter-spacing:0;opacity:.55}
[${HEADER_ATTR}] .dsh-sections-dot{flex:none;width:6px;height:6px;border-radius:50%;background:var(--dsh-section-color,#7f9cff)}
[${HEADER_ATTR}] .dsh-sections-icon{flex:none;font-size:12px;line-height:1;letter-spacing:0;text-transform:none}
[${HEADER_ATTR}] .dsh-sections-running{flex:none;font-size:10px;font-weight:600;letter-spacing:0;color:#71d19a;white-space:nowrap}
[${HEADER_ATTR}] .dsh-sections-branches{flex:none;font-size:10px;font-weight:600;letter-spacing:0;color:#c9a7ff;white-space:nowrap}
[${HEADER_ATTR}] .dsh-sections-dot[hidden],[${HEADER_ATTR}] .dsh-sections-icon[hidden],[${HEADER_ATTR}] .dsh-sections-running[hidden],[${HEADER_ATTR}] .dsh-sections-branches[hidden]{display:none}
[data-dsh-fork-item]{position:relative;box-sizing:border-box}
[data-dsh-fork-child] .dsh-branch-badge{display:inline-flex;align-items:center;justify-content:center;flex:none;width:17px;height:15px;margin-left:6px;border-radius:4px;background:rgba(124,92,255,.10);color:#7a63c8;pointer-events:none;user-select:none}
[data-dsh-fork-child] .dsh-branch-badge svg{display:block;width:11px;height:11px}
.dsh-fork-chip{display:inline-flex;align-items:center;gap:2px;flex:none;height:16px;margin-right:6px;padding:0 4px;border:0;border-radius:5px;background:rgba(124,92,255,.10);color:#6f57c4;font:600 10px/16px inherit;letter-spacing:.01em;cursor:pointer;outline:none;position:relative;z-index:5}
.dsh-fork-chip:hover{background:rgba(124,92,255,.18)}
.dsh-fork-chip:focus-visible{outline:2px solid #7c5cff;outline-offset:-1px}
.dsh-fork-chip .dsh-fork-caret{font-size:8px;line-height:1;opacity:.6;transition:transform .12s ease}
.dsh-fork-chip[aria-expanded="false"] .dsh-fork-caret{transform:rotate(-90deg)}
.dsh-fork-chip .dsh-fork-glyph{display:inline-flex;align-items:center;line-height:1;opacity:.85}
.dsh-fork-chip .dsh-fork-glyph svg{display:block;width:11px;height:11px}
/* A — Guide: indented rows with an L-shaped connector and a disclosure count. */
[data-dsh-fork-design="A"] [data-dsh-fork-child]{margin-left:12px;width:calc(100% - 12px)}
[data-dsh-fork-design="A"] [data-dsh-fork-child]::before{content:"";position:absolute;left:-7px;top:-17px;width:6px;height:calc(50% + 17px);border-left:1px solid #d8dce3;border-bottom:1px solid #d8dce3;border-bottom-left-radius:5px;pointer-events:none}
[data-dsh-fork-design="A"] .dsh-fork-chip .dsh-fork-glyph{display:none}
/* B — Rail: one continuous violet rail with a node per child. */
[data-dsh-fork-design="B"] [data-dsh-fork-child]{margin-left:14px;width:calc(100% - 14px)}
[data-dsh-fork-design="B"] [data-dsh-fork-child]::before{content:"";position:absolute;left:-9px;top:0;bottom:0;border-left:1px solid rgba(124,92,255,.38);pointer-events:none}
[data-dsh-fork-design="B"] [data-dsh-fork-child][data-dsh-fork-first]::before{top:50%}
[data-dsh-fork-design="B"] [data-dsh-fork-child][data-dsh-fork-last]::before{bottom:50%}
[data-dsh-fork-design="B"] [data-dsh-fork-child]::after{content:"";position:absolute;left:-11.5px;top:50%;width:5px;height:5px;margin-top:-2.5px;border-radius:50%;background:rgba(124,92,255,.62);pointer-events:none}
[data-dsh-fork-design="B"] [data-dsh-fork-child] .dsh-branch-badge{display:none}
/* Reserve the caret's box so hovering the chip cannot reflow the title beside it. */
[data-dsh-fork-design="B"] .dsh-fork-chip .dsh-fork-caret{visibility:hidden;opacity:0;transition:opacity .12s ease}
[data-dsh-fork-design="B"] .dsh-fork-chip:hover .dsh-fork-caret,[data-dsh-fork-design="B"] .dsh-fork-chip:focus-visible .dsh-fork-caret{visibility:visible;opacity:1}
/* C — Inset: children share a soft rounded panel under the parent. */
[data-dsh-fork-design="C"] [data-dsh-fork-child]{margin-left:6px;width:calc(100% - 6px);padding:1px 0;background:rgba(124,92,255,.05);border-left:2px solid rgba(124,92,255,.24)}
[data-dsh-fork-design="C"] [data-dsh-fork-child][data-dsh-fork-first]{border-top-left-radius:8px;border-top-right-radius:8px;padding-top:3px}
[data-dsh-fork-design="C"] [data-dsh-fork-child][data-dsh-fork-last]{border-bottom-left-radius:8px;border-bottom-right-radius:8px;padding-bottom:3px}
[data-dsh-fork-design="C"] [data-dsh-fork-child] .dsh-branch-badge{display:none}
[data-dsh-fork-design="C"] .dsh-fork-chip{background:transparent;padding-left:2px}
/* D — Compact: tight indent, dot markers, a stronger count chip. */
[data-dsh-fork-design="D"] [data-dsh-fork-child]{margin-left:10px;width:calc(100% - 10px)}
[data-dsh-fork-design="D"] [data-dsh-fork-child]::before{content:"";position:absolute;left:-5px;top:50%;width:4px;height:4px;margin-top:-2px;border-radius:50%;background:#c2bae0;pointer-events:none}
[data-dsh-fork-design="D"] [data-dsh-fork-child] .dsh-branch-badge{display:none}
[data-dsh-fork-design="D"] [data-row-key^="session:"][aria-selected="true"]{box-shadow:inset 2px 0 0 #7c5cff}
[data-dsh-fork-design="D"] .dsh-fork-chip{background:rgba(124,92,255,.14)}
[${HEADER_ATTR}] .dsh-sections-menu{display:inline-flex;align-items:center;justify-content:center;flex:none;width:20px;height:20px;margin-left:2px;padding:0;border:0;border-radius:4px;background:transparent;color:var(--dsw-alias-label-tertiary,#8b8f98);font:inherit;font-size:13px;line-height:1;cursor:pointer;opacity:0;outline:none;transition:opacity .1s ease,background .1s ease}
[${HEADER_ATTR}]:hover .dsh-sections-menu,[${HEADER_ATTR}]:focus-within .dsh-sections-menu,[${HEADER_ATTR}][data-menu-open="true"] .dsh-sections-menu{opacity:1}
[${HEADER_ATTR}] .dsh-sections-menu:hover{background:var(--dsw-alias-interactive-bg-hover,rgba(127,127,127,.16));color:var(--dsw-alias-label-primary,#e6e8eb)}
[${HEADER_ATTR}] .dsh-sections-menu:focus-visible{opacity:1;outline:2px solid var(--dsw-alias-state-business-primary,#4d6bfe);outline-offset:-2px}
@media (hover:none){[${HEADER_ATTR}] .dsh-sections-menu{opacity:1}}
.dsh-sections-rename{flex:1;min-width:0;height:22px;padding:0 6px;border:1px solid var(--dsw-alias-state-business-primary,#4d6bfe);border-radius:4px;background:var(--dsw-alias-bg-layer-2,#202327);color:var(--dsw-alias-label-primary,#e6e8eb);font:600 11px/1 inherit;letter-spacing:.08em;text-transform:uppercase;outline:none}
.dsh-sections-popover{position:fixed;z-index:2147483000;min-width:196px;max-width:280px;padding:4px;border:1px solid var(--dsw-alias-border-l2,#363a40);border-radius:8px;background:var(--dsw-alias-bg-layer-2,#202327);box-shadow:0 16px 48px rgba(0,0,0,.45);font:inherit}
.dsh-sections-popover button{display:flex;align-items:center;width:100%;min-height:28px;padding:5px 9px;border:0;border-radius:5px;background:transparent;color:var(--dsw-alias-label-primary,#e6e8eb);font:inherit;font-size:12px;line-height:16px;text-align:left;cursor:pointer;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.dsh-sections-popover button:hover:not(:disabled){background:var(--dsw-alias-interactive-bg-hover,rgba(127,127,127,.14))}
.dsh-sections-popover button:focus-visible{outline:2px solid var(--dsw-alias-state-business-primary,#4d6bfe);outline-offset:-2px}
.dsh-sections-popover button:disabled{opacity:.4;cursor:default}
.dsh-sections-popover button.dsh-danger{color:#ff8a8a}
.dsh-sections-popover button.dsh-danger:hover:not(:disabled){background:rgba(255,107,107,.12)}
.dsh-sections-popover hr{margin:4px 6px;border:0;border-top:1px solid var(--dsw-alias-border-l2,#30343a)}
.dsh-sec-edit{display:inline-flex;align-items:center;justify-content:center;flex:none;width:28px;height:28px;padding:0;border:0;border-radius:6px;background:transparent;color:var(--dsw-alias-label-tertiary,#8b8f98);cursor:pointer;outline:none}
.dsh-sec-edit[hidden]{display:none}
/* The host reserves exactly 60px (two 28px buttons) for the Workspaces actions
   and clips the overflow. While the pencil is shown it is a third action, so
   widen the strip for this header only; with the pencil hidden the host's two
   buttons fit again. The host's search-expanded collapse (the *Hidden class)
   still wins. */
[data-sidebar-workspace-header] [class*="headerActions"]:has(> .dsh-sec-edit:not([hidden])):not([class*="headerActionsHidden"]){max-width:92px !important}
.dsh-sec-edit:hover{background:var(--dsw-alias-interactive-bg-hover,rgba(127,127,127,.12));color:var(--dsw-alias-label-primary,#e6e8eb)}
.dsh-sec-edit:focus-visible{outline:2px solid var(--dsw-alias-state-business-primary,#4d6bfe);outline-offset:-2px}
.dsh-sec-edit svg{width:16px;height:16px;display:block}
.dsh-sec-overlay{position:fixed;inset:0;z-index:2147483000;display:flex;align-items:center;justify-content:center;padding:24px;background:rgba(0,0,0,.5)}
.dsh-sec-dialog{display:flex;flex-direction:column;width:min(720px,100%);max-height:min(84vh,880px);overflow:hidden;border:1px solid var(--dsw-alias-border-l2,#363a40);border-radius:12px;background:var(--dsw-alias-bg-layer-2,#202327);color:var(--dsw-alias-label-primary,#e6e8eb);box-shadow:0 24px 80px rgba(0,0,0,.5);font:inherit}
.dsh-sec-head{position:relative;padding:18px 52px 14px 20px;border-bottom:1px solid var(--dsw-alias-border-l2,#2c3036)}
.dsh-sec-head h2{margin:0;font-size:16px;font-weight:600;line-height:22px}
.dsh-sec-head p{margin:4px 0 0;font-size:12px;line-height:18px;color:var(--dsw-alias-label-tertiary,#8b8f98)}
.dsh-sec-close{position:absolute;top:12px;right:12px;width:28px;height:28px;display:inline-flex;align-items:center;justify-content:center;border:0;border-radius:6px;background:transparent;color:var(--dsw-alias-label-tertiary,#8b8f98);font-size:18px;line-height:1;cursor:pointer}
.dsh-sec-close:hover{background:var(--dsw-alias-interactive-bg-hover,rgba(127,127,127,.12));color:var(--dsw-alias-label-primary,#e6e8eb)}
.dsh-sec-body{flex:1;min-height:80px;overflow:auto;padding:16px 20px;display:flex;flex-direction:column;gap:12px}
.dsh-sec-card{border:1px solid var(--dsw-alias-border-l2,#30343a);border-radius:10px;background:var(--dsw-alias-bg-layer-1,#191b1f);padding:8px 10px 10px}
.dsh-sec-card-head{display:flex;align-items:center;gap:6px}
.dsh-sec-name{flex:1;min-width:0;height:30px;padding:0 8px;border:1px solid var(--dsw-alias-border-l2,#30343a);border-radius:6px;background:var(--dsw-alias-bg-layer-2,#202327);color:var(--dsw-alias-label-primary,#e6e8eb);font:600 13px/1 inherit;outline:none}
.dsh-sec-name:hover{border-color:var(--dsw-alias-border-l2,#363a40)}
.dsh-sec-name:focus{border-color:var(--dsw-alias-state-business-primary,#4d6bfe);background:var(--dsw-alias-bg-layer-2,#202327)}
.dsh-sec-static{border-color:transparent;background:transparent;pointer-events:none}
.dsh-sec-appearance{display:flex;align-items:center;gap:4px;flex:none}
.dsh-sec-icon-input,.dsh-sec-color-input{height:28px;border:1px solid var(--dsw-alias-border-l2,#363a40);border-radius:6px;background:var(--dsw-alias-bg-layer-2,#202327);color:var(--dsw-alias-label-primary,#e6e8eb);font:inherit;font-size:12px;outline:none}
.dsh-sec-icon-input{width:42px;text-align:center;padding:0 3px}
.dsh-sec-color-input{width:78px;padding:0 6px;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:11px}
.dsh-sec-icon-input:focus,.dsh-sec-color-input:focus{border-color:var(--dsw-alias-state-business-primary,#4d6bfe)}
.dsh-sec-swatch{flex:none;width:10px;height:10px;border-radius:50%;border:1px solid var(--dsw-alias-border-l2,#4a4f57);background:transparent}
.dsh-sec-grip{display:inline-flex;align-items:center;justify-content:center;flex:none;width:22px;height:30px;padding:0;border:0;border-radius:5px;background:transparent;color:var(--dsw-alias-label-tertiary,#8b8f98);cursor:grab;outline:none}
.dsh-sec-grip:hover{background:var(--dsw-alias-interactive-bg-hover,rgba(127,127,127,.12));color:var(--dsw-alias-label-primary,#e6e8eb)}
.dsh-sec-grip:active{cursor:grabbing}
.dsh-sec-grip:focus-visible{outline:2px solid var(--dsw-alias-state-business-primary,#4d6bfe);outline-offset:-2px}
.dsh-sec-grip svg{width:10px;height:16px;display:block}
.dsh-sec-card.dsh-sec-dragging{opacity:.55}
.dsh-sec-card.dsh-sec-drop-before{box-shadow:0 -2px 0 0 var(--dsw-alias-state-business-primary,#4d6bfe)}
.dsh-sec-card.dsh-sec-drop-after{box-shadow:0 2px 0 0 var(--dsw-alias-state-business-primary,#4d6bfe)}
.dsh-sec-card.dsh-sec-drop-into{border-color:var(--dsw-alias-state-business-primary,#4d6bfe);box-shadow:inset 0 0 0 1px var(--dsw-alias-state-business-primary,#4d6bfe)}
.dsh-sec-row-grip{display:inline-flex;align-items:center;justify-content:center;flex:none;width:18px;height:24px;padding:0;border:0;border-radius:4px;background:transparent;color:var(--dsw-alias-label-tertiary,#8b8f98);cursor:grab;outline:none}
.dsh-sec-row-grip:hover{background:var(--dsw-alias-interactive-bg-hover,rgba(127,127,127,.12));color:var(--dsw-alias-label-primary,#e6e8eb)}
.dsh-sec-row-grip:active{cursor:grabbing}
.dsh-sec-row-grip:focus-visible{outline:2px solid var(--dsw-alias-state-business-primary,#4d6bfe);outline-offset:-2px}
.dsh-sec-row-grip svg{width:8px;height:14px;display:block}
.dsh-sec-row.dsh-sec-row-dragging{opacity:.5}
.dsh-sec-row.dsh-sec-row-drop-before{box-shadow:inset 0 2px 0 0 var(--dsw-alias-state-business-primary,#4d6bfe)}
.dsh-sec-row.dsh-sec-row-drop-after{box-shadow:inset 0 -2px 0 0 var(--dsw-alias-state-business-primary,#4d6bfe)}
[class*="groupSection"]{display:flex;flex-direction:column}
[class*="groupSection"] > [data-row-key^="session:"][aria-selected="true"]:not([data-dsh-branch]){order:1}
[class*="groupSection"] > [role="group"]{order:2}
[class*="groupSection"] > [data-row-key^="session:"]{order:2}
[class*="groupSection"] > [data-row-key^="overflow:"]{order:3}
[data-row-key^="workspace:"].dsh-sidebar-dragging{opacity:.5}
[data-row-key^="workspace:"].dsh-sidebar-drop-before{box-shadow:inset 0 2px 0 0 var(--dsw-alias-state-business-primary,#4d6bfe)}
[data-row-key^="workspace:"].dsh-sidebar-drop-after{box-shadow:inset 0 -2px 0 0 var(--dsw-alias-state-business-primary,#4d6bfe)}
[${HEADER_ATTR}].dsh-sidebar-drop-target{background:var(--dsw-alias-interactive-bg-hover,rgba(127,127,127,.12));color:var(--dsw-alias-label-primary,#e6e8eb);box-shadow:inset 0 0 0 1px var(--dsw-alias-state-business-primary,#4d6bfe)}
.dsh-sec-tools{display:flex;gap:2px;flex:none}
.dsh-sec-icon{display:inline-flex;align-items:center;justify-content:center;flex:none;width:26px;height:26px;padding:0;border:0;border-radius:6px;background:transparent;color:var(--dsw-alias-label-tertiary,#8b8f98);font:inherit;font-size:12px;line-height:1;cursor:pointer}
.dsh-sec-icon:hover:not(:disabled){background:var(--dsw-alias-interactive-bg-hover,rgba(127,127,127,.12));color:var(--dsw-alias-label-primary,#e6e8eb)}
.dsh-sec-icon:disabled{opacity:.3;cursor:default}
.dsh-sec-icon.dsh-danger:hover{color:#ff6b6b}
.dsh-sec-members{display:flex;flex-direction:column;gap:1px;margin-top:6px}
.dsh-sec-row{display:flex;align-items:center;gap:6px;min-height:32px;padding:2px 3px;border-radius:6px}
.dsh-sec-row:hover{background:var(--dsw-alias-interactive-bg-hover,rgba(127,127,127,.08))}
.dsh-sec-title{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:13px;line-height:18px}
.dsh-sec-meta{margin-left:6px;font-size:11px;color:var(--dsw-alias-label-tertiary,#8b8f98)}
.dsh-sec-select{flex:none;height:26px;max-width:150px;padding:0 5px;border:1px solid var(--dsw-alias-border-l2,#363a40);border-radius:6px;background:var(--dsw-alias-bg-layer-2,#202327);color:var(--dsw-alias-label-primary,#e6e8eb);font:inherit;font-size:12px;outline:none}
.dsh-sec-select:focus{border-color:var(--dsw-alias-state-business-primary,#4d6bfe)}
.dsh-sec-rules{display:flex;flex-direction:column;gap:6px;margin-top:8px}
.dsh-sec-rule{display:flex;align-items:center;gap:6px;min-height:30px}
.dsh-sec-pattern{flex:1;min-width:0;height:28px;padding:0 7px;border:1px solid var(--dsw-alias-border-l2,#363a40);border-radius:6px;background:var(--dsw-alias-bg-layer-2,#202327);color:var(--dsw-alias-label-primary,#e6e8eb);font:inherit;font-size:12px;outline:none}
.dsh-sec-pattern:focus{border-color:var(--dsw-alias-state-business-primary,#4d6bfe)}
.dsh-sec-arrow{flex:none;color:var(--dsw-alias-label-tertiary,#8b8f98);font-size:12px}
.dsh-sec-preview{display:flex;flex-direction:column;gap:2px;margin-top:10px;padding-top:8px;border-top:1px solid var(--dsw-alias-border-l2,#2c3036)}
.dsh-sec-preview-row{display:flex;align-items:center;gap:8px;min-height:24px;padding:1px 2px;font-size:12px}
.dsh-sec-preview-row .dsh-sec-title{flex:1}
.dsh-sec-preview-target{flex:none;max-width:160px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:11px;color:var(--dsw-alias-label-tertiary,#8b8f98)}
.dsh-sec-preview-target[data-match="true"]{color:var(--dsw-alias-state-business-primary,#7f9cff)}
.dsh-sec-empty{padding:6px 4px;font-size:12px;line-height:18px;color:var(--dsw-alias-label-tertiary,#8b8f98)}
.dsh-sec-add{height:34px;border:1px dashed var(--dsw-alias-border-l2,#3a3e46);border-radius:8px;background:transparent;color:var(--dsw-alias-label-secondary,#b9bec6);font:inherit;font-size:12px;cursor:pointer}
.dsh-sec-add:hover{border-color:var(--dsw-alias-state-business-primary,#4d6bfe);color:var(--dsw-alias-label-primary,#e6e8eb)}
.dsh-sec-foot{display:flex;align-items:center;gap:8px;padding:14px 20px;border-top:1px solid var(--dsw-alias-border-l2,#2c3036)}
.dsh-sec-status{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:12px;line-height:16px;color:var(--dsw-alias-label-tertiary,#8b8f98)}
.dsh-sec-status[data-error="true"]{color:#ff8a8a}
.dsh-sec-btn{flex:none;height:32px;padding:0 12px;border:1px solid var(--dsw-alias-border-l2,#363a40);border-radius:7px;background:transparent;color:var(--dsw-alias-label-primary,#e6e8eb);font:inherit;font-size:12px;cursor:pointer}
.dsh-sec-btn:hover{background:var(--dsw-alias-interactive-bg-hover,rgba(127,127,127,.12))}
.dsh-sec-btn[data-primary="true"]{border-color:transparent;background:var(--dsw-alias-state-business-primary,#4d6bfe);color:#fff}
.dsh-sec-btn[data-primary="true"]:hover{filter:brightness(1.06)}
.dsh-sec-btn:disabled{opacity:.5;cursor:default}
.dsh-sec-link{flex:none;border:0;background:transparent;color:var(--dsw-alias-label-tertiary,#8b8f98);font:inherit;font-size:12px;cursor:pointer;padding:0}
.dsh-sec-link:hover{color:var(--dsw-alias-label-primary,#e6e8eb);text-decoration:underline}
.dsh-sec-tabs{display:flex;align-items:center;gap:2px;padding:0 20px;border-bottom:1px solid var(--dsw-alias-border-l2,#2c3036);background:var(--dsw-alias-bg-layer-2,#202327)}
.dsh-sec-tab{position:relative;height:34px;padding:0 9px;border:0;background:transparent;color:var(--dsw-alias-label-tertiary,#8b8f98);font:inherit;font-size:12px;font-weight:600;cursor:pointer;outline:none}
.dsh-sec-tab:hover{color:var(--dsw-alias-label-secondary,#b9bec6)}
.dsh-sec-tab[aria-selected="true"]{color:var(--dsw-alias-label-primary,#e6e8eb)}
.dsh-sec-tab[aria-selected="true"]::after{content:"";position:absolute;left:8px;right:8px;bottom:0;height:2px;border-radius:2px;background:var(--dsw-alias-state-business-primary,#4d6bfe)}
.dsh-sec-tab:focus-visible{outline:2px solid var(--dsw-alias-state-business-primary,#4d6bfe);outline-offset:-2px}
.dsh-sec-btn[hidden],.dsh-sec-link[hidden],.dsh-sec-status[hidden]{display:none}
.dsh-sec-ai-row{display:flex;align-items:center;gap:10px;min-height:38px;padding:4px 0}
.dsh-sec-ai-row + .dsh-sec-ai-row{border-top:1px solid var(--dsw-alias-border-l2,#2c3036)}
.dsh-sec-ai-text{flex:1;min-width:0;font-size:12px;line-height:17px;color:var(--dsw-alias-label-tertiary,#8b8f98)}
.dsh-sec-ai-text strong{display:block;font-size:13px;font-weight:600;line-height:18px;color:var(--dsw-alias-label-primary,#e6e8eb)}
.dsh-sec-ai-select{flex:none;height:26px;padding:0 5px;border:1px solid var(--dsw-alias-border-l2,#363a40);border-radius:6px;background:var(--dsw-alias-bg-layer-2,#202327);color:var(--dsw-alias-label-primary,#e6e8eb);font:inherit;font-size:12px;outline:none}
.dsh-sec-ai-select:focus{border-color:var(--dsw-alias-state-business-primary,#4d6bfe)}
.dsh-sec-ai-select:disabled{opacity:.5}
.dsh-sec-switch{position:relative;flex:none;width:34px;height:20px;padding:0;border:1px solid var(--dsw-alias-border-l2,#4a4f57);border-radius:10px;background:var(--dsw-alias-bg-layer-1,#141619);cursor:pointer;outline:none;transition:background .12s ease,border-color .12s ease}
.dsh-sec-switch::after{content:"";position:absolute;top:2px;left:2px;width:14px;height:14px;border-radius:50%;background:#9aa0a8;transition:transform .12s ease,background .12s ease}
.dsh-sec-switch[aria-checked="true"]{border-color:transparent;background:var(--dsw-alias-state-business-primary,#4d6bfe)}
.dsh-sec-switch[aria-checked="true"]::after{transform:translateX(14px);background:#fff}
.dsh-sec-switch:focus-visible{outline:2px solid var(--dsw-alias-state-business-primary,#4d6bfe);outline-offset:2px}
.dsh-sec-ai-actions{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-top:8px}
.dsh-sec-ai-status{flex:1;min-width:0;font-size:12px;line-height:16px;color:var(--dsw-alias-label-tertiary,#8b8f98);overflow-wrap:anywhere}
.dsh-sec-ai-status[data-error="true"]{color:#ff8a8a}
.dsh-sec-log{display:flex;flex-direction:column;gap:8px}
.dsh-sec-log-entry{border:1px solid var(--dsw-alias-border-l2,#30343a);border-radius:8px;background:var(--dsw-alias-bg-layer-1,#191b1f);padding:8px 10px}
.dsh-sec-log-head{display:flex;align-items:baseline;gap:8px}
.dsh-sec-log-time{flex:none;font-size:11px;line-height:16px;color:var(--dsw-alias-label-tertiary,#8b8f98);white-space:nowrap}
.dsh-sec-log-title{flex:1;min-width:0;font-size:12px;font-weight:600;line-height:17px;overflow-wrap:anywhere}
.dsh-sec-log-meta{margin-top:2px;font-size:11px;line-height:15px;color:var(--dsw-alias-label-tertiary,#8b8f98);overflow-wrap:anywhere}
.dsh-sec-log-changes{display:flex;flex-direction:column;gap:2px;margin-top:6px;padding-top:6px;border-top:1px dashed var(--dsw-alias-border-l2,#2c3036)}
.dsh-sec-log-change{font-size:11px;line-height:16px;color:var(--dsw-alias-label-secondary,#b9bec6);overflow-wrap:anywhere}
.dsh-sec-log-change[data-kind="workspace-moved"]{color:#8fb3ff}
.dsh-sec-log-foot{display:flex;align-items:center;gap:8px;margin-top:6px}
.dsh-sec-log-foot .dsh-sec-ai-status{padding:0}
.dsh-sec-badge{flex:none;padding:0 6px;border-radius:999px;background:rgba(127,127,127,.14);color:var(--dsw-alias-label-tertiary,#8b8f98);font-size:10px;font-weight:600;line-height:16px;letter-spacing:.02em;text-transform:uppercase}
`;

		let currentPlan = null;
		let collapsed = readCollapsed();
		let headers = new Map();
		let boundList = null;
		let observer = null;
		let applyTimer = 0;
		let retryTimer = 0;
		let applying = false;
		let styleAdded = false;
		let disposed = false;
		let editor = null;
		let editButton = null;
		let sidebarDrag = { id: null };
		let planRevision = 0;
		let pluginCtx = null;
		let sectionPopover = null;
		let lastUndo = null;
		let planSaveChain = Promise.resolve();
		let autoPlacing = false;
		let autoPlaceSignature = "";
		let runningCounts = new Map();
		let branchCounts = new Map();
		let branchIds = readBranchIds();
		let branchParents = readBranchParents();
		let branchAnnounced = new Set();
		let collapsedForks = readForkCollapsed();
		let attachAttempts = new Set();
		let attachRejected = new Set();
		/* id -> earliest next retry; a failed attach must not POST every 2s. */
		const attachRetryAt = new Map();
		/* A failed auto-placement is retried on a slow timer, not every pass. */
		let autoPlaceFailedSignature = "";
		let autoPlaceRetryAt = 0;
		let attaching = false;
		let attachUnavailable = false;
		let organizerData = null;
		let planSyncBusy = false;
		let serverRevision = null;
		let pendingPlan = null;
		/* Last markup rendered into each fork chip; avoids a needless childList
		   mutation (and the observer's repaint it would schedule) every pass. */
		const forkChipMarkup = new WeakMap();

		/** Read a browser-persisted value, importing the pre-merge key once. */
		function readStored(key) {
			try {
				const current = window.localStorage.getItem(key);
				if (current !== null) return current;
				const previousKey = LEGACY_STORAGE_PREFIX + key.slice(STORAGE_PREFIX.length);
				const previous = window.localStorage.getItem(previousKey);
				if (previous === null) return null;
				window.localStorage.setItem(key, previous);
				window.localStorage.removeItem(previousKey);
				return previous;
			} catch {
				return null;
			}
		}

		function readCollapsed() {
			try {
				const raw = readStored(COLLAPSE_KEY);
				const parsed = raw === null ? null : JSON.parse(raw);
				return parsed && typeof parsed === "object" ? parsed : {};
			} catch {
				return {};
			}
		}

		function writeCollapsed(value) {
			try {
				window.localStorage.setItem(COLLAPSE_KEY, JSON.stringify(value));
			} catch {
				void 0;
			}
		}

		function readBranchIds() {
			try {
				const parsed = JSON.parse(readStored(BRANCH_KEY) ?? "[]");
				return new Set(Array.isArray(parsed) ? parsed.filter((id) => typeof id === "string") : []);
			} catch {
				return new Set();
			}
		}

		function writeBranchIds() {
			try {
				window.localStorage.setItem(BRANCH_KEY, JSON.stringify([...branchIds]));
			} catch {
				void 0;
			}
		}

		function readBranchParents() {
			try {
				const parsed = JSON.parse(readStored(BRANCH_PARENT_KEY) ?? "{}");
				if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return {};
				return Object.fromEntries(
					Object.entries(parsed).filter(([child, parent]) => typeof child === "string" && typeof parent === "string")
				);
			} catch {
				return {};
			}
		}

		function writeBranchParents() {
			try {
				window.localStorage.setItem(BRANCH_PARENT_KEY, JSON.stringify(branchParents));
			} catch {
				void 0;
			}
		}

		/*
		 * Keep an icon inside the host's 8 UTF-16 unit budget without cutting an
		 * emoji in half (a plain slice can leave a lone surrogate that renders
		 * as a replacement glyph).
		 */
		function truncateIcon(value) {
			let out = "";
			for (const character of String(value ?? "").trim()) {
				if (out.length + character.length > 8) break;
				out += character;
			}
			return out;
		}

		function normalizeSections(raw) {
			if (!raw || typeof raw !== "object" || !Array.isArray(raw.sections)) return null;
			const out = [];
			const seen = new Set();
			const seenWorkspaces = new Set();
			for (const section of raw.sections) {
				if (!section || typeof section !== "object") continue;
				const id = typeof section.id === "string" ? section.id.trim() : "";
				const name = typeof section.name === "string" ? section.name.trim() : "";
				if (id === "" || name === "" || seen.has(id) || !Array.isArray(section.ids)) continue;
				seen.add(id);
				const ids = [];
				for (const value of section.ids) {
					if (typeof value !== "string" || value === "" || seenWorkspaces.has(value)) continue;
					seenWorkspaces.add(value);
					ids.push(value);
				}
				const icon = typeof section.icon === "string" ? truncateIcon(section.icon) : "";
				const color = typeof section.color === "string" && /^#[0-9a-f]{6}$/i.test(section.color.trim())
					? section.color.trim().toLowerCase()
					: "";
				out.push({ id, name, ids, icon, color });
			}
			return out;
		}

		function makePlan(sections, collapsedIds = [], rules = []) {
			return sections ? { version: 1, sections, collapsed: [...collapsedIds], rules } : null;
		}

		function normalizePlan(raw, legacy = true) {
			const sections = normalizeSections(raw);
			if (!sections) return null;
			const known = new Set(sections.map((section) => section.id));
			const ids = [];
			if (Array.isArray(raw.collapsed)) {
				for (const value of raw.collapsed) {
					if (typeof value !== "string" || !known.has(value) || ids.includes(value)) continue;
					ids.push(value);
				}
			} else if (legacy) {
				const fallback = readCollapsed();
				for (const section of sections) {
					if (fallback[section.id] === true) ids.push(section.id);
				}
			}
			const rules = [];
			const seenRules = new Set();
			if (Array.isArray(raw.rules)) {
				for (const item of raw.rules) {
					if (!item || typeof item !== "object") continue;
					const id = typeof item.id === "string" ? item.id.trim() : "";
					const pattern = typeof item.pattern === "string" ? item.pattern.trim() : "";
					const sectionId = typeof item.sectionId === "string" ? item.sectionId.trim() : "";
					if (id === "" || seenRules.has(id) || pattern === "" || !known.has(sectionId)) continue;
					seenRules.add(id);
					rules.push({ id, pattern, sectionId });
				}
			}
			return { version: 1, sections, collapsed: ids, rules };
		}

		function setCollapsedFromPlan(plan) {
			const next = {};
			for (const id of plan?.collapsed ?? []) next[id] = true;
			collapsed = next;
		}

		function applyCollapsedList(ids) {
			const next = {};
			for (const id of ids ?? []) next[id] = true;
			collapsed = next;
		}

		function collapsedIds() {
			if (!currentPlan) return [];
			return currentPlan.sections.map((section) => section.id).filter((id) => collapsed[id] === true);
		}

		function persistCollapsed() {
			if (!currentPlan) return Promise.resolve(false);
			const plan = { version: 1, sections: currentPlan.sections, collapsed: collapsedIds(), rules: currentPlan.rules ?? [] };
			currentPlan = plan;
			writeCache(plan);
			writeCollapsed(collapsed);
			const revision = ++planRevision;
			const attempt = planSaveChain.then(() => savePlan(plan));
			planSaveChain = attempt.catch(() => undefined);
			return attempt.catch(() => {
				if (revision === planRevision) notifyMenu(pluginCtx, "Could not save the collapse state", false);
				return false;
			});
		}

		function readCache() {
			try {
				const raw = readStored(CACHE_KEY);
				if (raw === null) return null;
				return normalizePlan(JSON.parse(raw));
			} catch {
				return null;
			}
		}

		function writeCache(plan) {
			try {
				if (plan) window.localStorage.setItem(CACHE_KEY, JSON.stringify(plan));
				else window.localStorage.removeItem(CACHE_KEY);
			} catch {
				void 0;
			}
		}

		function ensureStyle() {
			if (styleAdded || document.getElementById(STYLE_ID) !== null) {
				styleAdded = true;
				return;
			}
			const style = document.createElement("style");
			style.id = STYLE_ID;
			style.textContent = CSS;
			(document.head ?? document.documentElement).appendChild(style);
			styleAdded = true;
		}

		function findList() {
			const row = document.querySelector('[data-row-key^="workspace:"]');
			if (!row) return null;
			const group = row.parentElement?.parentElement;
			const list = group?.parentElement;
			if (!list || list.children.length === 0) return null;
			return list;
		}

		function groupKey(element) {
			const row = element.querySelector('[data-row-key^="workspace:"]');
			if (!row) return "";
			const key = row.getAttribute("data-row-key") ?? "";
			return key.startsWith("workspace:") ? key.slice("workspace:".length) : "";
		}

		function activeGroupKey(list) {
			const active = list.querySelector('[data-row-key^="session:"][aria-selected="true"]');
			const group = active?.closest('[class*="groupSection"]');
			const row = group?.querySelector('[data-row-key^="workspace:"]');
			const key = row?.getAttribute("data-row-key") ?? "";
			return key.startsWith("workspace:") ? key.slice("workspace:".length) : "";
		}

		function collect(list) {
			return Array.from(list.children).filter(
				(element) => element.nodeType === 1 && !element.hasAttribute(HEADER_ATTR)
			);
		}

		/*
		 * Keep the Unsorted rows in the Host's durable workspace order rather
		 * than DOM order. This plugin moves the Host's keyed rows between
		 * sections, and React reconciles against its own virtual order, so
		 * after a Host reorder the physical order of leftover rows can
		 * disagree with the Host. Without this, a drop that did reorder the
		 * Host would snap back on the next apply.
		 */
		function sortByWorkspaceOrder(groups) {
			const order = new Map(workspaceFacts().map((fact, index) => [fact.id, index]));
			if (order.size === 0) return groups;
			return groups.sort((left, right) => {
				const a = order.get(groupKey(left));
				const b = order.get(groupKey(right));
				if (a === undefined) return b === undefined ? 0 : 1;
				if (b === undefined) return -1;
				return a - b;
			});
		}

		function buildPlan(list) {
			const groups = collect(list);
			const byId = new Map();
			for (const group of groups) {
				const key = groupKey(group);
				if (key !== "") byId.set(key, group);
			}
			const used = new Set();
			const sections = [];
			for (const doc of currentPlan?.sections ?? []) {
				const members = doc.ids.map((id) => byId.get(id)).filter((group) => group !== undefined);
				if (members.length === 0) continue;
				for (const group of members) used.add(group);
				sections.push({ id: doc.id, name: doc.name, icon: doc.icon ?? "", color: doc.color ?? "", groups: members });
			}
			const leftovers = sortByWorkspaceOrder(groups.filter((group) => !used.has(group)));
			return { sections, leftovers };
		}

		function announceBranch(childId, parentId) {
			branchIds.add(childId);
			branchParents[childId] = parentId;
			writeBranchIds();
			writeBranchParents();
			if (branchAnnounced.has(childId)) return;
			branchAnnounced.add(childId);
			schedule(0);
			try {
				void fetch(BRANCH_ENDPOINT, {
					method: "POST",
					credentials: "same-origin",
					headers: { "content-type": "application/json" },
					body: JSON.stringify({ childId, parentId })
				})
					.then((response) => {
						if (!response.ok) branchAnnounced.delete(childId);
					})
					.catch(() => branchAnnounced.delete(childId));
			} catch {
				branchAnnounced.delete(childId);
			}
		}

		function installForkHook(ctx) {
			const cleanups = [];
			const ui = ctx?.get?.("uiWorkspace");
			if (ui && typeof ui.forkSession === "function" && ui[FORK_HOOK] !== true) {
				const original = ui.forkSession;
				const wrapped = function (sessionId, onCreated, options) {
					return original.call(this, sessionId, (childId) => {
						announceBranch(childId, sessionId);
						if (typeof onCreated === "function") onCreated(childId);
					}, options);
				};
				ui.forkSession = wrapped;
				ui[FORK_HOOK] = true;
				cleanups.push(() => {
					if (ui.forkSession === wrapped) ui.forkSession = original;
					delete ui[FORK_HOOK];
				});
			}
			const sessions = ctx?.get?.("sessions");
			if (sessions && typeof sessions.fork === "function" && sessions[FORK_HOOK] !== true) {
				try {
					const original = sessions.fork;
					const wrapped = function (input) {
						const parentId = typeof input?.sessionId === "string" ? input.sessionId : "";
						if (parentId === "") return original.call(this, input);
						return original.call(this, {
							...input,
							onCreated: (childId) => {
								announceBranch(childId, parentId);
								if (typeof input.onCreated === "function") input.onCreated(childId);
							}
						});
					};
					sessions.fork = wrapped;
					sessions[FORK_HOOK] = true;
					cleanups.push(() => {
						if (sessions.fork === wrapped) sessions.fork = original;
						delete sessions[FORK_HOOK];
					});
				} catch {
					void 0;
				}
			}
			return () => {
				for (const cleanup of cleanups) cleanup();
			};
		}

		function repairUngroupedSessions() {
			if (attaching || attachUnavailable) return;
			try {
				const workspaces = pluginCtx?.get?.("workspaces")?.list?.getSnapshot?.()?.items ?? [];
				const byId = pluginCtx?.get?.("sessions")?.list?.getSnapshot?.()?.byId ?? {};
				const member = new Set();
				for (const workspace of workspaces) {
					for (const id of workspace.sessionIds ?? []) member.add(id);
				}
				const candidates = [];
				for (const [id, summary] of Object.entries(byId)) {
					if (member.has(id) || summary?.blank === true || summary?.origin === "subagent") continue;
					if (attachRejected.has(id)) continue;
					/* A failed attach waits before it is tried again. */
					if (attachAttempts.has(id) && (attachRetryAt.get(id) ?? 0) > Date.now()) continue;
					if (typeof summary?.cwd !== "string" || summary.cwd === "") continue;
					candidates.push({ id, cwd: summary.cwd });
					if (candidates.length >= 10) break;
				}
				if (candidates.length === 0) return;
				attaching = true;
				void Promise.all(candidates.map(async ({ id, cwd }) => {
					attachAttempts.add(id);
					try {
						const response = await fetch(ATTACH_ENDPOINT, {
							method: "POST",
							credentials: "same-origin",
							headers: { "content-type": "application/json" },
							body: JSON.stringify({ sessionId: id, cwd })
						});
						if (response.status === 404) {
							const body = await response.text();
							if (body.includes("No workspace matches that path.")) attachRejected.add(id);
							else attachUnavailable = true;
						}
						if (!response.ok) attachRetryAt.set(id, Date.now() + 60_000);
						else attachRetryAt.delete(id);
					} catch {
						attachRetryAt.set(id, Date.now() + 60_000);
					}
				})).finally(() => {
					attaching = false;
				});
			} catch {
				attaching = false;
			}
		}

		function collectBranchCounts() {
			const counts = new Map();
			try {
				const workspaces = pluginCtx?.get?.("workspaces")?.list?.getSnapshot?.()?.items ?? [];
				const byId = pluginCtx?.get?.("sessions")?.list?.getSnapshot?.()?.byId ?? {};
				const present = new Set(Object.keys(byId));
				/*
				 * The sessions store hydrates asynchronously and is briefly empty on
				 * boot (and while a profile swaps it). Pruning against that cold
				 * snapshot deleted every remembered fork link and persisted the empty
				 * result, so a reload could silently forget the whole branch tree.
				 * With nothing to verify against, keep the stored links as they are.
				 */
				if (present.size === 0) return counts;
				const titles = new Map();
				for (const [id, summary] of Object.entries(byId)) {
					titles.set(id, (summary?.title ?? summary?.displayTitle ?? "").trim());
				}
				let changed = false;
				for (const id of [...branchIds]) {
					if (present.has(id)) continue;
					branchIds.delete(id);
					changed = true;
				}
				const knownTitles = new Set([...titles.values()].filter(Boolean));
				for (const [id, title] of titles) {
					if (branchIds.has(id)) continue;
					const match = /^(.*) \((\d+)\)$/.exec(title);
					if (!match) continue;
					const base = match[1].trim();
					if (base === "" || !knownTitles.has(base)) continue;
					branchIds.add(id);
					changed = true;
				}
				let parentsChanged = false;
				for (const id of [...Object.keys(branchParents)]) {
					if (present.has(id) && present.has(branchParents[id])) continue;
					delete branchParents[id];
					parentsChanged = true;
				}
				for (const id of branchIds) {
					if (!present.has(id) || branchParents[id] !== undefined) continue;
					const workspace = workspaces.find((item) => (item.sessionIds ?? []).includes(id));
					if (!workspace) continue;
					const match = /^(.*) \((\d+)\)$/.exec(titles.get(id) ?? "");
					if (!match) continue;
					const base = match[1].trim();
					const candidates = (workspace.sessionIds ?? []).filter(
						(candidate) => candidate !== id && titles.get(candidate) === base
					);
					if (candidates.length === 0) continue;
					branchParents[id] = candidates[0];
					parentsChanged = true;
				}
				if (changed) writeBranchIds();
				if (parentsChanged) writeBranchParents();
				for (const [childId, parentId] of Object.entries(branchParents)) {
					if (branchAnnounced.has(childId)) continue;
					announceBranch(childId, parentId);
				}
				for (const workspace of workspaces) {
					let count = 0;
					for (const id of workspace.sessionIds ?? []) {
						if (branchIds.has(id)) count += 1;
					}
					if (count > 0) counts.set(workspace.workspaceId, count);
				}
			} catch {
				void 0;
			}
			return counts;
		}

		function collectRunningCounts() {
			const counts = new Map();
			try {
				const items = pluginCtx?.get?.("workspaces")?.list?.getSnapshot?.()?.items ?? [];
				const byId = pluginCtx?.get?.("sessions")?.list?.getSnapshot?.()?.byId ?? {};
				for (const workspace of items) {
					let count = 0;
					for (const id of workspace.sessionIds ?? []) {
						if (byId[id]?.running === true) count += 1;
					}
					if (count > 0) counts.set(workspace.workspaceId, count);
				}
			} catch {
				void 0;
			}
			return counts;
		}

		function decorateBranchRows(list) {
			for (const row of list.querySelectorAll('[data-row-key^="session:"]')) {
				const key = row.getAttribute("data-row-key") ?? "";
				const id = key.slice("session:".length);
				const existing = row.querySelector(".dsh-branch-badge");
				if (!branchIds.has(id)) {
					if (existing) existing.remove();
					row.removeAttribute("data-dsh-branch");
					continue;
				}
				row.setAttribute("data-dsh-branch", "true");
				if (existing) continue;
				const badge = document.createElement("span");
				badge.className = "dsh-branch-badge";
				badge.innerHTML = FORK_ICON;
				badge.title = "Forked from another conversation";
				const title = row.querySelector('[class*="title"]');
				if (title?.parentElement === row) title.after(badge);
				else row.append(badge);
			}
		}

		/*
		 * Remove everything the fork layer added. Without this, disabling the
		 * plugin (or a hot reload) left rows indented, reordered and chipped with
		 * nothing maintaining them until the whole app was reloaded.
		 */
		function undecorateBranchRows(list) {
			const decorated = list.querySelectorAll(
				"[data-dsh-fork-item],[data-dsh-fork-parent],[data-dsh-fork-child],[data-dsh-fork-first],[data-dsh-fork-last],[data-dsh-fork-depth]"
			);
			for (const element of decorated) {
				element.removeAttribute("data-dsh-fork-item");
				element.removeAttribute("data-dsh-fork-parent");
				element.removeAttribute("data-dsh-fork-child");
				element.removeAttribute("data-dsh-fork-first");
				element.removeAttribute("data-dsh-fork-last");
				element.removeAttribute("data-dsh-fork-depth");
				element.style.removeProperty("order");
				element.style.removeProperty("--dsh-fork-depth");
				element.style.removeProperty("display");
				element.hidden = false;
			}
			for (const row of list.querySelectorAll('[data-row-key^="session:"]')) {
				row.removeAttribute("data-dsh-branch");
				row.removeAttribute("data-dsh-fork-parent");
				row.removeAttribute("data-dsh-fork-child");
			}
			for (const chip of list.querySelectorAll(".dsh-fork-chip")) chip.remove();
			for (const badge of list.querySelectorAll(".dsh-branch-badge")) badge.remove();
			list.removeAttribute("data-dsh-fork-design");
		}

		/*
		 * The host wraps a session row in a HoverCard anchor and appends transient
		 * children to that anchor while the card is open (a status line). Treating
		 * "the anchor is the parent with one child" as the item therefore changed
		 * identity mid-hover: the hovered row jumped into its own bucket, the fork
		 * order was recomputed without it, and the parent/child rows swapped places
		 * under the pointer. Identify the anchor by holding exactly one row instead.
		 */
		function forkItemOf(row) {
			const parent = row.parentElement;
			if (!parent) return row;
			return parent.querySelectorAll('[data-row-key^="session:"]').length === 1 ? parent : row;
		}

		function readForkCollapsed() {
			try {
				const parsed = JSON.parse(readStored(FORK_COLLAPSE_KEY) ?? "[]");
				return new Set(Array.isArray(parsed) ? parsed.filter((id) => typeof id === "string") : []);
			} catch {
				return new Set();
			}
		}

		function writeForkCollapsed() {
			try {
				window.localStorage.setItem(FORK_COLLAPSE_KEY, JSON.stringify([...collapsedForks]));
			} catch {
				void 0;
			}
		}

		function toggleForkCollapse(parentId) {
			if (collapsedForks.has(parentId)) collapsedForks.delete(parentId);
			else collapsedForks.add(parentId);
			writeForkCollapsed();
			schedule(0);
		}

		function ensureForkChip(row, parentId, count) {
			let chip = row.querySelector(".dsh-fork-chip");
			if (!chip) {
				chip = document.createElement("button");
				chip.type = "button";
				chip.className = "dsh-fork-chip";
				chip.addEventListener("click", (event) => {
					event.preventDefault();
					event.stopPropagation();
					toggleForkCollapse(parentId);
				});
				const title = row.querySelector('[class*="title"]');
				if (title?.parentElement === row) title.before(chip);
				else row.prepend(chip);
			}
			chip.dataset.forkParent = parentId;
			/*
			 * Rewriting the markup on every pass is a childList mutation, and the
			 * host observer treats any childList mutation as a reason to repaint
			 * the sidebar. Left unguarded that turns one fork into a permanent
			 * 150ms apply loop (and re-creates the caret under the pointer several
			 * times a second). Only touch the DOM when the rendered chip differs.
			 */
			const markup =
				'<span class="dsh-fork-caret">▾</span><span class="dsh-fork-glyph">' + FORK_ICON + '</span><span class="dsh-fork-count">' + count + "</span>";
			if (forkChipMarkup.get(chip) !== markup) {
				chip.innerHTML = markup;
				forkChipMarkup.set(chip, markup);
			}
			chip.title = count === 1 ? "1 fork in this conversation" : count + " forks in this conversation";
			chip.setAttribute("aria-expanded", collapsedForks.has(parentId) ? "false" : "true");
			return chip;
		}

		function nestBranchRows(list) {
			const rows = new Map();
			for (const row of list.querySelectorAll('[data-row-key^="session:"]')) {
				const key = row.getAttribute("data-row-key") ?? "";
				rows.set(key.slice("session:".length), row);
			}
			const info = new Map();
			const groups = new Map();
			for (const [id, row] of rows) {
				const item = forkItemOf(row);
				const group = item.parentElement;
				if (!group) continue;
				info.set(id, { row, item, group });
				const bucket = groups.get(group) ?? [];
				bucket.push(id);
				groups.set(group, bucket);
			}

			const children = new Map();
			for (const [childId, parentId] of Object.entries(branchParents)) {
				const child = info.get(childId);
				const parent = info.get(parentId);
				if (!child || !parent || child.group !== parent.group || childId === parentId) continue;
				const siblings = children.get(parentId) ?? [];
				siblings.push(childId);
				children.set(parentId, siblings);
			}
			const currentPosition = new Map();
			for (const bucket of groups.values()) {
				bucket.forEach((id, index) => currentPosition.set(id, index));
			}
			for (const siblings of children.values()) {
				siblings.sort((a, b) => (currentPosition.get(a) ?? 0) - (currentPosition.get(b) ?? 0));
			}

			// Drop links that would form a cycle so a bad stored parent cannot loop forever.
			const safeChildren = new Map();
			for (const [parentId, siblings] of children) {
				const kept = [];
				for (const childId of siblings) {
					let cursor = branchParents[childId];
					let guard = 0;
					let loops = false;
					while (cursor !== undefined && guard < 64) {
						if (cursor === childId) {
							loops = true;
							break;
						}
						cursor = branchParents[cursor];
						guard += 1;
					}
					if (!loops) kept.push(childId);
				}
				if (kept.length > 0) safeChildren.set(parentId, kept);
			}

			const childIds = new Set([...safeChildren.values()].flat());
			const depthOf = new Map();
			const order = [];
			const emitted = new Set();
			const emit = (id, depth) => {
				if (emitted.has(id)) return;
				const record = info.get(id);
				if (!record) return;
				emitted.add(id);
				order.push(id);
				depthOf.set(id, depth);
				for (const childId of safeChildren.get(id) ?? []) emit(childId, depth + 1);
			};
			for (const bucket of groups.values()) {
				for (const id of bucket) if (!childIds.has(id)) emit(id, 0);
				for (const id of bucket) if (!emitted.has(id)) emit(id, 0);
			}

			// Reset decorations from a previous pass.
			for (const { item, row } of info.values()) {
				item.removeAttribute("data-dsh-fork-parent");
				item.removeAttribute("data-dsh-fork-child");
				item.removeAttribute("data-dsh-fork-first");
				item.removeAttribute("data-dsh-fork-last");
				item.removeAttribute("data-dsh-fork-depth");
				item.style.removeProperty("--dsh-fork-depth");
				row.removeAttribute("data-dsh-fork-parent");
				row.removeAttribute("data-dsh-fork-child");
				item.hidden = false;
				item.style.removeProperty("display");
			}
			for (const row of rows.values()) {
				const chip = row.querySelector(".dsh-fork-chip");
				if (chip && !safeChildren.has((row.getAttribute("data-row-key") ?? "").slice("session:".length))) chip.remove();
			}

			for (const [parentId, siblings] of safeChildren) {
				const parent = info.get(parentId);
				if (!parent) continue;
				parent.item.setAttribute("data-dsh-fork-parent", "");
				parent.item.setAttribute("data-dsh-fork-item", "");
				parent.row.setAttribute("data-dsh-fork-parent", "");
				ensureForkChip(parent.row, parentId, siblings.length);
				siblings.forEach((childId, index) => {
					const child = info.get(childId);
					if (!child) return;
					child.item.setAttribute("data-dsh-fork-child", "");
					child.item.setAttribute("data-dsh-fork-depth", String(depthOf.get(childId) ?? 1));
					child.item.style.setProperty("--dsh-fork-depth", String(depthOf.get(childId) ?? 1));
					child.item.setAttribute("data-dsh-fork-item", "");
					child.row.setAttribute("data-dsh-fork-child", "");
					if (index === 0) child.item.setAttribute("data-dsh-fork-first", "");
					if (index === siblings.length - 1) child.item.setAttribute("data-dsh-fork-last", "");
				});
			}

			// Give every row in a group a flex order so forks sit directly under their
			// parent. The host already lays session rows out as a flex column, so this
			// survives its frequent re-renders without moving React-managed nodes.
			for (const bucket of groups.values()) {
				const first = info.get(bucket[0]);
				if (!first) continue;
				const group = first.group;
				const byId = new Map();
				for (const id of bucket) {
					const record = info.get(id);
					if (record && emitted.has(id)) byId.set(id, record);
				}
				const ordered = [];
				for (const id of order) if (byId.has(id)) ordered.push(byId.get(id));
				const itemSet = new Set(ordered.map((record) => record.item));
				const kids = [...group.children];
				const firstItem = kids.findIndex((child) => itemSet.has(child));
				let sequence = 0;
				if (firstItem > 0) {
					for (let index = 0; index < firstItem; index += 1) kids[index].style.order = String(sequence++);
				}
				for (const record of ordered) {
					record.item.style.order = String(sequence);
					sequence += 1;
				}
				for (let index = 0; index < kids.length; index += 1) {
					if (index <= firstItem || itemSet.has(kids[index])) continue;
					kids[index].style.order = String(sequence++);
				}
			}

			// Collapse everything below a closed fork.
			for (const [id, record] of info) {
				let cursor = branchParents[id];
				let guard = 0;
				let hidden = false;
				while (cursor !== undefined && guard < 64) {
					if (collapsedForks.has(cursor)) {
						hidden = true;
						break;
					}
					cursor = branchParents[cursor];
					guard += 1;
				}
				if (hidden) {
					record.item.hidden = true;
					record.item.style.display = "none";
				}
			}
		}

		/*
		 * Every `textContent` assignment replaces the element's text node, which the
		 * body observer sees as a childList mutation and answers with another apply
		 * pass. Writing only real changes keeps the header counts and badges from
		 * driving a repaint loop of their own.
		 */
		function setText(element, value) {
			if (element && element.textContent !== value) element.textContent = value;
		}

		function headerFor(list, section) {
			let header = headers.get(section.id);
			if (!header || !header.isConnected || header.parentElement !== list) {
				header = document.createElement("div");
				header.setAttribute(HEADER_ATTR, "");
				header.setAttribute("role", "button");
				header.setAttribute("tabindex", "0");
				header.dataset.section = section.id;
				header.innerHTML =
					'<span class="dsh-sections-caret" aria-hidden="true">▾</span>' +
					'<span class="dsh-sections-dot" aria-hidden="true"></span>' +
					'<span class="dsh-sections-icon" aria-hidden="true"></span>' +
					'<span class="dsh-sections-name"></span>' +
					'<span class="dsh-sections-count"></span>' +
					'<span class="dsh-sections-running"></span>' +
					'<span class="dsh-sections-branches"></span>' +
					'<button type="button" class="dsh-sections-menu" data-dsh-sections-menu aria-haspopup="menu" aria-expanded="false" aria-label="Section actions" title="Section actions">⋯</button>';
				header.querySelector("[data-dsh-sections-menu]")?.addEventListener("click", (event) => {
					event.preventDefault();
					event.stopPropagation();
					openSectionMenu(header, section.id, event.currentTarget);
				});
				header.addEventListener("click", (event) => {
					event.preventDefault();
					event.stopPropagation();
					toggle(section.id);
				});
				header.addEventListener("keydown", (event) => {
					if (event.target !== header) return;
					if (event.key !== "Enter" && event.key !== " ") return;
					event.preventDefault();
					event.stopPropagation();
					toggle(section.id);
				});
				headers.set(section.id, header);
			}
			const name = header.querySelector(".dsh-sections-name");
			if (name) setText(name, section.name);
			const count = header.querySelector(".dsh-sections-count");
			if (count) setText(count, String(section.groups.length));
			const icon = header.querySelector(".dsh-sections-icon");
			if (icon) {
				setText(icon, section.icon ?? "");
				icon.hidden = (section.icon ?? "") === "";
			}
			const dot = header.querySelector(".dsh-sections-dot");
			if (dot) dot.hidden = (section.color ?? "") === "";
			if (section.color) header.style.setProperty("--dsh-section-color", section.color);
			else header.style.removeProperty("--dsh-section-color");
			let running = 0;
			for (const group of section.groups) running += runningCounts.get(groupKey(group)) ?? 0;
			const activity = header.querySelector(".dsh-sections-running");
			if (activity) {
				activity.hidden = running === 0;
				setText(activity, running === 0 ? "" : `● ${running}`);
				activity.title = running === 0 ? "" : `${running} running session${running === 1 ? "" : "s"}`;
			}
			let branches = 0;
			for (const group of section.groups) branches += branchCounts.get(groupKey(group)) ?? 0;
			const branchBadge = header.querySelector(".dsh-sections-branches");
			if (branchBadge) {
				branchBadge.hidden = branches === 0;
				setText(branchBadge, branches === 0 ? "" : `⑂ ${branches}`);
				branchBadge.title = branches === 0 ? "" : `${branches} branch session${branches === 1 ? "" : "s"}`;
			}
			const open = collapsed[section.id] !== true;
			header.dataset.open = open ? "true" : "false";
			header.setAttribute("aria-expanded", open ? "true" : "false");
			header.setAttribute(
				"aria-label",
				`${section.name}, ${section.groups.length} workspaces${running > 0 ? `, ${running} running` : ""}${branches > 0 ? `, ${branches} branches` : ""}`
			);
			return header;
		}

		function setGroupVisible(group, visible) {
			if (visible) {
				if (group.dataset.dshSectionsHidden === "1") {
					group.style.display = "";
					delete group.dataset.dshSectionsHidden;
				}
				return;
			}
			if (group.style.display !== "none") {
				group.style.display = "none";
				group.dataset.dshSectionsHidden = "1";
			}
		}

		function refreshVisibility(plan) {
			for (const section of plan.sections) {
				const visible = collapsed[section.id] !== true;
				for (const group of section.groups) setGroupVisible(group, visible);
				const header = headers.get(section.id);
				if (header) {
					header.dataset.open = visible ? "true" : "false";
					header.setAttribute("aria-expanded", visible ? "true" : "false");
				}
			}
		}

		function toggle(id) {
			collapsed[id] = collapsed[id] !== true;
			/*
			 * Persist through the plan queue like every other header action.
			 * Writing only `localStorage` here looked fine until a reload: the
			 * cached plan and then the Host plan both carry a `collapsed` array and
			 * overwrote the toggle. persistCollapsed() updates the cache and the
			 * live plan, keeps the local view on a failed save, and reports it.
			 */
			persistCollapsed();
			const list = findList();
			if (!list) return;
			refreshVisibility(buildPlan(list));
		}

		function orderMatches(list, desired) {
			const children = Array.from(list.children);
			if (children.length !== desired.length) return false;
			for (let index = 0; index < desired.length; index += 1) {
				if (children[index] !== desired[index]) return false;
			}
			return true;
		}

		/*
		 * Put the planned order in place by moving only the nodes that are out of
		 * position. `replaceChildren` re-attached the whole list (every workspace
		 * and session row) whenever a single group moved, which dropped :hover,
		 * restarted the host's title marquee, and reset focus and scroll. With
		 * this pass a promotion moves one group instead of the entire list.
		 */
		function reorderChildren(list, desired) {
			let cursor = null;
			for (const node of desired) {
				const expected = cursor === null ? list.firstChild : cursor.nextSibling;
				if (expected !== node) list.insertBefore(node, expected);
				cursor = node;
			}
		}

		function applyListOrder(list, desired) {
			if (orderMatches(list, desired)) return;
			const scroller = list.closest('[class*="listArea"]') ?? list.parentElement;
			const scrollTop = scroller?.scrollTop ?? 0;
			const focused = document.activeElement;
			applying = true;
			try {
				reorderChildren(list, desired);
			} finally {
				applying = false;
			}
			if (scroller && scroller.scrollTop !== scrollTop) scroller.scrollTop = scrollTop;
			/* A move can blur a row the keyboard user was standing on. */
			if (focused instanceof HTMLElement && focused.isConnected && document.activeElement !== focused) {
				focused.focus({ preventScroll: true });
			}
		}

		function removeHeaders(list) {
			for (const header of Array.from(list.querySelectorAll(`[${HEADER_ATTR}]`))) header.remove();
			headers.clear();
		}

		function workspaceViewMode(list) {
			if (list?.querySelector('[role="group"] [data-row-key^="workspace:"]')) return "tree";
			return "workspace";
		}

		function updateEditVisibility(supported) {
			const button = editButton ?? document.querySelector("[data-dsh-sections-edit]");
			if (!button) return;
			button.hidden = !supported;
			button.title = supported
				? "Edit workspace sections"
				: "Switch Group by to WorkSpace to edit sections";
		}

		function ensureEditButton() {
			const list = findList();
			if (!list) return;
			const root = list.closest('[class*="root"]') ?? document;
			const actions = root.querySelector('[class*="headerActions"]');
			if (!actions) return;
			if (editButton && editButton.isConnected) return;
			const existing = actions.querySelector("[data-dsh-sections-edit]");
			if (existing) {
				editButton = existing;
				return;
			}
			const button = document.createElement("button");
			button.type = "button";
			button.setAttribute("data-dsh-sections-edit", "");
			button.className = "dsh-sec-edit";
			button.title = "Edit workspace sections";
			button.setAttribute("aria-label", "Edit workspace sections");
			button.innerHTML =
				'<svg viewBox="0 0 16 16" fill="none" aria-hidden="true">' +
				'<path d="M3 4.5h10M3 8h10M3 11.5h6" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"/>' +
				'<circle cx="12.6" cy="11.5" r="1.4" stroke="currentColor" stroke-width="1.1"/>' +
				"</svg>";
			button.addEventListener("click", (event) => {
				event.preventDefault();
				event.stopPropagation();
				openEditor(button);
			});
			actions.insertBefore(button, actions.firstChild);
			editButton = button;
		}

		function applyNow() {
			if (disposed) return;
			const list = findList();
			if (!list) {
				if (boundList) removeHeaders(boundList);
				updateEditVisibility(false);
				branchCounts = collectBranchCounts();
				const tree = document.querySelector('[role="tree"]');
				if (tree) {
					decorateBranchRows(tree);
					nestBranchRows(tree);
				}
				return;
			}
			boundList = list;
			if (!currentPlan) return;
			const mode = workspaceViewMode(list);
			if (mode === "tree") {
				removeHeaders(list);
				updateEditVisibility(false);
				branchCounts = collectBranchCounts();
				for (const group of collect(list)) setGroupVisible(group, true);
				list.setAttribute("data-dsh-fork-design", FORK_DESIGN);
				decorateBranchRows(list);
				nestBranchRows(list);
				return;
			}
			ensureEditButton();
			updateEditVisibility(true);
			repairUngroupedSessions();
			runningCounts = collectRunningCounts();
			branchCounts = collectBranchCounts();
			const plan = buildPlan(list);
			const activeKey = activeGroupKey(list);
			if (activeKey !== "") {
				for (const section of plan.sections) {
					const index = section.groups.findIndex((group) => groupKey(group) === activeKey);
					if (index > 0) {
						const [group] = section.groups.splice(index, 1);
						section.groups.unshift(group);
					}
				}
			}
			autoPlaceLeftovers(plan);
			if (plan.sections.length === 0) {
				removeHeaders(list);
				/* With no sections every row is Unsorted, and that order must
				   still come from the Host rather than the reconciled DOM. */
				applyListOrder(list, plan.leftovers);
				for (const group of collect(list)) setGroupVisible(group, true);
				/* The fork rail is independent of sections; keep it working when
				   the last section was deleted (otherwise it silently disappears
				   and old decorations go stale). */
				list.setAttribute("data-dsh-fork-design", FORK_DESIGN);
				decorateBranchRows(list);
				nestBranchRows(list);
				return;
			}
			const desired = [];
			for (const section of plan.sections) {
				desired.push(headerFor(list, section));
				desired.push(...section.groups);
			}
			desired.push(...plan.leftovers);
			applyListOrder(list, desired);
			refreshVisibility(plan);
			list.setAttribute("data-dsh-fork-design", FORK_DESIGN);
			decorateBranchRows(list);
			nestBranchRows(list);
		}

		function schedule(delay = APPLY_DELAY) {
			if (disposed) return;
			if (applyTimer !== 0) return;
			applyTimer = window.setTimeout(() => {
				applyTimer = 0;
				applyNow();
			}, delay);
		}

		async function fetchPlan() {
			const response = await fetch(ENDPOINT, { cache: "no-store", credentials: "same-origin" });
			if (!response.ok) throw new Error(`Sections request failed (${response.status}).`);
			const parsed = await response.json();
			/* The Host stamps every plan with the revision it was read at; keep it
			   so the next write can state which plan it is replacing. */
			if (typeof parsed?.revision === "string") serverRevision = parsed.revision;
			const plan = normalizePlan(parsed);
			if (!plan) throw new Error("Sections response was empty.");
			return plan;
		}

		async function savePlan(plan) {
			const query = serverRevision === null ? "" : `?revision=${encodeURIComponent(serverRevision)}`;
			const response = await fetch(`${ENDPOINT}${query}`, {
				method: "POST",
				credentials: "same-origin",
				headers: { "content-type": "application/json" },
				body: JSON.stringify(plan)
			});
			let body = null;
			try {
				body = await response.json();
			} catch {
				void 0;
			}
			if (!response.ok) {
				throw new Error(body && typeof body.error === "string" ? body.error : `Saving failed (${response.status}).`);
			}
			if (typeof body?.revision === "string") serverRevision = body.revision;
			return true;
		}

		async function fetchDefaults() {
			const response = await fetch(`${ENDPOINT}?defaults=1`, { cache: "no-store", credentials: "same-origin" });
			if (!response.ok) throw new Error(`Defaults request failed (${response.status}).`);
			const parsed = await response.json();
			const plan = normalizePlan(parsed, false);
			if (!plan) throw new Error("Defaults response was empty.");
			return plan;
		}

		function adoptPlan(plan) {
			currentPlan = plan;
			setCollapsedFromPlan(plan);
			writeCache(plan);
			schedule(0);
		}

		function scheduleRetry() {
			if (disposed || retryTimer !== 0) return;
			retryTimer = window.setTimeout(() => {
				retryTimer = 0;
				loadInitialPlan();
			}, RETRY_DELAY);
		}

		function loadInitialPlan() {
			fetchPlan()
				.then((plan) => {
					if (disposed) return;
					if (retryTimer !== 0) {
						window.clearTimeout(retryTimer);
						retryTimer = 0;
					}
					adoptPlan(plan);
				})
				.catch(() => {
					if (!disposed && currentPlan === null) scheduleRetry();
				});
		}

		function syncPlanFromServer() {
			if (disposed || planSyncBusy) return;
			planSyncBusy = true;
			let nextRevision = "";
			fetch(`${ENDPOINT}?meta=1`, { cache: "no-store", credentials: "same-origin" })
				.then((response) => {
					if (!response.ok) throw new Error("Plan synchronization is unavailable.");
					return response.json();
				})
				.then((body) => {
					const revision = typeof body?.revision === "string" ? body.revision : "";
					if (revision === "" || revision === serverRevision) return null;
					nextRevision = revision;
					return fetchPlan();
				})
				.then((plan) => {
					if (!plan || disposed) return;
					// Only remember the revision after the plan was fetched
					// successfully; a failed detail request must be retried on
					// the next poll instead of being skipped forever.
					serverRevision = nextRevision;
					if (currentPlan !== null) {
						const sectionsEqual = JSON.stringify(plan.sections) === JSON.stringify(currentPlan.sections);
						const rulesEqual = JSON.stringify(plan.rules ?? []) === JSON.stringify(currentPlan.rules ?? []);
						if (sectionsEqual && rulesEqual) return;
					}
					if (editor !== null) {
						pendingPlan = plan;
						setStatus("Sections were changed outside this dialog. Close it to load the new grouping.", false);
						return;
					}
					adoptPlan(plan);
					notifyMenu(pluginCtx, "Sidebar sections changed", true);
				})
				.catch(() => {
					void 0;
				})
				.finally(() => {
					planSyncBusy = false;
				});
		}

		function workspaceFacts() {
			try {
				const snapshot = pluginCtx?.get?.("workspaces")?.list?.getSnapshot?.();
				const items = Array.isArray(snapshot?.items) ? snapshot.items : [];
				return items
					.filter((item) => item && typeof item.workspaceId === "string" && item.workspaceId !== "")
					.map((item) => ({
						id: item.workspaceId,
						title: typeof item.title === "string" ? item.title : "",
						path: typeof item.path === "string" ? item.path : ""
					}));
			} catch {
				return [];
			}
		}

		function ruleText(value) {
			return String(value ?? "").trim().toLowerCase().replaceAll("\\", "/").replace(/\/+$/, "");
		}

		function ruleForWorkspace(rules, fact) {
			const path = ruleText(fact?.path);
			const title = ruleText(fact?.title);
			for (const rule of rules) {
				const pattern = ruleText(rule.pattern);
				if (pattern === "") continue;
				if (path !== "" && (path === pattern || path.startsWith(`${pattern}/`))) return rule;
				if (title !== "" && title.startsWith(pattern)) return rule;
			}
			return null;
		}

		function autoPlaceLeftovers(plan) {
			if (!currentPlan || editor || autoPlacing) return;
			const rules = currentPlan.rules ?? [];
			if (rules.length === 0) return;
			const leftovers = plan.leftovers.map(groupKey).filter((id) => id !== "");
			if (leftovers.length === 0) return;
			const meta = workspaceMeta();
			const additions = new Map();
			for (const id of leftovers) {
				const fact = meta.get(id) ?? { id, title: "", path: "" };
				const rule = ruleForWorkspace(rules, fact);
				if (!rule) continue;
				const list = additions.get(rule.sectionId) ?? [];
				list.push(id);
				additions.set(rule.sectionId, list);
			}
			if (additions.size === 0) return;
			const signature = JSON.stringify({
				rules: rules.map((rule) => [rule.pattern, rule.sectionId]),
				ids: [...leftovers].sort()
			});
			if (signature === autoPlaceSignature) return;
			/* A failed placement retries on a slow timer instead of every pass. */
			if (signature === autoPlaceFailedSignature && Date.now() < autoPlaceRetryAt) return;
			autoPlaceSignature = signature;
			const sections = currentPlan.sections.map((section) => ({
				id: section.id,
				name: section.name,
				icon: section.icon ?? "",
				color: section.color ?? "",
				ids: [...section.ids]
			}));
			let count = 0;
			for (const [sectionId, ids] of additions) {
				const target = sections.find((section) => section.id === sectionId);
				if (!target) continue;
				for (const id of ids) {
					if (target.ids.includes(id)) continue;
					target.ids.push(id);
					count += 1;
				}
			}
			if (count === 0) return;
			autoPlacing = true;
			commitSidebarSections(sections).then((ok) => {
				autoPlacing = false;
				if (ok) {
					autoPlaceFailedSignature = "";
					notifyMenu(pluginCtx, `Placed ${count} workspace${count === 1 ? "" : "s"} automatically`, true);
				} else {
					autoPlaceSignature = "";
					autoPlaceFailedSignature = signature;
					autoPlaceRetryAt = Date.now() + 60_000;
					notifyMenu(pluginCtx, "Could not auto-place new workspaces", false);
				}
			});
		}

		function workspaceMeta() {
			const map = new Map();
			for (const fact of workspaceFacts()) {
				map.set(fact.id, {
					id: fact.id,
					title: fact.title === "" ? "Untitled workspace" : fact.title,
					path: fact.path
				});
			}
			const rows = Array.from(document.querySelectorAll('[data-row-key^="workspace:"]'));
			for (const row of rows) {
				const key = row.getAttribute("data-row-key") ?? "";
				const id = key.slice("workspace:".length);
				if (id === "") continue;
				const title = (row.textContent ?? "").trim().replace(/\s+/g, " ");
				const existing = map.get(id);
				map.set(id, {
					id,
					title: title === "" ? existing?.title ?? "Untitled workspace" : title,
					path: existing?.path ?? ""
				});
			}
			return map;
		}

		function clonePlan(plan) {
			return {
				version: 1,
				sections: plan.sections.map((section) => ({
					id: section.id,
					name: section.name,
					icon: section.icon ?? "",
					color: section.color ?? "",
					ids: [...section.ids]
				})),
				collapsed: [...(plan.collapsed ?? [])],
				rules: (plan.rules ?? []).map((rule) => ({ ...rule }))
			};
		}

		function sectionOptionLabel(section) {
			return section.name.trim() === "" ? "Untitled section" : section.name.trim();
		}

		function openEditor(trigger, initialTab = "sections") {
			if (editor || !currentPlan) return;
			editor = {
				trigger,
				tab: initialTab === "ai" ? "ai" : "sections",
				draft: clonePlan(currentPlan),
				rules: clonePlan(currentPlan).rules,
				workspaces: workspaceMeta(),
				status: "",
				error: false,
				saving: false,
				overlay: null,
				body: null,
				statusNode: null,
				saveButton: null,
				resetButton: null,
				cancelButton: null,
				noteNode: null,
				tabs: null,
				organizer: organizerData,
				organizerLoading: false,
				organizerFailed: false,
				organizerRunning: false,
				organizerStatus: "",
				organizerError: false
			};
			const overlay = document.createElement("div");
			overlay.className = "dsh-sec-overlay";
			overlay.addEventListener("mousedown", (event) => {
				if (event.target === overlay) closeEditor();
			});
			const dialog = document.createElement("div");
			dialog.className = "dsh-sec-dialog";
			dialog.setAttribute("role", "dialog");
			dialog.setAttribute("aria-modal", "true");
			dialog.setAttribute("aria-label", "Workspace sections");
			const head = document.createElement("div");
			head.className = "dsh-sec-head";
			const heading = document.createElement("h2");
			heading.textContent = "Workspace sections";
			const note = document.createElement("p");
			note.textContent =
				"Group the Workspaces list. Workspaces left in Unsorted stay at the bottom of the sidebar.";
			const close = document.createElement("button");
			close.type = "button";
			close.className = "dsh-sec-close";
			close.setAttribute("aria-label", "Close");
			close.textContent = "×";
			close.addEventListener("click", closeEditor);
			head.append(heading, note, close);
			const body = document.createElement("div");
			body.className = "dsh-sec-body";
			const foot = document.createElement("div");
			foot.className = "dsh-sec-foot";
			const reset = document.createElement("button");
			reset.type = "button";
			reset.className = "dsh-sec-link";
			reset.textContent = "Reset to defaults";
			reset.addEventListener("click", () => resetEditor());
			const status = document.createElement("span");
			status.className = "dsh-sec-status";
			const cancel = document.createElement("button");
			cancel.type = "button";
			cancel.className = "dsh-sec-btn";
			cancel.textContent = "Cancel";
			cancel.addEventListener("click", closeEditor);
			const save = document.createElement("button");
			save.type = "button";
			save.className = "dsh-sec-btn";
			save.dataset.primary = "true";
			save.textContent = "Save";
			save.addEventListener("click", () => saveEditor());
			foot.append(reset, status, cancel, save);
			const tabs = document.createElement("div");
			tabs.className = "dsh-sec-tabs";
			tabs.setAttribute("role", "tablist");
			tabs.setAttribute("aria-label", "Workspace sections settings");
			const makeTab = (id, label) => {
				const button = document.createElement("button");
				button.type = "button";
				button.className = "dsh-sec-tab";
				button.setAttribute("role", "tab");
				button.id = `dsh-sec-tab-${id}`;
				button.textContent = label;
				button.addEventListener("click", () => setEditorTab(id));
				return button;
			};
			const sectionsTab = makeTab("sections", "Sections");
			const organizerTab = makeTab("ai", "AI organizer");
			tabs.append(sectionsTab, organizerTab);
			dialog.append(head, tabs, body, foot);
			overlay.append(dialog);

			editor.overlay = overlay;
			editor.body = body;
			editor.statusNode = status;
			editor.saveButton = save;
			editor.resetButton = reset;
			editor.cancelButton = cancel;
			editor.noteNode = note;
			editor.tabs = { sections: sectionsTab, ai: organizerTab };
			document.body.append(overlay);
			document.addEventListener("keydown", onEditorKey, true);
			renderEditor();
			if (editor.tab === "ai") {
				if (organizerData === null) ensureOrganizerData();
				else refreshOrganizerData();
			} else {
				const first = body.querySelector(".dsh-sec-name");
				if (first) first.focus();
			}
		}

		function setEditorTab(tab) {
			if (!editor || editor.tab === tab) return;
			editor.tab = tab;
			renderEditor();
			if (tab === "ai") {
				if (editor.organizer === null && !editor.organizerFailed) ensureOrganizerData();
				else if (editor.organizer !== null) refreshOrganizerData();
			}
		}

		function applyEditorChrome() {
			if (!editor) return;
			const onOrganizer = editor.tab === "ai";
			if (editor.tabs !== null) {
				editor.tabs.sections.setAttribute("aria-selected", onOrganizer ? "false" : "true");
				editor.tabs.ai.setAttribute("aria-selected", onOrganizer ? "true" : "false");
				editor.tabs.sections.tabIndex = onOrganizer ? -1 : 0;
				editor.tabs.ai.tabIndex = onOrganizer ? 0 : -1;
			}
			if (editor.noteNode !== null) {
				editor.noteNode.textContent = onOrganizer
					? "An AI pass keeps the sections tidy. It changes the grouping only when that helps, and every change can be undone below."
					: "Group the Workspaces list. Workspaces left in Unsorted stay at the bottom of the sidebar.";
			}
			editor.resetButton.hidden = onOrganizer;
			editor.saveButton.hidden = onOrganizer;
			editor.statusNode.hidden = onOrganizer;
			editor.cancelButton.textContent = onOrganizer ? "Close" : "Cancel";
			editor.cancelButton.style.marginLeft = onOrganizer ? "auto" : "";
		}

		function closeEditor() {
			if (!editor) return;
			const trigger = editor.trigger;
			document.removeEventListener("keydown", onEditorKey, true);
			editor.overlay.remove();
			editor = null;
			if (pendingPlan !== null) {
				const plan = pendingPlan;
				pendingPlan = null;
				adoptPlan(plan);
				notifyMenu(pluginCtx, "Sidebar sections changed", true);
			}
			if (trigger && trigger.isConnected) trigger.focus();
		}

		function onEditorKey(event) {
			if (event.key !== "Escape") return;
			event.preventDefault();
			event.stopPropagation();
			closeEditor();
		}

		function setStatus(message, error = false) {
			if (!editor) return;
			editor.status = message;
			editor.error = error;
			editor.statusNode.textContent = message;
			editor.statusNode.dataset.error = error ? "true" : "false";
		}

		function assignedWorkspaces(sections) {
			const set = new Set();
			for (const section of sections) for (const id of section.ids) set.add(id);
			return set;
		}

		function renderEditor() {
			if (!editor) return;
			applyEditorChrome();
			if (editor.tab === "ai") {
				renderOrganizerTab();
				return;
			}
			renderSectionsEditor();
		}

		function renderSectionsEditor() {
			if (!editor) return;
			const { draft, workspaces, body } = editor;
			body.replaceChildren();
			const createIcon = (label, text, action, options = {}) => {
				const button = document.createElement("button");
				button.type = "button";
				button.className = "dsh-sec-icon" + (options.danger ? " dsh-danger" : "");
				button.textContent = text;
				button.title = label;
				button.setAttribute("aria-label", label);
				button.disabled = options.disabled === true;
				button.addEventListener("click", action);
				return button;
			};
			const selectFor = (workspaceId, currentSectionId) => {
				const select = document.createElement("select");
				select.className = "dsh-sec-select";
				select.setAttribute("aria-label", "Move workspace to section");
				for (const section of draft.sections) {
					const option = document.createElement("option");
					option.value = section.id;
					option.textContent = sectionOptionLabel(section);
					if (section.id === currentSectionId) option.selected = true;
					select.append(option);
				}
				const unsorted = document.createElement("option");
				unsorted.value = "";
				unsorted.textContent = "Unsorted";
				if (currentSectionId === "") unsorted.selected = true;
				select.append(unsorted);
				select.addEventListener("change", () => {
					if (select.value === currentSectionId) return;
					moveWorkspace(workspaceId, select.value);
				});
				return select;
			};
			const rowFor = (workspaceId, section, index) => {
				const row = document.createElement("div");
				row.className = "dsh-sec-row";
				const known = workspaces.get(workspaceId);
				const grip = document.createElement("button");
				grip.type = "button";
				grip.className = "dsh-sec-row-grip";
				grip.draggable = true;
				grip.dataset.wsGrip = workspaceId;
				grip.innerHTML = gripIcon;
				grip.title = "Drag to move this workspace to another section or position.";
				grip.setAttribute("aria-label", `Drag ${known ? known.title : workspaceId} to another section`);
				grip.addEventListener("dragstart", (event) => {
					dragState.kind = "workspace";
					dragState.id = workspaceId;
					dragState.targetId = null;
					dragState.cardTargetId = null;
					row.classList.add("dsh-sec-row-dragging");
					if (event.dataTransfer) {
						event.dataTransfer.effectAllowed = "move";
						try {
							event.dataTransfer.setData("text/plain", workspaceId);
						} catch {
							void 0;
						}
						try {
							event.dataTransfer.setDragImage(row, 14, 10);
						} catch {
							void 0;
						}
					}
				});
				grip.addEventListener("dragend", endDrag);
				const title = document.createElement("span");
				title.className = "dsh-sec-title";
				title.textContent = known ? known.title : "Unknown workspace";
				row.append(grip, title);
				if (!known) {
					const meta = document.createElement("span");
					meta.className = "dsh-sec-meta";
					meta.textContent = workspaceId.slice(0, 8);
					row.append(meta);
				}
				row.append(selectFor(workspaceId, section.id));
				if (section) {
					row.append(
						createIcon("Move up", "↑", () => moveMember(section.id, index, -1), {
							disabled: index === 0
						}),
						createIcon("Move down", "↓", () => moveMember(section.id, index, 1), {
							disabled: index === section.ids.length - 1
						}),
						createIcon("Remove from section", "×", () => moveWorkspace(workspaceId, ""), {
							danger: true
						})
					);
				}
				row.addEventListener("dragover", (event) => {
					if (dragState.kind !== "workspace" || dragState.id === workspaceId) return;
					event.preventDefault();
					event.stopPropagation();
					if (event.dataTransfer) event.dataTransfer.dropEffect = "move";
					const rect = row.getBoundingClientRect();
					const before = event.clientY < rect.top + rect.height / 2;
					if (dragState.targetId !== workspaceId || dragState.before !== before) {
						clearRowMarkers();
						row.classList.add(before ? "dsh-sec-row-drop-before" : "dsh-sec-row-drop-after");
						dragState.targetId = workspaceId;
						dragState.before = before;
					}
					autoScroll(event);
				});
				row.addEventListener("dragleave", (event) => {
					if (row.contains(event.relatedTarget)) return;
					row.classList.remove("dsh-sec-row-drop-before", "dsh-sec-row-drop-after");
					if (dragState.targetId === workspaceId) dragState.targetId = null;
				});
				row.addEventListener("drop", (event) => {
					if (dragState.kind !== "workspace" || !dragState.id) return;
					event.preventDefault();
					event.stopPropagation();
					const rect = row.getBoundingClientRect();
					const before = event.clientY < rect.top + rect.height / 2;
					const movingId = dragState.id;
					const targetSectionId = section ? section.id : "";
					const targetIndex = section ? section.ids.indexOf(workspaceId) + (before ? 0 : 1) : -1;
					endDrag();
					moveWorkspaceTo(movingId, targetSectionId, targetIndex);
				});
				return row;
			};

			const attachWorkspaceDrop = (card, sectionId) => {
				card.addEventListener("dragover", (event) => {
					if (dragState.kind !== "workspace") return;
					event.preventDefault();
					if (event.dataTransfer) event.dataTransfer.dropEffect = "move";
					if (dragState.cardTargetId !== sectionId) {
						clearRowMarkers();
						clearCardHighlight();
						card.classList.add("dsh-sec-drop-into");
						dragState.cardTargetId = sectionId;
					}
					autoScroll(event);
				});
				card.addEventListener("dragleave", (event) => {
					if (card.contains(event.relatedTarget)) return;
					card.classList.remove("dsh-sec-drop-into");
					if (dragState.cardTargetId === sectionId) dragState.cardTargetId = null;
				});
				card.addEventListener("drop", (event) => {
					if (dragState.kind !== "workspace" || !dragState.id) return;
					event.preventDefault();
					const movingId = dragState.id;
					endDrag();
					moveWorkspaceTo(movingId, sectionId, -1);
				});
			};

			const dragState = { kind: null, id: null, targetId: null, before: false, cardTargetId: null };
			const clearRowMarkers = () => {
				for (const element of Array.from(body.querySelectorAll(".dsh-sec-row-drop-before, .dsh-sec-row-drop-after"))) {
					element.classList.remove("dsh-sec-row-drop-before", "dsh-sec-row-drop-after");
				}
			};
			const clearCardHighlight = () => {
				for (const element of Array.from(body.querySelectorAll(".dsh-sec-drop-into"))) {
					element.classList.remove("dsh-sec-drop-into");
				}
			};
			const clearDropMarkers = () => {
				for (const element of Array.from(body.querySelectorAll(".dsh-sec-drop-before, .dsh-sec-drop-after"))) {
					element.classList.remove("dsh-sec-drop-before", "dsh-sec-drop-after");
				}
				clearRowMarkers();
				clearCardHighlight();
			};
			const autoScroll = (event) => {
				const box = body.getBoundingClientRect();
				if (event.clientY < box.top + 48) body.scrollTop -= 14;
				else if (event.clientY > box.bottom - 48) body.scrollTop += 14;
			};
			const endDrag = () => {
				dragState.kind = null;
				dragState.id = null;
				dragState.targetId = null;
				dragState.before = false;
				dragState.cardTargetId = null;
				clearDropMarkers();
				for (const element of Array.from(body.querySelectorAll(".dsh-sec-dragging, .dsh-sec-row-dragging"))) {
					element.classList.remove("dsh-sec-dragging", "dsh-sec-row-dragging");
				}
			};

			const gripIcon =
				'<svg viewBox="0 0 10 16" fill="currentColor" aria-hidden="true">' +
				'<circle cx="3" cy="4" r="1.15"/><circle cx="7" cy="4" r="1.15"/>' +
				'<circle cx="3" cy="8" r="1.15"/><circle cx="7" cy="8" r="1.15"/>' +
				'<circle cx="3" cy="12" r="1.15"/><circle cx="7" cy="12" r="1.15"/>' +
				"</svg>";

			for (let index = 0; index < draft.sections.length; index += 1) {
				const section = draft.sections[index];
				const card = document.createElement("div");
				card.className = "dsh-sec-card";
				const head = document.createElement("div");
				head.className = "dsh-sec-card-head";
				const grip = document.createElement("button");
				grip.type = "button";
				grip.className = "dsh-sec-grip";
				grip.draggable = true;
				grip.dataset.gripSection = section.id;
				grip.innerHTML = gripIcon;
				grip.title = "Drag to reorder. Arrow keys also move this section.";
				grip.setAttribute("aria-label", `Reorder ${sectionOptionLabel(section)}`);
				grip.setAttribute("aria-keyshortcuts", "ArrowUp ArrowDown");
				grip.addEventListener("dragstart", (event) => {
					dragState.kind = "section";
					dragState.id = section.id;
					dragState.targetId = null;
					dragState.cardTargetId = null;
					card.classList.add("dsh-sec-dragging");
					if (event.dataTransfer) {
						event.dataTransfer.effectAllowed = "move";
						try {
							event.dataTransfer.setData("text/plain", section.id);
						} catch {
							void 0;
						}
						try {
							event.dataTransfer.setDragImage(card, 24, 18);
						} catch {
							void 0;
						}
					}
				});
				grip.addEventListener("dragend", endDrag);
				grip.addEventListener("keydown", (event) => {
					if (event.key !== "ArrowUp" && event.key !== "ArrowDown") return;
					event.preventDefault();
					moveSection(index, event.key === "ArrowUp" ? -1 : 1, section.id);
				});
				const name = document.createElement("input");
				name.className = "dsh-sec-name";
				name.value = section.name;
				name.placeholder = "Section name";
				name.setAttribute("aria-label", "Section name");
				name.addEventListener("input", () => {
					section.name = name.value;
					const label = sectionOptionLabel(section);
					for (const select of editor.body.querySelectorAll(".dsh-sec-select")) {
						const option = Array.from(select.options).find((item) => item.value === section.id);
						if (option) option.textContent = label;
					}
				});
				const tools = document.createElement("div");
				tools.className = "dsh-sec-tools";
				tools.append(createIcon("Delete section", "Delete", () => deleteSection(index), { danger: true }));
				const appearance = document.createElement("div");
				appearance.className = "dsh-sec-appearance";
				const iconInput = document.createElement("input");
				iconInput.className = "dsh-sec-icon-input";
				iconInput.value = section.icon ?? "";
				iconInput.maxLength = 8;
				iconInput.placeholder = "Icon";
				iconInput.title = "Section icon (emoji or short text)";
				iconInput.setAttribute("aria-label", "Section icon");
				iconInput.addEventListener("input", () => {
					section.icon = truncateIcon(iconInput.value);
				});
				const colorInput = document.createElement("input");
				colorInput.className = "dsh-sec-color-input";
				colorInput.value = section.color ?? "";
				colorInput.maxLength = 7;
				colorInput.placeholder = "#4d6bfe";
				colorInput.title = "Section accent colour as #rrggbb";
				colorInput.setAttribute("aria-label", "Section colour");
				const swatch = document.createElement("span");
				swatch.className = "dsh-sec-swatch";
				swatch.setAttribute("aria-hidden", "true");
				const updateSwatch = () => {
					const value = colorInput.value.trim();
					swatch.style.background = /^#[0-9a-f]{6}$/i.test(value) ? value : "transparent";
				};
				colorInput.addEventListener("input", () => {
					section.color = colorInput.value.trim();
					updateSwatch();
				});
				updateSwatch();
				appearance.append(iconInput, colorInput, swatch);
				head.append(grip, name, appearance, tools);
				card.append(head);

				card.addEventListener("dragover", (event) => {
					if (dragState.kind !== "section") return;
					if (!dragState.id || dragState.id === section.id) return;
					event.preventDefault();
					if (event.dataTransfer) event.dataTransfer.dropEffect = "move";
					const rect = card.getBoundingClientRect();
					const before = event.clientY < rect.top + rect.height / 2;
					if (dragState.targetId !== section.id || dragState.before !== before) {
						clearDropMarkers();
						card.classList.add(before ? "dsh-sec-drop-before" : "dsh-sec-drop-after");
						dragState.targetId = section.id;
						dragState.before = before;
					}
					autoScroll(event);
				});
				card.addEventListener("dragleave", (event) => {
					if (card.contains(event.relatedTarget)) return;
					card.classList.remove("dsh-sec-drop-before", "dsh-sec-drop-after");
					if (dragState.targetId === section.id) dragState.targetId = null;
				});
				card.addEventListener("drop", (event) => {
					if (dragState.kind !== "section" || !dragState.id) return;
					event.preventDefault();
					const rect = card.getBoundingClientRect();
					const before = event.clientY < rect.top + rect.height / 2;
					const fromId = dragState.id;
					endDrag();
					reorderSections(fromId, section.id, before);
				});
				attachWorkspaceDrop(card, section.id);
				const members = document.createElement("div");
				members.className = "dsh-sec-members";
				if (section.ids.length === 0) {
					const empty = document.createElement("div");
					empty.className = "dsh-sec-empty";
					empty.textContent = "Empty section — it is hidden in the sidebar until it has a workspace.";
					members.append(empty);
				} else {
					section.ids.forEach((workspaceId, memberIndex) => {
						members.append(rowFor(workspaceId, section, memberIndex));
					});
				}
				card.append(members);
				body.append(card);
			}

			const add = document.createElement("button");
			add.type = "button";
			add.className = "dsh-sec-add";
			add.textContent = "+ Add section";
			add.addEventListener("click", addSection);
			body.append(add);

			const assigned = assignedWorkspaces(draft.sections);
			const unsorted = [...workspaces.keys()].filter((id) => !assigned.has(id));
			const card = document.createElement("div");
			card.className = "dsh-sec-card";
			const head = document.createElement("div");
			head.className = "dsh-sec-card-head";
			const label = document.createElement("div");
			label.className = "dsh-sec-name dsh-sec-static";
			label.textContent = `Unsorted (${unsorted.length})`;
			head.append(label);
			card.append(head);
			const members = document.createElement("div");
			members.className = "dsh-sec-members";
			if (unsorted.length === 0) {
				const empty = document.createElement("div");
				empty.className = "dsh-sec-empty";
				empty.textContent = "Every workspace is in a section.";
				members.append(empty);
			} else {
				for (const workspaceId of unsorted) members.append(rowFor(workspaceId, null, 0));
			}
			attachWorkspaceDrop(card, "");
			card.append(members);
			body.append(card);

			const rules = draft.rules ?? (draft.rules = []);
			const rulesCard = document.createElement("div");
			rulesCard.className = "dsh-sec-card";
			const rulesHead = document.createElement("div");
			rulesHead.className = "dsh-sec-card-head";
			const rulesLabel = document.createElement("div");
			rulesLabel.className = "dsh-sec-name dsh-sec-static";
			rulesLabel.textContent = "Auto-placement rules";
			rulesHead.append(rulesLabel);
			rulesCard.append(rulesHead);
			const rulesBody = document.createElement("div");
			rulesBody.className = "dsh-sec-rules";
			if (rules.length === 0) {
				const empty = document.createElement("div");
				empty.className = "dsh-sec-empty";
				empty.textContent = "No rules yet. Add a path or title prefix and a target section.";
				rulesBody.append(empty);
			}
			const rerenderEditor = () => {
				const scrollTop = editor.body.scrollTop;
				renderEditor();
				editor.body.scrollTop = scrollTop;
			};
			for (const rule of rules) {
				const row = document.createElement("div");
				row.className = "dsh-sec-rule";
				const pattern = document.createElement("input");
				pattern.className = "dsh-sec-pattern";
				pattern.value = rule.pattern;
				pattern.placeholder = "/path/prefix or title prefix";
				pattern.setAttribute("aria-label", "Workspace path or title prefix");
				pattern.addEventListener("input", () => {
					rule.pattern = pattern.value;
				});
				pattern.addEventListener("change", rerenderEditor);
				const arrow = document.createElement("span");
				arrow.className = "dsh-sec-arrow";
				arrow.textContent = "→";
				arrow.setAttribute("aria-hidden", "true");
				const target = document.createElement("select");
				target.className = "dsh-sec-select";
				target.setAttribute("aria-label", "Auto-placement target section");
				for (const section of draft.sections) {
					const option = document.createElement("option");
					option.value = section.id;
					option.textContent = sectionOptionLabel(section);
					if (section.id === rule.sectionId) option.selected = true;
					target.append(option);
				}
				target.addEventListener("change", () => {
					rule.sectionId = target.value;
					rerenderEditor();
				});
				row.append(
					pattern,
					arrow,
					target,
					createIcon("Delete rule", "×", () => {
						rules.splice(rules.indexOf(rule), 1);
						rerenderEditor();
					}, { danger: true })
				);
				rulesBody.append(row);
			}
			const addRule = document.createElement("button");
			addRule.type = "button";
			addRule.className = "dsh-sec-add";
			addRule.textContent = "+ Add rule";
			addRule.disabled = draft.sections.length === 0;
			addRule.addEventListener("click", () => {
				let id = `rule-${Date.now().toString(36)}`;
				while (rules.some((rule) => rule.id === id)) id = `${id}x`;
				rules.push({ id, pattern: "", sectionId: draft.sections[0].id });
				rerenderEditor();
				const inputs = editor.body.querySelectorAll("input.dsh-sec-pattern");
				inputs[inputs.length - 1]?.focus();
			});
			rulesBody.append(addRule);
			rulesCard.append(rulesBody);

			const preview = document.createElement("div");
			preview.className = "dsh-sec-preview";
			const previewLabel = document.createElement("div");
			previewLabel.className = "dsh-sec-empty";
			previewLabel.textContent = "Preview — unassigned workspaces";
			preview.append(previewLabel);
			const unassigned = unsorted.map((id) => workspaces.get(id)).filter(Boolean);
			if (unassigned.length === 0) {
				const empty = document.createElement("div");
				empty.className = "dsh-sec-empty";
				empty.textContent = "Every workspace is in a section.";
				preview.append(empty);
			} else {
				for (const fact of unassigned) {
					const row = document.createElement("div");
					row.className = "dsh-sec-preview-row";
					const title = document.createElement("span");
					title.className = "dsh-sec-title";
					title.textContent = fact.title;
					title.title = fact.path || fact.title;
					const arrow = document.createElement("span");
					arrow.className = "dsh-sec-arrow";
					arrow.textContent = "→";
					arrow.setAttribute("aria-hidden", "true");
					const targetLabel = document.createElement("span");
					targetLabel.className = "dsh-sec-preview-target";
					const rule = ruleForWorkspace(rules, fact);
					const targetSection = rule ? draft.sections.find((section) => section.id === rule.sectionId) : null;
					targetLabel.textContent = targetSection ? sectionOptionLabel(targetSection) : "No match";
					targetLabel.dataset.match = targetSection ? "true" : "false";
					row.append(title, arrow, targetLabel);
					preview.append(row);
				}
			}
			rulesCard.append(preview);
			body.append(rulesCard);
		}

		/* ------------------------------------------------------------------ */
		/* AI organizer                                                       */
		/* ------------------------------------------------------------------ */

		function organizerErrorText(error) {
			const message = error instanceof Error ? error.message : String(error);
			return message;
		}

		function setOrganizerStatus(message, error = false) {
			if (!editor) return;
			editor.organizerStatus = message;
			editor.organizerError = error;
			if (editor.tab === "ai") renderOrganizerTab();
		}

		function loadOrganizerData({ force = false, silent = false } = {}) {
			if (!editor || editor.organizerLoading) return;
			if (!force && !silent && (editor.organizer !== null || editor.organizerFailed)) return;
			editor.organizerLoading = true;
			if (!silent) editor.organizerFailed = false;
			fetch(ORGANIZER_ENDPOINT, { cache: "no-store", credentials: "same-origin" })
				.then((response) => {
					if (!response.ok) throw new Error(`The AI organizer is unavailable (${response.status}).`);
					return response.json();
				})
				.then((data) => {
					if (!editor) return;
					editor.organizerLoading = false;
					const unchanged = editor.organizer !== null && JSON.stringify(editor.organizer) === JSON.stringify(data);
					editor.organizer = data;
					organizerData = data;
					// A silent refresh is a poll: leave the DOM alone unless the
					// payload actually changed, or it would rebuild the panel every
					// few seconds and steal focus from the controls.
					if (!silent || !unchanged) {
						if (editor.tab === "ai") renderOrganizerTab();
					}
				})
				.catch((error) => {
					if (!editor) return;
					editor.organizerLoading = false;
					if (silent) return;
					editor.organizerFailed = true;
					editor.organizer = null;
					setOrganizerStatus(organizerErrorText(error), true);
				});
		}

		function ensureOrganizerData(force = false) {
			loadOrganizerData({ force });
		}

		function refreshOrganizerData() {
			loadOrganizerData({ silent: true });
		}

		/** Adopt the refreshed organizer payload. */
		function adoptOrganizerPayload(body) {
			if (!editor || body === null || typeof body !== "object") return;
			editor.organizer = { config: body.config, state: body.state, entries: body.entries };
			organizerData = editor.organizer;
		}

		/**
		 * Record the plan revision only when the matching plan was adopted.
		 * On an error or no-op pass the client still holds the old plan, so
		 * trusting the newer revision would let its next save overwrite the
		 * change that made the pass fail.
		 */
		function rememberOrganizerRevision(body) {
			if (typeof body?.revision === "string") serverRevision = body.revision;
		}

		function saveOrganizerSettings(patch) {
			if (!editor || editor.organizer === null) return;
			const previous = editor.organizer;
			editor.organizer = { ...previous, config: { ...previous.config, ...patch } };
			renderOrganizerTab();
			fetch(ORGANIZER_ENDPOINT, {
				method: "PUT",
				credentials: "same-origin",
				headers: { "content-type": "application/json" },
				body: JSON.stringify(patch)
			})
				.then(async (response) => {
					const body = await response.json().catch(() => null);
					if (!response.ok || body === null) {
						throw new Error(body?.error ?? `The setting could not be saved (${response.status}).`);
					}
					if (!editor) return;
					editor.organizer = body;
					organizerData = body;
					editor.organizerStatus = "";
					editor.organizerError = false;
					renderOrganizerTab();
				})
				.catch((error) => {
					if (!editor) return;
					editor.organizer = previous;
					organizerData = previous;
					setOrganizerStatus(organizerErrorText(error), true);
				});
		}

		function draftSectionsSignature(sections, rules) {
			return JSON.stringify({
				sections: (sections ?? []).map((section) => ({
					id: section.id,
					name: (section.name ?? "").trim(),
					icon: (section.icon ?? "").trim(),
					color: (section.color ?? "").trim().toLowerCase(),
					ids: [...section.ids]
				})),
				rules: (rules ?? [])
					.map((rule) => ({ pattern: (rule.pattern ?? "").trim(), sectionId: rule.sectionId }))
					.filter((rule) => rule.pattern !== "")
			});
		}

		function editorSectionsDirty() {
			if (!editor || !currentPlan) return false;
			return (
				draftSectionsSignature(editor.draft.sections, editor.draft.rules) !==
				draftSectionsSignature(currentPlan.sections, currentPlan.rules)
			);
		}

		function adoptOrganizerPlan(plan) {
			const normalized = normalizePlan(plan);
			if (normalized === null) return false;
			pendingPlan = null;
			adoptPlan(normalized);
			if (editor) {
				editor.draft = clonePlan(normalized);
				editor.workspaces = workspaceMeta();
			}
			return true;
		}

		function runOrganizerNow() {
			if (!editor || editor.organizerRunning) return;
			if (editorSectionsDirty()) {
				setOrganizerStatus("Save or discard your unsaved section edits first.", true);
				return;
			}
			editor.organizerRunning = true;
			editor.organizerStatus = "Organizing…";
			editor.organizerError = false;
			renderOrganizerTab();
			fetch(ORGANIZER_RUN_ENDPOINT, {
				method: "POST",
				credentials: "same-origin",
				headers: { "content-type": "application/json" },
				body: "{}"
			})
				.then(async (response) => {
					const body = await response.json().catch(() => null);
					if (body === null) throw new Error(`The organizer request failed (${response.status}).`);
					if (!response.ok) throw new Error(body.error ?? `The organizer request failed (${response.status}).`);
					if (!editor) return;
					adoptOrganizerPayload(body);
					const result = body.result ?? { status: "error", error: "The organizer returned no result." };
					if (result.status === "applied") {
						if (adoptOrganizerPlan(result.plan)) rememberOrganizerRevision(body);
						setOrganizerStatus(result.summary === "" ? "Sections updated." : result.summary, false);
						notifyMenu(pluginCtx, "Sidebar sections organized", true);
					} else if (result.status === "noop") {
						setOrganizerStatus(result.summary === "" ? "No changes needed." : result.summary, false);
					} else {
						// The refreshed payload carries the same reason in "Last pass".
						setOrganizerStatus("", false);
					}
				})
				.catch((error) => {
					if (editor) setOrganizerStatus(organizerErrorText(error), true);
				})
				.finally(() => {
					if (!editor) return;
					editor.organizerRunning = false;
					if (editor.tab === "ai") renderOrganizerTab();
				});
		}

		function undoOrganizerChange(entry) {
			if (!editor || editor.organizerRunning) return;
			if (editorSectionsDirty()) {
				setOrganizerStatus("Save or discard your unsaved section edits first.", true);
				return;
			}
			editor.organizerRunning = true;
			editor.organizerStatus = "Undoing…";
			editor.organizerError = false;
			renderOrganizerTab();
			fetch(ORGANIZER_UNDO_ENDPOINT, {
				method: "POST",
				credentials: "same-origin",
				headers: { "content-type": "application/json" },
				body: JSON.stringify({ id: entry.id })
			})
				.then(async (response) => {
					const body = await response.json().catch(() => null);
					if (body === null) throw new Error(`The undo request failed (${response.status}).`);
					if (!response.ok) throw new Error(body.error ?? `The undo request failed (${response.status}).`);
					if (!editor) return;
					adoptOrganizerPayload(body);
					if (body.plan && adoptOrganizerPlan(body.plan)) rememberOrganizerRevision(body);
					setOrganizerStatus("Change undone.", false);
					notifyMenu(pluginCtx, "Organizer change undone", true);
				})
				.catch((error) => {
					if (editor) setOrganizerStatus(organizerErrorText(error), true);
				})
				.finally(() => {
					if (!editor) return;
					editor.organizerRunning = false;
					if (editor.tab === "ai") renderOrganizerTab();
				});
		}

		function organizerSwitch(checked, label, onChange) {
			const button = document.createElement("button");
			button.type = "button";
			button.className = "dsh-sec-switch";
			button.setAttribute("role", "switch");
			button.setAttribute("aria-checked", checked ? "true" : "false");
			button.setAttribute("aria-label", label);
			button.title = label;
			button.addEventListener("click", () => {
				onChange(button.getAttribute("aria-checked") !== "true");
			});
			return button;
		}

		function organizerIntervalLabel(minutes) {
			if (minutes <= 60) return "Every hour";
			if (minutes <= 180) return "Every 3 hours";
			if (minutes <= 360) return "Every 6 hours";
			if (minutes <= 720) return "Every 12 hours";
			return "Every day";
		}

		function relativeTime(value) {
			const time = Date.parse(typeof value === "string" ? value : "");
			if (!Number.isFinite(time)) return "";
			const delta = time - Date.now();
			const absolute = Math.abs(delta);
			if (absolute < 45_000) return delta < 0 ? "just now" : "in a moment";
			const minutes = Math.round(absolute / 60_000);
			if (minutes < 60) return delta < 0 ? `${minutes} min ago` : `in ${minutes} min`;
			const hours = Math.round(minutes / 60);
			if (hours < 36) return delta < 0 ? `${hours} h ago` : `in ${hours} h`;
			const days = Math.round(hours / 24);
			return delta < 0 ? `${days} d ago` : `in ${days} d`;
		}

		function nextAutomaticPassText(state, config) {
			if (!config.enabled) return "Automatic passes are off.";
			if (state.waitingForChanges === true) {
				return "Automatic passes are waiting for the sidebar to change.";
			}
			if (typeof state.nextRunAt === "string" && state.nextRunAt !== "") {
				const due = Date.parse(state.nextRunAt);
				if (!Number.isFinite(due)) return "The next pass is scheduled after the organizer runs once.";
				if (due <= Date.now()) return "Next automatic pass is due now.";
				return `Next automatic pass ${relativeTime(state.nextRunAt)}.`;
			}
			return "The next pass is scheduled after the organizer runs once.";
		}

		function formatDuration(milliseconds) {
			const value = Number(milliseconds);
			if (!Number.isFinite(value) || value <= 0) return "";
			if (value < 1000) return `${Math.round(value)} ms`;
			return `${(value / 1000).toFixed(value < 10_000 ? 1 : 0)} s`;
		}

		function changeLabel(change) {
			if (change === null || typeof change !== "object") return "";
			switch (change.kind) {
				case "workspace-moved":
					return `Moved “${change.title}” from ${change.fromName} to ${change.toName}`;
				case "section-added":
					return `Added section “${change.name}”`;
				case "section-removed":
					return `Removed section “${change.name}”`;
				case "section-renamed":
					return `Renamed “${change.from}” to “${change.to}”`;
				case "section-restyled":
					return `Updated the look of “${change.name}”`;
				case "sections-reordered":
					return "Reordered the sections";
				case "workspaces-reordered":
					return `Reordered the workspaces in “${change.name}”`;
				default:
					return "";
			}
		}

		function organizerCard(title) {
			const card = document.createElement("div");
			card.className = "dsh-sec-card";
			const head = document.createElement("div");
			head.className = "dsh-sec-card-head";
			const label = document.createElement("div");
			label.className = "dsh-sec-name dsh-sec-static";
			label.textContent = title;
			head.append(label);
			card.append(head);
			return card;
		}

		function organizerRow(text, control) {
			const row = document.createElement("div");
			row.className = "dsh-sec-ai-row";
			row.append(text, control);
			return row;
		}

		function organizerText(title, description) {
			const box = document.createElement("div");
			box.className = "dsh-sec-ai-text";
			const strong = document.createElement("strong");
			strong.textContent = title;
			box.append(strong);
			if (description !== "") {
				const detail = document.createElement("span");
				detail.textContent = description;
				box.append(detail);
			}
			return box;
		}

		function renderOrganizerTab() {
			if (!editor) return;
			const body = editor.body;
			body.replaceChildren();
			const data = editor.organizer;
			if (data === null) {
				const empty = document.createElement("div");
				empty.className = "dsh-sec-empty";
				empty.textContent = editor.organizerFailed
					? "The AI organizer is not available in this window. Restart DeepSeek Harness after installing this version, then reopen this dialog."
					: "Loading the AI organizer…";
				body.append(empty);
				if (editor.organizerFailed) {
					const retry = document.createElement("button");
					retry.type = "button";
					retry.className = "dsh-sec-btn";
					retry.textContent = "Retry";
					retry.addEventListener("click", () => {
						editor.organizerFailed = false;
						ensureOrganizerData(true);
					});
					body.append(retry);
				}
				return;
			}

			const config = data.config ?? { enabled: true, intervalMinutes: 360, protectPinned: true };
			const state = data.state ?? {};

			const settingsCard = organizerCard("Automatic organizing");
			const enabledRow = organizerRow(
				organizerText(
					"Keep the sidebar tidy",
					"An AI pass reviews your workspaces and files them into sections in the background."
				),
				organizerSwitch(config.enabled, "Enable automatic organizing", (next) => {
					saveOrganizerSettings({ enabled: next });
				})
			);
			settingsCard.append(enabledRow);

			const intervalText = organizerText("Check every", "Automatic passes only run when the sidebar changed.");
			const intervalSelect = document.createElement("select");
			intervalSelect.className = "dsh-sec-ai-select";
			intervalSelect.setAttribute("aria-label", "Automatic organizer interval");
			// The cadence can be chosen while automatic passes are off, so the
			// setting is ready when they are switched back on.
			for (const minutes of ORGANIZER_INTERVALS) {
				const option = document.createElement("option");
				option.value = String(minutes);
				option.textContent = organizerIntervalLabel(minutes);
				if (minutes === config.intervalMinutes) option.selected = true;
				intervalSelect.append(option);
			}
			if (!ORGANIZER_INTERVALS.includes(config.intervalMinutes)) {
				const option = document.createElement("option");
				option.value = String(config.intervalMinutes);
				option.textContent = organizerIntervalLabel(config.intervalMinutes);
				option.selected = true;
				intervalSelect.prepend(option);
			}
			intervalSelect.addEventListener("change", () => {
				saveOrganizerSettings({ intervalMinutes: Number(intervalSelect.value) });
			});
			settingsCard.append(organizerRow(intervalText, intervalSelect));

			const pinnedRow = organizerRow(
				organizerText(
					"Keep Pinned untouched",
					"Workspaces you filed under Pinned stay there and are never reassigned."
				),
				organizerSwitch(config.protectPinned, "Keep the Pinned section untouched", (next) => {
					saveOrganizerSettings({ protectPinned: next });
				})
			);
			settingsCard.append(pinnedRow);
			body.append(settingsCard);

			const runCard = organizerCard("Last pass");
			const runRow = organizerRow(
				organizerText("Run now", "Ask the organizer to tidy the sections immediately."),
				(() => {
					const button = document.createElement("button");
					button.type = "button";
					button.className = "dsh-sec-btn";
					button.dataset.primary = "true";
					button.textContent = editor.organizerRunning ? "Organizing…" : "Run now";
					button.disabled = editor.organizerRunning;
					button.addEventListener("click", runOrganizerNow);
					return button;
				})()
			);
			runCard.append(runRow);

			const lastLine = document.createElement("div");
			lastLine.className = "dsh-sec-log-meta";
			if (typeof state.lastRunAt === "string" && state.lastRunAt !== "") {
				const outcome =
					state.lastStatus === "error"
						? "failed"
						: state.lastStatus === "noop"
							? "found nothing to change"
							: "applied changes";
				lastLine.textContent = `Last run ${relativeTime(state.lastRunAt)} — ${outcome}${
					typeof state.lastModel === "string" && state.lastModel !== "" ? ` · ${state.lastModel}` : ""
				}.`;
			} else {
				lastLine.textContent = "Not run yet.";
			}
			runCard.append(lastLine);

			if (state.lastStatus === "error" && typeof state.lastError === "string" && state.lastError !== "") {
				const failure = document.createElement("div");
				failure.className = "dsh-sec-ai-status";
				failure.dataset.error = "true";
				failure.textContent = `Last error: ${state.lastError}`;
				runCard.append(failure);
			}

			const nextLine = document.createElement("div");
			nextLine.className = "dsh-sec-log-meta";
			nextLine.textContent = nextAutomaticPassText(state, config);
			runCard.append(nextLine);

			if (editor.organizerStatus !== "") {
				const status = document.createElement("div");
				status.className = "dsh-sec-ai-status";
				status.dataset.error = editor.organizerError ? "true" : "false";
				status.textContent = editor.organizerStatus;
				runCard.append(status);
			}
			body.append(runCard);

			const logCard = organizerCard("Recent changes");
			const entries = Array.isArray(data.entries) ? data.entries : [];
			if (entries.length === 0) {
				const empty = document.createElement("div");
				empty.className = "dsh-sec-empty";
				empty.textContent =
					"No changes yet. When the organizer edits the sections, every change is listed here with an Undo button.";
				logCard.append(empty);
			} else {
				const log = document.createElement("div");
				log.className = "dsh-sec-log";
				for (const entry of entries) {
					const node = document.createElement("div");
					node.className = "dsh-sec-log-entry";
					const head = document.createElement("div");
					head.className = "dsh-sec-log-head";
					const time = document.createElement("span");
					time.className = "dsh-sec-log-time";
					time.textContent = relativeTime(entry.at);
					const title = document.createElement("span");
					title.className = "dsh-sec-log-title";
					title.textContent =
						typeof entry.summary === "string" && entry.summary !== "" ? entry.summary : "Organizer update";
					head.append(time, title);
					if (typeof entry.undoneAt === "string" && entry.undoneAt !== "") {
						const badge = document.createElement("span");
						badge.className = "dsh-sec-badge";
						badge.textContent = "Undone";
						head.append(badge);
					}
					node.append(head);

					const meta = document.createElement("div");
					meta.className = "dsh-sec-log-meta";
					const parts = [entry.trigger === "manual" ? "Manual run" : "Automatic run"];
					if (typeof entry.model === "string" && entry.model !== "") parts.push(entry.model);
					const duration = formatDuration(entry.durationMs);
					if (duration !== "") parts.push(duration);
					if (entry.tokens && Number.isFinite(Number(entry.tokens.inputTokens))) {
						const total = Number(entry.tokens.inputTokens) + Number(entry.tokens.outputTokens ?? 0);
						if (total > 0) parts.push(`${total.toLocaleString()} tokens`);
					}
					meta.textContent = parts.join(" · ");
					node.append(meta);

					const changes = Array.isArray(entry.changes) ? entry.changes : [];
					if (changes.length > 0) {
						const list = document.createElement("div");
						list.className = "dsh-sec-log-changes";
						for (const change of changes) {
							const line = changeLabel(change);
							if (line === "") continue;
							const row = document.createElement("div");
							row.className = "dsh-sec-log-change";
							row.dataset.kind = typeof change.kind === "string" ? change.kind : "";
							row.textContent = line;
							list.append(row);
						}
						node.append(list);
					}

					if (entry.undoneAt === null || entry.undoneAt === undefined) {
						const foot = document.createElement("div");
						foot.className = "dsh-sec-log-foot";
						const undo = document.createElement("button");
						undo.type = "button";
						undo.className = "dsh-sec-btn";
						undo.textContent = "Undo";
						undo.disabled = editor.organizerRunning;
						undo.addEventListener("click", () => undoOrganizerChange(entry));
						foot.append(undo);
						node.append(foot);
					}
					log.append(node);
				}
				logCard.append(log);
			}
			body.append(logCard);
		}

		function moveWorkspace(workspaceId, targetSectionId) {
			moveWorkspaceTo(workspaceId, targetSectionId, -1);
		}

		function moveWorkspaceTo(workspaceId, targetSectionId, targetIndex) {
			if (!editor) return;
			const sections = editor.draft.sections;
			let fromSection = null;
			let fromIndex = -1;
			for (const section of sections) {
				const index = section.ids.indexOf(workspaceId);
				if (index >= 0) {
					fromSection = section;
					fromIndex = index;
					break;
				}
			}
			if (targetSectionId === "") {
				if (fromSection) fromSection.ids.splice(fromIndex, 1);
				const scrollTop = editor.body.scrollTop;
				renderEditor();
				editor.body.scrollTop = scrollTop;
				return;
			}
			const target = sections.find((section) => section.id === targetSectionId);
			if (!target) return;
			let index = Number.isInteger(targetIndex) && targetIndex >= 0 ? targetIndex : target.ids.length;
			if (fromSection === target && fromIndex >= 0 && fromIndex < index) index -= 1;
			if (fromSection) fromSection.ids.splice(fromIndex, 1);
			index = Math.max(0, Math.min(index, target.ids.length));
			target.ids.splice(index, 0, workspaceId);
			const scrollTop = editor.body.scrollTop;
			renderEditor();
			editor.body.scrollTop = scrollTop;
		}

		function moveMember(sectionId, index, delta) {
			if (!editor) return;
			const section = editor.draft.sections.find((item) => item.id === sectionId);
			if (!section) return;
			const next = index + delta;
			if (next < 0 || next >= section.ids.length) return;
			const [id] = section.ids.splice(index, 1);
			section.ids.splice(next, 0, id);
			renderEditor();
		}

		function moveSection(index, delta, focusId) {
			if (!editor) return;
			const sections = editor.draft.sections;
			const next = index + delta;
			if (next < 0 || next >= sections.length) return;
			const [section] = sections.splice(index, 1);
			sections.splice(next, 0, section);
			const scrollTop = editor.body.scrollTop;
			renderEditor();
			editor.body.scrollTop = scrollTop;
			if (focusId) {
				const grip = editor.body.querySelector(`[data-grip-section="${focusId}"]`);
				if (grip) grip.focus();
			}
		}

		function reorderSections(fromId, toId, before) {
			if (!editor || fromId === toId) return;
			const sections = editor.draft.sections;
			const fromIndex = sections.findIndex((section) => section.id === fromId);
			if (fromIndex < 0) return;
			const [moved] = sections.splice(fromIndex, 1);
			let toIndex = sections.findIndex((section) => section.id === toId);
			if (toIndex < 0) toIndex = sections.length;
			else if (!before) toIndex += 1;
			sections.splice(toIndex, 0, moved);
			const scrollTop = editor.body.scrollTop;
			renderEditor();
			editor.body.scrollTop = scrollTop;
		}

		function deleteSection(index) {
			if (!editor) return;
			editor.draft.sections.splice(index, 1);
			renderEditor();
		}

		function addSection() {
			if (!editor) return;
			let id = `section-${Date.now().toString(36)}`;
			while (editor.draft.sections.some((section) => section.id === id)) id = `${id}x`;
			editor.draft.sections.push({ id, name: "New section", icon: "", color: "", ids: [] });
			renderEditor();
			const inputs = editor.body.querySelectorAll("input.dsh-sec-name");
			const input = inputs[inputs.length - 1];
			if (input) {
				input.focus();
				input.select();
			}
		}

		function normalizedDraft() {
			const sections = editor.draft.sections.map((section) => ({
				id: section.id,
				name: section.name.trim() === "" ? "Untitled section" : section.name.trim(),
				icon: truncateIcon(section.icon ?? ""),
				color: section.color?.trim().toLowerCase() ?? "",
				ids: [...section.ids]
			}));
			for (const section of sections) {
				if (section.color !== "" && !/^#[0-9a-f]{6}$/.test(section.color)) {
					throw new Error("Section colours must use #rrggbb.");
				}
			}
			const ruleIds = new Set();
			const rules = [];
			for (const rule of editor.draft.rules ?? []) {
				const pattern = typeof rule.pattern === "string" ? rule.pattern.trim() : "";
				const sectionId = typeof rule.sectionId === "string" ? rule.sectionId : "";
				if (pattern === "" || !sections.some((section) => section.id === sectionId)) continue;
				let id = typeof rule.id === "string" && rule.id.trim() !== "" ? rule.id.trim() : `rule-${rules.length + 1}`;
				while (ruleIds.has(id)) id = `${id}x`;
				ruleIds.add(id);
				rules.push({ id, pattern, sectionId });
			}
			return { version: 1, sections, collapsed: collapsedIds(), rules };
		}

		async function saveEditor() {
			if (!editor || editor.saving) return;
			let plan;
			try {
				plan = normalizedDraft();
			} catch (error) {
				setStatus(error instanceof Error ? error.message : String(error), true);
				return;
			}
			editor.saving = true;
			editor.saveButton.disabled = true;
			setStatus("Saving…");
			try {
				const previous = currentPlan;
				const changed =
					previous === null ||
					JSON.stringify({ sections: previous.sections, rules: previous.rules ?? [] }) !==
						JSON.stringify({ sections: plan.sections, rules: plan.rules ?? [] });
				/*
				 * Serialize with every other plan write (drag, move, auto-place) and
				 * carry the revision, so an editor save cannot race a queued save or
				 * overwrite a plan another window changed meanwhile.
				 */
				const attempt = planSaveChain.then(() => savePlan(plan));
				planSaveChain = attempt.catch(() => undefined);
				await attempt;
				if (!editor) return;
				adoptPlan(plan);
				pendingPlan = null;
				closeEditor();
				if (changed && previous) {
					lastUndo = {
						sections: previous.sections,
						collapsed: previous.collapsed,
						rules: previous.rules,
						label: "Sections updated"
					};
					notifyMenu(pluginCtx, "Sections updated", true, {
						label: "Undo",
						run: performUndo,
						failureLabel: "Could not undo the change"
					});
				}
			} catch (error) {
				if (!editor) return;
				setStatus(error instanceof Error ? error.message : String(error), true);
			} finally {
				if (editor) {
					editor.saving = false;
					editor.saveButton.disabled = false;
				}
			}
		}

		async function resetEditor() {
			if (!editor) return;
			setStatus("Loading defaults…");
			try {
				const plan = await fetchDefaults();
				if (!editor) return;
				editor.draft = clonePlan(plan);
				renderEditor();
				setStatus("Defaults loaded. Save to apply them.");
			} catch (error) {
				if (!editor) return;
				setStatus(error instanceof Error ? error.message : String(error), true);
			}
		}

		function sectionOfWorkspace(workspaceId) {
			if (!currentPlan) return null;
			for (const section of currentPlan.sections) {
				if (section.ids.includes(workspaceId)) return section;
			}
			return null;
		}

		function clearSidebarDropMarkers() {
			for (const element of Array.from(document.querySelectorAll(".dsh-sidebar-drop-before, .dsh-sidebar-drop-after, .dsh-sidebar-drop-target"))) {
				element.classList.remove("dsh-sidebar-drop-before", "dsh-sidebar-drop-after", "dsh-sidebar-drop-target");
			}
		}

		function sidebarDropIntent(event) {
			const target = event.target instanceof Element ? event.target : null;
			if (!target) return null;
			const header = target.closest(`[${HEADER_ATTR}]`);
			if (header && boundList && boundList.parentElement?.contains(header)) {
				const sectionId = header.dataset.section ?? "";
				const section = currentPlan?.sections.find((item) => item.id === sectionId);
				if (!section) return null;
				const rect = header.getBoundingClientRect();
				const before = event.clientY < rect.top + rect.height / 2;
				return { type: "header", sectionId, index: before ? 0 : section.ids.length, before };
			}
			const row = target.closest('[data-row-key^="workspace:"]');
			if (!row || !boundList || !boundList.contains(row)) return null;
			if (row.getAttribute("data-row-key") === `workspace:${sidebarDrag.id}`) return null;
			const rowId = (row.getAttribute("data-row-key") ?? "").slice("workspace:".length);
			if (rowId === "") return null;
			const section = sectionOfWorkspace(rowId);
			const rect = row.getBoundingClientRect();
			const before = event.clientY < rect.top + rect.height / 2;
			let index = -1;
			if (section) {
				const position = section.ids.indexOf(rowId);
				index = position + (before ? 0 : 1);
			}
			return { type: "row", sectionId: section ? section.id : null, index, before, rowId };
		}

		function commitSidebarSections(sections) {
			if (!currentPlan) return Promise.resolve(false);
			const before = JSON.stringify(currentPlan.sections);
			const after = JSON.stringify(sections);
			if (before === after) return Promise.resolve(true);
			const previous = currentPlan;
			const revision = ++planRevision;
			const next = { version: 1, sections, collapsed: collapsedIds(), rules: currentPlan.rules ?? [] };
			currentPlan = next;
			writeCache(next);
			schedule(0);
			const attempt = planSaveChain.then(() => savePlan(next));
			planSaveChain = attempt.catch(() => undefined);
			return attempt.then(() => true).catch(() => {
				if (revision === planRevision && currentPlan === next) {
					currentPlan = previous;
					setCollapsedFromPlan(previous);
					writeCache(previous);
					schedule(0);
					console.warn("[workspace-studio] Could not save the workspace move.");
				}
				return false;
			});
		}

		function performUndo() {
			if (!lastUndo) return Promise.resolve(false);
			const undo = lastUndo;
			lastUndo = null;
			if (Array.isArray(undo.collapsed)) applyCollapsedList(undo.collapsed);
			if (Array.isArray(undo.rules) && currentPlan) currentPlan = { ...currentPlan, rules: undo.rules };
			return commitSidebarSections(undo.sections).then((ok) => {
				notifyMenu(pluginCtx, ok ? "Undone" : "Could not undo the change", ok);
				return ok;
			});
		}

		function commitPlanChange(sections, feedback = {}) {
			if (!currentPlan) return Promise.resolve(false);
			const previous = currentPlan;
			if (JSON.stringify(previous.sections) === JSON.stringify(sections)) return Promise.resolve(true);
			return commitSidebarSections(sections).then((ok) => {
				if (!ok) {
					notifyMenu(pluginCtx, feedback.failure ?? "Could not save the change", false);
					return false;
				}
				if (feedback.success) {
					lastUndo = {
					sections: previous.sections,
					collapsed: previous.collapsed,
					rules: previous.rules,
					label: feedback.success
				};
					notifyMenu(pluginCtx, feedback.success, true, {
						label: "Undo",
						run: performUndo,
						failureLabel: feedback.undoFailure ?? "Could not undo the change"
					});
				}
				return true;
			});
		}

		function sectionsAfterWorkspaceMove(workspaceId, targetSectionId, targetIndex) {
			if (!currentPlan) return null;
			const source = sectionOfWorkspace(workspaceId);
			const sections = currentPlan.sections.map((section) => ({
				id: section.id,
				name: section.name,
				icon: section.icon ?? "",
				color: section.color ?? "",
				ids: section.ids.filter((id) => id !== workspaceId)
			}));
			if (targetSectionId === null) return sections;
			const target = sections.find((section) => section.id === targetSectionId);
			if (!target) return null;
			let index = Number.isInteger(targetIndex) && targetIndex >= 0 ? targetIndex : target.ids.length;
			if (source && source.id === target.id) {
				const originalIndex = source.ids.indexOf(workspaceId);
				if (originalIndex >= 0 && originalIndex < index) index -= 1;
			}
			index = Math.max(0, Math.min(index, target.ids.length));
			target.ids.splice(index, 0, workspaceId);
			return sections;
		}

		/*
		 * Anchor for a drop on an Unsorted row, in the Host's
		 * DOM-insertBefore-style workspace order. The plan stores no ids list
		 * for Unsorted, so the order there is the Host's own durable order.
		 * Returns the target row id for the top half, the next Unsorted
		 * workspace id for the bottom half, `undefined` to append when no
		 * Unsorted row follows, or `null` when the drop would not move it.
		 */
		function unsortedReorderAnchor(intent, draggedId) {
			if (!intent || intent.type !== "row" || intent.sectionId !== null) return undefined;
			const list = boundList ?? findList();
			if (!list) return null;
			const unsorted = buildPlan(list).leftovers.map(groupKey).filter((id) => id !== "");
			const source = unsorted.indexOf(draggedId);
			const target = unsorted.indexOf(intent.rowId);
			if (target < 0) return null;
			if (intent.before) return source >= 0 && source + 1 === target ? null : intent.rowId;
			if (source >= 0 && target + 1 === source) return null;
			for (let index = target + 1; index < unsorted.length; index += 1) {
				if (unsorted[index] !== draggedId) return unsorted[index];
			}
			return undefined;
		}

		async function applySidebarDrop(intent) {
			if (!intent || !sidebarDrag.id || !currentPlan) return;
			const draggedId = sidebarDrag.id;
			const targetIndex = intent.type === "header" ? (intent.before ? 0 : -1) : intent.index;
			const sections = sectionsAfterWorkspaceMove(draggedId, intent.sectionId, targetIndex);
			if (!sections) return;
			const title = workspaceMeta().get(draggedId)?.title ?? "Workspace";
			const name =
				intent.sectionId === null
					? "Unsorted"
					: currentPlan.sections.find((section) => section.id === intent.sectionId)?.name ?? "section";
			const sectionsChanged = JSON.stringify(currentPlan.sections) !== JSON.stringify(sections);
			if (intent.type === "row" && intent.sectionId === null) {
				const anchor = unsortedReorderAnchor(intent, draggedId);
				/* Dropping a row where it already sits changes nothing. */
				if (anchor === null) return;
				/*
				 * The document-level capture listener above swallowed the
				 * Host's own drop, so perform its workspace reorder here.
				 * An undefined anchor appends to the end of the Host order.
				 * When moving out of a section, wait for this to succeed
				 * before dropping the workspace from the plan, so a failed
				 * Host reorder leaves the sidebar unchanged.
				 */
				const workspaces = pluginCtx?.get?.("workspaces");
				if (typeof workspaces?.insertBefore === "function") {
					try {
						await workspaces.insertBefore(draggedId, anchor);
					} catch {
						notifyMenu(
							pluginCtx,
							sectionsChanged ? `Could not move ${title} to ${name}` : `Could not reorder ${title}`,
							false
						);
						return;
					}
					if (!sectionsChanged) notifyMenu(pluginCtx, `Reordered ${title}`, true);
				}
			}
			await commitPlanChange(sections, {
				success: `Moved ${title} to ${name}`,
				failure: `Could not move ${title} to ${name}`
			});
		}

		function notifyMenu(ctx, message, success, action) {
			try {
				ctx?.contextMenus?.notify?.(message, success, action);
			} catch {
				void 0;
			}
		}

		function moveFromMenu(workspaceId, targetSectionId) {
			if (!currentPlan) return;
			const sections = sectionsAfterWorkspaceMove(workspaceId, targetSectionId, -1);
			if (!sections) return;
			const title = workspaceMeta().get(workspaceId)?.title ?? "Workspace";
			const name =
				targetSectionId === null
					? "Unsorted"
					: currentPlan.sections.find((section) => section.id === targetSectionId)?.name ?? "section";
			commitPlanChange(sections, {
				success: `Moved ${title} to ${name}`,
				failure: `Could not move ${title} to ${name}`
			});
		}

		function sidebarAutoScroll(event) {
			const scroller = boundList?.closest('[class*="listArea"]');
			if (!scroller) return;
			const rect = scroller.getBoundingClientRect();
			if (event.clientY < rect.top + 40) scroller.scrollTop -= 12;
			else if (event.clientY > rect.bottom - 40) scroller.scrollTop += 12;
		}

		function onSidebarDragStart(event) {
			if (editor || !currentPlan || !boundList) return;
			/*
			 * The Workspace Tree view keeps its own drag semantics (reorder and
			 * nest inside the tree). The section layer is inactive there, so
			 * claiming the drag would only swallow the Host's handlers.
			 */
			if (workspaceViewMode(boundList) === "tree") return;
			const target = event.target instanceof Element ? event.target : null;
			const row = target?.closest('[data-row-key^="workspace:"]');
			if (!row || !boundList.contains(row)) return;
			if (target.closest("button, input, select, a, [contenteditable='true']")) return;
			const workspaceId = (row.getAttribute("data-row-key") ?? "").slice("workspace:".length);
			if (workspaceId === "") return;
			sidebarDrag.id = workspaceId;
			row.classList.add("dsh-sidebar-dragging");
			if (event.dataTransfer) {
				event.dataTransfer.effectAllowed = "move";
				try {
					event.dataTransfer.setData("text/plain", workspaceId);
				} catch {
					void 0;
				}
			}
		}

		function onSidebarDragOver(event) {
			if (!sidebarDrag.id) return;
			event.preventDefault();
			event.stopPropagation();
			if (event.dataTransfer) event.dataTransfer.dropEffect = "move";
			const intent = sidebarDropIntent(event);
			clearSidebarDropMarkers();
			if (!intent) return;
			const target = event.target instanceof Element ? event.target : null;
			if (!target) return;
			if (intent.type === "header") {
				const header = target.closest(`[${HEADER_ATTR}]`);
				header?.classList.add("dsh-sidebar-drop-target");
			} else {
				const row = target.closest('[data-row-key^="workspace:"]');
				if (row) row.classList.add(intent.before ? "dsh-sidebar-drop-before" : "dsh-sidebar-drop-after");
			}
			sidebarAutoScroll(event);
		}

		function onSidebarDrop(event) {
			if (!sidebarDrag.id) return;
			event.preventDefault();
			event.stopPropagation();
			const intent = sidebarDropIntent(event);
			clearSidebarDropMarkers();
			if (intent) applySidebarDrop(intent);
			onSidebarDragEnd();
		}

		function onUndoShortcut(event) {
			if (!(event.metaKey || event.ctrlKey) || event.altKey || event.shiftKey) return;
			if (typeof event.key !== "string" || event.key.toLowerCase() !== "z") return;
			const target = event.target instanceof Element ? event.target : null;
			if (target?.closest("input, textarea, select, [contenteditable='true']")) return;
			if (!lastUndo) return;
			event.preventDefault();
			event.stopPropagation();
			performUndo();
		}

		function onSidebarDragEnd() {
			sidebarDrag.id = null;
			clearSidebarDropMarkers();
			for (const element of Array.from(document.querySelectorAll(".dsh-sidebar-dragging"))) {
				element.classList.remove("dsh-sidebar-dragging");
			}
		}

		function closeSectionMenu() {
			const current = sectionPopover;
			if (!current) return;
			sectionPopover = null;
			current.cleanup?.();
			current.element.remove();
			current.header?.removeAttribute("data-menu-open");
			current.trigger?.setAttribute("aria-expanded", "false");
		}

		function openSectionMenu(header, sectionId, trigger) {
			if (sectionPopover && sectionPopover.sectionId === sectionId) {
				closeSectionMenu();
				return;
			}
			closeSectionMenu();
			if (!currentPlan) return;
			const section = currentPlan.sections.find((item) => item.id === sectionId);
			if (!section) return;
			const index = currentPlan.sections.indexOf(section);
			const allCollapsed = currentPlan.sections.every((item) => collapsed[item.id] === true);
			const items = [
				{ label: "Rename section…", run: () => beginRenameSection(header, sectionId) },
				{ label: "Add workspace…", run: () => addWorkspaceToSection(sectionId) },
				{ label: "Edit sections…", run: () => openEditor(trigger) },
				{ label: "AI organizer…", run: () => openEditor(trigger, "ai") },
				{ label: "Undo last change", disabled: lastUndo === null, run: () => performUndo() },
				{ label: "Move section up", disabled: index === 0, run: () => shiftSection(sectionId, -1) },
				{
					label: "Move section down",
					disabled: index === currentPlan.sections.length - 1,
					run: () => shiftSection(sectionId, 1)
				},
				{
					label: allCollapsed ? "Expand all sections" : "Collapse all sections",
					separatorBefore: true,
					run: () => toggleAllSections()
				},
				{ label: "Delete section", danger: true, separatorBefore: true, run: () => deleteSectionFromHeader(sectionId) }
			];

			const popover = document.createElement("div");
			popover.className = "dsh-sections-popover";
			popover.setAttribute("role", "menu");
			popover.setAttribute("aria-label", `Actions for ${section.name}`);
			const buttons = [];
			for (const item of items) {
				if (item.separatorBefore) popover.append(document.createElement("hr"));
				const button = document.createElement("button");
				button.type = "button";
				button.setAttribute("role", "menuitem");
				button.textContent = item.label;
				if (item.danger) button.className = "dsh-danger";
				if (item.disabled) button.disabled = true;
				button.addEventListener("click", (event) => {
					event.preventDefault();
					event.stopPropagation();
					closeSectionMenu();
					item.run();
				});
				popover.append(button);
				buttons.push(button);
			}
			popover.addEventListener("keydown", (event) => {
				if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
				event.preventDefault();
				const enabled = Array.from(popover.querySelectorAll("button:not(:disabled)"));
				if (enabled.length === 0) return;
				const at = enabled.indexOf(document.activeElement);
				const next = enabled[(at + (event.key === "ArrowDown" ? 1 : -1) + enabled.length) % enabled.length];
				next?.focus();
			});
			popover.style.visibility = "hidden";
			document.body.append(popover);
			const triggerRect = trigger.getBoundingClientRect();
			const box = popover.getBoundingClientRect();
			let left = Math.min(triggerRect.right - box.width, window.innerWidth - 8);
			left = Math.max(8, left);
			let top = triggerRect.bottom + 4;
			if (top + box.height > window.innerHeight - 8) top = Math.max(8, triggerRect.top - box.height - 4);
			popover.style.left = `${left}px`;
			popover.style.top = `${top}px`;
			popover.style.visibility = "";

			const onPointerDown = (event) => {
				if (popover.contains(event.target) || trigger.contains(event.target)) return;
				closeSectionMenu();
			};
			const onKeyDown = (event) => {
				if (event.key !== "Escape") return;
				event.preventDefault();
				closeSectionMenu();
				trigger.focus();
			};
			const onReflow = () => closeSectionMenu();
			document.addEventListener("pointerdown", onPointerDown, true);
			document.addEventListener("keydown", onKeyDown, true);
			window.addEventListener("resize", onReflow);
			window.addEventListener("scroll", onReflow, true);
			const cleanup = () => {
				document.removeEventListener("pointerdown", onPointerDown, true);
				document.removeEventListener("keydown", onKeyDown, true);
				window.removeEventListener("resize", onReflow);
				window.removeEventListener("scroll", onReflow, true);
			};

			header.dataset.menuOpen = "true";
			trigger.setAttribute("aria-expanded", "true");
			sectionPopover = { sectionId, header, trigger, element: popover, cleanup };
			const first = buttons.find((button) => !button.disabled);
			first?.focus();
		}

		function beginRenameSection(header, sectionId) {
			const section = currentPlan?.sections.find((item) => item.id === sectionId);
			const name = header.querySelector(".dsh-sections-name");
			if (!section || !name || header.querySelector(".dsh-sections-rename")) return;
			const original = section.name;
			const input = document.createElement("input");
			input.className = "dsh-sections-rename";
			input.value = original;
			input.setAttribute("aria-label", "Section name");
			name.style.display = "none";
			name.after(input);
			let done = false;
			const finish = (commit) => {
				if (done) return;
				done = true;
				const value = input.value.trim();
				input.remove();
				name.style.display = "";
				if (!commit) {
					name.textContent = original;
					return;
				}
				if (value === "") {
					name.textContent = original;
					notifyMenu(pluginCtx, "Section name cannot be empty", false);
					return;
				}
				if (value === original) return;
				name.textContent = value;
				if (!currentPlan) return;
				const sections = currentPlan.sections.map((item) =>
					item.id === sectionId ? { id: item.id, name: value, ids: [...item.ids] } : { ...item, ids: [...item.ids] }
				);
				commitPlanChange(sections, {
					success: `Renamed to “${value}”`,
					failure: "Could not rename the section"
				});
			};
			input.addEventListener("keydown", (event) => {
				event.stopPropagation();
				if (event.key === "Enter") {
					event.preventDefault();
					finish(true);
				} else if (event.key === "Escape") {
					event.preventDefault();
					finish(false);
				}
			});
			input.addEventListener("click", (event) => event.stopPropagation());
			input.addEventListener("blur", () => finish(true));
			input.focus();
			input.select();
		}

		function shiftSection(sectionId, delta) {
			if (!currentPlan) return;
			const sections = currentPlan.sections.map((item) => ({ ...item, ids: [...item.ids] }));
			const index = sections.findIndex((item) => item.id === sectionId);
			const next = index + delta;
			if (index < 0 || next < 0 || next >= sections.length) return;
			const [section] = sections.splice(index, 1);
			sections.splice(next, 0, section);
			commitPlanChange(sections, {
				success: `Moved “${section.name}”`,
				failure: "Could not move the section"
			});
		}

		function deleteSectionFromHeader(sectionId) {
			if (!currentPlan) return;
			const section = currentPlan.sections.find((item) => item.id === sectionId);
			if (!section) return;
			const sections = currentPlan.sections
				.filter((item) => item.id !== sectionId)
				.map((item) => ({ ...item, ids: [...item.ids] }));
			commitPlanChange(sections, {
				success: `Deleted “${section.name}”`,
				failure: "Could not delete the section",
				undoFailure: "Could not restore the section"
			});
		}

		function toggleAllSections() {
			if (!currentPlan) return;
			const allCollapsed = currentPlan.sections.every((item) => collapsed[item.id] === true);
			for (const section of currentPlan.sections) collapsed[section.id] = !allCollapsed;
			persistCollapsed();
			const list = findList();
			if (list) refreshVisibility(buildPlan(list));
		}

		async function addWorkspaceToSection(sectionId) {
			const ctx = pluginCtx;
			const uiWorkspace = ctx?.get?.("uiWorkspace");
			const workspaces = ctx?.get?.("workspaces");
			if (!uiWorkspace || typeof uiWorkspace.pickDirectory !== "function" || !workspaces || typeof workspaces.create !== "function") {
				notifyMenu(ctx, "Creating a workspace is unavailable here.", false);
				return;
			}
			let path;
			try {
				path = await uiWorkspace.pickDirectory();
			} catch {
				notifyMenu(ctx, "The folder picker could not be opened.", false);
				return;
			}
			if (typeof path !== "string" || path === "") return;
			let workspace;
			try {
				workspace = await workspaces.create({ path });
			} catch {
				notifyMenu(ctx, "The folder could not be added as a workspace.", false);
				return;
			}
			const workspaceId = workspace?.workspaceId;
			if (typeof workspaceId !== "string" || workspaceId === "") {
				notifyMenu(ctx, "The folder could not be added as a workspace.", false);
				return;
			}
			if (!currentPlan) return;
			const targetName = currentPlan.sections.find((item) => item.id === sectionId)?.name ?? "section";
			const sections = currentPlan.sections.map((item) => ({
				id: item.id,
				name: item.name,
				ids: item.ids.filter((id) => id !== workspaceId)
			}));
			const target = sections.find((item) => item.id === sectionId);
			if (!target) return;
			target.ids.push(workspaceId);
			await commitPlanChange(sections, {
				success: `Workspace added to ${targetName}`,
				failure: `Could not add the workspace to ${targetName}`
			});
		}

		function installForkChipListener() {
			const handler = (event) => {
				let target = event.target instanceof Element ? event.target.closest(".dsh-fork-chip") : null;
				if (!target) {
					// Other sidebar plugins paint transparent hover controls over the row
					// (dsws-park and friends), so the chip never becomes the click target.
					// Fall back to the chip's own box for the pointer position.
					for (const candidate of document.querySelectorAll(".dsh-fork-chip")) {
						const box = candidate.getBoundingClientRect();
						if (box.width === 0 || box.height === 0) continue;
						if (event.clientX < box.left || event.clientX > box.right) continue;
						if (event.clientY < box.top || event.clientY > box.bottom) continue;
						target = candidate;
						break;
					}
				}
				if (!target) return;
				const parentId = target.dataset?.forkParent;
				if (!parentId) return;
				event.preventDefault();
				event.stopPropagation();
				toggleForkCollapse(parentId);
			};
			document.addEventListener("click", handler, true);
			return () => document.removeEventListener("click", handler, true);
		}

		function start(ctx) {
			const disposeForkChipListener = installForkChipListener();
			pluginCtx = ctx ?? null;
			ensureStyle();
			currentPlan = readCache();
			if (currentPlan) setCollapsedFromPlan(currentPlan);
			observer = new MutationObserver(() => {
				if (!applying) schedule();
			});
			observer.observe(document.body, { childList: true, subtree: true });
			document.addEventListener("dragstart", onSidebarDragStart, true);
			document.addEventListener("dragover", onSidebarDragOver, true);
			document.addEventListener("drop", onSidebarDrop, true);
			document.addEventListener("dragend", onSidebarDragEnd, true);
			document.addEventListener("keydown", onUndoShortcut, true);
			schedule(0);
			const interval = window.setInterval(() => schedule(0), FALLBACK_INTERVAL);
			const planSync = window.setInterval(syncPlanFromServer, PLAN_SYNC_MS);
			const organizerRefresh = window.setInterval(() => {
				if (editor !== null && editor.tab === "ai" && !editor.organizerRunning && !editor.organizerLoading) {
					refreshOrganizerData();
				}
			}, ORGANIZER_REFRESH_MS);
			loadInitialPlan();
			return () => {
				disposed = true;
				window.clearInterval(interval);
				window.clearInterval(planSync);
				window.clearInterval(organizerRefresh);
				if (applyTimer !== 0) window.clearTimeout(applyTimer);
				if (retryTimer !== 0) window.clearTimeout(retryTimer);
				applyTimer = 0;
				retryTimer = 0;
				observer?.disconnect();
				observer = null;
				document.removeEventListener("dragstart", onSidebarDragStart, true);
				document.removeEventListener("dragover", onSidebarDragOver, true);
				document.removeEventListener("drop", onSidebarDrop, true);
				document.removeEventListener("dragend", onSidebarDragEnd, true);
				document.removeEventListener("keydown", onUndoShortcut, true);
				disposeForkChipListener();
				closeSectionMenu();
				const list = boundList ?? findList();
				if (list) {
					removeHeaders(list);
					undecorateBranchRows(list);
					for (const group of collect(list)) setGroupVisible(group, true);
				}
				boundList = null;
				currentPlan = null;
				pendingPlan = null;
				lastUndo = null;
				editButton?.remove();
				editButton = null;
				if (editor) closeEditor();
				if (styleAdded) {
					document.getElementById(STYLE_ID)?.remove();
					styleAdded = false;
				}
			};
		}

		const inject = ["contextMenus", "uiWorkspace", "workspaces"];

		function apply(ctx) {
			if (typeof document === "undefined") return;
			const cleanup = start(ctx);
			if (ctx && typeof ctx.effect === "function") {
				ctx.effect(() => cleanup, "workspace-studio: workspace sections");
				ctx.effect(() => installForkHook(ctx), "workspace-studio: fork hook");
			}
			if (ctx && ctx.contextMenus && typeof ctx.contextMenus.register === "function") {
				ctx.effect(
					() =>
						ctx.contextMenus.register({
							id: "workspace-studio.section-move",
							target: "workspace",
							order: 250,
							resolve: (target) => {
								if (!currentPlan) return [];
								const workspaceId = String(target?.workspaceId ?? "");
								if (workspaceId === "") return [];
								const source = sectionOfWorkspace(workspaceId);
								const children = currentPlan.sections.map((section) => ({
									id: `section:${section.id}`,
									label: sectionOptionLabel(section),
									disabled: source?.id === section.id,
									run: () => moveFromMenu(workspaceId, section.id)
								}));
								children.push({
									id: "section:unsorted",
									label: "Unsorted",
									separatorBefore: true,
									disabled: source === null,
									run: () => moveFromMenu(workspaceId, null)
								});
								return [
									{
										id: "move",
										label: "Move to section",
										children
									}
								];
							}
						}),
					"workspace-studio: move-to-section menu"
				);
			}
		}

		return { inject, apply };
	}

    const moves = createMoves(require)
    const sections = createSections()

    return {
      inject: [...new Set([...moves.inject, ...sections.inject])],
      apply(ctx) {
        try {
          moves.apply(ctx)
        } catch (error) {
          console.error('workspace-studio: moves UI failed', error)
        }
        try {
          sections.apply(ctx)
        } catch (error) {
          console.error('workspace-studio: sections UI failed', error)
        }
      },
    }
  },
})

import test from 'node:test'
import assert from 'node:assert/strict'
import vm from 'node:vm'
import { readFile } from 'node:fs/promises'

const source = await readFile(new URL('../client.js', import.meta.url), 'utf8')
const PACKAGE_NAME = 'dsh-workspace-studio'
const VERSION_PATH = '/api/workspace-studio/version'
const ORGANIZER_PATH = '/api/workspace-studio/organizer'
const SUBJECT = { kind: 'bundle', pkg: { name: PACKAGE_NAME } }
const RAIL_SELECTOR = '[data-plugin-detail="dsh-workspace-studio"] [data-package-info]'

const CHECKED_AT = Date.UTC(2027, 0, 1, 14, 2)
const UP_TO_DATE = {
  name: PACKAGE_NAME,
  current: '0.3.14',
  latest: '0.3.14',
  status: 'up-to-date',
  registry: 'https://registry.npmjs.org',
  npmUrl: 'https://www.npmjs.com/package/dsh-workspace-studio',
  releaseUrl: 'https://github.com/Stijnus/dsh-workspace-studio/releases/latest',
  checkedAt: CHECKED_AT,
}
const UPDATE = {
  ...UP_TO_DATE,
  latest: '0.3.15',
  status: 'update-available',
  releaseUrl: 'https://github.com/Stijnus/dsh-workspace-studio/releases/tag/v0.3.15',
}

/** Load client.js with a tiny hook runtime, a fake rail, and slot capture. */
async function mount(options = {}) {
  const settings = {
    version: options.version ?? UP_TO_DATE,
    versionFail: options.versionFail === true,
    organizerFail: options.organizerFail === true,
    organizerPutFail: options.organizerPutFail === true,
    labels: options.labels ?? {},
    organizer: { enabled: true, intervalMinutes: 360, protectPinned: true, ...(options.organizer ?? {}) },
  }
  let definition
  const registrations = new Map()
  const requests = []
  const portals = []
  const created = []
  const stores = new Map()
  let active = null

  const react = {
    createElement: (type, props, ...children) => ({ type, props: props ?? {}, children }),
    useState: (initial) => {
      const store = active
      const at = store.index++
      if (!(at in store.state)) store.state[at] = typeof initial === 'function' ? initial() : initial
      return [store.state[at], (value) => {
        store.state[at] = typeof value === 'function' ? value(store.state[at]) : value
      }]
    },
    useReducer: (reducer, initial) => {
      const store = active
      const at = store.index++
      if (!(at in store.state)) store.state[at] = initial
      return [store.state[at], (value) => { store.state[at] = reducer(store.state[at], value) }]
    },
    useEffect: (fn, deps) => {
      const store = active
      const at = store.effectIndex++
      const previous = store.effectStates[at]
      const same = previous !== undefined && deps !== undefined && previous.deps !== undefined
        && previous.deps.length === deps.length
        && deps.every((dep, position) => Object.is(dep, previous.deps[position]))
      if (same) return
      store.effectStates[at] = { deps }
      store.effects.push(fn)
    },
    useRef: (initial) => {
      const store = active
      const at = store.refIndex++
      if (!(at in store.refs)) store.refs[at] = { current: initial === undefined ? null : initial }
      return store.refs[at]
    },
    useSyncExternalStore: (_subscribe, read) => read(),
  }

  const aside = {
    children: [],
    append(node) { node.parent = this; this.children.push(node) },
  }
  const document = {
    querySelector: (selector) => selector === RAIL_SELECTOR ? aside : null,
    createElement: (tag) => {
      const node = {
        tagName: tag.toUpperCase(),
        className: '',
        attrs: {},
        setAttribute(name, value) { this.attrs[name] = value },
        append(child) { (this.children ??= []).push(child) },
        remove() {
          const at = this.parent?.children.indexOf(this) ?? -1
          if (at >= 0) this.parent.children.splice(at, 1)
        },
      }
      created.push(node)
      return node
    },
  }
  const reactDom = {
    createPortal: (children, container) => {
      const portal = { type: 'portal', props: {}, children, container }
      portals.push(portal)
      return portal
    },
  }

  const fetch = async (url, init = {}) => {
    const method = init.method ?? 'GET'
    requests.push({ url, method, body: init.body })
    if (url === ORGANIZER_PATH) {
      if (method === 'PUT') {
        if (settings.organizerPutFail) {
          return new Response(JSON.stringify({ error: 'nope' }), { status: 500, headers: { 'content-type': 'application/json' } })
        }
        const patch = JSON.parse(init.body)
        settings.organizer = { ...settings.organizer, ...patch }
        return Response.json({ config: settings.organizer, state: {}, entries: [] })
      }
      if (settings.organizerFail) throw new Error('offline')
      return Response.json({ config: settings.organizer, state: {}, entries: [] })
    }
    if (url.startsWith(VERSION_PATH)) {
      if (settings.versionFail) throw new Error('offline')
      return Response.json(settings.version)
    }
    throw new Error('Unexpected request to ' + url)
  }

  const t = (key) => Object.hasOwn(settings.labels, key) ? settings.labels[key] : key
  const sandbox = {
    window: {
      localStorage: { getItem: () => null, setItem() {} },
      __ModuleLoader__: { load: (value) => { definition = value } },
      addEventListener() {},
      removeEventListener() {},
      setInterval: () => 0,
      clearInterval() {},
    },
    document: undefined,
    fetch,
    Response,
    AbortController,
    console: { error() {}, warn() {}, log() {} },
    setTimeout: () => 0,
    clearTimeout() {},
    Promise,
    Date,
  }
  vm.runInNewContext(source, sandbox)
  const module = definition.factory((id) => {
    if (id === 'react') return react
    if (id === 'react-dom') return reactDom
    return {}
  })
  module.apply({
    locale: { bind: () => t, register() {} },
    effect: (fn) => { fn() },
    slots: {
      inject: (_name, fn) => fn(),
      register: (spec, component) => {
        registrations.set(spec.name, { spec, component })
        return () => {}
      },
    },
    get() { return undefined },
  })
  sandbox.document = document

  function expand(node) {
    if (node === null || node === undefined || typeof node !== 'object') return node
    if (Array.isArray(node)) return node.map(expand)
    if (typeof node.type === 'function') return expand(node.type(node.props))
    return {
      ...node,
      children: node.children === undefined
        ? node.children
        : Array.isArray(node.children) ? node.children.map(expand) : expand(node.children),
    }
  }
  function render(name, props) {
    const entry = registrations.get(name)
    assert.ok(entry, 'slot ' + name + ' is registered')
    let store = stores.get(name)
    if (store === undefined) {
      store = { state: [], refs: [], effectStates: [], effects: [], cleanups: [], index: 0, refIndex: 0, effectIndex: 0 }
      stores.set(name, store)
    }
    store.index = 0
    store.refIndex = 0
    store.effectIndex = 0
    store.effects = []
    active = store
    try {
      const element = entry.component(props)
      if (element === null || element === undefined) return null
      return expand(element)
    } finally {
      active = null
    }
  }
  function runEffects(name) {
    const store = stores.get(name)
    assert.ok(store, 'no render for ' + name)
    const pending = store.effects
    store.effects = []
    for (const fn of pending) {
      const cleanup = fn()
      if (typeof cleanup === 'function') store.cleanups.push(cleanup)
    }
  }
  function cleanup(name) {
    const store = stores.get(name)
    assert.ok(store, 'no render for ' + name)
    for (const fn of store.cleanups.splice(0)) fn()
  }
  return { registrations, requests, portals, created, aside, settings, render, runEffects, cleanup }
}

async function flush() {
  await new Promise((resolve) => setImmediate(resolve))
}

function textOf(node) {
  if (node === null || node === undefined || node === false) return ''
  if (typeof node === 'string' || typeof node === 'number') return String(node)
  if (Array.isArray(node)) return node.map(textOf).join('')
  if (typeof node === 'object') {
    if (node.type === 'style') return ''
    return textOf(node.children)
  }
  return ''
}

function findNode(node, predicate) {
  if (node === null || node === undefined || typeof node !== 'object') return null
  if (Array.isArray(node)) {
    for (const child of node) {
      const hit = findNode(child, predicate)
      if (hit !== null) return hit
    }
    return null
  }
  if (predicate(node)) return node
  return findNode(node.children, predicate)
}

function findAll(node, predicate, out = []) {
  if (node === null || node === undefined || typeof node !== 'object') return out
  if (Array.isArray(node)) {
    for (const child of node) findAll(child, predicate, out)
    return out
  }
  if (predicate(node)) out.push(node)
  findAll(node.children, predicate, out)
  return out
}

async function loadSettingsPage(view) {
  view.render('plugins.bundle.config', { view: 'page' })
  view.runEffects('plugins.bundle.config')
  await flush()
  await flush()
  return view.render('plugins.bundle.config', { view: 'page' })
}

/** Render the bundle-settings slot, attach the rail card, and settle its first check. */
async function mountRail(view, expectedText) {
  assert.equal(view.render('plugins.bundle.settings', { subject: SUBJECT }), null)
  view.runEffects('plugins.bundle.settings')
  assert.equal(view.aside.children.length, 1, 'one rail container is appended')
  const container = view.aside.children[0]
  assert.equal(container.className, 'wstudio-version-rail')
  assert.equal(container.attrs['data-plugin-version-rail'], '')
  const loading = view.render('plugins.bundle.settings', { subject: SUBJECT })
  assert.ok(textOf(loading).includes('versionRailTitle'))
  assert.ok(textOf(loading).includes('versionChecking'))
  view.runEffects('plugins.bundle.settings')
  await flush()
  await flush()
  const tree = view.render('plugins.bundle.settings', { subject: SUBJECT })
  if (expectedText !== undefined) assert.ok(textOf(tree).includes(expectedText))
  return { container, tree }
}

test('the bundle config slot renders the organizer settings and a summary', async () => {
  const view = await mount()
  assert.equal(view.registrations.get('plugins.bundle.config').spec.key, PACKAGE_NAME)
  assert.equal(view.registrations.get('plugins.bundle.settings').spec.id, 'workspace-studio-version')

  const summary = view.render('plugins.bundle.config', { view: 'summary' })
  assert.equal(textOf(summary), 'summary')

  const loading = view.render('plugins.bundle.config', { view: 'page' })
  assert.ok(textOf(loading).includes('settings.loading'))
  view.runEffects('plugins.bundle.config')
  await flush()
  await flush()
  const text = textOf(view.render('plugins.bundle.config', { view: 'page' }))
  assert.ok(text.includes('settings.enabled'))
  assert.ok(text.includes('settings.interval'))
  assert.ok(text.includes('settings.protectPinned'))
  assert.ok(text.includes('settings.sectionsNote'))
  assert.ok(!text.includes('versionRailTitle'))
  assert.ok(!text.includes('versionCheck'))
  assert.ok(!text.includes('versionUpToDate'))
  assert.equal(view.requests.filter((request) => request.url.startsWith(VERSION_PATH)).length, 0)
  assert.equal(view.portals.length, 0)
  assert.deepEqual(view.requests.map((request) => [request.method, request.url]), [['GET', ORGANIZER_PATH]])
})

test('the settings tab saves organizer preferences through the existing route', async () => {
  const view = await mount()
  let tree = await loadSettingsPage(view)
  let switches = findAll(tree, (node) => node.type === 'button' && node.props?.className === 'wstudio-switch')
  assert.equal(switches.length, 2)
  assert.equal(switches[0].props['aria-checked'], 'true')
  assert.equal(switches[1].props['aria-checked'], 'true')
  const select = findNode(tree, (node) => node.type === 'select')
  assert.equal(select.props.value, '360')
  assert.equal(select.children.length, 5)

  switches[0].props.onClick()
  await flush()
  await flush()
  let put = view.requests.at(-1)
  assert.equal(put.method, 'PUT')
  assert.equal(put.url, ORGANIZER_PATH)
  assert.deepEqual(JSON.parse(put.body), { enabled: false })
  tree = view.render('plugins.bundle.config', { view: 'page' })
  assert.ok(textOf(tree).includes('settings.saved'))
  switches = findAll(tree, (node) => node.type === 'button' && node.props?.className === 'wstudio-switch')
  assert.equal(switches[0].props['aria-checked'], 'false')

  findNode(tree, (node) => node.type === 'select').props.onChange({ target: { value: '720' } })
  await flush()
  await flush()
  put = view.requests.at(-1)
  assert.deepEqual(JSON.parse(put.body), { intervalMinutes: 720 })
  tree = view.render('plugins.bundle.config', { view: 'page' })
  assert.equal(findNode(tree, (node) => node.type === 'select').props.value, '720')

  switches = findAll(tree, (node) => node.type === 'button' && node.props?.className === 'wstudio-switch')
  switches[1].props.onClick()
  await flush()
  await flush()
  put = view.requests.at(-1)
  assert.deepEqual(JSON.parse(put.body), { protectPinned: false })
  tree = view.render('plugins.bundle.config', { view: 'page' })
  switches = findAll(tree, (node) => node.type === 'button' && node.props?.className === 'wstudio-switch')
  assert.equal(switches[1].props['aria-checked'], 'false')
})

test('a failed organizer load is reported and can be retried', async () => {
  const view = await mount({ organizerFail: true })
  const tree = await loadSettingsPage(view)
  assert.ok(textOf(tree).includes('settings.loadFailed'))
  const retry = findNode(tree, (node) => node.type === 'button' && node.props?.className === 'wstudio-settings__button')
  assert.ok(retry, 'Retry button is rendered')
  view.settings.organizerFail = false
  retry.props.onClick()
  await flush()
  await flush()
  const loaded = view.render('plugins.bundle.config', { view: 'page' })
  assert.ok(textOf(loaded).includes('settings.enabled'))
  assert.equal(view.requests.filter((request) => request.method === 'GET').length, 2)
})

test('a failed organizer save restores the previous value', async () => {
  const view = await mount()
  let tree = await loadSettingsPage(view)
  view.settings.organizerPutFail = true
  const enabled = findAll(tree, (node) => node.type === 'button' && node.props?.className === 'wstudio-switch')[0]
  enabled.props.onClick()
  await flush()
  await flush()
  tree = view.render('plugins.bundle.config', { view: 'page' })
  assert.ok(textOf(tree).includes('settings.saveFailed'))
  const switches = findAll(tree, (node) => node.type === 'button' && node.props?.className === 'wstudio-switch')
  assert.equal(switches[0].props['aria-checked'], 'true')
})

test('version information mounts in the right rail below the native facts and cleans up', async () => {
  const view = await mount()
  const { container, tree } = await mountRail(view)
  assert.equal(view.portals.at(-1).container, container)
  const text = textOf(tree)
  assert.ok(text.includes('versionRailTitle'))
  assert.ok(!text.includes('versionTitle'))
  assert.ok(text.includes('versionUpToDate'))
  assert.ok(text.includes('versionLatest'))
  assert.ok(!text.includes('versionCurrent'))
  assert.ok(text.includes('versionLastChecked'))
  assert.equal(view.requests.filter((request) => request.url.startsWith(VERSION_PATH)).length, 1)
  assert.equal(view.requests.at(-1).url, VERSION_PATH)

  const button = findNode(tree, (node) => node.type === 'button' && node.props?.className === 'wstudio-version__check')
  assert.ok(button, 'Check again button is rendered')
  button.props.onClick()
  await flush()
  await flush()
  view.render('plugins.bundle.settings', { subject: SUBJECT })
  const checks = view.requests.filter((request) => request.url.startsWith(VERSION_PATH))
  assert.equal(checks.length, 2)
  assert.equal(checks[1].url, VERSION_PATH + '?refresh=1')

  view.cleanup('plugins.bundle.settings')
  assert.equal(view.aside.children.length, 0, 'the rail container is removed on unmount')
})

test('the rail card offers the release link when a newer version exists', async () => {
  const view = await mount({ version: UPDATE })
  const { tree } = await mountRail(view, 'versionAvailable')
  const text = textOf(tree)
  assert.ok(text.includes('0.3.15'))
  assert.ok(text.includes('versionLinkedNote'))
  const link = findNode(tree, (node) => node.type === 'a' && node.props?.className === 'wstudio-version__link')
  assert.ok(link, 'release link is rendered')
  assert.equal(link.props.href, UPDATE.releaseUrl)
  assert.ok(textOf(link).includes('versionRelease'))
})

test('the rail card substitutes the available version into the localized title', async () => {
  const view = await mount({
    version: UPDATE,
    labels: {
      versionAvailable: 'Update available: {version}',
      versionLastChecked: 'Last checked at {time}',
    },
  })
  const { tree } = await mountRail(view)
  const text = textOf(tree)
  assert.ok(text.includes('Update available: 0.3.15'))
  assert.ok(text.includes('Last checked at '))
})

test('the rail card reports ahead, unpublished and unknown states', async () => {
  const states = [
    [{ ...UP_TO_DATE, status: 'ahead', current: '0.3.15', latest: '0.3.14' }, 'versionAhead'],
    [{ ...UP_TO_DATE, status: 'unpublished', latest: null }, 'versionUnpublished'],
    [{ ...UP_TO_DATE, status: 'unknown', current: 'nope' }, 'versionUnknown'],
  ]
  for (const [version, expected] of states) {
    const view = await mount({ version })
    const { tree } = await mountRail(view, expected)
    assert.ok(textOf(tree).includes(expected))
  }
})

test('the rail card reports an unreachable registry with a retryable button', async () => {
  const view = await mount({ versionFail: true })
  const { tree } = await mountRail(view, 'versionUnreachable')
  const button = findNode(tree, (node) => node.type === 'button' && node.props?.className === 'wstudio-version__check')
  assert.equal(button.props.disabled, false)
})

test('the rail card renders only for its own bundle and does not touch the rail otherwise', async () => {
  const view = await mount()
  const other = view.render('plugins.bundle.settings', { subject: { kind: 'bundle', pkg: { name: 'other-plugin' } } })
  assert.equal(other, null)
  assert.equal(view.aside.children.length, 0)
  assert.equal(view.created.length, 0)
})

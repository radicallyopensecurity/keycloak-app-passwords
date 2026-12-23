import { createRoot, type Root } from 'react-dom/client'
import { encodeSubpath } from '../utils'
import { loadPage, MissingClient, PageError } from '../shared'
import {
  CLIENT_ID,
  environment,
  hasClient,
  isKnownRealm,
  MAIN,
  pages,
  realmClient,
  translator,
} from './console'
import { currentRoute } from './route'

export const installStyles = () => {
  const style = document.createElement('style')
  style.textContent = [
    `#${MAIN}[data-console-addons] > :not(.console-addons__page) { display: none !important; }`,
    `#${MAIN}[data-console-addons] { font-size: 0; }`,
    `#${MAIN}[data-console-addons] > .console-addons__page { font-size: var(--pf-v5-global--FontSize--md, 1rem); }`,
    `#${MAIN}[data-console-addons] > .console-addons__page { display: flex; flex-direction: column; flex-grow: 1; }`,
  ].join('\n')
  document.head.appendChild(style)
}

let root: Root | undefined
let container: HTMLElement | undefined
let shown = ''
let renderedHash: string | undefined
const navigators = new Map<string, (to: string) => void>()

const clear = (main: HTMLElement | null) => {
  root?.unmount()
  container?.remove()
  root = container = undefined
  shown = ''
  main?.removeAttribute('data-console-addons')
}

export const needsRender = () =>
  location.hash !== renderedHash ||
  (container !== undefined &&
    !document.getElementById(MAIN)?.contains(container))

export const renderPage = async () => {
  const hash = location.hash
  const all = await pages
  const client = await hasClient
  const { realm, page, subpath } = currentRoute(all)
  const known = page && client ? await isKnownRealm(realm) : true

  const now = currentRoute(all)
  if (now.realm !== realm || now.page !== page || now.subpath !== subpath) {
    return
  }

  const main = document.getElementById(MAIN)

  if (known === undefined) {
    setTimeout(() => void renderPage(), 1000)
  }

  if (!page || !main || !known) {
    clear(main)
    if (!page) {
      renderedHash = hash
    }
    return
  }

  const key = `${realm}|${page.id}|${subpath}`
  if (key === shown && container && main.contains(container)) {
    return
  }
  shown = key

  main.setAttribute('data-console-addons', page.id)
  if (!container || !main.contains(container)) {
    root?.unmount()

    container = document.createElement('div')
    container.className = 'console-addons__page'
    main.appendChild(container)

    root = createRoot(container)
  }

  const target = root!
  renderedHash = hash

  if (!client) {
    target.render(
      <MissingClient realm={environment.realm} clientId={CLIENT_ID} />,
    )
    return
  }

  let loaded
  try {
    loaded = await Promise.all([
      loadPage(environment.resourceUrl, page),
      translator,
    ])
  } catch (error) {
    if (shown === key && root === target) {
      shown = ''
      target.render(<PageError error={error} />)
    }
    return
  }

  if (shown !== key || root !== target) {
    return
  }

  const [Component, t] = loaded
  const navigatorKey = `${realm}|${page.id}`
  let navigate = navigators.get(navigatorKey)

  if (!navigate) {
    navigate = (to: string) => {
      location.hash = `/${encodeURIComponent(realm)}/${page.id}${to ? `/${encodeSubpath(to)}` : ''}`
    }

    navigators.set(navigatorKey, navigate)
  }

  target.render(
    <Component
      console="admin"
      page={page}
      environment={environment}
      realm={realm}
      fetch={realmClient(realm).fetch}
      t={t}
      subpath={subpath}
      navigate={navigate}
    />,
  )
}

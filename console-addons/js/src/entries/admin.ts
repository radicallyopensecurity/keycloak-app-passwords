import {
  installStyles,
  NAV,
  needsRender,
  renderMenu,
  renderPage,
  updateMenu,
} from '../admin'

installStyles()

let scheduled = false

const update = () => {
  if (scheduled) {
    return
  }

  scheduled = true

  requestAnimationFrame(() => {
    scheduled = false
    const nav = document.querySelector(NAV)

    if (nav && !nav.querySelector(':scope > .console-addons__section')) {
      void renderMenu()
    }

    if (needsRender()) {
      void renderPage()
    }
  })
}

new MutationObserver(update).observe(document.body, {
  childList: true,
  subtree: true,
})
const routeChanged = () => {
  void updateMenu()
  void renderPage()
}

for (const method of ['pushState', 'replaceState'] as const) {
  const original = history[method].bind(history)
  history[method] = (...args: Parameters<History['pushState']>) => {
    original(...args)
    routeChanged()
  }
}

window.addEventListener('hashchange', routeChanged)
update()

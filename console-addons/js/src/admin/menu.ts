import { GROUP, NAV, pages, translator } from './console'
import { currentRoute } from './route'

let renderedRealm: string | undefined

export const markCurrent = async () => {
  const active = currentRoute(await pages).page
  document
    .querySelectorAll<HTMLAnchorElement>(
      '.console-addons__section a[data-page]',
    )
    .forEach((link) =>
      link.classList.toggle('pf-m-current', link.dataset.page === active?.id),
    )
}

export const updateMenu = () => {
  const { realm } = currentRoute([])
  return realm === renderedRealm ? markCurrent() : renderMenu()
}

export const renderMenu = async () => {
  const nav = document.querySelector(NAV)
  const { realm } = currentRoute([])
  if (!nav || !realm) {
    return
  }
  renderedRealm = realm

  const [visible, t] = await Promise.all([pages, translator])

  nav
    .querySelectorAll(':scope > .console-addons__section')
    .forEach((section) => section.remove())

  const groups = [...new Set(visible.map((page) => page.group ?? GROUP))]
  const active = currentRoute(visible).page

  for (const group of groups) {
    const section = document.createElement('section')
    section.className = 'pf-v5-c-nav__section console-addons__section'
    section.dataset.testid = `console-addons-nav-${group}`

    const title = document.createElement('h2')
    title.className = 'pf-v5-c-nav__section-title'
    title.textContent = t(group)

    const list = document.createElement('ul')
    list.className = 'pf-v5-c-nav__list'
    list.setAttribute('role', 'list')

    for (const page of visible.filter(
      (candidate) => (candidate.group ?? GROUP) === group,
    )) {
      const item = document.createElement('li')
      item.className = 'pf-v5-c-nav__item'

      const link = document.createElement('a')
      link.className = `pf-v5-c-nav__link${page === active ? ' pf-m-current' : ''}`
      link.href = `#/${encodeURIComponent(realm)}/${page.id}`
      link.dataset.page = page.id
      link.dataset.testid = `console-addons-nav-link-${page.id}`
      link.textContent = t(page.label)

      item.appendChild(link)
      list.appendChild(item)
    }

    section.append(title, list)
    nav.appendChild(section)
  }
}

import type { Tile } from '../../../account/components/types'
import type {
  App,
  Category,
  Client,
  Entry,
  Heading,
  Item,
  Roles,
} from './types'

const isHttps = (url?: string) => {
  try {
    return !!url && new URL(url).protocol === 'https:'
  } catch {
    return false
  }
}

export const clientName = (client: Client) =>
  client.name && !client.name.startsWith('${') ? client.name : client.clientId

export const homeUrl = (client: Client) => {
  const base = client.baseUrl
  if (!base || base.includes('${')) {
    return undefined
  }
  if (isHttps(base)) {
    return base
  }
  const root = client.rootUrl
  if (!root || root.includes('${')) {
    return undefined
  }
  const joined = `${root.replace(/\/+$/, '')}/${base.replace(/^\/+/, '')}`
  return isHttps(joined) ? joined : undefined
}

export const isCategory = (item: Item): item is Heading =>
  item.type === 'category'

export const flatten = (entries: Entry[]): Item[] => [
  ...entries.filter((entry): entry is App => entry.type !== 'category'),
  ...entries.flatMap((entry) =>
    entry.type === 'category'
      ? [
          {
            type: 'category' as const,
            id: entry.id,
            name: entry.name,
            restricted: entry.restricted,
          },
          ...(entry.apps ?? []),
        ]
      : [],
  ),
]

export const nest = (items: Item[]): Entry[] => {
  const entries: Entry[] = []
  let category: Category | undefined
  for (const item of items) {
    if (isCategory(item)) {
      category = { ...item, apps: [] }
      entries.push(category)
    } else if (category) {
      category.apps.push(item)
    } else {
      entries.push(item)
    }
  }
  return entries
}

export const sectionEnd = (items: Item[], from: number) => {
  const next = items.findIndex((item, i) => i > from && isCategory(item))
  return next === -1 ? items.length : next
}

export const endOf = (items: Item[], category: string | null) => {
  if (category === null) {
    const first = items.findIndex(isCategory)
    return first === -1 ? items.length : first
  }
  return sectionEnd(
    items,
    items.findIndex((item) => isCategory(item) && item.name === category),
  )
}

export const headingAbove = (items: Item[], index: number) => {
  for (let i = index - 1; i >= 0; i--) {
    const item = items[i]
    if (isCategory(item)) {
      return item
    }
  }
  return undefined
}

export const categoryAbove = (items: Item[], index: number) =>
  headingAbove(items, index)?.name ?? null

export const move = (
  items: Item[],
  from: number,
  count: number,
  to: number,
) => {
  const next = [...items]
  const moved = next.splice(from, count)
  next.splice(to > from ? to - count : to, 0, ...moved)
  return next
}

export const appRoleName = (id: string) => `user-app-${id}-read`

export const groupRoleName = (id: string) => `user-group-${id}-read`

export const isRestrictedGroup = (group?: Heading) =>
  !!group?.restricted && !!group.id
export const APPS_ROLE = 'user-read'

export const clientRolesOf = (app: App) =>
  app.type === 'client' ? (app.clientRoles ?? []) : []

export const access = (app: App, roles?: Roles, group?: Heading) => {
  const clientRoles = clientRolesOf(app)
  if (app.type === 'client' && clientRoles.length) {
    return clientRoles.map((role) => `${app.clientId} ${role}`).join(', ')
  }
  if (app.restricted) {
    return appRoleName(app.id)
  }
  if (group?.id && isRestrictedGroup(group)) {
    return groupRoleName(group.id)
  }
  return roles?.appsRole ?? APPS_ROLE
}

export const appRoleOf = (roles: Roles | undefined, id: string) =>
  roles?.apps.find((role) => role.id === id)

export const list = (text: string) =>
  text
    .split(',')
    .map((item) => item.trim())
    .filter((item) => item !== '')

export const optional = (text?: string) =>
  text?.trim() ? text.trim() : undefined

export const clientFor = (clients: Client[] | undefined, clientId: string) =>
  clients?.find((client) => client.clientId === clientId)

export const previewTiles = (items: Item[], clients?: Client[]): Tile[] =>
  items.flatMap((item, index): Tile[] => {
    if (isCategory(item)) {
      return []
    }
    const category = categoryAbove(items, index) ?? undefined
    if (item.type === 'custom') {
      return [{ ...item, category }]
    }
    const client = clientFor(clients, item.clientId)
    const url = client && homeUrl(client)
    if (!client || !url) {
      return []
    }
    return [
      { id: item.id, name: clientName(client), url, icon: item.icon, category },
    ]
  })

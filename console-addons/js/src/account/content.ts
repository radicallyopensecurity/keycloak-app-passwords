import type { AccountConsolePage } from '@radicallyopensecurity/keycloak-console-addons'
import { joinPath, requestUrl } from '../utils'
import { environment, modulePath, signedInPages } from './console'

type Entry = {
  label: string
  path?: string
  modulePath?: string
  children?: Entry[]
}

const entry = (page: AccountConsolePage): Entry => ({
  label: page.label,
  path: `content/${page.id}`,
  modulePath: modulePath(page),
})

const merge = (content: Entry[], extra: AccountConsolePage[]): Entry[] => {
  const menu = structuredClone(content)
  for (const page of extra) {
    if (page.index) {
      menu.unshift(entry(page))
      continue
    }

    if (!page.group) {
      menu.push(entry(page))
      continue
    }

    let group = menu.find((item) => item.children && item.label === page.group)
    if (!group) {
      group = { label: page.group, children: [] }
      menu.push(group)
    }

    group.children!.push(entry(page))
  }
  return menu
}

const contentUrl = new URL(
  joinPath(environment.resourceUrl, 'content.json'),
  location.href,
).href

export const patchContentFetch = () => {
  const stockFetch = window.fetch.bind(window)
  window.fetch = async (input, init) => {
    const response = await stockFetch(input, init)
    const url = requestUrl(input)
    if (new URL(url, location.href).href !== contentUrl || !response.ok) {
      return response
    }

    const [content, extra] = await Promise.all([
      response.clone().json(),
      signedInPages(),
    ])

    const headers = new Headers(response.headers)
    headers.delete('Content-Length')
    headers.delete('Content-Encoding')
    headers.set('Content-Type', 'application/json')

    return new Response(JSON.stringify(merge(content, extra)), {
      status: 200,
      headers,
    })
  }
}

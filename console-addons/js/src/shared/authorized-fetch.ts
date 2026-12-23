import { decodeUri, joinPath } from '../utils'
import { consoleToken } from './console-token'

type Environment = {
  serverBaseUrl: string
  realm: string
  resourceUrl: string
  clientId: string
}

const SCHEME = /^[a-z][a-z0-9+.-]*:/i

const DOT_SEGMENT = /^\.{1,2}$/
const SLASH = /[/\\]/

const hasDotSegment = (path: string) =>
  path
    .split(/[?#]/, 1)[0]
    .split(SLASH)
    .some((segment) => {
      const decoded = decodeUri(segment)
      return (
        decoded === undefined ||
        DOT_SEGMENT.test(decoded) ||
        SLASH.test(decoded)
      )
    })

const isRealmRelative = (path: string) =>
  !path.startsWith('/') && !SCHEME.test(path)

const target = (base: string, realmBase: string, path: string) => {
  if (!isRealmRelative(path)) {
    return path.startsWith('/') && !path.startsWith('//')
      ? joinPath(base, path)
      : path
  }
  return path ? joinPath(realmBase, path) : realmBase
}

export const realmPath = (realm: string) => {
  if (realm === '.' || realm === '..') {
    throw new Error(`console-addons: no realm ${realm}`)
  }
  return encodeURIComponent(realm)
}

export const authorizedFetch = (
  environment: Environment,
  base: string,
  realmBase: string,
) => {
  const origin = new URL(base, location.href).origin
  const realmPathname = new URL(realmBase, location.href).pathname

  return async (input: string, init: RequestInit = {}) => {
    const path = String(input)

    if (hasDotSegment(path)) {
      throw new Error(
        `console-addons: ${path} has a . or .. segment or an encoded slash`,
      )
    }

    const url = new URL(target(base, realmBase, path), location.href)

    if (url.origin !== origin) {
      throw new Error(
        `console-addons: the page's fetch only reaches ${origin}, not ${url.origin}`,
      )
    }

    if (
      isRealmRelative(path) &&
      url.pathname !== realmPathname &&
      !url.pathname.startsWith(`${realmPathname}/`)
    ) {
      throw new Error(
        `console-addons: ${path} leaves the realm's path ${realmPathname}`,
      )
    }

    const headers = new Headers(init.headers)
    headers.set('Authorization', `Bearer ${await consoleToken(environment)}`)

    return fetch(url, { ...init, headers })
  }
}

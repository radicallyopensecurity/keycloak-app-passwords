import type { AdminConsolePage } from '@radicallyopensecurity/keycloak-console-addons'
import { joinPath } from '../utils'
import {
  authorizedFetch,
  CLIENT_IDS,
  consoleToken,
  fetchConsolePages,
  messages,
  readEnvironment,
  realmPath,
  translate,
} from '../shared'

type AdminEnvironment = {
  serverBaseUrl: string
  adminBaseUrl: string
  realm: string
  resourceUrl: string
}

export const NAV = '.keycloak__page_nav__nav nav'
export const MAIN = 'kc-main-content-page-container'
export const GROUP = 'consoleAddons'

export const CLIENT_ID = CLIENT_IDS.admin

export const environment = readEnvironment<AdminEnvironment>()

export const tokenEnvironment = { ...environment, clientId: CLIENT_ID }

const listing = fetchConsolePages<AdminConsolePage>(environment, 'admin')

export const hasClient = listing.then(({ client }) => client)

export const pages = hasClient.then((client) =>
  client
    ? fetchConsolePages<AdminConsolePage>(environment, 'admin', () =>
        consoleToken(tokenEnvironment),
      ).then(({ pages }) => pages)
    : listing.then(({ pages }) => pages),
)

export const translator = messages(
  {
    serverBaseUrl: environment.adminBaseUrl,
    realm: environment.realm,
    locale: document.documentElement.lang || 'en',
  },
  'admin',
).then(translate)

const fetches = new Map<string, ReturnType<typeof authorizedFetch>>()

export const pageFetch = (realm: string) => {
  let fetch = fetches.get(realm)

  if (!fetch) {
    fetch = authorizedFetch(
      tokenEnvironment,
      environment.adminBaseUrl,
      joinPath(environment.adminBaseUrl, 'admin/realms', realmPath(realm)),
    )
    fetches.set(realm, fetch)
  }

  return fetch
}

const known = new Map<string, Promise<boolean | undefined>>()

export const isKnownRealm = (realm: string) => {
  let found = known.get(realm)

  if (!found) {
    found = pageFetch(realm)('')
      .then((response) => {
        if (response.status === 401) {
          known.delete(realm)
          return undefined
        }
        return response.ok
      })
      .catch(() => {
        known.delete(realm)
        return undefined
      })
    known.set(realm, found)
  }

  return found
}

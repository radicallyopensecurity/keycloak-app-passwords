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

type RealmClient = {
  fetch: ReturnType<typeof authorizedFetch>
  known?: Promise<boolean | undefined>
}

const clients = new Map<string, RealmClient>()

export const realmClient = (realm: string) => {
  let client = clients.get(realm)

  if (!client) {
    client = {
      fetch: authorizedFetch(
        tokenEnvironment,
        environment.adminBaseUrl,
        joinPath(environment.adminBaseUrl, 'admin/realms', realmPath(realm)),
      ),
    }
    clients.set(realm, client)
  }

  return client
}

export const isKnownRealm = (realm: string) => {
  const client = realmClient(realm)
  client.known ??= client
    .fetch('')
    .then((response) => {
      if (response.status === 401) {
        client.known = undefined
        return undefined
      }
      return response.ok
    })
    .catch(() => {
      client.known = undefined
      return undefined
    })

  return client.known
}

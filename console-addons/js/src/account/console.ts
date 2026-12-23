import type { AccountConsolePage } from '@radicallyopensecurity/keycloak-console-addons'
import {
  CLIENT_IDS,
  consoleToken,
  fetchConsolePages,
  readEnvironment,
} from '../shared'

export type AccountEnvironment = {
  serverBaseUrl: string
  realm: string
  resourceUrl: string
  baseUrl: string
  locale: string
}

export const CLIENT_ID = CLIENT_IDS.account

export const environment = readEnvironment<AccountEnvironment>()

const listing = fetchConsolePages<AccountConsolePage>(environment, 'account')

export const pages = listing.then(({ pages }) => pages)

export const hasClient = listing.then(({ client }) => client)

let signedIn: Promise<AccountConsolePage[]> | undefined

export const signedInPages = () => {
  signedIn ??= hasClient.then((client) =>
    client
      ? fetchConsolePages<AccountConsolePage>(environment, 'account', () =>
          consoleToken({ ...environment, clientId: CLIENT_ID }),
        ).then(({ pages }) => pages)
      : pages,
  )
  return signedIn
}

export const modulePath = (page: AccountConsolePage) =>
  `console-addons/page.js?id=${encodeURIComponent(page.id)}&v=${__BUILD__}`

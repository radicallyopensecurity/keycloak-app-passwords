import type {
  Console,
  ConsolePage,
} from '@radicallyopensecurity/keycloak-console-addons'
import { joinPath } from '../utils'

type Server = { serverBaseUrl: string; realm: string }

export type ConsolePages<T extends ConsolePage> = {
  client: boolean
  pages: T[]
}

const TOKEN_ATTEMPTS = 10
const TOKEN_RETRY_MS = 1000

const bearer = async (
  token?: () => Promise<string>,
): Promise<Record<string, string>> => {
  if (!token) {
    return {}
  }
  for (let attempt = 1; attempt <= TOKEN_ATTEMPTS; attempt += 1) {
    try {
      return { Authorization: `Bearer ${await token()}` }
    } catch {
      if (attempt < TOKEN_ATTEMPTS) {
        await new Promise((resolve) => setTimeout(resolve, TOKEN_RETRY_MS))
      }
    }
  }
  return {}
}

export const fetchConsolePages = async <T extends ConsolePage>(
  server: Server,
  console: Console,
  token?: () => Promise<string>,
): Promise<ConsolePages<T>> =>
  fetch(
    joinPath(
      server.serverBaseUrl,
      'realms',
      encodeURIComponent(server.realm),
      `console-addons/pages?console=${console}`,
    ),
    { headers: await bearer(token) },
  )
    .then((response) =>
      response.ok ? response.json() : { client: false, pages: [] },
    )
    .catch(() => ({ client: false, pages: [] }))

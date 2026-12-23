import Keycloak from 'keycloak-js'
import { joinPath } from '../utils/join-path'

type Environment = {
  realm: string
  clientId: string
  authUrl?: string
  authServerUrl?: string
  serverBaseUrl?: string
  adminBaseUrl?: string
}

declare global {
  interface Window {
    consoleAddonsInit?: (environment: Environment) => void
    consoleAddonsToken?: () => Promise<string>
  }
}

let ready: Promise<{ keycloak: Keycloak; authenticated: boolean }> | undefined

window.consoleAddonsInit = (environment) => {
  const server = [
    environment.authUrl,
    environment.authServerUrl,
    environment.serverBaseUrl,
    environment.adminBaseUrl,
  ].find((url) => url && new URL(url, location.href).origin === location.origin)
  if (!server) {
    throw new Error("console-addons: no server url of token.html's own origin")
  }

  const keycloak = new Keycloak({
    url: server,
    realm: environment.realm,
    clientId: environment.clientId,
  })

  ready ??= keycloak
    .init({
      onLoad: 'check-sso',
      silentCheckSsoRedirectUri: new URL(
        joinPath(
          server,
          'realms',
          encodeURIComponent(environment.realm),
          'console-addons/silent-check-sso',
        ),
        location.href,
      ).href,
      pkceMethod: 'S256',
      checkLoginIframe: false,
      silentCheckSsoFallback: false,
    })
    .then((authenticated) => ({ keycloak, authenticated }))
}

const signedIn = async () => {
  if (!ready) {
    throw new Error('console-addons: token.html was not initialised')
  }

  const { keycloak, authenticated } = await ready

  if (!authenticated) {
    throw new Error('console-addons: no session to sign in from')
  }

  await keycloak.updateToken(30)
  return keycloak
}

window.consoleAddonsToken = async () => (await signedIn()).token!

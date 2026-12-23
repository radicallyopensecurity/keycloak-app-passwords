import type React from 'react'
import { lazy, Suspense, useEffect, useState, type ComponentType } from 'react'
import type { AccountConsolePage } from '@radicallyopensecurity/keycloak-console-addons'
import { decodeUri, encodeSubpath, joinPath } from '../utils'
import { CLIENT_ID, environment, hasClient, signedInPages } from '../account'
import {
  authorizedFetch as pageFetch,
  loadPage,
  messages,
  MissingClient,
  realmPath,
  translate,
} from '../shared'

const id = new URL(import.meta.url).searchParams.get('id')

const page: Promise<AccountConsolePage | undefined> = signedInPages().then(
  (all) => all.find((candidate) => candidate.id === id),
)

const authorizedFetch = pageFetch(
  { ...environment, clientId: CLIENT_ID },
  environment.serverBaseUrl,
  joinPath(environment.serverBaseUrl, 'realms', realmPath(environment.realm)),
)

const subpath = () => decodeUri(location.hash.replace(/^#\/?/, '')) ?? ''
const navigate = (to: string) => {
  location.hash = to ? `/${encodeSubpath(to)}` : ''
}

const loaded = Promise.all([
  page,
  hasClient,
  messages(environment, 'account'),
]).then(async ([found, client, dictionary]) => {
  if (!found) {
    throw new Error(`console-addons: no page ${id}`)
  }

  return {
    found,
    client,
    dictionary,
    Component: client
      ? await loadPage(environment.resourceUrl, found)
      : undefined,
  }
})

const AccountMissingClient: React.FC = () => (
  <MissingClient realm={environment.realm} clientId={CLIENT_ID} />
)

const Page = lazy<ComponentType>(async () => {
  const { found, client, dictionary, Component } = await loaded

  if (!client || !Component) {
    return { default: AccountMissingClient }
  }

  const t = translate(dictionary)

  const ConsolePageHost: React.FC = () => {
    const [current, setCurrent] = useState(subpath)
    useEffect(() => {
      const update = () => setCurrent(subpath())
      window.addEventListener('hashchange', update)
      return () => window.removeEventListener('hashchange', update)
    }, [])

    return (
      <Component
        console="account"
        page={found}
        environment={environment}
        realm={environment.realm}
        fetch={authorizedFetch}
        t={t}
        subpath={current}
        navigate={navigate}
      />
    )
  }

  return { default: ConsolePageHost }
})

const ConsolePageModule: React.FC = () => (
  <Suspense fallback={null}>
    <Page />
  </Suspense>
)

export default ConsolePageModule

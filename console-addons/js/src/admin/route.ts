import type { AdminConsolePage } from '@radicallyopensecurity/keycloak-console-addons'
import { decodeUri } from '../utils'
import { environment } from './console'

export const currentRoute = (all: AdminConsolePage[]) => {
  const [realm = '', id = '', ...rest] = location.hash
    .replace(/^#\/?/, '')
    .split('/')
  const name = decodeUri(realm)

  if (
    name === undefined ||
    name.includes('/') ||
    name === '.' ||
    name === '..'
  ) {
    return { realm: environment.realm, page: undefined, subpath: '' }
  }

  const page = all.find((candidate) => candidate.id === id)
  const subpath = page ? decodeUri(rest.join('/')) : ''

  if (subpath === undefined) {
    return { realm: name || environment.realm, page: undefined, subpath: '' }
  }

  return { realm: name || environment.realm, page, subpath }
}

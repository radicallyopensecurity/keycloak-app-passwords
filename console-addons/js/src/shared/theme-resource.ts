import { joinPath } from '../utils'

// Keep asset paths consistent with the console page descriptor schema.
const ASSET_PATH = /^(?!.*\.\.)(?!.*\/\/)[A-Za-z0-9][A-Za-z0-9._/-]*$/

export const themeResource = (
  resourceUrl: string,
  path: string,
  version?: string,
) => {
  const base = new URL(resourceUrl, location.href)
  if (
    base.origin !== location.origin ||
    base.protocol !== location.protocol ||
    base.username ||
    base.password ||
    base.search ||
    base.hash ||
    !ASSET_PATH.test(path)
  ) {
    throw new Error('console-addons: invalid theme resource URL')
  }

  const url = new URL(location.origin)
  url.pathname = joinPath(base.pathname, path)
  if (version) url.searchParams.set('v', version)
  return url.href
}

import { isLoopback, joinPath } from '../utils'

declare global {
  var consoleAddonsDev: Record<string, string> | undefined
}

let warned = false

const devServer = (path: string) => {
  if (!globalThis.consoleAddonsDev || !isLoopback(location.href)) {
    return undefined
  }

  const found = Object.entries(globalThis.consoleAddonsDev).find(
    ([folder, server]) => path.startsWith(folder) && isLoopback(server),
  )

  if (found && !warned) {
    warned = true
    console.warn(
      'console-addons: development mode, pages load from their dev servers',
    )
  }
  return found
}

const versioned = (url: string, version?: string) =>
  version ? `${url}?v=${encodeURIComponent(version)}` : url

export const moduleUrl = (
  resourceUrl: string,
  module: string,
  version?: string,
) => {
  const dev = devServer(module)
  return dev
    ? joinPath(dev[1], module.slice(dev[0].length))
    : versioned(joinPath(resourceUrl, module), version)
}

export const styleUrls = (
  resourceUrl: string,
  styles: string[] = [],
  version?: string,
) => {
  return styles
    .filter((style) => !devServer(style))
    .map((style) => versioned(joinPath(resourceUrl, style), version))
}

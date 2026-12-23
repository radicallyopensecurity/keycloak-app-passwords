import { themeResource } from './theme-resource'

type Environment = {
  serverBaseUrl: string
  realm: string
  resourceUrl: string
  clientId: string
}

let frame: Promise<Window> | undefined
let element: HTMLIFrameElement | undefined

const tokenFrame = (environment: Environment) => {
  frame ??= new Promise((resolve, reject) => {
    const iframe = document.createElement('iframe')
    element = iframe

    iframe.hidden = true
    iframe.title = 'console-addons'
    iframe.src = themeResource(
      environment.resourceUrl,
      'console-addons/token.html',
      __BUILD__,
    )

    iframe.addEventListener('load', () => {
      const window = iframe.contentWindow
      if (!window?.consoleAddonsInit || !window.consoleAddonsToken) {
        reject(new Error('console-addons: token.html did not load'))
        return
      }

      try {
        window.consoleAddonsInit(environment)
        resolve(window)
      } catch (error) {
        reject(error)
      }
    })

    document.body.appendChild(iframe)
  })

  return frame
}

const TIMEOUT = 5_000

const withTimeout = <T>(promise: Promise<T>) =>
  new Promise<T>((resolve, reject) => {
    const timer = setTimeout(
      () => reject(new Error('console-addons: no token within 5 seconds')),
      TIMEOUT,
    )
    promise.then(resolve, reject).finally(() => clearTimeout(timer))
  })

const restart = () => {
  element?.remove()
  element = undefined
  frame = undefined
}

const fromFrame = async <T>(
  environment: Environment,
  read: (window: Window) => Promise<T>,
) => {
  try {
    const window = await withTimeout(tokenFrame(environment))
    return await withTimeout(read(window))
  } catch (error) {
    restart()
    throw error
  }
}

export const consoleToken = (environment: Environment) =>
  fromFrame(environment, (window) => window.consoleAddonsToken!())

import type { ComponentType } from 'react'
import type {
  ConsolePage,
  ConsolePageProps,
} from '@radicallyopensecurity/keycloak-console-addons'
import { moduleUrl, styleUrls } from './dev-server'
import { pageComponent } from './page-host'

const modules = new Map<string, Promise<ComponentType<ConsolePageProps>>>()

export const loadPage = (resourceUrl: string, page: ConsolePage) => {
  let module = modules.get(page.module)
  if (!module) {
    for (const sheet of styleUrls(resourceUrl, page.styles, page.version)) {
      const link = document.createElement('link')
      link.rel = 'stylesheet'
      link.href = sheet
      document.head.appendChild(link)
    }

    module = import(
      /* @vite-ignore */ moduleUrl(resourceUrl, page.module, page.version)
    ).then((m) => {
      const component = pageComponent(m)
      if (!component) {
        throw new Error(
          `console-addons: ${page.module} exports neither a default component nor mount`,
        )
      }
      return component
    })
    module.catch(() => modules.delete(page.module))

    modules.set(page.module, module)
  }

  return module
}

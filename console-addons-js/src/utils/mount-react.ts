import { createElement, type ComponentType, type ReactNode } from 'react'
import type { ConsolePageProps, Mount } from '../types'

type Root = { render: (node: ReactNode) => void; unmount: () => void }

export const mountReact = (
  App: ComponentType<ConsolePageProps>,
  createRoot: (element: HTMLElement) => Root,
): Mount => {
  return (element, props) => {
    const root = createRoot(element)
    root.render(createElement(App, props))

    return {
      update: (next) => root.render(createElement(App, next)),
      unmount: () => root.unmount(),
    }
  }
}

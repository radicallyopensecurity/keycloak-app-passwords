import type React from 'react'
import { useEffect, useRef, type ComponentType } from 'react'
import type {
  ConsolePageProps,
  Mount,
  Mounted,
} from '@radicallyopensecurity/keycloak-console-addons'

type PageModule = { default?: ComponentType<ConsolePageProps>; mount?: Mount }

const mountHost = (mount: Mount): ComponentType<ConsolePageProps> => {
  const MountedPage: React.FC<ConsolePageProps> = (props) => {
    const element = useRef<HTMLDivElement>(null)
    const mounted = useRef<Mounted | undefined>(undefined)
    const shown = useRef<ConsolePageProps | undefined>(undefined)

    useEffect(() => {
      shown.current = props
      mounted.current = mount(element.current!, props)

      return () => {
        mounted.current?.unmount()
        mounted.current = undefined
      }
    }, [])

    useEffect(() => {
      if (!mounted.current || shown.current === props) {
        return
      }

      shown.current = props

      if (mounted.current.update) {
        mounted.current.update(props)
      } else {
        mounted.current.unmount()
        mounted.current = mount(element.current!, props)
      }
    }, [props.realm, props.subpath, props.page.id])

    return (
      <div
        ref={element}
        className="console-addons__mount"
        style={{ display: 'flex', flexDirection: 'column', flexGrow: 1 }}
      />
    )
  }

  return MountedPage
}

const hosts = new WeakMap<Mount, ComponentType<ConsolePageProps>>()

export const pageComponent = (
  module: PageModule,
): ComponentType<ConsolePageProps> | undefined => {
  if (typeof module.mount === 'function') {
    let host = hosts.get(module.mount)

    if (!host) {
      host = mountHost(module.mount)
      hosts.set(module.mount, host)
    }

    return host
  }

  return module.default
}

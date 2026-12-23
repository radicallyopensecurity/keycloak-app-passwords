import type { ReactNode } from 'react'

export type SubpathRoutes = Record<
  string,
  (params: Record<string, string>) => ReactNode
>

export type SubpathsProps = {
  subpath: string
  routes: SubpathRoutes
  fallback?: ReactNode
}

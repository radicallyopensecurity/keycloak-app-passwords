import type React from 'react'
import type { SubpathsProps } from './types'

export const Subpaths: React.FC<SubpathsProps> = ({
  subpath,
  routes,
  fallback = null,
}) => {
  const segments = subpath.split('/').filter(Boolean)

  for (const [pattern, render] of Object.entries(routes)) {
    const parts = pattern.split('/').filter(Boolean)
    if (parts.length !== segments.length) {
      continue
    }

    const params: Record<string, string> = {}
    const matches = parts.every((part, index) => {
      if (part.startsWith(':')) {
        if (segments[index] === '.' || segments[index] === '..') {
          return false
        }

        params[part.slice(1)] = segments[index]
        return true
      }

      return part === segments[index]
    })

    if (matches) {
      return <>{render(params)}</>
    }
  }

  return <>{fallback}</>
}

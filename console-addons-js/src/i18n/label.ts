import type { Translate } from '../types'

export const label = (
  t: Translate,
  key: string,
  fallback: string,
  values?: Record<string, unknown>,
) => {
  const message = t(key, values)
  return message === key ? fallback : message
}

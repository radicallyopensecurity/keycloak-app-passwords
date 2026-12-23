import type { ConsolePageProps } from '@radicallyopensecurity/keycloak-console-addons'

export const passwordLabel = (
  t: ConsolePageProps['t'],
  item: { name: string; label?: string | null },
) => {
  if (item.label) {
    return item.label
  }

  const key = `appPasswordItem${item.name.charAt(0).toUpperCase()}${item.name.slice(1)}`
  const message = t(key)

  return message === key ? item.name : message
}

export const copyToClipboard = async (text: string) => {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    return false
  }
}

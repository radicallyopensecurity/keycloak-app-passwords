import { joinPath } from '../utils'

type Environment = { serverBaseUrl: string; realm: string; locale: string }
type Dictionary = Record<string, string>

const loaded = new Map<string, Promise<Dictionary>>()

export const messages = (
  environment: Environment,
  console: 'account' | 'admin',
) => {
  const url = joinPath(
    environment.serverBaseUrl,
    'resources',
    encodeURIComponent(environment.realm),
    console,
    encodeURIComponent(environment.locale || 'en'),
  )

  let dictionary = loaded.get(url)

  if (!dictionary) {
    dictionary = fetch(url)
      .then((response) => (response.ok ? response.json() : []))
      .then((entries: { key: string; value: string }[]) =>
        Object.fromEntries(entries.map(({ key, value }) => [key, value])),
      )
      .catch((): Dictionary => ({}))
    loaded.set(url, dictionary)
  }

  return dictionary
}

export const translate =
  (dictionary: Dictionary) => (key: string, values?: Record<string, unknown>) =>
    (dictionary[key] ?? key).replace(/{{\s*(\w+)\s*}}/g, (_match, name) =>
      String(values?.[name] ?? ''),
    )

export type Console = 'account' | 'admin'

type BaseConsolePage = {
  id: string
  label: string
  group?: string
  module: string
  styles?: string[]
  order?: number
  version?: string
}

export type AccountConsolePage = BaseConsolePage & {
  console: 'account'
  index?: boolean
}

export type AdminConsolePage = BaseConsolePage & {
  console: 'admin'
}

export type ConsolePage = AccountConsolePage | AdminConsolePage

export type ConsoleEnvironment = {
  serverBaseUrl: string
  resourceUrl: string
  realm: string
  adminBaseUrl?: string
  baseUrl?: string
  locale?: string
  [key: string]: unknown
}

export type Translate = (
  key: string,
  values?: Record<string, unknown>,
) => string

export type ConsolePageProps = {
  console: Console
  page: ConsolePage
  environment: ConsoleEnvironment
  realm: string
  fetch: (input: string, init?: RequestInit) => Promise<Response>
  t: Translate
  subpath: string
  navigate: (subpath: string) => void
}

export type Mounted = {
  update?: (props: ConsolePageProps) => void
  unmount: () => void
}

export type Mount = (element: HTMLElement, props: ConsolePageProps) => Mounted

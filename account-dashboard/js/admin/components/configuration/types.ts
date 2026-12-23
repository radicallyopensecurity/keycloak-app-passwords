import type { Settings } from '../../../account/components/types'

type AppBase = { id: string; icon?: string; restricted?: boolean }

type CustomApp = AppBase & {
  type: 'custom'
  name: string
  url: string
  description?: string
}

type ClientApp = AppBase & {
  type: 'client'
  clientId: string
  clientRoles?: string[]
}

export type App = CustomApp | ClientApp

export type Category = {
  type: 'category'
  id?: string
  name: string
  restricted?: boolean
  apps: App[]
}

export type Entry = App | Category

export type Config = {
  version: number
  enabled?: boolean
  settings?: Settings
  apps: Entry[]
}

export type Client = {
  id: string
  clientId: string
  name?: string
  baseUrl?: string
  rootUrl?: string
}

export type AppRole = {
  id: string
  role: string | null
  groups: number
  users: number
}

export type Roles = {
  write: boolean
  appsRole: string
  apps: AppRole[]
}

export type Heading = {
  type: 'category'
  id?: string
  name: string
  restricted?: boolean
}

export type Item = App | Heading

export type View = 'table' | 'preview'

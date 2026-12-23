import type { ConsolePageProps, Translate } from '../../types'

export type AvailableRole = {
  name: string
  description?: string
}

export type CustomRole = {
  name: string
  description?: string
  roles: string[]
  grants?: Record<string, string[]>
}

export type GrantItem = {
  id: string
  label?: string
}

export type GrantKind = {
  kind: string
  label?: string
  items: GrantItem[]
}

export type CustomRoles = {
  write: boolean
  available: AvailableRole[]
  roles: CustomRole[]
  grants?: GrantKind[]
}

export type CustomRolesTabProps = {
  t: Translate
  fetch: ConsolePageProps['fetch']
  clientId: string
  'data-testid'?: string
}

export type CustomRoleModalProps = {
  t: Translate
  role?: CustomRole
  available: AvailableRole[]
  grants: GrantKind[]
  onSave: (role: CustomRole) => Promise<boolean>
  onClose: () => void
  'data-testid'?: string
}

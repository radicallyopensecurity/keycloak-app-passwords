export type Password = {
  password: string
  created: string
  label?: string
  length?: number
  renamedFrom?: string
}

export type Config = {
  version: number
  enabled?: boolean
  passwords: Password[]
}

export type PasswordRole = {
  password: string
  roles: string[]
}

export type Roles = {
  write: boolean
  client: boolean
  passwords: PasswordRole[]
}

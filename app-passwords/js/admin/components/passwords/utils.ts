import type { Password, Roles } from './types'

export const DEFAULT_LENGTH = 32

export const move = <T>(items: T[], from: number, to: number) => {
  const next = [...items]
  const [moved] = next.splice(from, 1)
  next.splice(to, 0, moved)
  return next
}

export const roleOf = (roles: Roles | undefined, password: string) =>
  roles?.passwords.find((role) => role.password === password)

export const optional = (text: string) => text.trim() || undefined

export const missingAttributes = (
  password: Password,
  declared?: Set<string>,
) =>
  declared
    ? [password.password, password.created].filter(
        (name) => !declared.has(name),
      )
    : []

export const isUndeclared = (name: string, declared?: Set<string>) =>
  !!declared && name.trim() !== '' && !declared.has(name.trim())

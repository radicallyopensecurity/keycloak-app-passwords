import type { ConsolePageProps } from '../../types'

export type UserSummary = {
  id: string
  username: string
  email?: string
  firstName?: string
  lastName?: string
}

export type UserSelectProps = Pick<
  ConsolePageProps,
  't' | 'fetch' | 'realm'
> & {
  id: string
  user?: UserSummary
  onChange: (user?: UserSummary) => void
  placeholder?: string
  'data-testid'?: string
}

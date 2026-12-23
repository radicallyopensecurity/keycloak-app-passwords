import type { ReactNode } from 'react'
import type { Translate } from '../../types'

export type ListToolbarAction = {
  label: string
  onClick: () => void
  testId?: string
}

export type ListToolbarProps = {
  t: Translate
  placeholder: string
  filter?: ReactNode
  pagination?: ReactNode
  actions?: ListToolbarAction[]
  onSearch: (search: string) => void
  onRefresh?: () => void
  isLoading?: boolean
  'data-testid'?: string
}

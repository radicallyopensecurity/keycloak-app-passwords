import type { ReactNode } from 'react'
import type { Translate } from '../../types'

export type ViewHeaderProps = {
  t: Translate
  title: ReactNode
  description?: ReactNode
  helpUrl?: string
  enabled?: {
    id?: string
    isChecked: boolean
    onChange: (on: boolean) => void
    isDisabled?: boolean
  }
  'data-testid'?: string
}

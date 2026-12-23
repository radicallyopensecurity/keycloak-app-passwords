import type { ReactNode } from 'react'
import type { Translate } from '../../types'

export type DeleteModalProps = {
  t: Translate
  isOpen: boolean
  title: ReactNode
  description: ReactNode
  confirmLabel?: string
  onConfirm: () => void
  onClose: () => void
  'data-testid'?: string
}

import type { Translate } from '../../types'

export type CreateClientModalProps = {
  t: Translate
  isOpen: boolean
  clientId: string
  onConfirm: () => void
  onClose: () => void
  'data-testid'?: string
}

export type KeepClientNoticeProps = {
  t: Translate
  clientId: string
  'data-testid'?: string
}

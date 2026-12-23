import type { Translate } from '../../types'

export type SettingsFooterProps = {
  t: Translate
  onSave: () => void
  onRevert: () => void
  saveLabel?: string
  revertLabel?: string
  'data-testid'?: string
}

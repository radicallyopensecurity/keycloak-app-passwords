import type { Translate } from '../../types'

export type JsonEditorTabProps<T> = {
  t: Translate
  value: T
  onSave: (value: T) => void
  onInvalid: (message: string) => void
  code?: string
  onCodeChange?: (code: string | undefined) => void
  'aria-label'?: string
  saveLabel?: string
  revertLabel?: string
  readOnly?: boolean
  'data-testid'?: string
}

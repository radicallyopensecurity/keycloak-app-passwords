import type { Translate } from '../../types'

export type MultiSelectProps = {
  t: Translate
  id: string
  options: string[]
  selections: string[]
  onChange: (selections: string[]) => void
  isCreatable?: boolean
  placeholder?: string
  'data-testid'?: string
}

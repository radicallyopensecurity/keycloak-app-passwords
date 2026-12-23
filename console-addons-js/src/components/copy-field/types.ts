import type { Translate } from '../../types'

export type CopyButtonProps = {
  t: Translate
  value: string
  'data-testid'?: string
}

export type CopyFieldProps = {
  t: Translate
  id: string
  value: string
  'data-testid'?: string
}

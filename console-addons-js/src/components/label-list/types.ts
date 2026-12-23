import type { Translate } from '../../types'

export type LabelListProps = {
  t: Translate
  labels: string[]
  max?: number
  'data-testid'?: string
}

import { Button, Label } from '@patternfly/react-core'
import type React from 'react'
import { useState } from 'react'
import { label } from '../../i18n'
import type { LabelListProps } from './types'

export const LabelList: React.FC<LabelListProps> = ({
  t,
  labels,
  max = 3,
  'data-testid': testId = 'label-list',
}) => {
  const [open, setOpen] = useState(false)
  const shown = open ? labels : labels.slice(0, max)
  const hidden = labels.length - max

  return (
    <span
      className="pf-v5-u-display-inline-flex pf-v5-u-flex-wrap pf-v5-u-align-items-center"
      style={{ gap: 'var(--pf-v5-global--spacer--xs)' }}
      data-testid={testId}
    >
      {shown.map((name) => (
        <Label key={name} isCompact>
          {name}
        </Label>
      ))}
      {hidden > 0 && (
        <Button
          variant="link"
          isInline
          style={{ fontSize: 'var(--pf-v5-global--FontSize--sm)' }}
          data-testid={`${testId}-toggle`}
          onClick={() => setOpen(!open)}
        >
          {open
            ? label(t, 'showLess', 'Show less')
            : label(t, 'showMore', `${hidden} more`, { count: hidden })}
        </Button>
      )}
    </span>
  )
}

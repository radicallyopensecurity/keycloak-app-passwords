import { Icon, Popover } from '@patternfly/react-core'
import { HelpIcon } from '@patternfly/react-icons'
import type React from 'react'
import type { HelpItemProps } from './types'

export const HelpItem: React.FC<HelpItemProps> = ({
  helpText,
  label,
  'data-testid': testId = 'help-item',
}) => (
  <Popover bodyContent={helpText}>
    <button
      type="button"
      aria-label={label}
      data-testid={testId}
      className="pf-v5-c-form__group-label-help"
      onClick={(event) => event.preventDefault()}
    >
      <Icon isInline>
        <HelpIcon />
      </Icon>
    </button>
  </Popover>
)

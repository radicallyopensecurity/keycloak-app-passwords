import { Tooltip } from '@patternfly/react-core'
import { ExclamationCircleIcon } from '@patternfly/react-icons'
import type React from 'react'
import './problem-icon.css'

type ProblemIconProps = { reason?: string; testId: string }

export const ProblemIcon: React.FC<ProblemIconProps> = ({ reason, testId }) => {
  if (!reason) {
    return null
  }

  return (
    <Tooltip content={reason}>
      <ExclamationCircleIcon
        className="app-passwords__problem"
        aria-label={reason}
        data-testid={testId}
        tabIndex={0}
      />
    </Tooltip>
  )
}

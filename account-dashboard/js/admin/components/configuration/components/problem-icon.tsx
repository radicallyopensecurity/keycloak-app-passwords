import { Tooltip } from '@patternfly/react-core'
import { ExclamationCircleIcon } from '@patternfly/react-icons'
import type React from 'react'
import './problem-icon.css'

type ProblemIconProps = { reason?: string }

export const ProblemIcon: React.FC<ProblemIconProps> = ({ reason }) => {
  if (!reason) {
    return null
  }

  return (
    <Tooltip content={reason}>
      <ExclamationCircleIcon
        className="account-dashboard__problem"
        aria-label={reason}
        tabIndex={0}
      />
    </Tooltip>
  )
}

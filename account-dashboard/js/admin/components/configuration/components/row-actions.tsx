import { Button, Tooltip } from '@patternfly/react-core'
import type React from 'react'

type RowAction = {
  label: string
  icon: React.ReactNode
  onClick: () => void
  testId?: string
}

type RowActionsProps = { actions: RowAction[] }

export const RowActions: React.FC<RowActionsProps> = ({ actions }) => (
  <td className="pf-v5-c-table__td pf-v5-c-table__action" role="gridcell">
    <div className="pf-v5-u-display-flex pf-v5-u-flex-nowrap pf-v5-u-justify-content-flex-end">
      {actions.map((action) => (
        <Tooltip key={action.label} content={action.label}>
          <Button
            variant="plain"
            aria-label={action.label}
            data-testid={action.testId}
            onClick={action.onClick}
          >
            {action.icon}
          </Button>
        </Tooltip>
      ))}
    </div>
  </td>
)

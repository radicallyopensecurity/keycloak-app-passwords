import { Button, Label } from '@patternfly/react-core'
import {
  AngleDownIcon,
  AngleRightIcon,
  FolderIcon,
  PencilAltIcon,
  TrashIcon,
} from '@patternfly/react-icons'
import type { ConsolePageProps } from '@radicallyopensecurity/keycloak-console-addons'
import type { RowDragProps } from '@radicallyopensecurity/keycloak-console-addons/components'
import type React from 'react'
import { testIdPart } from '../../../../account/components/utils'
import type { Heading } from '../types'
import { DragHandle } from './drag-handle'
import { RowActions } from './row-actions'

type CategoryRowProps = Pick<ConsolePageProps, 't'> & {
  category: Heading
  open: boolean
  drag?: RowDragProps
  onToggle: () => void
  onEdit: () => void
  onDelete: () => void
}

export const CategoryRow: React.FC<CategoryRowProps> = ({
  category,
  open,
  drag,
  onToggle,
  onEdit,
  onDelete,
  t,
}) => {
  const testId = `account-dashboard-group-${testIdPart(category.name)}`

  return (
    <tr {...drag} data-testid={`${testId}-row`}>
      {drag && <DragHandle t={t} />}

      <td className="pf-v5-c-table__td" role="gridcell">
        <span className="account-dashboard__name">
          <Button
            variant="plain"
            aria-expanded={open}
            aria-label={category.name}
            data-testid={`${testId}-toggle`}
            onClick={onToggle}
          >
            {open ? <AngleDownIcon /> : <AngleRightIcon />}
          </Button>

          <span
            className="account-dashboard__label"
            data-testid={`${testId}-kind`}
          >
            <Label color="green" icon={<FolderIcon />}>
              {t('accountDashboardLabelGroup')}
            </Label>
          </span>

          <strong>{category.name}</strong>
        </span>
      </td>

      <td className="pf-v5-c-table__td" role="gridcell" />

      <td className="pf-v5-c-table__td" role="gridcell" />

      <td className="pf-v5-c-table__td" role="gridcell" />

      {drag && (
        <RowActions
          actions={[
            {
              label: t('accountDashboardEdit'),
              icon: <PencilAltIcon />,
              onClick: onEdit,
              testId: `${testId}-edit`,
            },
            {
              label: t('accountDashboardRemove'),
              icon: <TrashIcon />,
              onClick: onDelete,
              testId: `${testId}-delete`,
            },
          ]}
        />
      )}
    </tr>
  )
}

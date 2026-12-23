import { PencilAltIcon, TrashIcon } from '@patternfly/react-icons'
import type { ConsolePageProps } from '@radicallyopensecurity/keycloak-console-addons'
import {
  LabelList,
  type RowDragProps,
} from '@radicallyopensecurity/keycloak-console-addons/components'
import type React from 'react'
import type { Password, PasswordRole } from '../types'
import { DEFAULT_LENGTH, missingAttributes } from '../utils'
import { DragHandle } from './drag-handle'
import { ProblemIcon } from './problem-icon'
import { RowActions } from './row-actions'

type PasswordRowProps = Pick<ConsolePageProps, 't'> & {
  password: Password
  role?: PasswordRole
  declared?: Set<string>
  drag?: RowDragProps
  onEdit: () => void
  onDelete: () => void
}

export const PasswordRow: React.FC<PasswordRowProps> = ({
  password,
  role,
  declared,
  drag,
  onEdit,
  onDelete,
  t,
}) => {
  const missing = missingAttributes(password, declared)
  const reason = missing.length
    ? t('appPasswordSettingsMissing', { attributes: missing.join(', ') })
    : undefined

  const testId = `app-passwords-password-row-${password.password}`

  return (
    <tr {...drag} data-testid={testId}>
      {drag && <DragHandle t={t} />}

      <td
        className="pf-v5-c-table__td"
        role="gridcell"
        data-testid={`${testId}-name`}
      >
        <span className="app-passwords__name">
          <ProblemIcon reason={reason} testId={`${testId}-problem`} />
          {password.label || password.password}
        </span>
      </td>

      <td
        className="pf-v5-c-table__td"
        role="gridcell"
        data-testid={`${testId}-attribute`}
      >
        {password.password}
      </td>

      <td
        className="pf-v5-c-table__td"
        role="gridcell"
        data-testid={`${testId}-length`}
      >
        {password.length ?? DEFAULT_LENGTH}
      </td>

      <td
        className="pf-v5-c-table__td"
        role="gridcell"
        data-testid={`${testId}-access`}
      >
        <LabelList
          t={t}
          labels={role?.roles ?? []}
          data-testid={`${testId}-roles`}
        />
      </td>

      {drag && (
        <RowActions
          actions={[
            {
              label: t('appPasswordSettingsEdit'),
              icon: <PencilAltIcon />,
              testId: `${testId}-edit`,
              onClick: onEdit,
            },
            {
              label: t('appPasswordSettingsRemove'),
              icon: <TrashIcon />,
              testId: `${testId}-remove`,
              onClick: onDelete,
            },
          ]}
        />
      )}
    </tr>
  )
}

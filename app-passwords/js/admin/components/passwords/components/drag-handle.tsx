import { GripVerticalIcon } from '@patternfly/react-icons'
import type { ConsolePageProps } from '@radicallyopensecurity/keycloak-console-addons'
import type React from 'react'

type DragHandleProps = Pick<ConsolePageProps, 't'>

export const DragHandle: React.FC<DragHandleProps> = ({ t }) => (
  <td className="pf-v5-c-table__td pf-v5-c-table__draggable" role="gridcell">
    <button
      className="pf-v5-c-button pf-m-plain"
      type="button"
      aria-label={t('appPasswordSettingsDrag')}
    >
      <GripVerticalIcon />
    </button>
  </td>
)

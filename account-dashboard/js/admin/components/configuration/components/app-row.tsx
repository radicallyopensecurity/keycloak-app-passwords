import { Button, Label } from '@patternfly/react-core'
import {
  AngleDownIcon,
  CogIcon,
  KeyIcon,
  PencilAltIcon,
  PuzzlePieceIcon,
  TrashIcon,
} from '@patternfly/react-icons'
import type { ConsolePageProps } from '@radicallyopensecurity/keycloak-console-addons'
import type { RowDragProps } from '@radicallyopensecurity/keycloak-console-addons/components'
import type React from 'react'
import { AppIcon } from '../../../../account/components/app-icon'
import type { App, Client, Heading, Roles } from '../types'
import { access, clientFor, clientName, homeUrl } from '../utils'
import { DragHandle } from './drag-handle'
import { ProblemIcon } from './problem-icon'
import { RowActions } from './row-actions'

type AppRowProps = Pick<ConsolePageProps, 't' | 'realm'> & {
  app: App
  clients?: Client[]
  roles?: Roles
  group?: Heading
  nested: boolean
  drag?: RowDragProps
  onEdit: () => void
  onDelete: () => void
}

export const AppRow: React.FC<AppRowProps> = ({
  app,
  clients,
  roles,
  group,
  nested,
  drag,
  onEdit,
  onDelete,
  t,
  realm,
}) => {
  const client =
    app.type === 'client' ? clientFor(clients, app.clientId) : undefined
  const clientLabel = client ? clientName(client) : undefined
  const name = app.type === 'custom' ? app.name : (clientLabel ?? app.clientId)
  const url = app.type === 'custom' ? app.url : client && homeUrl(client)

  const missingClient =
    app.type === 'client' && clients && !client
      ? t('accountDashboardClientMissing', { clientId: app.clientId })
      : undefined

  const missingName =
    app.type === 'client' &&
    client &&
    (!client.name || client.name.startsWith('${'))
      ? t('accountDashboardNoName')
      : undefined

  const missingUrl =
    app.type === 'client' && client && !url
      ? t('accountDashboardNoUrl')
      : undefined

  const testId = `account-dashboard-app-${app.id}`

  const goToClient = client
    ? [
        {
          label: t('accountDashboardGoToClient'),
          icon: <CogIcon />,
          testId: `${testId}-client`,
          onClick: () => {
            location.hash = `/${encodeURIComponent(realm)}/clients/${client.id}/settings`
          },
        },
      ]
    : []

  return (
    <tr {...drag} data-testid={`${testId}-row`}>
      {drag && <DragHandle t={t} />}

      <td className="pf-v5-c-table__td" role="gridcell">
        <span className="account-dashboard__name">
          {nested && (
            <Button
              variant="plain"
              aria-hidden
              tabIndex={-1}
              style={{
                visibility: 'hidden',
                marginInlineStart: 'var(--pf-v5-global--spacer--lg)',
              }}
            >
              <AngleDownIcon />
            </Button>
          )}
          <span
            className="account-dashboard__label"
            data-testid={`${testId}-kind`}
          >
            {app.type === 'client' ? (
              <Label color="blue" icon={<KeyIcon />}>
                {t('accountDashboardLabelClient')}
              </Label>
            ) : (
              <Label color="gold" icon={<PuzzlePieceIcon />}>
                {t('accountDashboardLabelCustom')}
              </Label>
            )}
          </span>
          <AppIcon name={name} icon={app.icon} small />
          {name}
          <ProblemIcon reason={missingClient ?? missingName} />
        </span>
      </td>

      <td className="pf-v5-c-table__td" role="gridcell">
        {app.id}
      </td>

      <td className="pf-v5-c-table__td account-dashboard__url" role="gridcell">
        <span className="account-dashboard__name">
          {url}
          <ProblemIcon reason={missingClient ?? missingUrl} />
        </span>
      </td>

      <td
        className="pf-v5-c-table__td"
        role="gridcell"
        data-testid={`${testId}-access`}
      >
        {access(app, roles, group)}
      </td>

      {drag && (
        <RowActions
          actions={[
            ...goToClient,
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

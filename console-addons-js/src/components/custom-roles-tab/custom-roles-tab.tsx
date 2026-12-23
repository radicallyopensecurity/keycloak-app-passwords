import {
  Button,
  EmptyState,
  EmptyStateBody,
  PageSection,
  Spinner,
  Toolbar,
  ToolbarContent,
  ToolbarItem,
  Tooltip,
} from '@patternfly/react-core'
import { PencilAltIcon, TrashIcon } from '@patternfly/react-icons'
import type React from 'react'
import { useState } from 'react'
import { usePageData } from '../../hooks'
import { label } from '../../i18n'
import { encodePath } from '../../utils/encode-path'
import { useAlerts } from '../alerts'
import { DeleteModal } from '../delete-modal'
import { LabelList } from '../label-list'
import { CustomRoleModal } from './custom-role-modal'
import type { CustomRole, CustomRoles, CustomRolesTabProps } from './types'

export const CustomRolesTab: React.FC<CustomRolesTabProps> = ({
  t,
  fetch,
  clientId,
  'data-testid': testId = 'custom-roles',
}) => {
  const path = encodePath`console-addons/custom-roles/${clientId}`
  const { data, error, status, loading, reload } = usePageData<CustomRoles>(
    fetch,
    path,
  )
  const { addAlert } = useAlerts()

  const rolePath = (role: CustomRole) =>
    encodePath`console-addons/custom-roles/${clientId}/${role.name}`

  const [editing, setEditing] = useState<CustomRole>()
  const [creating, setCreating] = useState(false)
  const [deleting, setDeleting] = useState<CustomRole>()

  const failed = async (response: Response) => {
    const body = await response.json().catch(() => ({}))
    addAlert(
      `${label(t, 'customRoleSaveError', 'Could not save the custom role')}: ${body.error ?? response.status}`,
      'danger',
    )
  }

  const save = async (role: CustomRole) => {
    const response = await fetch(editing ? rolePath(role) : path, {
      method: editing ? 'PUT' : 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(role),
    })

    if (!response.ok) {
      await failed(response)
      return false
    }

    addAlert(label(t, 'customRoleSaved', 'Custom role saved'), 'success')
    reload()
    return true
  }

  const remove = async (role: CustomRole) => {
    setDeleting(undefined)
    const response = await fetch(rolePath(role), {
      method: 'DELETE',
    })

    if (!response.ok) {
      await failed(response)
      return
    }

    addAlert(label(t, 'customRoleDeleted', 'Custom role deleted'), 'success')
    reload()
  }

  if (status === 404) {
    return (
      <PageSection variant="light">
        <EmptyState data-testid={`${testId}-no-client`}>
          <EmptyStateBody>
            {label(
              t,
              'customRolesNoClient',
              'Enable the extension to manage its roles.',
            )}
          </EmptyStateBody>
        </EmptyState>
      </PageSection>
    )
  }

  if (loading || error || !data) {
    return (
      <PageSection variant="light">
        {loading ? (
          <Spinner data-testid={`${testId}-loading`} />
        ) : (
          label(t, 'customRolesLoadError', 'Could not load the custom roles')
        )}
      </PageSection>
    )
  }

  const write = data.write
  const grants = data.grants ?? []

  const grantLabels = (role: CustomRole) =>
    grants.flatMap((kind) =>
      kind.items
        .filter((item) => role.grants?.[kind.kind]?.includes(item.id))
        .map((item) => item.label ?? item.id),
    )

  return (
    <PageSection variant="light">
      {write && (
        <Toolbar>
          <ToolbarContent>
            <ToolbarItem>
              <Button
                variant="primary"
                data-testid={`${testId}-create`}
                onClick={() => setCreating(true)}
              >
                {label(t, 'customRoleCreate', 'New custom role')}
              </Button>
            </ToolbarItem>
          </ToolbarContent>
        </Toolbar>
      )}

      {data.roles.length === 0 ? (
        <EmptyState data-testid={`${testId}-empty`}>
          <EmptyStateBody>
            {label(t, 'customRolesEmpty', 'No custom roles yet.')}
          </EmptyStateBody>
        </EmptyState>
      ) : (
        <table
          className="pf-v5-c-table pf-m-grid-md pf-m-compact"
          role="grid"
          data-testid={testId}
        >
          <thead className="pf-v5-c-table__thead">
            <tr className="pf-v5-c-table__tr">
              <th className="pf-v5-c-table__th">
                {label(t, 'customRoleName', 'Name')}
              </th>
              <th className="pf-v5-c-table__th">
                {label(t, 'customRoleDescription', 'Description')}
              </th>
              <th className="pf-v5-c-table__th">
                {label(t, 'customRoleRoles', 'Roles')}
              </th>
              {grants.length > 0 && (
                <th className="pf-v5-c-table__th">
                  {label(t, 'customRoleGrants', 'Grants')}
                </th>
              )}
              {write && <td className="pf-v5-c-table__td" />}
            </tr>
          </thead>

          <tbody className="pf-v5-c-table__tbody">
            {data.roles.map((role) => (
              <tr
                key={role.name}
                className="pf-v5-c-table__tr"
                data-testid={`${testId}-row-${role.name}`}
              >
                <td className="pf-v5-c-table__td" role="gridcell">
                  {role.name}
                </td>
                <td className="pf-v5-c-table__td" role="gridcell">
                  {role.description}
                </td>
                <td className="pf-v5-c-table__td" role="gridcell">
                  <LabelList
                    t={t}
                    labels={role.roles}
                    data-testid={`${testId}-roles-${role.name}`}
                  />
                </td>
                {grants.length > 0 && (
                  <td className="pf-v5-c-table__td" role="gridcell">
                    <LabelList
                      t={t}
                      labels={grantLabels(role)}
                      data-testid={`${testId}-grants-${role.name}`}
                    />
                  </td>
                )}
                {write && (
                  <td
                    className="pf-v5-c-table__td pf-v5-c-table__action"
                    role="gridcell"
                  >
                    <div className="pf-v5-u-display-flex pf-v5-u-flex-nowrap pf-v5-u-justify-content-flex-end">
                      <Tooltip content={label(t, 'edit', 'Edit')}>
                        <Button
                          variant="plain"
                          aria-label={label(t, 'edit', 'Edit')}
                          data-testid={`${testId}-edit-${role.name}`}
                          onClick={() => setEditing(role)}
                        >
                          <PencilAltIcon />
                        </Button>
                      </Tooltip>
                      <Tooltip content={label(t, 'remove', 'Remove')}>
                        <Button
                          variant="plain"
                          aria-label={label(t, 'remove', 'Remove')}
                          data-testid={`${testId}-delete-${role.name}`}
                          onClick={() => setDeleting(role)}
                        >
                          <TrashIcon />
                        </Button>
                      </Tooltip>
                    </div>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      )}

      {(creating || editing) && (
        <CustomRoleModal
          t={t}
          role={editing}
          available={data.available}
          grants={grants}
          onSave={save}
          onClose={() => {
            setCreating(false)
            setEditing(undefined)
          }}
        />
      )}

      <DeleteModal
        t={t}
        isOpen={deleting !== undefined}
        title={label(t, 'customRoleDeleteTitle', 'Delete custom role?')}
        description={label(
          t,
          'customRoleDeleteDescription',
          `${deleting?.name} is removed from every group and user that has it.`,
          { name: deleting?.name },
        )}
        confirmLabel={label(t, 'delete', 'Delete')}
        data-testid={`${testId}-delete-modal`}
        onConfirm={() => deleting && void remove(deleting)}
        onClose={() => setDeleting(undefined)}
      />
    </PageSection>
  )
}

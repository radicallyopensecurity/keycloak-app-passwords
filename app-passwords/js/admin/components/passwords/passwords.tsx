import { Alert, PageSection } from '@patternfly/react-core'
import type { ConsolePageProps } from '@radicallyopensecurity/keycloak-console-addons'
import { usePageData } from '@radicallyopensecurity/keycloak-console-addons'
import {
  DeleteModal,
  useRowDrag,
} from '@radicallyopensecurity/keycloak-console-addons/components'
import type React from 'react'
import { useMemo, useState } from 'react'
import { PasswordModal } from './components/password-modal'
import { PasswordRow } from './components/password-row'
import { PasswordsTable } from './components/passwords-table'
import { PasswordsToolbar } from './components/passwords-toolbar'
import type { Config, Password, Roles } from './types'
import { move, roleOf } from './utils'

type Editing = { index?: number }

type UserProfile = { attributes?: { name: string }[] }

type PasswordsProps = Pick<ConsolePageProps, 't' | 'fetch'> & {
  config: Config
  roles?: Roles
  save: (config: Config) => Promise<boolean>
}

export const Passwords: React.FC<PasswordsProps> = ({
  config,
  roles,
  save,
  t,
  fetch,
}) => {
  const passwords = config.passwords
  const write = roles?.write ?? false
  const { data: profile, status } = usePageData<UserProfile>(
    fetch,
    `users/profile`,
  )
  const declared = useMemo(
    () =>
      profile?.attributes
        ? new Set(profile.attributes.map((attribute) => attribute.name))
        : undefined,
    [profile],
  )
  const [editing, setEditing] = useState<Editing>()
  const [deleting, setDeleting] = useState<number>()

  const savePasswords = (next: Password[]) =>
    save({ ...config, passwords: next })
  const drag = useRowDrag({
    onMove: (dragged, target) =>
      void savePasswords(move(passwords, dragged, target)),
    dropClassName: 'app-passwords__drop',
  })

  const saveEdit = async (next: Password[]) => {
    setEditing(undefined)
    await savePasswords(next)
  }

  const confirmDelete = () => {
    if (deleting === undefined) {
      return
    }

    setDeleting(undefined)
    void savePasswords(passwords.filter((_password, i) => i !== deleting))
  }

  const deletingRole =
    deleting === undefined
      ? undefined
      : roleOf(roles, passwords[deleting].password)

  return (
    <PageSection variant="light">
      {status === 403 && (
        <Alert
          variant="warning"
          isInline
          data-testid="app-passwords-profile-forbidden"
          title={t('appPasswordSettingsProfileForbidden')}
          className="pf-v5-u-mb-md"
        />
      )}

      {write && <PasswordsToolbar onAdd={() => setEditing({})} t={t} />}

      <PasswordsTable t={t} write={write}>
        {passwords.map((password, index) => (
          <PasswordRow
            key={`${password.password}-${index}`}
            password={password}
            role={roleOf(roles, password.password)}
            declared={declared}
            drag={write ? drag(index) : undefined}
            onEdit={() => setEditing({ index })}
            onDelete={() => setDeleting(index)}
            t={t}
          />
        ))}
      </PasswordsTable>

      {editing && (
        <PasswordModal
          t={t}
          passwords={passwords}
          declared={declared}
          index={editing.index}
          onClose={() => setEditing(undefined)}
          onSave={(next) => void saveEdit(next)}
        />
      )}

      <DeleteModal
        t={t}
        isOpen={deleting !== undefined}
        title={t('appPasswordSettingsDeleteTitle')}
        description={
          deletingRole?.roles.length
            ? `${t('appPasswordSettingsDeleteDescription')} ${t(
                'appPasswordSettingsDeleteRole',
                { roles: deletingRole.roles.join(', ') },
              )}`
            : t('appPasswordSettingsDeleteDescription')
        }
        confirmLabel={t('appPasswordSettingsRemove')}
        data-testid="app-passwords-delete-modal"
        onConfirm={confirmDelete}
        onClose={() => setDeleting(undefined)}
      />
    </PageSection>
  )
}

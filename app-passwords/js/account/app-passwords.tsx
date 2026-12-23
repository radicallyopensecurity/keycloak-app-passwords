import { Alert, DataList, Text } from '@patternfly/react-core'
import {
  usePageData,
  type ConsolePageProps,
} from '@radicallyopensecurity/keycloak-console-addons'
import { PageFrame } from '@radicallyopensecurity/keycloak-console-addons/components'
import type React from 'react'
import { useState } from 'react'
import { ConfirmModal } from './components/confirm-modal'
import { PasswordRow } from './components/password-row'
import type { AppPassword, Confirm, Generated } from './components/types'
import { passwordLabel } from './components/utils'

const AppPasswordsPage: React.FC<ConsolePageProps> = ({ fetch, t }) => {
  const path = 'app-password'
  const { data, error, loading, reload } = usePageData<AppPassword[]>(
    fetch,
    path,
  )
  const [generated, setGenerated] = useState<Generated>()
  const [confirm, setConfirm] = useState<Confirm>()
  const [failed, setFailed] = useState<string>()

  const send = async (name: string, method: 'POST' | 'DELETE') => {
    setFailed(undefined)
    const response = await fetch(path, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name }),
    })

    if (!response.ok) {
      setFailed(t('appPasswordActionError'))
      return
    }

    setGenerated(method === 'POST' ? await response.json() : undefined)
    reload()
  }

  const run = (next: Confirm) => {
    setConfirm(undefined)
    void send(next.name, next.action === 'delete' ? 'DELETE' : 'POST')
  }

  const none = error?.message.startsWith('403')
  const confirmLabel =
    confirm &&
    passwordLabel(t, {
      name: confirm.name,
      label: data?.find((item) => item.name === confirm.name)?.label,
    })

  return (
    <PageFrame
      title={t('appPasswords')}
      description={t('appPasswordsDescription')}
      loading={loading && !data}
      error={error && !none && t('appPasswordLoadError')}
    >
      {none && (
        <Text data-testid="app-passwords-none">{t('appPasswordsNone')}</Text>
      )}

      {failed && (
        <Alert
          className="pf-v5-u-mb-md"
          data-testid="app-passwords-error"
          variant="danger"
          isInline
          title={failed}
        />
      )}

      <DataList aria-label={t('appPasswords')} data-testid="app-passwords-list">
        {(data ?? []).map((item) => (
          <PasswordRow
            key={item.name}
            item={item}
            generated={generated}
            onGenerate={() => void send(item.name, 'POST')}
            onRegenerate={() =>
              setConfirm({ name: item.name, action: 'regenerate' })
            }
            onDelete={() => setConfirm({ name: item.name, action: 'delete' })}
            onClearGenerated={() => setGenerated(undefined)}
            t={t}
          />
        ))}
      </DataList>

      <ConfirmModal
        confirm={confirm}
        label={confirmLabel}
        onConfirm={run}
        onClose={() => setConfirm(undefined)}
        t={t}
      />
    </PageFrame>
  )
}

export default AppPasswordsPage

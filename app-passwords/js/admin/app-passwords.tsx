import {
  Alert,
  Button,
  Modal,
  ModalVariant,
  PageSection,
  Spinner,
  Tab,
  Tabs,
  TabsComponent,
  TabTitleText,
} from '@patternfly/react-core'
import {
  usePageData,
  type ConsolePageProps,
} from '@radicallyopensecurity/keycloak-console-addons'
import {
  AlertsProvider,
  CreateClientModal,
  CustomRolesTab,
  isClientMissing,
  JsonEditorTab,
  KeepClientNotice,
  useAlerts,
  ViewHeader,
  withCreateClient,
} from '@radicallyopensecurity/keycloak-console-addons/components'
import type React from 'react'
import { useEffect, useState } from 'react'
import { Passwords } from './components/passwords/passwords'
import type { Config, Roles } from './components/passwords/types'

const TABS = ['passwords', 'roles', 'json-editor'] as const
type TabKey = (typeof TABS)[number]

const CLIENT_ID = 'addon-app-passwords'

type PendingSave = { config: Config; success: string }

const HELP_URL =
  'https://github.com/radicallyopensecurity/keycloak-extensions/tree/main/app-passwords'

const AppPasswordsAdmin: React.FC<ConsolePageProps> = ({
  fetch,
  t,
  subpath,
  navigate,
}) => {
  const path = 'app-password/config'
  const { data, error, loading, setData } = usePageData<Config>(fetch, path)
  const { data: roles, reload: reloadRoles } = usePageData<Roles>(
    fetch,
    'app-password/roles',
  )
  const write = roles?.write ?? false

  const [draft, setDraft] = useState<string>()
  useEffect(() => setDraft(undefined), [data])
  const { addAlert } = useAlerts()

  const [confirmOff, setConfirmOff] = useState(false)
  const [pending, setPending] = useState<PendingSave>()
  const enabled = data?.enabled === true

  const tab: TabKey =
    TABS.find((key) => key === subpath.split('/')[0]) ?? 'passwords'

  const save = async (
    config: Config,
    success = t('appPasswordSettingsSaved'),
    createClient = false,
  ) => {
    const response = await fetch(createClient ? withCreateClient(path) : path, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(config),
    })

    if (response.ok) {
      setData(await response.json())
      reloadRoles()
      addAlert(success, 'success')
      return true
    }

    if (await isClientMissing(response)) {
      setPending({ config, success })
      return false
    }

    const body = await response.json().catch(() => ({}))
    addAlert(
      `${t('appPasswordSettingsSaveError')}: ${body.error ?? response.status}`,
      'danger',
    )
    return false
  }

  const setEnabled = (on: boolean) => {
    setConfirmOff(false)

    if (data) {
      void save(
        { ...data, enabled: on },
        t(on ? 'appPasswordsEnabledOn' : 'appPasswordsEnabledOff'),
      )
    }
  }

  const header = (
    <ViewHeader
      data-testid="app-passwords"
      t={t}
      title={t('appPasswordsAdminTitle')}
      description={t('appPasswordsAdminDescription')}
      helpUrl={HELP_URL}
      enabled={{
        id: 'app-passwords-enabled',
        isChecked: enabled,
        isDisabled: !data || !write,
        onChange: (on) => {
          if (on) {
            setEnabled(true)
          } else {
            setConfirmOff(true)
          }
        },
      }}
    />
  )

  if (error || loading || !data) {
    return (
      <>
        {header}
        <PageSection variant="light">
          {error ? (
            <Alert
              variant="danger"
              isInline
              data-testid="app-passwords-load-error"
              title={t('appPasswordSettingsLoadError')}
            />
          ) : (
            <Spinner />
          )}
        </PageSection>
      </>
    )
  }

  return (
    <>
      {header}

      <Modal
        variant={ModalVariant.small}
        data-testid="app-passwords-disable-modal"
        isOpen={confirmOff}
        onClose={() => setConfirmOff(false)}
        title={t('appPasswordsDisableTitle')}
        actions={[
          <Button
            key="confirm"
            variant="danger"
            data-testid="app-passwords-disable-modal-confirm"
            onClick={() => setEnabled(false)}
          >
            {t('appPasswordsDisable')}
          </Button>,
          <Button
            key="cancel"
            variant="link"
            data-testid="app-passwords-disable-modal-cancel"
            onClick={() => setConfirmOff(false)}
          >
            {t('cancel')}
          </Button>,
        ]}
      >
        {t('appPasswordsDisableDescription')}
        <KeepClientNotice
          t={t}
          clientId={CLIENT_ID}
          data-testid="app-passwords-keep-client"
        />
      </Modal>

      <CreateClientModal
        t={t}
        isOpen={pending !== undefined}
        clientId={CLIENT_ID}
        onConfirm={() => {
          setPending(undefined)
          if (pending) {
            void save(pending.config, pending.success, true)
          }
        }}
        onClose={() => setPending(undefined)}
      />

      <PageSection variant="light" className="pf-v5-u-p-0" isFilled>
        <Tabs
          isBox
          component={TabsComponent.nav}
          inset={{ default: 'insetNone', xl: 'insetLg', '2xl': 'inset2xl' }}
          unmountOnExit
          mountOnEnter
          aria-label={t('appPasswordsAdminTitle')}
          activeKey={tab}
          onSelect={(_event, key) =>
            navigate(key === 'passwords' ? '' : String(key))
          }
        >
          <Tab
            eventKey="passwords"
            data-testid="app-passwords-tab-passwords"
            title={<TabTitleText>{t('appPasswordsTabPasswords')}</TabTitleText>}
          >
            <Passwords
              config={data}
              roles={roles}
              save={save}
              t={t}
              fetch={fetch}
            />
          </Tab>

          <Tab
            eventKey="roles"
            data-testid="app-passwords-tab-roles"
            title={<TabTitleText>{t('appPasswordsTabRoles')}</TabTitleText>}
          >
            <CustomRolesTab
              key={JSON.stringify(data)}
              t={t}
              fetch={fetch}
              clientId={CLIENT_ID}
            />
          </Tab>

          <Tab
            eventKey="json-editor"
            data-testid="app-passwords-tab-json-editor"
            title={
              <TabTitleText>{t('appPasswordsTabJsonEditor')}</TabTitleText>
            }
          >
            <JsonEditorTab
              t={t}
              value={data}
              code={draft}
              onCodeChange={setDraft}
              onSave={(config) => void save(config)}
              onInvalid={() => addAlert(t('appPasswordsInvalidJson'), 'danger')}
              aria-label={t('appPasswordsTabJsonEditor')}
              saveLabel={t('appPasswordSettingsSave')}
              revertLabel={t('appPasswordSettingsRevert')}
              readOnly={!write}
            />
          </Tab>
        </Tabs>
      </PageSection>
    </>
  )
}

const AppPasswordsAdminPage: React.FC<ConsolePageProps> = (props) => (
  <AlertsProvider>
    <AppPasswordsAdmin {...props} />
  </AlertsProvider>
)

export default AppPasswordsAdminPage

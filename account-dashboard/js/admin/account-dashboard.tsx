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
import { Configuration } from './components/configuration/configuration'
import type { Config, Roles } from './components/configuration/types'
import { SettingsTab } from './components/settings-tab/settings-tab'

const LEARN_MORE =
  'https://github.com/radicallyopensecurity/keycloak-extensions/tree/main/account-dashboard'

const CLIENT_ID = 'addon-account-dashboard'

const TABS = ['apps', 'settings', 'roles', 'json-editor'] as const
type TabKey = (typeof TABS)[number]

const AccountDashboard: React.FC<ConsolePageProps> = ({
  fetch,
  realm,
  t,
  subpath,
  navigate,
}) => {
  const path = 'account-dashboard/config'
  const { data, error, loading, setData } = usePageData<Config>(fetch, path)
  const { data: roles, reload: reloadRoles } = usePageData<Roles>(
    fetch,
    'account-dashboard/roles',
  )
  const write = roles?.write ?? false

  const [draft, setDraft] = useState<string>()
  useEffect(() => setDraft(undefined), [data])
  const { addAlert } = useAlerts()

  const [confirmOff, setConfirmOff] = useState(false)
  const [pending, setPending] = useState<{ config: Config; success: string }>()
  const enabled = data?.enabled === true

  const tab: TabKey =
    TABS.find((key) => key === subpath.split('/')[0]) ?? 'apps'

  const save = async (
    config: Config,
    success = t('accountDashboardSaved'),
    createClient = false,
  ) => {
    const response = await fetch(createClient ? withCreateClient(path) : path, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(config),
    })

    if (!createClient && (await isClientMissing(response))) {
      setPending({ config, success })
      return
    }

    if (response.ok) {
      setData(await response.json())
      reloadRoles()
      addAlert(success, 'success')
    } else {
      const body = await response.json().catch(() => ({}))
      addAlert(
        `${t('accountDashboardSaveError')}: ${body.error ?? response.status}`,
        'danger',
      )
    }
  }

  const setEnabled = (on: boolean) => {
    setConfirmOff(false)

    if (data) {
      void save(
        { ...data, enabled: on },
        t(on ? 'accountDashboardEnabledOn' : 'accountDashboardEnabledOff'),
      )
    }
  }

  const header = (
    <ViewHeader
      t={t}
      title={t('accountDashboardAdminTitle')}
      description={t('accountDashboardAdminDescription')}
      helpUrl={LEARN_MORE}
      data-testid="account-dashboard"
      enabled={{
        id: 'account-dashboard-enabled',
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
              title={t('accountDashboardLoadError')}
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

      <CreateClientModal
        t={t}
        isOpen={pending !== undefined}
        clientId={CLIENT_ID}
        data-testid="account-dashboard-create-client"
        onConfirm={() => {
          if (pending) {
            setPending(undefined)
            void save(pending.config, pending.success, true)
          }
        }}
        onClose={() => setPending(undefined)}
      />

      <Modal
        variant={ModalVariant.small}
        isOpen={confirmOff}
        onClose={() => setConfirmOff(false)}
        title={t('accountDashboardDisableTitle')}
        data-testid="account-dashboard-disable-modal"
        actions={[
          <Button
            key="confirm"
            variant="danger"
            data-testid="account-dashboard-disable-modal-confirm"
            onClick={() => setEnabled(false)}
          >
            {t('accountDashboardDisable')}
          </Button>,
          <Button
            key="cancel"
            variant="link"
            data-testid="account-dashboard-disable-modal-cancel"
            onClick={() => setConfirmOff(false)}
          >
            {t('cancel')}
          </Button>,
        ]}
      >
        {t('accountDashboardDisableDescription')}
        <KeepClientNotice
          t={t}
          clientId={CLIENT_ID}
          data-testid="account-dashboard-keep-client"
        />
      </Modal>

      <PageSection variant="light" className="pf-v5-u-p-0" isFilled>
        <Tabs
          isBox
          component={TabsComponent.nav}
          inset={{ default: 'insetNone', xl: 'insetLg', '2xl': 'inset2xl' }}
          unmountOnExit
          mountOnEnter
          aria-label={t('accountDashboardAdminTitle')}
          activeKey={tab}
          onSelect={(_event, key) =>
            navigate(key === 'apps' ? '' : String(key))
          }
        >
          <Tab
            eventKey="apps"
            data-testid="account-dashboard-tab-apps"
            title={<TabTitleText>{t('accountDashboardTabApps')}</TabTitleText>}
          >
            <Configuration
              config={data}
              roles={roles}
              save={(config) => void save(config)}
              t={t}
              fetch={fetch}
              realm={realm}
            />
          </Tab>

          <Tab
            eventKey="settings"
            data-testid="account-dashboard-tab-settings"
            title={
              <TabTitleText>{t('accountDashboardTabSettings')}</TabTitleText>
            }
          >
            <SettingsTab
              config={data}
              save={(config) => void save(config)}
              write={write}
              t={t}
            />
          </Tab>

          <Tab
            eventKey="roles"
            data-testid="account-dashboard-tab-roles"
            title={<TabTitleText>{t('accountDashboardTabRoles')}</TabTitleText>}
          >
            <CustomRolesTab
              key={JSON.stringify(data)}
              t={t}
              fetch={fetch}
              clientId={CLIENT_ID}
              data-testid="account-dashboard-custom-roles"
            />
          </Tab>

          <Tab
            eventKey="json-editor"
            data-testid="account-dashboard-tab-json-editor"
            title={
              <TabTitleText>{t('accountDashboardTabJsonEditor')}</TabTitleText>
            }
          >
            <JsonEditorTab
              t={t}
              value={data}
              code={draft}
              onCodeChange={setDraft}
              onSave={(config) => void save(config)}
              onInvalid={() =>
                addAlert(t('accountDashboardInvalidJson'), 'danger')
              }
              aria-label={t('accountDashboardTabJsonEditor')}
              saveLabel={t('accountDashboardSave')}
              revertLabel={t('accountDashboardRevert')}
              readOnly={!write}
              data-testid="account-dashboard-json-editor"
            />
          </Tab>
        </Tabs>
      </PageSection>
    </>
  )
}

const AccountDashboardAdminPage: React.FC<ConsolePageProps> = (props) => (
  <AlertsProvider>
    <AccountDashboard {...props} />
  </AlertsProvider>
)

export default AccountDashboardAdminPage

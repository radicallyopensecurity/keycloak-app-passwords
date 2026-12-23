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
import { NoticesTab } from './components/notices-tab/notices-tab'
import { SettingsTab } from './components/settings-tab/settings-tab'
import type { Config, Roles } from './types'

const LEARN_MORE =
  'https://github.com/radicallyopensecurity/keycloak-addon-template'

const TABS = ['settings', 'notices', 'roles', 'json-editor'] as const
type TabKey = (typeof TABS)[number]

const CLIENT_ID = 'addon-template'

type PendingSave = { config: Config; success: string }

const Template: React.FC<ConsolePageProps> = ({
  fetch,
  t,
  subpath,
  navigate,
}) => {
  const path = 'template/config'
  const { data, error, loading, setData } = usePageData<Config>(fetch, path)
  const { data: roles, reload: reloadRoles } = usePageData<Roles>(
    fetch,
    'template/roles',
  )
  const write = roles?.write ?? false

  const [draft, setDraft] = useState<string>()
  useEffect(() => setDraft(undefined), [data])
  const { addAlert } = useAlerts()

  const [confirmOff, setConfirmOff] = useState(false)
  const [pending, setPending] = useState<PendingSave>()
  const enabled = data?.enabled !== false

  const tab: TabKey =
    TABS.find((key) => key === subpath.split('/')[0]) ?? 'settings'

  const save = async (
    config: Config,
    success = t('templateSaved'),
    createClient = false,
  ) => {
    setPending(undefined)
    const response = await fetch(createClient ? withCreateClient(path) : path, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(config),
    })

    if (response.ok) {
      setData(await response.json())
      reloadRoles()
      addAlert(success, 'success')
    } else if (await isClientMissing(response)) {
      setPending({ config, success })
    } else {
      const body = await response.json().catch(() => ({}))
      addAlert(
        `${t('templateSaveError')}: ${body.error ?? response.status}`,
        'danger',
      )
    }
  }

  const setEnabled = (on: boolean) => {
    setConfirmOff(false)

    if (data) {
      void save(
        { ...data, enabled: on },
        t(on ? 'templateEnabledOn' : 'templateEnabledOff'),
      )
    }
  }

  const header = (
    <ViewHeader
      data-testid="template"
      t={t}
      title={t('templateAdminTitle')}
      description={t('templateAdminDescription')}
      helpUrl={LEARN_MORE}
      enabled={{
        id: 'template-enabled',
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
            <Alert variant="danger" isInline title={t('templateLoadError')} />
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
        data-testid="template-disable-modal"
        variant={ModalVariant.small}
        isOpen={confirmOff}
        onClose={() => setConfirmOff(false)}
        title={t('templateDisableTitle')}
        actions={[
          <Button
            key="confirm"
            data-testid="template-disable-confirm"
            variant="danger"
            onClick={() => setEnabled(false)}
          >
            {t('templateDisable')}
          </Button>,
          <Button
            key="cancel"
            data-testid="template-disable-cancel"
            variant="link"
            onClick={() => setConfirmOff(false)}
          >
            {t('cancel')}
          </Button>,
        ]}
      >
        {t('templateDisableDescription')}
        <KeepClientNotice
          data-testid="template-keep-client"
          t={t}
          clientId={CLIENT_ID}
        />
      </Modal>

      <CreateClientModal
        data-testid="template-create-client"
        t={t}
        isOpen={pending !== undefined}
        clientId={CLIENT_ID}
        onConfirm={() =>
          pending && void save(pending.config, pending.success, true)
        }
        onClose={() => setPending(undefined)}
      />

      <PageSection variant="light" className="pf-v5-u-p-0" isFilled>
        <Tabs
          isBox
          component={TabsComponent.nav}
          inset={{ default: 'insetNone', xl: 'insetLg', '2xl': 'inset2xl' }}
          unmountOnExit
          mountOnEnter
          aria-label={t('templateAdminTitle')}
          activeKey={tab}
          onSelect={(_event, key) =>
            navigate(key === 'settings' ? '' : String(key))
          }
        >
          <Tab
            data-testid="template-tab-settings"
            eventKey="settings"
            title={<TabTitleText>{t('templateTabSettings')}</TabTitleText>}
          >
            <SettingsTab
              config={data}
              save={(config) => void save(config)}
              write={write}
              t={t}
            />
          </Tab>

          <Tab
            data-testid="template-tab-notices"
            eventKey="notices"
            title={<TabTitleText>{t('templateTabNotices')}</TabTitleText>}
          >
            <NoticesTab config={data} roles={roles} t={t} />
          </Tab>

          <Tab
            data-testid="template-tab-roles"
            eventKey="roles"
            title={<TabTitleText>{t('templateTabRoles')}</TabTitleText>}
          >
            <CustomRolesTab
              key={JSON.stringify(data)}
              data-testid="template-custom-roles"
              t={t}
              fetch={fetch}
              clientId={CLIENT_ID}
            />
          </Tab>

          <Tab
            data-testid="template-tab-json-editor"
            eventKey="json-editor"
            title={<TabTitleText>{t('templateTabJsonEditor')}</TabTitleText>}
          >
            <JsonEditorTab
              data-testid="template-json-editor"
              t={t}
              value={data}
              code={draft}
              onCodeChange={setDraft}
              onSave={(config) => void save(config)}
              onInvalid={() => addAlert(t('templateInvalidJson'), 'danger')}
              aria-label={t('templateTabJsonEditor')}
              saveLabel={t('templateSave')}
              revertLabel={t('templateRevert')}
              readOnly={!write}
            />
          </Tab>
        </Tabs>
      </PageSection>
    </>
  )
}

const TemplateAdminPage: React.FC<ConsolePageProps> = (props) => (
  <AlertsProvider>
    <Template {...props} />
  </AlertsProvider>
)

export default TemplateAdminPage

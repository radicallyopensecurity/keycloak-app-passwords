import {
  ActionGroup,
  Button,
  Form,
  FormGroup,
  PageSection,
  Switch,
} from '@patternfly/react-core'
import type { ConsolePageProps } from '@radicallyopensecurity/keycloak-console-addons'
import type React from 'react'
import { useEffect, useState } from 'react'
import type { Settings } from '../../../account/components/types'
import type { Config } from '../configuration/types'

const KEYS = [
  'showIcon',
  'showName',
  'showDescription',
  'collapsibleCategories',
] as const

const complete = (settings?: Settings): Required<Settings> => ({
  showIcon: settings?.showIcon !== false,
  showName: settings?.showName !== false,
  showDescription: settings?.showDescription !== false,
  collapsibleCategories: settings?.collapsibleCategories !== false,
})

type SettingsTabProps = Pick<ConsolePageProps, 't'> & {
  config: Config
  save: (config: Config) => void
  write: boolean
}

export const SettingsTab: React.FC<SettingsTabProps> = ({
  config,
  save,
  write,
  t,
}) => {
  const [settings, setSettings] = useState(complete(config.settings))
  useEffect(() => setSettings(complete(config.settings)), [config])

  return (
    <PageSection variant="light">
      <Form isHorizontal onSubmit={(event) => event.preventDefault()}>
        {KEYS.map((key) => (
          <FormGroup
            key={key}
            label={t(`accountDashboardSetting_${key}`)}
            fieldId={`setting-${key}`}
            hasNoPaddingTop
          >
            <Switch
              id={`setting-${key}`}
              data-testid={`account-dashboard-setting-${key}`}
              label={t('accountDashboardOn')}
              labelOff={t('accountDashboardOff')}
              isChecked={settings[key]}
              isDisabled={!write}
              onChange={(_event, on) =>
                setSettings((current) => ({ ...current, [key]: on }))
              }
            />
          </FormGroup>
        ))}

        {write && (
          <ActionGroup>
            <Button
              variant="primary"
              data-testid="account-dashboard-settings-save"
              onClick={() => save({ ...config, settings })}
            >
              {t('accountDashboardSave')}
            </Button>

            <Button
              variant="link"
              data-testid="account-dashboard-settings-revert"
              onClick={() => setSettings(complete(config.settings))}
            >
              {t('accountDashboardRevert')}
            </Button>
          </ActionGroup>
        )}
      </Form>
    </PageSection>
  )
}

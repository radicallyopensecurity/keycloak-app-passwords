import {
  ActionGroup,
  Button,
  Form,
  FormGroup,
  PageSection,
  TextInput,
} from '@patternfly/react-core'
import type { ConsolePageProps } from '@radicallyopensecurity/keycloak-console-addons'
import type React from 'react'
import { useEffect, useState } from 'react'
import type { Config } from '../../types'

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
  const [greeting, setGreeting] = useState(config.greeting)
  useEffect(() => setGreeting(config.greeting), [config])

  return (
    <PageSection variant="light">
      <Form isHorizontal onSubmit={(event) => event.preventDefault()}>
        <FormGroup label={t('templateGreeting')} fieldId="template-greeting">
          <TextInput
            id="template-greeting"
            data-testid="template-greeting"
            value={greeting}
            isDisabled={!write}
            onChange={(_event, value) => setGreeting(value)}
          />
        </FormGroup>

        {write && (
          <ActionGroup>
            <Button
              data-testid="template-settings-save"
              variant="primary"
              onClick={() => save({ ...config, greeting })}
            >
              {t('templateSave')}
            </Button>

            <Button
              data-testid="template-settings-revert"
              variant="link"
              onClick={() => setGreeting(config.greeting)}
            >
              {t('templateRevert')}
            </Button>
          </ActionGroup>
        )}
      </Form>
    </PageSection>
  )
}

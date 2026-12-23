import { Alert, Button } from '@patternfly/react-core'
import type { ConsolePageProps } from '@radicallyopensecurity/keycloak-console-addons'
import type React from 'react'
import { PasswordValue } from './password-value'

type GeneratedPasswordProps = Pick<ConsolePageProps, 't'> & {
  label: string
  password: string
  onClear: () => void
}

export const GeneratedPassword: React.FC<GeneratedPasswordProps> = ({
  label,
  password,
  onClear,
  t,
}) => (
  <Alert
    className="pf-v5-u-m-md"
    data-testid="app-passwords-generated"
    variant="warning"
    isInline
    title={t('appPasswordGeneratedTitle', { name: label })}
    actionLinks={
      <Button
        variant="danger"
        data-testid="app-passwords-generated-clear"
        onClick={onClear}
      >
        {t('appPasswordClearGenerated')}
      </Button>
    }
  >
    <p className="pf-v5-u-mb-sm">{t('appPasswordGeneratedDescription')}</p>
    <PasswordValue value={password} t={t} />
  </Alert>
)

import {
  Button,
  Toolbar,
  ToolbarContent,
  ToolbarItem,
} from '@patternfly/react-core'
import type { ConsolePageProps } from '@radicallyopensecurity/keycloak-console-addons'
import type React from 'react'

type PasswordsToolbarProps = Pick<ConsolePageProps, 't'> & {
  onAdd: () => void
}

export const PasswordsToolbar: React.FC<PasswordsToolbarProps> = ({
  onAdd,
  t,
}) => (
  <Toolbar>
    <ToolbarContent>
      <ToolbarItem>
        <Button
          variant="secondary"
          data-testid="app-passwords-add"
          onClick={onAdd}
        >
          {t('appPasswordSettingsAdd')}
        </Button>
      </ToolbarItem>
    </ToolbarContent>
  </Toolbar>
)

import {
  Button,
  ToggleGroup,
  ToggleGroupItem,
  Toolbar,
  ToolbarContent,
  ToolbarItem,
  Tooltip,
} from '@patternfly/react-core'
import { EyeIcon, TableIcon } from '@patternfly/react-icons'
import type { ConsolePageProps } from '@radicallyopensecurity/keycloak-console-addons'
import type React from 'react'
import type { View } from '../types'

type ConfigurationToolbarProps = Pick<ConsolePageProps, 't'> & {
  view: View
  onView: (view: View) => void
  onAddCategory: () => void
  onAddApp: () => void
  write: boolean
}

export const ConfigurationToolbar: React.FC<ConfigurationToolbarProps> = ({
  view,
  onView,
  onAddCategory,
  onAddApp,
  write,
  t,
}) => (
  <Toolbar>
    <ToolbarContent>
      <ToolbarItem>
        <ToggleGroup aria-label={t('accountDashboardView')}>
          <ToggleGroupItem
            buttonId="account-dashboard-table-view"
            data-testid="account-dashboard-table-view"
            icon={<TableIcon />}
            aria-label={t('accountDashboardTableView')}
            isSelected={view === 'table'}
            onChange={() => onView('table')}
          />

          <ToggleGroupItem
            buttonId="account-dashboard-preview"
            data-testid="account-dashboard-preview"
            icon={<EyeIcon />}
            aria-label={t('accountDashboardPreview')}
            isSelected={view === 'preview'}
            onChange={() => onView('preview')}
          />
        </ToggleGroup>

        <Tooltip
          content={t('accountDashboardTableView')}
          triggerRef={() =>
            document.getElementById(
              'account-dashboard-table-view',
            ) as HTMLElement
          }
        />

        <Tooltip
          content={t('accountDashboardPreview')}
          triggerRef={() =>
            document.getElementById('account-dashboard-preview') as HTMLElement
          }
        />
      </ToolbarItem>

      {write && (
        <>
          <ToolbarItem>
            <Button
              variant="secondary"
              data-testid="account-dashboard-add-group"
              onClick={onAddCategory}
            >
              {t('accountDashboardAddGroup')}
            </Button>
          </ToolbarItem>

          <ToolbarItem>
            <Button
              variant="secondary"
              data-testid="account-dashboard-add-app"
              onClick={onAddApp}
            >
              {t('accountDashboardAdd')}
            </Button>
          </ToolbarItem>
        </>
      )}
    </ToolbarContent>
  </Toolbar>
)

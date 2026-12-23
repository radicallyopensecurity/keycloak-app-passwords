import {
  Button,
  DataListAction,
  DataListCell,
  DataListItem,
  DataListItemCells,
  DataListItemRow,
} from '@patternfly/react-core'
import type { ConsolePageProps } from '@radicallyopensecurity/keycloak-console-addons'
import type React from 'react'
import { GeneratedPassword } from './generated-password'
import type { AppPassword, Generated } from './types'
import { passwordLabel } from './utils'
import './password-row.css'

type PasswordRowProps = Pick<ConsolePageProps, 't'> & {
  item: AppPassword
  generated?: Generated
  onGenerate: () => void
  onRegenerate: () => void
  onDelete: () => void
  onClearGenerated: () => void
}

export const PasswordRow: React.FC<PasswordRowProps> = ({
  item,
  generated,
  onGenerate,
  onRegenerate,
  onDelete,
  onClearGenerated,
  t,
}) => {
  const label = passwordLabel(t, item)
  const created = item.created
    ? `${t('appPasswordCreated')} ${new Date(item.created).toLocaleString()}`
    : t('appPasswordNotCreated')

  const generate = () => {
    if (item.created) {
      onRegenerate()
    } else {
      onGenerate()
    }
  }

  return (
    <DataListItem
      aria-labelledby={`app-password-${item.name}`}
      data-testid={`app-passwords-row-${item.name}`}
    >
      <DataListItemRow>
        <DataListItemCells
          dataListCells={[
            <DataListCell
              key="label"
              id={`app-password-${item.name}`}
              data-testid={`app-passwords-row-${item.name}-label`}
            >
              <strong>{label}</strong>
            </DataListCell>,
            <DataListCell
              key="created"
              alignRight
              data-testid={`app-passwords-row-${item.name}-created`}
            >
              {created}
            </DataListCell>,
          ]}
        />

        <DataListAction
          className="app-passwords__actions"
          id={`action-${item.name}`}
          aria-label={t(
            item.created
              ? 'appPasswordRegenerateLabel'
              : 'appPasswordGenerateLabel',
          )}
          aria-labelledby={`app-password-${item.name}`}
        >
          <Button
            variant="secondary"
            data-testid={`app-passwords-row-${item.name}-${item.created ? 'regenerate' : 'generate'}`}
            onClick={generate}
          >
            {t(item.created ? 'appPasswordRegenerate' : 'appPasswordGenerate')}
          </Button>

          {item.created && (
            <Button
              variant="danger"
              data-testid={`app-passwords-row-${item.name}-delete`}
              onClick={onDelete}
            >
              {t('appPasswordDelete')}
            </Button>
          )}
        </DataListAction>
      </DataListItemRow>

      {generated?.name === item.name && (
        <GeneratedPassword
          label={label}
          password={generated.password}
          onClear={onClearGenerated}
          t={t}
        />
      )}
    </DataListItem>
  )
}

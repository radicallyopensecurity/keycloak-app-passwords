import type { ConsolePageProps } from '@radicallyopensecurity/keycloak-console-addons'
import type React from 'react'
import './passwords-table.css'

type PasswordsTableProps = Pick<ConsolePageProps, 't'> & {
  children: React.ReactNode
  write: boolean
}

export const PasswordsTable: React.FC<PasswordsTableProps> = ({
  children,
  write,
  t,
}) => (
  <table
    className="pf-v5-c-table"
    role="grid"
    aria-label={t('appPasswordsTabPasswords')}
    data-testid="app-passwords-table"
  >
    <thead className="pf-v5-c-table__thead">
      <tr className="pf-v5-c-table__tr">
        {write && <td className="pf-v5-c-table__td" />}

        <th className="pf-v5-c-table__th" scope="col">
          {t('appPasswordSettingsName')}
        </th>

        <th className="pf-v5-c-table__th" scope="col">
          {t('appPasswordSettingsAttributeColumn')}
        </th>

        <th className="pf-v5-c-table__th" scope="col">
          {t('appPasswordSettingsLengthColumn')}
        </th>

        <th className="pf-v5-c-table__th" scope="col">
          {t('appPasswordSettingsAccess')}
        </th>

        {write && <td className="pf-v5-c-table__td" />}
      </tr>
    </thead>

    <tbody className="pf-v5-c-table__tbody">{children}</tbody>
  </table>
)

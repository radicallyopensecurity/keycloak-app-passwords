import type { ConsolePageProps } from '@radicallyopensecurity/keycloak-console-addons'
import type React from 'react'
import './apps-table.css'

type AppsTableProps = Pick<ConsolePageProps, 't'> & {
  children: React.ReactNode
  write: boolean
}

export const AppsTable: React.FC<AppsTableProps> = ({ children, write, t }) => (
  <div className="account-dashboard__scroll">
    <table
      className="pf-v5-c-table"
      role="grid"
      aria-label={t('accountDashboardTabApps')}
      data-testid="account-dashboard-apps"
    >
      <thead className="pf-v5-c-table__thead">
        <tr className="pf-v5-c-table__tr">
          {write && <td className="pf-v5-c-table__td" />}

          <th className="pf-v5-c-table__th" scope="col">
            {t('accountDashboardName')}
          </th>

          <th className="pf-v5-c-table__th" scope="col">
            {t('accountDashboardId')}
          </th>

          <th className="pf-v5-c-table__th" scope="col">
            {t('accountDashboardUrl')}
          </th>

          <th className="pf-v5-c-table__th" scope="col">
            {t('accountDashboardAccess')}
          </th>

          {write && <td className="pf-v5-c-table__td" />}
        </tr>
      </thead>

      <tbody className="pf-v5-c-table__tbody">{children}</tbody>
    </table>
  </div>
)

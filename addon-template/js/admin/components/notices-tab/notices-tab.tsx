import { PageSection, Text, TextContent } from '@patternfly/react-core'
import type { ConsolePageProps } from '@radicallyopensecurity/keycloak-console-addons'
import type React from 'react'
import type { Config, NoticeRole, Roles } from '../../types'
import './notices-tab.css'

type NoticesTabProps = Pick<ConsolePageProps, 't'> & {
  config: Config
  roles?: Roles
}

export const NoticesTab: React.FC<NoticesTabProps> = ({ config, roles, t }) => {
  const roleOf = (id: string) =>
    roles?.notices.find((notice) => notice.id === id)

  const roleName = (role: NoticeRole | undefined) => {
    if (!role) {
      return t('templateNoticeEveryone')
    }
    return role.role ?? '-'
  }

  return (
    <PageSection variant="light">
      <TextContent className="pf-v5-u-mb-md">
        <Text component="small">{t('templateNoticesHint')}</Text>
      </TextContent>
      <table
        className="pf-v5-c-table pf-m-compact pf-m-grid-md template-notices"
        aria-label={t('templateTabNotices')}
        data-testid="template-notices"
      >
        <thead className="pf-v5-c-table__thead">
          <tr className="pf-v5-c-table__tr">
            <th className="pf-v5-c-table__th">{t('templateNoticeId')}</th>
            <th className="pf-v5-c-table__th">{t('templateNoticeText')}</th>
            <th className="pf-v5-c-table__th">{t('templateNoticeRole')}</th>
            <th className="pf-v5-c-table__th">{t('templateNoticeGroups')}</th>
            <th className="pf-v5-c-table__th">{t('templateNoticeUsers')}</th>
          </tr>
        </thead>
        <tbody className="pf-v5-c-table__tbody">
          {config.notices.map((notice) => {
            const role = roleOf(notice.id)
            return (
              <tr
                key={notice.id}
                className="pf-v5-c-table__tr"
                data-testid={`template-notice-row-${notice.id}`}
              >
                <td
                  className="pf-v5-c-table__td"
                  data-label={t('templateNoticeId')}
                >
                  {notice.id}
                </td>
                <td
                  className="pf-v5-c-table__td"
                  data-label={t('templateNoticeText')}
                >
                  {notice.text}
                </td>
                <td
                  className="pf-v5-c-table__td"
                  data-label={t('templateNoticeRole')}
                  data-testid={`template-notice-role-${notice.id}`}
                >
                  {roleName(role)}
                </td>
                <td
                  className="pf-v5-c-table__td"
                  data-label={t('templateNoticeGroups')}
                >
                  {role ? role.groups : '-'}
                </td>
                <td
                  className="pf-v5-c-table__td"
                  data-label={t('templateNoticeUsers')}
                >
                  {role ? role.users : '-'}
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </PageSection>
  )
}

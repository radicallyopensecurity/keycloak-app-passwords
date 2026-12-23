import {
  Alert,
  PageSection,
  Spinner,
  Text,
  TextContent,
  Title,
} from '@patternfly/react-core'
import {
  usePageData,
  type ConsolePageProps,
} from '@radicallyopensecurity/keycloak-console-addons'
import type React from 'react'
import { AppTiles } from './components/app-tiles'
import type { Settings, Tile } from './components/types'

type Dashboard = { settings: Settings; apps: Tile[] }

const AccountDashboardPage: React.FC<ConsolePageProps> = ({ fetch, t }) => {
  const { data, error, loading } = usePageData<Dashboard>(
    fetch,
    `account-dashboard`,
  )

  const content = () => {
    if (error) {
      return (
        <Alert
          variant="danger"
          isInline
          title={t('accountDashboardLoadError')}
        />
      )
    }
    if (loading || !data) {
      return <Spinner />
    }
    if (data.apps.length === 0) {
      return (
        <Text data-testid="account-dashboard-none">
          {t('accountDashboardNone')}
        </Text>
      )
    }
    return <AppTiles apps={data.apps} settings={data.settings} />
  }

  return (
    <>
      <PageSection variant="light">
        <TextContent>
          <Title headingLevel="h1" data-testid="account-dashboard-title">
            {t('accountDashboardTitle')}
          </Title>
          <Text component="p">{t('accountDashboardDescription')}</Text>
        </TextContent>
      </PageSection>
      <PageSection variant="light" isFilled>
        {content()}
      </PageSection>
    </>
  )
}

export default AccountDashboardPage

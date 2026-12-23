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
import { NoticeList, type Notice } from './components/notice-list/notice-list'

type TemplateData = { greeting: string; notices: Notice[] }

const TemplatePage: React.FC<ConsolePageProps> = ({ fetch, t }) => {
  const { data, error, loading } = usePageData<TemplateData>(fetch, 'template')

  const content = () => {
    if (error) {
      return <Alert variant="danger" isInline title={t('templateLoadError')} />
    }
    if (loading || !data) {
      return <Spinner />
    }
    if (data.notices.length === 0) {
      return <Text>{t('templateNoNotices')}</Text>
    }
    return <NoticeList notices={data.notices} />
  }

  return (
    <>
      <PageSection variant="light">
        <TextContent>
          <Title headingLevel="h1" data-testid="template-greeting-title">
            {data?.greeting ?? t('templateTitle')}
          </Title>
          <Text component="p">{t('templateDescription')}</Text>
        </TextContent>
      </PageSection>
      <PageSection variant="light" isFilled>
        {content()}
      </PageSection>
    </>
  )
}

export default TemplatePage

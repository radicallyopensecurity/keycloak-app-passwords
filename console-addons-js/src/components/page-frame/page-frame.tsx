import { PageSection, Text, TextContent } from '@patternfly/react-core'
import type React from 'react'
import { PageFrameContent } from './page-frame-content'
import type { PageFrameProps } from './types'

export const PageFrame: React.FC<PageFrameProps> = ({
  title,
  description,
  before,
  loading,
  error,
  isFilled = true,
  children,
  'data-testid': testId = 'page-frame',
}) => {
  return (
    <PageSection variant="light" isFilled={isFilled} data-testid={testId}>
      {before}

      <TextContent className="pf-v5-u-mb-md">
        <Text component="h1" data-testid={`${testId}-title`}>
          {title}
        </Text>
        {description && <Text component="p">{description}</Text>}
      </TextContent>

      <PageFrameContent loading={loading} error={error} data-testid={testId}>
        {children}
      </PageFrameContent>
    </PageSection>
  )
}

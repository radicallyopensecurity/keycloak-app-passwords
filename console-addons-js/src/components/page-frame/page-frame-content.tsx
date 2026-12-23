import { Alert, Spinner } from '@patternfly/react-core'
import type React from 'react'
import type { PageFrameContentProps } from './types'

export const PageFrameContent: React.FC<PageFrameContentProps> = ({
  loading,
  error,
  children,
  'data-testid': testId = 'page-frame',
}) => {
  if (error) {
    return (
      <Alert
        variant="danger"
        isInline
        title={error}
        data-testid={`${testId}-error`}
      />
    )
  }
  if (loading) {
    return <Spinner data-testid={`${testId}-loading`} />
  }
  return <>{children}</>
}

import { Alert } from '@patternfly/react-core'
import type React from 'react'
import { label } from '../../i18n'
import type { KeepClientNoticeProps } from './types'

export const KeepClientNotice: React.FC<KeepClientNoticeProps> = ({
  t,
  clientId,
  'data-testid': testId = 'keep-client-notice',
}) => (
  <Alert
    data-testid={testId}
    variant="info"
    isInline
    isPlain
    className="pf-v5-u-mt-md"
    title={label(
      t,
      'keepClientNotice',
      `The client ${clientId} and its roles stay. Delete it under Clients if you no longer need it.`,
      { clientId },
    )}
  />
)

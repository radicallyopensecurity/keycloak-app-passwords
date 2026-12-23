import { Button, Tooltip } from '@patternfly/react-core'
import { CopyIcon } from '@patternfly/react-icons'
import type React from 'react'
import { useState } from 'react'
import { label } from '../../i18n'
import type { CopyButtonProps } from './types'

export const CopyButton: React.FC<CopyButtonProps> = ({
  t,
  value,
  'data-testid': testId = 'copy-button',
}) => {
  const [copied, setCopied] = useState(false)

  return (
    <Tooltip
      content={
        copied
          ? label(t, 'copied', 'Copied')
          : label(t, 'copyToClipboard', 'Copy to clipboard')
      }
      onTooltipHidden={() => setCopied(false)}
    >
      <Button
        variant="plain"
        data-testid={testId}
        style={{
          paddingBlock: 0,
          paddingInline: 'var(--pf-v5-global--spacer--sm)',
        }}
        aria-label={label(t, 'copyToClipboard', 'Copy to clipboard')}
        onClick={() => {
          void navigator.clipboard.writeText(value).then(() => setCopied(true))
        }}
      >
        <CopyIcon />
      </Button>
    </Tooltip>
  )
}

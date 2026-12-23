import {
  InputGroup,
  InputGroupItem,
  TextInput,
  Tooltip,
} from '@patternfly/react-core'
import type React from 'react'
import { useRef, useState } from 'react'
import { label } from '../../i18n'
import { CopyButton } from './copy-button'
import type { CopyFieldProps } from './types'

export const CopyField: React.FC<CopyFieldProps> = ({
  t,
  id,
  value,
  'data-testid': testId = 'copy-field',
}) => {
  const input = useRef<HTMLInputElement>(null)
  const [copied, setCopied] = useState(false)

  return (
    <InputGroup>
      <InputGroupItem isFill>
        <Tooltip
          content={label(t, 'copied', 'Copied')}
          trigger="manual"
          isVisible={copied}
          triggerRef={input}
        >
          <TextInput
            id={id}
            data-testid={`${testId}-input`}
            ref={input}
            value={value}
            readOnlyVariant="default"
            onClick={(event) => {
              event.currentTarget.select()
              void navigator.clipboard.writeText(value).then(() => {
                setCopied(true)
                setTimeout(() => setCopied(false), 1500)
              })
            }}
          />
        </Tooltip>
      </InputGroupItem>

      <InputGroupItem>
        <CopyButton t={t} value={value} data-testid={`${testId}-copy`} />
      </InputGroupItem>
    </InputGroup>
  )
}

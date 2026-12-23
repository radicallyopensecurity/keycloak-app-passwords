import {
  Button,
  InputGroup,
  InputGroupItem,
  TextInput,
  Tooltip,
} from '@patternfly/react-core'
import { CopyIcon, EyeIcon, EyeSlashIcon } from '@patternfly/react-icons'
import type { ConsolePageProps } from '@radicallyopensecurity/keycloak-console-addons'
import type React from 'react'
import { useRef, useState } from 'react'
import './password-value.css'
import { copyToClipboard } from './utils'

type PasswordValueProps = Pick<ConsolePageProps, 't'> & { value: string }

export const PasswordValue: React.FC<PasswordValueProps> = ({ value, t }) => {
  const inputRef = useRef<HTMLInputElement>(null)
  const [revealed, setRevealed] = useState(false)
  const [copied, setCopied] = useState(false)

  const RevealIcon = revealed ? EyeSlashIcon : EyeIcon
  const revealText = t(
    revealed ? 'appPasswordHideText' : 'appPasswordRevealText',
  )
  const copyText = t(
    copied ? 'appPasswordCopiedToClipboard' : 'appPasswordCopyToClipboard',
  )

  const copy = async () => {
    if (await copyToClipboard(value)) {
      setCopied(true)
    }
  }

  return (
    <InputGroup className="app-passwords__value">
      <InputGroupItem isFill>
        <TextInput
          ref={inputRef}
          readOnlyVariant="default"
          type={revealed ? 'text' : 'password'}
          value={value}
          aria-label={t('appPasswordGeneratedDescription')}
          data-testid="app-passwords-value"
          className="pf-v5-u-font-family-monospace"
          onClick={() => {
            inputRef.current?.select()
            void copy()
          }}
        />
      </InputGroupItem>

      <InputGroupItem>
        <Tooltip content={revealText}>
          <Button
            variant="control"
            aria-label={revealText}
            data-testid="app-passwords-reveal"
            onClick={() => setRevealed(!revealed)}
          >
            <RevealIcon />
          </Button>
        </Tooltip>
      </InputGroupItem>

      <InputGroupItem>
        <Tooltip content={copyText} onTooltipHidden={() => setCopied(false)}>
          <Button
            variant="control"
            aria-label={copyText}
            data-testid="app-passwords-copy"
            onClick={() => void copy()}
          >
            <CopyIcon />
          </Button>
        </Tooltip>
      </InputGroupItem>
    </InputGroup>
  )
}

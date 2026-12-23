import {
  Button,
  InputGroup,
  InputGroupItem,
  SearchInput,
  Toolbar,
  ToolbarContent,
  ToolbarItem,
} from '@patternfly/react-core'
import { SyncAltIcon } from '@patternfly/react-icons'
import type React from 'react'
import { useEffect, useRef, useState } from 'react'
import { label } from '../../i18n'
import type { ListToolbarProps } from './types'

const SPIN = 'console-addons-refresh-spin'

const TURN = 800

const SPINNING = { animation: `${SPIN} ${TURN}ms linear infinite` }

const REFRESH = {
  '--pf-v5-c-button--PaddingLeft': '0',
  '--pf-v5-c-button__icon--m-start--MarginRight':
    'var(--pf-v5-global--spacer--sm)',
} as React.CSSProperties

const SPIN_KEYFRAMES = `@keyframes ${SPIN} { to { transform: rotate(360deg); } }`

export const ListToolbar: React.FC<ListToolbarProps> = ({
  t,
  placeholder,
  filter,
  pagination,
  actions = [],
  onSearch,
  onRefresh,
  isLoading = false,
  'data-testid': testId = 'list-toolbar',
}) => {
  const [input, setInput] = useState('')
  const [spinning, setSpinning] = useState(false)
  const started = useRef(0)

  useEffect(() => {
    if (isLoading) {
      if (!spinning) {
        started.current = Date.now()
        setSpinning(true)
      }
      return
    }
    if (!spinning) {
      return
    }
    const timer = setTimeout(
      () => setSpinning(false),
      TURN - ((Date.now() - started.current) % TURN),
    )
    return () => clearTimeout(timer)
  }, [isLoading, spinning])

  return (
    <Toolbar data-testid={testId}>
      {spinning && <style>{SPIN_KEYFRAMES}</style>}
      <ToolbarContent>
        <ToolbarItem>
          <InputGroup>
            {filter && <InputGroupItem>{filter}</InputGroupItem>}

            <InputGroupItem isFill>
              <SearchInput
                data-testid={`${testId}-search`}
                aria-label={placeholder}
                placeholder={placeholder}
                value={input}
                onChange={(_event, value) => setInput(value)}
                onSearch={(_event, value) => onSearch(value.trim())}
                onClear={() => {
                  setInput('')
                  onSearch('')
                }}
              />
            </InputGroupItem>
          </InputGroup>
        </ToolbarItem>

        {actions.map((action, index) => (
          <ToolbarItem key={action.label}>
            <Button
              variant={index === 0 ? 'primary' : 'secondary'}
              data-testid={action.testId ?? `${testId}-action-${index}`}
              onClick={action.onClick}
            >
              {action.label}
            </Button>
          </ToolbarItem>
        ))}

        {onRefresh && (
          <>
            <ToolbarItem variant="separator" />

            <ToolbarItem>
              <Button
                variant="link"
                icon={<SyncAltIcon style={spinning ? SPINNING : undefined} />}
                aria-busy={isLoading}
                data-testid={`${testId}-refresh`}
                style={REFRESH}
                onClick={onRefresh}
              >
                {label(t, 'refresh', 'Refresh')}
              </Button>
            </ToolbarItem>
          </>
        )}

        {pagination && (
          <ToolbarItem variant="pagination">{pagination}</ToolbarItem>
        )}
      </ToolbarContent>
    </Toolbar>
  )
}

import { ActionGroup, Button } from '@patternfly/react-core'
import type React from 'react'
import { label } from '../../i18n'
import type { SettingsFooterProps } from './types'

const SETTINGS_FOOTER_HEIGHT =
  'calc(var(--pf-v5-global--spacer--2xl) + var(--pf-v5-global--spacer--md))'

export const SettingsFooter: React.FC<SettingsFooterProps> = ({
  t,
  onSave,
  onRevert,
  saveLabel,
  revertLabel,
  'data-testid': testId = 'settings',
}) => (
  <>
    <div style={{ height: SETTINGS_FOOTER_HEIGHT }} />

    <ActionGroup
      style={{
        position: 'fixed',
        bottom: 0,
        zIndex: 'var(--pf-v5-global--ZIndex--xs)',
        width: '100%',
        marginLeft: 'calc(-1 * var(--pf-v5-global--spacer--lg))',
        padding:
          'var(--pf-v5-global--spacer--md) 0 var(--pf-v5-global--spacer--sm) var(--pf-v5-global--spacer--md)',
        borderTop:
          'var(--pf-v5-global--BorderWidth--sm) solid var(--pf-v5-global--BorderColor--100)',
        backgroundColor: 'var(--pf-v5-global--BackgroundColor--100)',
      }}
    >
      <Button variant="primary" data-testid={`${testId}-save`} onClick={onSave}>
        {saveLabel ?? label(t, 'save', 'Save')}
      </Button>

      <Button
        variant="link"
        data-testid={`${testId}-revert`}
        onClick={onRevert}
      >
        {revertLabel ?? label(t, 'revert', 'Revert')}
      </Button>
    </ActionGroup>
  </>
)

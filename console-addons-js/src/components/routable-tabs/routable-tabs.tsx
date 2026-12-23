import { PageSection, Tabs, TabsComponent } from '@patternfly/react-core'
import type React from 'react'
import { Children, isValidElement } from 'react'
import type { RoutableTabsProps } from './types'

export const RoutableTabs: React.FC<RoutableTabsProps> = ({
  subpath,
  navigate,
  children,
  ...rest
}) => {
  const keys = Children.toArray(children)
    .filter(isValidElement)
    .map((tab) => String((tab.props as { eventKey?: unknown }).eventKey))

  const first = keys[0]
  const current = subpath.split('/')[0]
  const active = keys.includes(current) ? current : first

  return (
    <PageSection variant="light" className="pf-v5-u-p-0" isFilled>
      <Tabs
        isBox
        component={TabsComponent.nav}
        inset={{ default: 'insetNone', xl: 'insetLg', '2xl': 'inset2xl' }}
        mountOnEnter
        unmountOnExit
        {...rest}
        activeKey={active}
        onSelect={(_event, key) =>
          navigate(String(key) === first ? '' : String(key))
        }
      >
        {children}
      </Tabs>
    </PageSection>
  )
}

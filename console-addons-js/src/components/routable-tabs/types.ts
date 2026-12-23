import type { TabsProps } from '@patternfly/react-core'

export type RoutableTabsProps = Omit<
  TabsProps,
  'activeKey' | 'onSelect' | 'ref' | 'children'
> & {
  subpath: string
  navigate: (subpath: string) => void
  children: TabsProps['children']
}

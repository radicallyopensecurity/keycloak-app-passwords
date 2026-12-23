import type { AlertProps } from '@patternfly/react-core'

export type Toast = {
  key: number
  variant: NonNullable<AlertProps['variant']>
  title: string
  description?: string
}

export type Alerts = {
  addAlert: (
    title: string,
    variant?: Toast['variant'],
    description?: string,
  ) => void
  addError: (title: string, error?: unknown) => void
}

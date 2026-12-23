import {
  Alert,
  AlertActionCloseButton,
  AlertGroup,
} from '@patternfly/react-core'
import type React from 'react'
import { useCallback, useMemo, useState, type PropsWithChildren } from 'react'
import { AlertsContext } from './context'
import type { Alerts, Toast } from './types'

const errorText = (error: unknown) => {
  if (error instanceof Error) {
    return error.message
  }
  return error ? String(error) : undefined
}

export const AlertsProvider: React.FC<PropsWithChildren> = ({ children }) => {
  const [toasts, setToasts] = useState<Toast[]>([])

  const dismiss = (key: number) =>
    setToasts((current) => current.filter((toast) => toast.key !== key))

  const addAlert = useCallback<Alerts['addAlert']>(
    (title, variant = 'success', description) =>
      setToasts((current) => [
        ...current,
        { key: Date.now() + Math.random(), variant, title, description },
      ]),
    [],
  )

  const addError = useCallback<Alerts['addError']>(
    (title, error) => addAlert(title, 'danger', errorText(error)),
    [addAlert],
  )

  const alerts = useMemo(() => ({ addAlert, addError }), [addAlert, addError])

  return (
    <AlertsContext.Provider value={alerts}>
      <AlertGroup isToast isLiveRegion>
        {toasts.map((toast) => (
          <Alert
            key={toast.key}
            variant={toast.variant}
            data-testid={`alert-${toast.variant}`}
            title={toast.title}
            timeout={8000}
            onTimeout={() => dismiss(toast.key)}
            actionClose={
              <AlertActionCloseButton onClose={() => dismiss(toast.key)} />
            }
          >
            {toast.description}
          </Alert>
        ))}
      </AlertGroup>
      {children}
    </AlertsContext.Provider>
  )
}

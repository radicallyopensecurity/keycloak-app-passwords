import { useContext } from 'react'
import { AlertsContext } from './context'
import type { Alerts } from './types'

export const useAlerts = (): Alerts => {
  const alerts = useContext(AlertsContext)
  if (!alerts) {
    throw new Error('useAlerts must run inside an AlertsProvider')
  }
  return alerts
}

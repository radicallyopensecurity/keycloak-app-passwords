import { createContext } from 'react'
import type { Alerts } from './types'

export const AlertsContext = createContext<Alerts | undefined>(undefined)

import type React from 'react'
import './app-icon.css'

type AppIconProps = {
  name: string
  icon?: string
  small?: boolean
}

export const AppIcon: React.FC<AppIconProps> = ({ name, icon, small }) => {
  const size = small ? ' account-dashboard__icon--small' : ''
  return icon ? (
    <img className={`account-dashboard__icon${size}`} src={icon} alt="" />
  ) : (
    <span
      className={`account-dashboard__icon account-dashboard__letter${size}`}
      aria-hidden="true"
    >
      {name.charAt(0).toUpperCase()}
    </span>
  )
}

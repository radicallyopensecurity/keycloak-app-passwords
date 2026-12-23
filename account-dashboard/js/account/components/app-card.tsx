import {
  Card,
  CardBody,
  CardTitle,
  Split,
  SplitItem,
} from '@patternfly/react-core'
import type React from 'react'
import './app-card.css'
import { AppIcon } from './app-icon'
import type { Settings, Tile } from './types'

type AppCardProps = {
  app: Tile
  settings: Settings
}

export const AppCard: React.FC<AppCardProps> = ({ app, settings }) => (
  <Card
    component="a"
    href={app.url}
    target="_blank"
    rel="noreferrer"
    aria-label={app.name}
    className="account-dashboard__card"
    data-testid={`account-dashboard-card-${app.id}`}
  >
    <CardTitle>
      <Split hasGutter>
        {settings.showIcon !== false && (
          <SplitItem>
            <AppIcon name={app.name} icon={app.icon} />
          </SplitItem>
        )}

        {settings.showName !== false && (
          <SplitItem isFilled className="account-dashboard__card-name">
            {app.name}
          </SplitItem>
        )}
      </Split>
    </CardTitle>

    {settings.showDescription !== false && app.description && (
      <CardBody className="pf-v5-u-color-200">{app.description}</CardBody>
    )}
  </Card>
)

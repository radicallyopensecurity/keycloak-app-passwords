import { Gallery } from '@patternfly/react-core'
import type React from 'react'
import { Fragment, useState } from 'react'
import { AppCard } from './app-card'
import { CategoryHeading } from './category-heading'
import type { Settings, Tile } from './types'

type AppTilesProps = {
  apps: Tile[]
  settings?: Settings
}

export const AppTiles: React.FC<AppTilesProps> = ({ apps, settings = {} }) => {
  const categories = [...new Set(apps.map((app) => app.category ?? ''))]
  const [closed, setClosed] = useState<Set<string>>(new Set())
  const collapsible = settings.collapsibleCategories !== false

  return (
    <>
      {categories.map((category) => {
        const open = !closed.has(category)

        const toggle = () =>
          setClosed((current) => {
            const next = new Set(current)

            if (next.has(category)) {
              next.delete(category)
            } else {
              next.add(category)
            }

            return next
          })

        return (
          <Fragment key={category}>
            {category && (
              <CategoryHeading
                name={category}
                open={open}
                toggle={collapsible ? toggle : undefined}
              />
            )}

            {open && (
              <Gallery hasGutter>
                {apps
                  .filter((app) => (app.category ?? '') === category)
                  .map((app) => (
                    <AppCard key={app.id} app={app} settings={settings} />
                  ))}
              </Gallery>
            )}
          </Fragment>
        )
      })}
    </>
  )
}

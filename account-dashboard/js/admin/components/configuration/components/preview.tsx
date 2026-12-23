import { FormGroup, FormSelect, FormSelectOption } from '@patternfly/react-core'
import {
  encodePath,
  usePageData,
  type ConsolePageProps,
} from '@radicallyopensecurity/keycloak-console-addons'
import type React from 'react'
import { useEffect, useState } from 'react'
import { AppTiles } from '../../../../account/components/app-tiles'
import type { Settings, Tile } from '../../../../account/components/types'

type RealmGroup = {
  id: string
  path: string
  subGroupCount?: number
}

type PreviewProps = Pick<ConsolePageProps, 't' | 'fetch'> & {
  tiles: Tile[]
  settings?: Settings
}

const PAGE = 100

const loadGroups = async (
  fetch: ConsolePageProps['fetch'],
  path: string,
): Promise<RealmGroup[]> => {
  const response = await fetch(path)
  if (!response.ok) {
    throw new Error(String(response.status))
  }
  const groups = (await response.json()) as RealmGroup[]
  const nested = await Promise.all(
    groups
      .filter((group) => (group.subGroupCount ?? 0) > 0)
      .map((group) =>
        loadGroups(
          fetch,
          `${encodePath`groups/${group.id}/children`}?briefRepresentation=true&max=${PAGE}`,
        ),
      ),
  )
  return [...groups, ...nested.flat()]
}

export const Preview: React.FC<PreviewProps> = ({
  t,
  fetch,
  tiles,
  settings,
}) => {
  const [groups, setGroups] = useState<RealmGroup[]>()
  const [group, setGroup] = useState('')

  useEffect(() => {
    void loadGroups(fetch, `groups?briefRepresentation=true&max=${PAGE}`)
      .then((found) =>
        setGroups(found.sort((a, b) => a.path.localeCompare(b.path))),
      )
      .catch(() => setGroups(undefined))
  }, [fetch])

  const { data: visible } = usePageData<Tile[]>(
    fetch,
    group === ''
      ? undefined
      : `account-dashboard/preview?group=${encodeURIComponent(group)}`,
  )

  const shown = group === '' ? tiles : (visible ?? [])

  return (
    <>
      {groups && (
        <FormGroup
          label={t('accountDashboardPreviewGroup')}
          fieldId="preview-group"
          className="pf-v5-u-mb-md"
        >
          <FormSelect
            id="preview-group"
            data-testid="account-dashboard-preview-group"
            value={group}
            onChange={(_event, value) => setGroup(value)}
          >
            <FormSelectOption value="" label={t('accountDashboardAllApps')} />
            {groups.map((item) => (
              <FormSelectOption
                key={item.id}
                value={item.id}
                label={item.path}
              />
            ))}
          </FormSelect>
        </FormGroup>
      )}
      <AppTiles apps={shown} settings={settings} />
    </>
  )
}

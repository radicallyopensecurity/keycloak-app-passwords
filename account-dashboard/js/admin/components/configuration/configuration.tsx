import { PageSection } from '@patternfly/react-core'
import type { ConsolePageProps } from '@radicallyopensecurity/keycloak-console-addons'
import { usePageData } from '@radicallyopensecurity/keycloak-console-addons'
import {
  DeleteModal,
  useRowDrag,
} from '@radicallyopensecurity/keycloak-console-addons/components'
import type React from 'react'
import { useState } from 'react'
import { AppModal } from './components/app-modal'
import { AppRow } from './components/app-row'
import { AppsTable } from './components/apps-table'
import { CategoryModal } from './components/category-modal'
import { CategoryRow } from './components/category-row'
import { ConfigurationToolbar } from './components/configuration-toolbar'
import { Preview } from './components/preview'
import type { Client, Config, Item, Roles, View } from './types'
import {
  appRoleOf,
  categoryAbove,
  flatten,
  headingAbove,
  isCategory,
  move,
  nest,
  previewTiles,
  sectionEnd,
} from './utils'

type Editing =
  { kind: 'app'; index?: number } | { kind: 'category'; index?: number }

type ConfigurationProps = Pick<ConsolePageProps, 't' | 'fetch' | 'realm'> & {
  config: Config
  roles?: Roles
  save: (config: Config) => void
}

export const Configuration: React.FC<ConfigurationProps> = ({
  config,
  roles,
  save,
  t,
  fetch,
  realm,
}) => {
  const items = flatten(config.apps)
  const write = roles?.write ?? false
  const [view, setView] = useState<View>('table')
  const [closed, setClosed] = useState<Set<string>>(new Set())
  const [editing, setEditing] = useState<Editing>()
  const [deleting, setDeleting] = useState<number>()
  const { data: clients } = usePageData<Client[]>(fetch, `clients`)

  const saveItems = (next: Item[]) => save({ ...config, apps: nest(next) })

  const moveItem = (dragged: number, target: number) => {
    if (!isCategory(items[dragged])) {
      saveItems(
        move(
          items,
          dragged,
          1,
          isCategory(items[target]) ? target + 1 : target,
        ),
      )
      return
    }

    if (!isCategory(items[target])) {
      return
    }

    const count = sectionEnd(items, dragged) - dragged

    if (target > dragged && target < dragged + count) {
      return
    }

    saveItems(move(items, dragged, count, target))
  }

  const drag = useRowDrag({
    onMove: moveItem,
    canDrop: (dragged, target) =>
      !isCategory(items[dragged]) || isCategory(items[target]),
    dropClassName: 'account-dashboard__drop',
  })

  const toggle = (name: string) =>
    setClosed((current) => {
      const next = new Set(current)

      if (next.has(name)) {
        next.delete(name)
      } else {
        next.add(name)
      }

      return next
    })

  const saveEdit = (next: Item[]) => {
    setEditing(undefined)
    saveItems(next)
  }

  const deletingCategory = deleting !== undefined && isCategory(items[deleting])
  const deletingItem = deleting === undefined ? undefined : items[deleting]
  const deletingRole =
    deletingItem && !isCategory(deletingItem)
      ? appRoleOf(roles, deletingItem.id)
      : undefined

  const confirmDelete = () => {
    if (deleting === undefined) {
      return
    }

    setDeleting(undefined)
    saveItems(items.filter((_item, i) => i !== deleting))
  }

  const rows = items.flatMap((item, index) => {
    if (isCategory(item)) {
      return [
        <CategoryRow
          key={`category-${item.name}`}
          category={item}
          open={!closed.has(item.name)}
          drag={write ? drag(index) : undefined}
          onToggle={() => toggle(item.name)}
          onEdit={() => setEditing({ kind: 'category', index })}
          onDelete={() => setDeleting(index)}
          t={t}
        />,
      ]
    }

    const above = categoryAbove(items, index)
    if (above !== null && closed.has(above)) {
      return []
    }

    return [
      <AppRow
        key={`app-${item.id}-${index}`}
        app={item}
        clients={clients}
        roles={roles}
        group={headingAbove(items, index)}
        nested={above !== null}
        drag={write ? drag(index) : undefined}
        onEdit={() => setEditing({ kind: 'app', index })}
        onDelete={() => setDeleting(index)}
        t={t}
        realm={realm}
      />,
    ]
  })

  return (
    <PageSection variant="light">
      <ConfigurationToolbar
        view={view}
        onView={setView}
        onAddCategory={() => setEditing({ kind: 'category' })}
        onAddApp={() => setEditing({ kind: 'app' })}
        write={write}
        t={t}
      />
      {view === 'preview' ? (
        <Preview
          t={t}
          fetch={fetch}
          tiles={previewTiles(items, clients)}
          settings={config.settings}
        />
      ) : (
        <AppsTable t={t} write={write}>
          {rows}
        </AppsTable>
      )}

      {editing?.kind === 'app' && (
        <AppModal
          t={t}
          items={items}
          clients={clients}
          fetch={fetch}
          index={editing.index}
          onClose={() => setEditing(undefined)}
          onSave={saveEdit}
        />
      )}

      {editing?.kind === 'category' && (
        <CategoryModal
          t={t}
          items={items}
          index={editing.index}
          onClose={() => setEditing(undefined)}
          onSave={saveEdit}
        />
      )}

      <DeleteModal
        t={t}
        isOpen={deleting !== undefined}
        title={t(
          deletingCategory
            ? 'accountDashboardDeleteGroupTitle'
            : 'accountDashboardDeleteAppTitle',
        )}
        description={
          deletingRole?.role
            ? `${t('accountDashboardDeleteAppDescription')} ${t(
                'accountDashboardDeleteRole',
                {
                  role: deletingRole.role,
                  groups: deletingRole.groups,
                  users: deletingRole.users,
                },
              )}`
            : t(
                deletingCategory
                  ? 'accountDashboardDeleteGroupDescription'
                  : 'accountDashboardDeleteAppDescription',
              )
        }
        confirmLabel={t('accountDashboardRemove')}
        data-testid="account-dashboard-delete-modal"
        onConfirm={confirmDelete}
        onClose={() => setDeleting(undefined)}
      />
    </PageSection>
  )
}

import {
  Button,
  Form,
  FormGroup,
  FormSelect,
  FormSelectOption,
  Grid,
  GridItem,
  FormHelperText,
  HelperText,
  HelperTextItem,
  Modal,
  ModalVariant,
  Switch,
  TextInput,
} from '@patternfly/react-core'
import {
  encodePath,
  usePageData,
  type ConsolePageProps,
} from '@radicallyopensecurity/keycloak-console-addons'
import { MultiSelect } from '@radicallyopensecurity/keycloak-console-addons/components'
import type React from 'react'
import { useState } from 'react'
import type { App, Client, Item } from '../types'
import {
  APPS_ROLE,
  appRoleName,
  categoryAbove,
  clientFor,
  clientRolesOf,
  endOf,
  isCategory,
  list,
  optional,
} from '../utils'

type ClientRole = { name: string }

type AppDraft = {
  type: App['type']
  id: string
  icon: string
  restricted: boolean
  clientRoles: string[]
  clientId: string
  name: string
  url: string
  description: string
  category: string
}

type AppModalProps = Pick<ConsolePageProps, 't' | 'fetch'> & {
  items: Item[]
  clients?: Client[]
  index?: number
  onClose: () => void
  onSave: (items: Item[]) => void
}

export const AppModal: React.FC<AppModalProps> = ({
  t,
  items,
  clients,
  fetch,
  index,
  onClose,
  onSave,
}) => {
  const found = index === undefined ? undefined : items[index]
  const existing = found && !isCategory(found) ? found : undefined
  const startCategory = index === undefined ? null : categoryAbove(items, index)
  const categories = items.filter(isCategory)

  const [draft, setDraft] = useState<AppDraft>({
    type: existing?.type ?? 'client',
    id: existing?.id ?? '',
    icon: existing?.icon ?? '',
    restricted: existing?.restricted ?? false,
    clientRoles: existing ? clientRolesOf(existing) : [],
    clientId: existing?.type === 'client' ? existing.clientId : '',
    name: existing?.type === 'custom' ? existing.name : '',
    url: existing?.type === 'custom' ? existing.url : '',
    description:
      existing?.type === 'custom' ? (existing.description ?? '') : '',
    category: startCategory ?? '',
  })

  const set = (patch: Partial<AppDraft>) =>
    setDraft((current) => ({ ...current, ...patch }))

  const client =
    draft.type === 'client' ? clientFor(clients, draft.clientId) : undefined
  const { data: clientRoles, error: rolesError } = usePageData<ClientRole[]>(
    fetch,
    client ? encodePath`clients/${client.id}/roles` : undefined,
  )
  const roleNames = clientRoles?.map((role) => role.name).sort()
  const picksRoles =
    draft.type === 'client' &&
    (roleNames ? roleNames.length > 0 : !!rolesError || !clients)
  const usesClientRoles = picksRoles && draft.clientRoles.length > 0

  const submit = () => {
    const base = {
      id: draft.id.trim(),
      icon: optional(draft.icon),
      restricted: !usesClientRoles && draft.restricted ? true : undefined,
    }

    const app: App =
      draft.type === 'client'
        ? {
            type: 'client',
            ...base,
            clientId: draft.clientId.trim(),
            clientRoles: usesClientRoles ? draft.clientRoles : undefined,
          }
        : {
            type: 'custom',
            ...base,
            name: draft.name.trim(),
            url: draft.url.trim(),
            description: optional(draft.description),
          }

    const category = draft.category === '' ? null : draft.category
    if (index !== undefined && category === startCategory) {
      onSave(items.map((item, i) => (i === index ? app : item)))
      return
    }

    const without =
      index === undefined ? items : items.filter((_item, i) => i !== index)

    const at = endOf(without, category)
    onSave([...without.slice(0, at), app, ...without.slice(at)])
  }

  const field = (
    key: 'id' | 'name' | 'url' | 'icon' | 'description',
    label: string,
    placeholder?: string,
  ) => (
    <FormGroup label={label} fieldId={`app-${key}`}>
      <TextInput
        id={`app-${key}`}
        data-testid={`account-dashboard-app-modal-${key}`}
        value={draft[key]}
        placeholder={placeholder}
        onChange={(_event, value) => set({ [key]: value })}
      />
    </FormGroup>
  )

  return (
    <Modal
      variant={ModalVariant.medium}
      isOpen
      onClose={onClose}
      title={t(existing ? 'accountDashboardEditApp' : 'accountDashboardAdd')}
      data-testid="account-dashboard-app-modal"
      actions={[
        <Button
          key="save"
          variant="primary"
          data-testid="account-dashboard-app-modal-save"
          onClick={submit}
        >
          {t('accountDashboardSave')}
        </Button>,
        <Button
          key="cancel"
          variant="link"
          data-testid="account-dashboard-app-modal-cancel"
          onClick={onClose}
        >
          {t('cancel')}
        </Button>,
      ]}
    >
      <Form onSubmit={(event) => event.preventDefault()}>
        <Grid hasGutter>
          <GridItem>
            <FormGroup label={t('accountDashboardType')} fieldId="app-type">
              <FormSelect
                id="app-type"
                data-testid="account-dashboard-app-modal-type"
                value={draft.type}
                onChange={(_event, value) =>
                  set({ type: value as App['type'] })
                }
              >
                <FormSelectOption
                  value="client"
                  label={t('accountDashboardLabelClient')}
                />
                <FormSelectOption
                  value="custom"
                  label={t('accountDashboardLabelCustom')}
                />
              </FormSelect>
            </FormGroup>
          </GridItem>

          <GridItem>{field('id', t('accountDashboardId'), 'mail')}</GridItem>
          {draft.type === 'client' ? (
            <GridItem>
              <FormGroup
                label={t('accountDashboardClient')}
                fieldId="app-client"
              >
                {clients ? (
                  <FormSelect
                    id="app-client"
                    data-testid="account-dashboard-app-modal-client"
                    value={draft.clientId}
                    onChange={(_event, value) =>
                      set({ clientId: value, clientRoles: [] })
                    }
                  >
                    <FormSelectOption
                      value=""
                      label={t('accountDashboardChooseClient')}
                      isPlaceholder
                    />
                    {clients.map((client) => (
                      <FormSelectOption
                        key={client.id}
                        value={client.clientId}
                        label={client.clientId}
                      />
                    ))}
                  </FormSelect>
                ) : (
                  <TextInput
                    id="app-client"
                    data-testid="account-dashboard-app-modal-client"
                    value={draft.clientId}
                    onChange={(_event, value) => set({ clientId: value })}
                  />
                )}
              </FormGroup>
            </GridItem>
          ) : (
            <>
              <GridItem>{field('name', t('accountDashboardName'))}</GridItem>
              <GridItem>
                {field('url', t('accountDashboardUrl'), 'https://')}
              </GridItem>
              <GridItem>
                {field('description', t('accountDashboardAppDescription'))}
              </GridItem>
            </>
          )}

          <GridItem>
            {field('icon', t('accountDashboardIcon'), 'https://')}
          </GridItem>

          <GridItem>
            <FormGroup
              label={t('accountDashboardGroup')}
              fieldId="app-category"
            >
              <FormSelect
                id="app-category"
                data-testid="account-dashboard-app-modal-category"
                value={draft.category}
                onChange={(_event, value) => set({ category: value })}
              >
                <FormSelectOption
                  value=""
                  label={t('accountDashboardNoGroup')}
                />
                {categories.map((category) => (
                  <FormSelectOption
                    key={category.name}
                    value={category.name}
                    label={category.name}
                  />
                ))}
              </FormSelect>
            </FormGroup>
          </GridItem>

          {picksRoles && (
            <GridItem>
              <FormGroup
                label={t('accountDashboardClientRoles')}
                fieldId="app-client-roles"
              >
                {roleNames ? (
                  <MultiSelect
                    t={t}
                    id="app-client-roles"
                    data-testid="account-dashboard-app-modal-client-roles"
                    options={roleNames}
                    selections={draft.clientRoles}
                    onChange={(selections) => set({ clientRoles: selections })}
                    placeholder={t('accountDashboardChooseClientRoles')}
                  />
                ) : (
                  <TextInput
                    id="app-client-roles"
                    data-testid="account-dashboard-app-modal-client-roles"
                    value={draft.clientRoles.join(', ')}
                    onChange={(_event, value) =>
                      set({ clientRoles: list(value) })
                    }
                  />
                )}
              </FormGroup>
            </GridItem>
          )}

          {!usesClientRoles && (
            <GridItem>
              <FormGroup
                label={t('accountDashboardRestricted')}
                fieldId="app-restricted"
              >
                <Switch
                  id="app-restricted"
                  data-testid="account-dashboard-app-modal-restricted"
                  isChecked={draft.restricted}
                  onChange={(_event, on) => set({ restricted: on })}
                  aria-label={t('accountDashboardRestricted')}
                />
                <FormHelperText>
                  <HelperText>
                    <HelperTextItem data-testid="account-dashboard-app-modal-restricted-help">
                      {draft.restricted
                        ? t('accountDashboardRestrictedOn', {
                            role: appRoleName(draft.id.trim()),
                          })
                        : t('accountDashboardRestrictedOff', {
                            role: APPS_ROLE,
                          })}
                    </HelperTextItem>
                  </HelperText>
                </FormHelperText>
              </FormGroup>
            </GridItem>
          )}
        </Grid>
      </Form>
    </Modal>
  )
}

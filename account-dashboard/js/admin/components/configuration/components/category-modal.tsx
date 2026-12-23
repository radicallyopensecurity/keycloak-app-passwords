import {
  Button,
  Form,
  FormGroup,
  FormHelperText,
  HelperText,
  HelperTextItem,
  Modal,
  ModalVariant,
  Switch,
  TextInput,
} from '@patternfly/react-core'
import type { ConsolePageProps } from '@radicallyopensecurity/keycloak-console-addons'
import type React from 'react'
import { useState } from 'react'
import type { Heading, Item } from '../types'
import { groupRoleName, isCategory, optional } from '../utils'

type CategoryModalProps = Pick<ConsolePageProps, 't'> & {
  items: Item[]
  index?: number
  onClose: () => void
  onSave: (items: Item[]) => void
}

export const CategoryModal: React.FC<CategoryModalProps> = ({
  t,
  items,
  index,
  onClose,
  onSave,
}) => {
  const found = index === undefined ? undefined : items[index]
  const existing = found && isCategory(found) ? found : undefined
  const [id, setId] = useState(existing?.id ?? '')
  const [name, setName] = useState(existing?.name ?? '')
  const [restricted, setRestricted] = useState(existing?.restricted ?? false)

  const submit = () => {
    const category: Heading = {
      type: 'category',
      id: optional(id),
      name: name.trim(),
      restricted: restricted ? true : undefined,
    }
    onSave(
      index === undefined
        ? [...items, category]
        : items.map((item, i) => (i === index ? category : item)),
    )
  }

  return (
    <Modal
      variant={ModalVariant.small}
      isOpen
      onClose={onClose}
      title={t(
        existing ? 'accountDashboardEditGroup' : 'accountDashboardAddGroup',
      )}
      data-testid="account-dashboard-group-modal"
      actions={[
        <Button
          key="save"
          variant="primary"
          data-testid="account-dashboard-group-modal-save"
          onClick={submit}
        >
          {t('accountDashboardSave')}
        </Button>,
        <Button
          key="cancel"
          variant="link"
          data-testid="account-dashboard-group-modal-cancel"
          onClick={onClose}
        >
          {t('cancel')}
        </Button>,
      ]}
    >
      <Form onSubmit={(event) => event.preventDefault()}>
        <FormGroup
          label={t('accountDashboardName')}
          fieldId="category-name"
          isRequired
        >
          <TextInput
            id="category-name"
            data-testid="account-dashboard-group-modal-name"
            value={name}
            onChange={(_event, value) => setName(value)}
          />
        </FormGroup>

        <FormGroup
          label={t('accountDashboardId')}
          fieldId="category-id"
          isRequired={restricted}
        >
          <TextInput
            id="category-id"
            data-testid="account-dashboard-group-modal-id"
            value={id}
            placeholder="work"
            onChange={(_event, value) => setId(value)}
          />
        </FormGroup>

        <FormGroup
          label={t('accountDashboardRestricted')}
          fieldId="category-restricted"
        >
          <Switch
            id="category-restricted"
            data-testid="account-dashboard-group-modal-restricted"
            isChecked={restricted}
            onChange={(_event, on) => setRestricted(on)}
            aria-label={t('accountDashboardRestricted')}
          />
          <FormHelperText>
            <HelperText>
              <HelperTextItem data-testid="account-dashboard-group-modal-restricted-help">
                {restricted
                  ? t('accountDashboardGroupRestrictedOn', {
                      role: groupRoleName(id.trim()),
                    })
                  : t('accountDashboardGroupRestrictedOff')}
              </HelperTextItem>
            </HelperText>
          </FormHelperText>
        </FormGroup>
      </Form>
    </Modal>
  )
}

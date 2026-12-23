import {
  Button,
  Checkbox,
  Form,
  FormGroup,
  FormHelperText,
  HelperText,
  HelperTextItem,
  InputGroup,
  InputGroupItem,
  InputGroupText,
  Modal,
  ModalVariant,
  TextInput,
} from '@patternfly/react-core'
import type React from 'react'
import { useState } from 'react'
import { label } from '../../i18n'
import type { CustomRoleModalProps } from './types'

export const CUSTOM_PREFIX = 'custom-'

const SUFFIX = /^[a-z0-9]+(-[a-z0-9]+)*$/

const ROLE_LIST = {
  display: 'grid',
  gap: 'var(--pf-v5-global--spacer--md)',
  '--pf-v5-c-check--GridGap': '0 var(--pf-v5-global--spacer--sm)',
  '--pf-v5-c-check__description--MarginTop': '0',
} as React.CSSProperties

export const CustomRoleModal: React.FC<CustomRoleModalProps> = ({
  t,
  role,
  available,
  grants,
  onSave,
  onClose,
  'data-testid': testId = 'custom-role-modal',
}) => {
  const [suffix, setSuffix] = useState(
    role ? role.name.slice(CUSTOM_PREFIX.length) : '',
  )
  const [description, setDescription] = useState(role?.description ?? '')
  const [roles, setRoles] = useState<string[]>(role?.roles ?? [])
  const [granted, setGranted] = useState<Record<string, string[]>>(
    role?.grants ?? {},
  )
  const [saving, setSaving] = useState(false)

  const sorted = [...available].sort((a, b) => a.name.localeCompare(b.name))

  const isValid = SUFFIX.test(suffix)
  const showError = suffix !== '' && !isValid

  const toggle = (name: string, checked: boolean) =>
    setRoles((current) =>
      checked
        ? [...current, name]
        : current.filter((selected) => selected !== name),
    )

  const toggleGrant = (kind: string, id: string, checked: boolean) =>
    setGranted((current) => {
      const ids = current[kind] ?? []
      return {
        ...current,
        [kind]: checked
          ? [...ids, id]
          : ids.filter((selected) => selected !== id),
      }
    })

  const submit = async () => {
    setSaving(true)
    const saved = await onSave({
      name: `${CUSTOM_PREFIX}${suffix}`,
      description: description.trim() === '' ? undefined : description.trim(),
      roles: sorted
        .map((option) => option.name)
        .filter((name) => roles.includes(name)),
      grants: Object.fromEntries(
        grants.map((kind) => [
          kind.kind,
          kind.items
            .map((item) => item.id)
            .filter((id) => granted[kind.kind]?.includes(id)),
        ]),
      ),
    })
    setSaving(false)
    if (saved) {
      onClose()
    }
  }

  return (
    <Modal
      data-testid={testId}
      variant={ModalVariant.medium}
      isOpen
      onClose={onClose}
      title={
        role
          ? label(t, 'customRoleEditTitle', 'Edit custom role')
          : label(t, 'customRoleCreateTitle', 'New custom role')
      }
      actions={[
        <Button
          key="save"
          data-testid={`${testId}-save`}
          variant="primary"
          isDisabled={!isValid || saving}
          isLoading={saving}
          onClick={() => void submit()}
        >
          {label(t, 'save', 'Save')}
        </Button>,
        <Button
          key="cancel"
          variant="link"
          data-testid={`${testId}-cancel`}
          onClick={onClose}
        >
          {label(t, 'cancel', 'Cancel')}
        </Button>,
      ]}
    >
      <Form onSubmit={(event) => event.preventDefault()}>
        <FormGroup
          label={label(t, 'customRoleName', 'Name')}
          fieldId="custom-role-name"
          isRequired
        >
          <InputGroup>
            <InputGroupText>{CUSTOM_PREFIX}</InputGroupText>
            <InputGroupItem isFill>
              <TextInput
                id="custom-role-name"
                data-testid={`${testId}-name`}
                value={suffix}
                isDisabled={role !== undefined}
                validated={showError ? 'error' : 'default'}
                onChange={(_event, value) => setSuffix(value)}
              />
            </InputGroupItem>
          </InputGroup>
          <FormHelperText>
            <HelperText>
              <HelperTextItem variant={showError ? 'error' : 'default'}>
                {label(
                  t,
                  'customRoleNameHelp',
                  'Lower case letters, digits and dashes.',
                )}
              </HelperTextItem>
            </HelperText>
          </FormHelperText>
        </FormGroup>

        <FormGroup
          label={label(t, 'customRoleDescription', 'Description')}
          fieldId="custom-role-description"
        >
          <TextInput
            id="custom-role-description"
            data-testid={`${testId}-description`}
            value={description}
            onChange={(_event, value) => setDescription(value)}
          />
        </FormGroup>

        <FormGroup
          label={label(t, 'customRoleRoles', 'Roles')}
          fieldId="custom-role-roles"
          role="group"
        >
          <div style={ROLE_LIST}>
            {sorted.map((option) => (
              <Checkbox
                key={option.name}
                id={`custom-role-roles-${option.name}`}
                data-testid={`${testId}-role-${option.name}`}
                label={option.name}
                description={option.description}
                isChecked={roles.includes(option.name)}
                onChange={(_event, checked) => toggle(option.name, checked)}
              />
            ))}
          </div>
        </FormGroup>

        {grants.map((kind) => (
          <FormGroup
            key={kind.kind}
            label={kind.label ?? kind.kind}
            fieldId={`custom-role-grants-${kind.kind}`}
            role="group"
          >
            <div style={ROLE_LIST}>
              {kind.items.map((item) => (
                <Checkbox
                  key={item.id}
                  id={`custom-role-grants-${kind.kind}-${item.id}`}
                  data-testid={`${testId}-grant-${kind.kind}-${item.id}`}
                  label={item.label ?? item.id}
                  isChecked={granted[kind.kind]?.includes(item.id) ?? false}
                  onChange={(_event, checked) =>
                    toggleGrant(kind.kind, item.id, checked)
                  }
                />
              ))}
            </div>
          </FormGroup>
        ))}
      </Form>
    </Modal>
  )
}

import {
  Button,
  Form,
  FormGroup,
  FormHelperText,
  HelperText,
  HelperTextItem,
  Modal,
  ModalVariant,
  TextInput,
} from '@patternfly/react-core'
import type { ConsolePageProps } from '@radicallyopensecurity/keycloak-console-addons'
import type React from 'react'
import { useState } from 'react'
import type { Password } from '../types'
import { DEFAULT_LENGTH, isUndeclared, optional } from '../utils'

type PasswordDraft = {
  password: string
  created: string
  label: string
  length: string
}

type PasswordModalProps = Pick<ConsolePageProps, 't'> & {
  passwords: Password[]
  declared?: Set<string>
  index?: number
  onClose: () => void
  onSave: (passwords: Password[]) => void
}

export const PasswordModal: React.FC<PasswordModalProps> = ({
  t,
  passwords,
  declared,
  index,
  onClose,
  onSave,
}) => {
  const existing = index === undefined ? undefined : passwords[index]

  const [draft, setDraft] = useState<PasswordDraft>({
    password: existing?.password ?? '',
    created: existing?.created ?? '',
    label: existing?.label ?? '',
    length: existing?.length === undefined ? '' : String(existing.length),
  })

  const set = (patch: Partial<PasswordDraft>) =>
    setDraft((current) => ({ ...current, ...patch }))

  const submit = () => {
    const password: Password = {
      password: draft.password.trim(),
      created: draft.created.trim(),
      label: optional(draft.label),
      length: draft.length.trim() === '' ? undefined : Number(draft.length),
      renamedFrom:
        existing && existing.password !== draft.password.trim()
          ? existing.password
          : undefined,
    }

    if (index === undefined) {
      onSave([...passwords, password])
      return
    }

    onSave(passwords.map((item, i) => (i === index ? password : item)))
  }

  const field = (
    key: keyof PasswordDraft,
    label: string,
    placeholder?: string,
    type?: 'text' | 'number',
  ) => (
    <FormGroup label={label} fieldId={`password-${key}`}>
      <TextInput
        id={`password-${key}`}
        type={type}
        value={draft[key]}
        placeholder={placeholder}
        data-testid={`app-passwords-password-modal-${key}`}
        onChange={(_event, value) => set({ [key]: value })}
      />
      {(key === 'password' || key === 'created') &&
        isUndeclared(draft[key], declared) && (
          <FormHelperText>
            <HelperText>
              <HelperTextItem
                variant="warning"
                data-testid={`app-passwords-password-modal-${key}-undeclared`}
              >
                {t('appPasswordSettingsNotDeclared', {
                  name: draft[key].trim(),
                })}
              </HelperTextItem>
            </HelperText>
          </FormHelperText>
        )}
    </FormGroup>
  )

  return (
    <Modal
      variant={ModalVariant.medium}
      data-testid="app-passwords-password-modal"
      isOpen
      onClose={onClose}
      title={t(
        existing ? 'appPasswordSettingsEditTitle' : 'appPasswordSettingsAdd',
      )}
      actions={[
        <Button
          key="save"
          variant="primary"
          data-testid="app-passwords-password-modal-save"
          onClick={submit}
        >
          {t('appPasswordSettingsSave')}
        </Button>,
        <Button
          key="cancel"
          variant="link"
          data-testid="app-passwords-password-modal-cancel"
          onClick={onClose}
        >
          {t('cancel')}
        </Button>,
      ]}
    >
      <Form onSubmit={(event) => event.preventDefault()}>
        {field('password', t('appPasswordSettingsAttribute'), 'emailPassword')}

        {field(
          'created',
          t('appPasswordSettingsCreated'),
          'emailPasswordCreated',
        )}

        {field('label', t('appPasswordSettingsLabel'), 'Email')}

        {field(
          'length',
          t('appPasswordSettingsLength'),
          String(DEFAULT_LENGTH),
          'number',
        )}
      </Form>
    </Modal>
  )
}

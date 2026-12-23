import { Button, Modal, ModalVariant } from '@patternfly/react-core'
import type { ConsolePageProps } from '@radicallyopensecurity/keycloak-console-addons'
import type React from 'react'
import type { Confirm } from './types'

type ConfirmModalProps = Pick<ConsolePageProps, 't'> & {
  confirm?: Confirm
  label?: string
  onConfirm: (confirm: Confirm) => void
  onClose: () => void
}

export const ConfirmModal: React.FC<ConfirmModalProps> = ({
  confirm,
  label,
  onConfirm,
  onClose,
  t,
}) => {
  const deleting = confirm?.action === 'delete'

  return (
    <Modal
      variant={ModalVariant.small}
      data-testid="app-passwords-confirm"
      isOpen={!!confirm}
      onClose={onClose}
      title={
        confirm &&
        t(deleting ? 'appPasswordDeleteModal' : 'appPasswordRegenerateModal', {
          name: label,
        })
      }
      actions={[
        <Button
          key="confirm"
          variant="danger"
          data-testid="app-passwords-confirm-confirm"
          onClick={() => {
            if (confirm) {
              onConfirm(confirm)
            }
          }}
        >
          {t(deleting ? 'appPasswordDelete' : 'appPasswordRegenerate')}
        </Button>,
        <Button
          key="cancel"
          variant="link"
          data-testid="app-passwords-confirm-cancel"
          onClick={onClose}
        >
          {t('cancel')}
        </Button>,
      ]}
    >
      {t(
        deleting
          ? 'appPasswordDeleteDescription'
          : 'appPasswordRegenerateDescription',
      )}
    </Modal>
  )
}

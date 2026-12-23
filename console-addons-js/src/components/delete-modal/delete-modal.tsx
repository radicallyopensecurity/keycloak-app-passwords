import { Button, Modal, ModalVariant } from '@patternfly/react-core'
import type React from 'react'
import { label } from '../../i18n'
import type { DeleteModalProps } from './types'

export const DeleteModal: React.FC<DeleteModalProps> = ({
  t,
  isOpen,
  title,
  description,
  confirmLabel,
  onConfirm,
  onClose,
  'data-testid': testId = 'delete-modal',
}) => (
  <Modal
    data-testid={testId}
    variant={ModalVariant.small}
    isOpen={isOpen}
    onClose={onClose}
    title={title}
    actions={[
      <Button
        key="confirm"
        variant="danger"
        data-testid={`${testId}-confirm`}
        onClick={onConfirm}
      >
        {confirmLabel ?? label(t, 'remove', 'Remove')}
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
    {description}
  </Modal>
)

import { Button, Modal, ModalVariant } from '@patternfly/react-core'
import type React from 'react'
import { label } from '../../i18n'
import type { CreateClientModalProps } from './types'

export const CreateClientModal: React.FC<CreateClientModalProps> = ({
  t,
  isOpen,
  clientId,
  onConfirm,
  onClose,
  'data-testid': testId = 'create-client-modal',
}) => (
  <Modal
    data-testid={testId}
    variant={ModalVariant.small}
    isOpen={isOpen}
    onClose={onClose}
    title={label(t, 'createClientTitle', 'New client?')}
    actions={[
      <Button
        key="confirm"
        variant="primary"
        data-testid={`${testId}-confirm`}
        onClick={onConfirm}
      >
        {label(t, 'createClientConfirm', 'New client')}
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
    {label(
      t,
      'createClientDescription',
      `Enabling creates the client ${clientId} in this realm. It holds the extension's roles.`,
      { clientId },
    )}
  </Modal>
)

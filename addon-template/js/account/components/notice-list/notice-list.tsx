import { Card, CardBody, Stack, StackItem } from '@patternfly/react-core'
import type React from 'react'
import './notice-list.css'

export type Notice = { id: string; text: string }

type NoticeListProps = { notices: Notice[] }

export const NoticeList: React.FC<NoticeListProps> = ({ notices }) => (
  <Stack hasGutter>
    {notices.map((notice) => (
      <StackItem key={notice.id}>
        <Card
          isFlat
          className="template-notice"
          data-testid={`template-notice-${notice.id}`}
        >
          <CardBody>{notice.text}</CardBody>
        </Card>
      </StackItem>
    ))}
  </Stack>
)

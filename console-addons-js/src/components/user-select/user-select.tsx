import {
  MenuToggle,
  Select,
  SelectList,
  SelectOption,
  TextInputGroup,
  TextInputGroupMain,
} from '@patternfly/react-core'
import type React from 'react'
import { useEffect, useState } from 'react'
import { label } from '../../i18n'
import type { UserSelectProps, UserSummary } from './types'

export const UserSelect: React.FC<UserSelectProps> = ({
  t,
  fetch,
  realm,
  id,
  user,
  onChange,
  placeholder,
  'data-testid': base,
}) => {
  const testId = base ?? id
  const [isOpen, setIsOpen] = useState(false)
  const [input, setInput] = useState('')
  const [users, setUsers] = useState<UserSummary[]>([])

  useEffect(() => {
    if (input.trim() === '') {
      setUsers([])
      return
    }

    const query = new URLSearchParams({
      search: input.trim(),
      max: '10',
      briefRepresentation: 'true',
    })
    let current = true
    const timer = setTimeout(() => {
      void fetch(`/admin/realms/${encodeURIComponent(realm)}/users?${query}`)
        .then((response) => (response.ok ? response.json() : []))
        .catch(() => [])
        .then((found: UserSummary[]) => current && setUsers(found))
    }, 250)

    return () => {
      current = false
      clearTimeout(timer)
    }
  }, [fetch, realm, input])

  return (
    <Select
      isOpen={isOpen}
      selected={user?.id}
      onSelect={(_event, value) => {
        onChange(users.find((item) => item.id === value))
        setInput('')
        setIsOpen(false)
      }}
      onOpenChange={setIsOpen}
      popperProps={{ appendTo: () => document.body }}
      toggle={(ref) => (
        <MenuToggle
          ref={ref}
          id={id}
          data-testid={testId}
          variant="typeahead"
          isFullWidth
          isExpanded={isOpen}
          onClick={() => setIsOpen(!isOpen)}
        >
          <TextInputGroup isPlain>
            <TextInputGroupMain
              value={isOpen || input !== '' ? input : (user?.username ?? '')}
              data-testid={`${testId}-input`}
              placeholder={placeholder ?? label(t, 'searchUser', 'Search user')}
              autoComplete="off"
              onClick={() => setIsOpen(!isOpen)}
              onChange={(_event, value) => {
                setInput(value)
                setIsOpen(true)
              }}
            />
          </TextInputGroup>
        </MenuToggle>
      )}
    >
      <SelectList>
        {users.map((item) => (
          <SelectOption
            key={item.id}
            value={item.id}
            description={item.email}
            data-testid={`${testId}-option-${item.username}`}
          >
            {item.username}
          </SelectOption>
        ))}

        {users.length === 0 && (
          <SelectOption isDisabled value="">
            {input.trim() === ''
              ? label(t, 'typeToSearch', 'Type to search')
              : label(t, 'noResultsFound', 'No results found')}
          </SelectOption>
        )}
      </SelectList>
    </Select>
  )
}

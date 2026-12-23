import {
  Button,
  Chip,
  ChipGroup,
  MenuToggle,
  Select,
  SelectList,
  SelectOption,
  TextInputGroup,
  TextInputGroupMain,
  TextInputGroupUtilities,
} from '@patternfly/react-core'
import { TimesIcon } from '@patternfly/react-icons'
import type React from 'react'
import { useState } from 'react'
import { label } from '../../i18n'
import type { MultiSelectProps } from './types'

export const MultiSelect: React.FC<MultiSelectProps> = ({
  t,
  id,
  options,
  selections,
  onChange,
  isCreatable,
  placeholder,
  'data-testid': base,
}) => {
  const testId = base ?? id
  const [isOpen, setIsOpen] = useState(false)
  const [input, setInput] = useState('')

  const query = input.trim()
  const matches = options.filter((option) =>
    option.toLowerCase().includes(query.toLowerCase()),
  )
  const canCreate =
    isCreatable === true &&
    query !== '' &&
    !options.includes(query) &&
    !selections.includes(query)

  const toggle = (value: string) => {
    if (selections.includes(value)) {
      onChange(selections.filter((selection) => selection !== value))
    } else {
      onChange([...selections, value])
    }
    setInput('')
  }

  const onKeyDown = (event: React.KeyboardEvent) => {
    if (event.key !== 'Enter') {
      return
    }
    event.preventDefault()

    if (canCreate) {
      toggle(query)
    } else if (matches.length === 1) {
      toggle(matches[0])
    }
  }

  return (
    <Select
      isOpen={isOpen}
      selected={selections}
      onSelect={(_event, value) => toggle(String(value))}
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
              value={input}
              data-testid={`${testId}-input`}
              placeholder={selections.length === 0 ? placeholder : undefined}
              autoComplete="off"
              onClick={() => setIsOpen(!isOpen)}
              onChange={(_event, value) => {
                setInput(value)
                setIsOpen(true)
              }}
              onKeyDown={onKeyDown}
            >
              <ChipGroup>
                {selections.map((selection) => (
                  <Chip
                    key={selection}
                    data-testid={`${testId}-chip-${selection}`}
                    onClick={(event) => {
                      event.stopPropagation()
                      toggle(selection)
                    }}
                  >
                    {selection}
                  </Chip>
                ))}
              </ChipGroup>
            </TextInputGroupMain>

            <TextInputGroupUtilities>
              {(selections.length > 0 || input !== '') && (
                <Button
                  variant="plain"
                  aria-label={label(t, 'clear', 'Clear')}
                  data-testid={`${testId}-clear`}
                  onClick={() => {
                    onChange([])
                    setInput('')
                  }}
                >
                  <TimesIcon />
                </Button>
              )}
            </TextInputGroupUtilities>
          </TextInputGroup>
        </MenuToggle>
      )}
    >
      <SelectList isAriaMultiselectable>
        {canCreate && (
          <SelectOption value={query} data-testid={`${testId}-create`}>
            {label(t, 'createValue', `New "${query}"`, { value: query })}
          </SelectOption>
        )}

        {matches.map((option) => (
          <SelectOption
            key={option}
            value={option}
            data-testid={`${testId}-option-${option}`}
            isSelected={selections.includes(option)}
          >
            {option}
          </SelectOption>
        ))}

        {!canCreate && matches.length === 0 && (
          <SelectOption isDisabled value="">
            {label(t, 'noResultsFound', 'No results found')}
          </SelectOption>
        )}
      </SelectList>
    </Select>
  )
}

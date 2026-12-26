import type { Ref } from 'react'
import { Check } from 'lucide-react'

type ChoiceButtonsProps = {
  name: string
  options: readonly { value: string; label: string }[]
  value: string
  onChange: (value: string) => void
  onBlur?: () => void
  /** Lets react-hook-form focus the group when it is invalid. */
  inputRef?: Ref<HTMLInputElement>
  labelledBy: string
  describedBy?: string
  invalid?: boolean
}

// A yes/no or yes/no/not sure question shown as buttons. These are native radio inputs, so screen
// readers and the arrow keys treat them as one "pick one" group.
export default function ChoiceButtons({
  name,
  options,
  value,
  onChange,
  onBlur,
  inputRef,
  labelledBy,
  describedBy,
  invalid,
}: ChoiceButtonsProps) {
  return (
    <div
      role="radiogroup"
      aria-labelledby={labelledBy}
      aria-describedby={describedBy}
      aria-invalid={invalid}
      aria-required
      // Buttons share the row on touch screens and are compact on desktop.
      className="flex gap-2"
    >
      {options.map((option, index) => (
        <label
          key={option.value}
          className={`relative flex min-h-11 flex-1 whitespace-nowrap lg:flex-none cursor-pointer items-center justify-center gap-1.5 rounded-md border px-2 py-2 text-center text-sm font-medium lg:min-h-7 lg:min-w-20 lg:gap-1 lg:px-2 lg:py-1 lg:text-xs transition-colors hover:bg-muted has-[:checked]:border-primary has-[:checked]:bg-primary/10 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring ${
            invalid ? 'border-destructive' : 'border-input'
          }`}
        >
          <input
            ref={index === 0 ? inputRef : undefined}
            type="radio"
            name={name}
            value={option.value}
            checked={value === option.value}
            onChange={() => onChange(option.value)}
            onBlur={onBlur}
            className="peer sr-only"
          />
          <Check aria-hidden="true" className="hidden size-4 shrink-0 peer-checked:block lg:size-3.5" />
          {option.label}
        </label>
      ))}
    </div>
  )
}

import type { Ref } from 'react'
import { Check, type LucideIcon } from 'lucide-react'

type UsageTileProps = {
  id: string
  label: string
  icon: LucideIcon
  checked: boolean
  onChange: (checked: boolean) => void
  inputRef?: Ref<HTMLInputElement>
}

// A checkbox drawn as a tile. The native input stays, so it is still announced as a
// checkbox and toggled with Space. The icon is decoration; the text is the name.
export default function UsageTile({
  id,
  label,
  icon: Icon,
  checked,
  onChange,
  inputRef,
}: UsageTileProps) {
  return (
    <label
      htmlFor={id}
      className="relative flex min-h-16 cursor-pointer flex-col items-center justify-center gap-1 rounded-md border border-input px-2 py-3 text-center text-sm font-medium sm:flex-row sm:justify-start sm:gap-3 sm:px-3 sm:pr-8 sm:text-left transition-colors hover:bg-muted has-[:checked]:border-primary has-[:checked]:bg-primary/10 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring"
    >
      <input
        ref={inputRef}
        id={id}
        type="checkbox"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
        className="peer sr-only"
      />
      <Icon aria-hidden="true" className="size-5 shrink-0 text-muted-foreground peer-checked:text-primary-text" />
      <span className="min-w-0 break-words">{label}</span>
      <Check aria-hidden="true" className="invisible absolute top-2 right-2 size-4 text-primary-text peer-checked:visible sm:top-1/2 sm:-translate-y-1/2" />
    </label>
  )
}

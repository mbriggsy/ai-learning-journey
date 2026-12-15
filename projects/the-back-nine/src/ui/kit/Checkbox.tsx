/**
 * src/ui/kit/Checkbox.tsx: a checkbox with its words after it (plan 3.1; ref 2.8's Edit drawer checklist), copied from
 * shadcn's Base UI `checkbox` and restyled. The box's edge is `--stone-500` (4.8:1 on white, so the control itself
 * clears SC 1.4.11's 3:1); checked is a blue-ink fill WITH a white check mark, so the mark carries the state.
 *
 * `description` (U11's A7, design-law [6](a)): help under the words, tied to the box by `aria-describedby`, set in line
 * with the words (past the box and its gap) and kept outside the label, so a press on the help toggles nothing.
 */
import { useId } from 'react'
import { Checkbox as CheckboxPrimitive } from '@base-ui/react/checkbox'
import { Check } from 'lucide-react'
import { cn } from './cn'

export interface CheckboxProps {
  readonly label: string
  readonly checked: boolean
  readonly onCheckedChange: (checked: boolean) => void
  readonly disabled?: boolean
  readonly className?: string
  /** Help under the words, read with the box (its `aria-describedby`). */
  readonly description?: string
}

export function Checkbox({ label, checked, onCheckedChange, disabled = false, className, description }: CheckboxProps) {
  const labelId = useId()
  const descriptionId = useId()
  const box = (
    <label className={cn('inline-flex cursor-pointer items-center gap-3 text-body text-stone-900', className)}>
      <CheckboxPrimitive.Root
        aria-labelledby={labelId}
        {...(description !== undefined ? { 'aria-describedby': descriptionId } : {})}
        checked={checked}
        onCheckedChange={(next) => onCheckedChange(next)}
        disabled={disabled}
        className={cn(
          'flex size-4.5 shrink-0 items-center justify-center rounded-bar border border-stone-500 bg-bg',
          'data-checked:border-blue-ink data-checked:bg-blue-ink data-checked:text-bg',
          'data-disabled:cursor-not-allowed data-disabled:opacity-50',
        )}
      >
        <CheckboxPrimitive.Indicator className="flex">
          <Check size={14} strokeWidth={2} aria-hidden="true" />
        </CheckboxPrimitive.Indicator>
      </CheckboxPrimitive.Root>
      <span id={labelId}>{label}</span>
    </label>
  )
  if (description === undefined) return box
  return (
    <div className="flex flex-col gap-1">
      {box}
      <p id={descriptionId} className="pl-7.5 text-label text-stone-600">
        {description}
      </p>
    </div>
  )
}

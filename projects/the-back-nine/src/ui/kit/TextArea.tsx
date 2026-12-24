/*
 * src/ui/kit/TextArea.tsx: a box for paragraphs, in `TextInput`'s look: the label above, a white box with a 1 px
 * `--stone-300` edge and a 2 px blue-ink focus ring. Two things differ. Enter adds a line, so it never commits. And the
 * caller holds the text as it is typed (`onChange`), so it can say that what is on screen is not in the plan yet; it
 * commits on `onBlur`. The box grows with its text and never scrolls inside itself where the browser can do that.
 */
import { useId } from 'react'
import { cn } from './cn'

export interface TextAreaProps {
  readonly label: string
  readonly value: string
  readonly onChange: (value: string) => void
  readonly onBlur: () => void
  readonly maxLength?: number
  readonly description?: string
  readonly className?: string
}

export function TextArea({ label, value, onChange, onBlur, maxLength, description, className }: TextAreaProps) {
  const id = useId()
  const helpId = `${id}-help`
  return (
    <div className={cn('flex flex-col gap-1', className)}>
      <label htmlFor={id} className="text-body text-stone-900">
        {label}
      </label>
      <textarea
        id={id}
        rows={12}
        maxLength={maxLength}
        value={value}
        aria-describedby={description !== undefined ? helpId : undefined}
        onChange={(e) => onChange(e.target.value)}
        onBlur={onBlur}
        className={cn(
          'field-sizing-content min-h-75 w-full resize-y rounded-control border border-stone-300 bg-bg p-3 text-body text-stone-900',
          'focus:outline-2 focus:outline-offset-2 focus:outline-blue-ink',
        )}
      />
      {description !== undefined ? (
        <p id={helpId} className="text-label text-stone-600">
          {description}
        </p>
      ) : null}
    </div>
  )
}

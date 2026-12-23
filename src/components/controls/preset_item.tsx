import { useRef, useState, type ReactNode } from 'react'
import { Copy, Save, Trash2 } from 'lucide-react'
import { cn } from '@/lib/utils'

const itemAction = cn(
  'flex h-full w-6 shrink-0 items-center justify-center text-ink-2 transition-colors duration-100 hover:text-ink',
  'focus-visible:-outline-offset-2 max-md:w-11'
)

interface PresetItemProps {
  // What the row is found by, by whoever lists it
  id?: string
  name: string
  // What the preset shows, read with its name
  description?: string
  active: boolean
  // The current setup differs from the active preset
  modified: boolean
  // A built-in preset can be applied, never copied, updated or deleted
  builtIn: boolean
  // What the update saves into the preset: "the current settings"
  subject: string
  // Drawn after the name, such as a mark for a preset saved with the scene
  badge?: ReactNode
  onApply: () => void
  // Puts the preset's settings, as saved, on the clipboard
  onCopy: () => void
  onUpdate: () => void
  onDelete: () => void
  className?: string
  nameClassName?: string
}

// One preset, a row on the panel's grid: a filled mark and the ink's full weight say which one is on; a
// click applies it; the active one says when the setup has moved away from it and offers to save the change
// into it; deleting takes a second press, and the focus then moves to the neighbouring preset instead of
// falling back to the page. A saved preset's three actions (update, copy, delete) keep their places at the
// row's end whether or not they are there, and the second press stands in all, so the name never moves
function PresetItem ({
  id,
  name,
  description,
  active,
  modified,
  builtIn,
  subject,
  badge,
  onApply,
  onCopy,
  onUpdate,
  onDelete,
  className,
  nameClassName
}: PresetItemProps) {
  const [confirming, setConfirming] = useState(false)
  const changed = active && modified
  const applyButton = useRef<HTMLButtonElement>(null)
  const deleteButton = useRef<HTMLButtonElement>(null)
  const cancelConfirm = () => {
    setConfirming(false)
    // The trash button comes back in place of Delete; the focus returns to it
    requestAnimationFrame(() => deleteButton.current?.focus())
  }

  return (
    <li
      data-preset-id={id}
      className={cn('grid h-[1.625rem] grid-cols-[1.5rem_minmax(0,1fr)_auto] items-stretch border-b border-rule text-label max-md:h-11', active && 'bg-ink/[0.07]', className)}
      // Leaving with the pointer cancels a pending Delete, unless the keyboard is on it; the focus goes back to
      // the trash button instead of falling to the page
      onMouseLeave={(event) => {
        if (confirming && !event.currentTarget.querySelector(':focus-visible')) cancelConfirm()
      }}
    >
      <span aria-hidden="true" className="flex items-center justify-center">
        <span className={cn('h-[0.3125rem] w-[0.3125rem] rounded-full', active ? 'bg-ink forced-colors:bg-[Highlight]' : 'bg-transparent')} />
      </span>
      <button
        ref={applyButton}
        type="button"
        aria-pressed={active}
        aria-description={description}
        title={changed ? 'Back to this preset as saved; Ctrl+Z brings your changes back' : undefined}
        onClick={onApply}
        className={cn(
          'flex h-full min-w-0 items-center gap-2 px-0.5 text-left transition-colors duration-100 hover:text-ink focus-visible:-outline-offset-2',
          active ? 'font-medium text-ink' : 'text-ink/80',
          nameClassName
        )}
      >
        <span className="truncate">{name}</span>
        {badge}
        {changed && <span className="shrink-0 font-normal text-ink-2">changed</span>}
      </button>

      {/* Three places, kept for every saved preset; a built-in one has no actions and gives its name the room */}
      <div className={cn('flex shrink-0 items-stretch justify-end', !builtIn && 'w-[4.5rem] max-md:w-[8.25rem]')}>
        {!builtIn && confirming && (
          <button
            type="button"
            autoFocus
            aria-label={`Delete ${name} now`}
            onClick={(event) => {
              const item = event.currentTarget.closest('li')
              // The preset after it, or the one before; the last of its group hands the focus to the end
              // of the group above (preset_control.tsx)
              const neighbour = (item?.nextElementSibling ?? item?.previousElementSibling ??
                item?.closest('[data-preset-group]')?.previousElementSibling?.querySelector('li:last-child'))?.querySelector('button')
              neighbour?.focus()
              onDelete()
            }}
            onBlur={() => setConfirming(false)}
            data-escape-cancels=""
            onKeyDown={(event) => {
              if (event.key !== 'Escape') return
              // Escape cancels the delete, not the panel around it
              event.preventDefault()
              event.stopPropagation()
              cancelConfirm()
            }}
            className="flex h-full w-full items-center justify-center bg-danger/10 text-micro font-medium text-danger transition-colors duration-100 hover:bg-danger/20 focus-visible:-outline-offset-2 focus-visible:outline-danger"
          >
            Delete
          </button>
        )}
        {!builtIn && !confirming && changed && (
          <button
            type="button"
            aria-label={`Update ${name} with ${subject}`}
            title={`Update with ${subject}`}
            onClick={() => {
              // The button goes away once the preset matches; the focus stays on the preset
              applyButton.current?.focus()
              onUpdate()
            }}
            className={itemAction}
          >
            <Save aria-hidden="true" className="h-3.5 w-3.5" />
          </button>
        )}
        {!builtIn && !confirming && (
          <button
            type="button"
            aria-label={`Copy the settings of ${name}`}
            title="Copy its settings as text"
            onClick={onCopy}
            className={itemAction}
          >
            <Copy aria-hidden="true" className="h-3.5 w-3.5" />
          </button>
        )}
        {!builtIn && !confirming && (
          <button
            ref={deleteButton}
            type="button"
            aria-label={`Delete ${name}`}
            title="Delete"
            onClick={() => setConfirming(true)}
            className={itemAction}
          >
            <Trash2 aria-hidden="true" className="h-3.5 w-3.5" />
          </button>
        )}
      </div>
    </li>
  )
}

// The last change to the presets could not be written to the browser's storage
export function PresetStorageAlert ({ className }: { className?: string }) {
  return (
    <p role="alert" className={cn('text-micro text-danger', className)}>
      Not saved in this browser: lost on reload
    </p>
  )
}

export default PresetItem

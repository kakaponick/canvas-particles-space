import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'
import { settingsCategory } from '../../lib/settings_categories'
import type { SettingsCategoryId } from '../../lib/simulation_specs'
import { useWorkspace } from '../../store/workspace_store'
import { LINK } from './list_ways'

// The name of a category over its rows, the way to its card, with what acts on all of them at the line's end
export function CategoryHead ({ id, Heading, reset }: { id: SettingsCategoryId, Heading: 'h3' | 'h4', reset?: ReactNode }) {
  const { title } = settingsCategory(id)
  return (
    <div data-category-head={id} className="mb-1 mt-1 grid h-[1.625rem] grid-cols-[1.5rem_minmax(0,1fr)_auto] max-md:h-11 [@media(pointer:coarse)]:h-11">
      <Heading className="col-start-2 flex min-w-0 px-0.5 text-micro font-medium text-muted-foreground">
        <button
          type="button"
          title={`Open the ${title} card`}
          onClick={event => useWorkspace.getState().show(id, undefined, event.currentTarget)}
          className="group flex min-w-0 items-center pr-2 text-left transition-colors duration-100 hover:text-foreground focus-visible:-outline-offset-2"
        >
          <span className={cn('truncate', LINK)}>{title}</span>
        </button>
      </Heading>
      {reset && <span className="col-start-3 flex items-center pr-1.5">{reset}</span>}
    </div>
  )
}

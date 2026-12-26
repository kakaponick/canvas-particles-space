import { sayWay, wayParts } from '../../lib/key_ways'

// The keys and gestures of a mode as they are drawn, for the scene's card of them (deck/controls_list.tsx) and
// the film player's sheet (film_player.tsx), and that sheet's list

export interface ShortcutRow {
  // The way to do it, as key_ways.ts reads it
  keys: string[]
  does: string
}

export interface ShortcutGroup {
  group: string
  keys: ShortcutRow[]
}

/** One way to do a thing: its keys as caps, a plus where they are held together and a slash where any of them does it, its gesture in words */
export function Keys ({ keys }: { keys: readonly string[] }) {
  return (
    <span className="relative inline-flex flex-wrap items-center gap-0.5">
      <span className="sr-only">{sayWay(keys)}</span>
      {wayParts(keys).map(({ kind, text }, index) => kind === 'key'
        ? <kbd key={index} aria-hidden="true" className="min-w-5 border border-ink/30 bg-ink/[0.06] px-1 py-0.5 text-center font-sans text-micro leading-4 text-ink">{text}</kbd>
        : <span key={index} aria-hidden="true" className={`text-micro text-ink-2 ${kind === 'words' && index > 0 ? 'ml-0.5' : ''}`}>{text}</span>)}
    </span>
  )
}

export function ShortcutGroups ({ groups }: { groups: readonly ShortcutGroup[] }) {
  return (
    <>
      {groups.map(group => (
        <section key={group.group} className="flex break-inside-avoid flex-col gap-1.5">
          <h3 className="text-micro font-semibold text-ink-2">{group.group}</h3>
          {/* One width for the keys in every group, so what each does starts on one line down the sheet */}
          <dl className="grid grid-cols-[10rem_1fr] gap-x-4 gap-y-1.5">
            {group.keys.map(row => (
              <div key={[...row.keys, row.does].join(' ')} className="contents">
                <dt><Keys keys={row.keys} /></dt>
                <dd className="self-center text-label text-ink/90">{row.does}</dd>
              </div>
            ))}
          </dl>
        </section>
      ))}
    </>
  )
}

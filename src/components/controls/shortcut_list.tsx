// The keys and gestures of a mode as they are drawn, for the scene's card of them (deck/controls_list.tsx) and
// the film player's sheet (film_player.tsx), and that sheet's list

export interface ShortcutRow {
  // The keys or the gesture, each drawn as a key; '…' between two stands for the ones between, and a word in
  // parentheses is said as it is ('(drag)')
  keys: string[]
  does: string
}

export interface ShortcutGroup {
  group: string
  keys: ShortcutRow[]
}

/** One way to do a thing: its keys as caps, its gesture in words */
export function Keys ({ keys }: { keys: readonly string[] }) {
  return (
    <span className="inline-flex flex-wrap items-center gap-1">
      {keys.map((key, index) => key === '…'
        ? <span key={index} aria-hidden="true" className="text-ink-2">…</span>
        : key.startsWith('(')
          ? <span key={index} className="text-micro text-ink-2">{key.slice(1, -1)}</span>
          : <kbd key={index} className="min-w-6 border border-ink/30 bg-ink/[0.06] px-1.5 py-0.5 text-center font-sans text-micro leading-4 text-ink">{key}</kbd>)}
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

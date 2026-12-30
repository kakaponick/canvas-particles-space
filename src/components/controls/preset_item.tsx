import { memo, useLayoutEffect, useRef, useState, type MouseEvent } from 'react'
import { Camera, Copy, Layers2, Save, Trash2 } from 'lucide-react'
import { cn } from '@/lib/utils'
import { ARMED_BUTTON, useArmed } from '../../hooks/use_armed'
import { cleanPresetName, type SimulationPreset } from '../../lib/simulation_presets'
import { nameProblem } from '../../lib/preset_names'
import { BUILT_IN_NAMES, usePresetStore } from '../../store/preset_store'
import { bringsBack } from '../../store/undo_words'
import { layOverFilm } from '../deck/commands'
import NameField from './name_field'
import { PopMenu, type MenuItem } from './pop_menu'
import Still from './still'

const itemAction = cn(
  'flex h-full w-6 shrink-0 items-center justify-center text-muted-foreground transition-colors duration-100 hover:text-foreground',
  'focus-visible:-outline-offset-2 max-md:[@media(pointer:coarse)]:w-11'
)

type Preset = Readonly<SimulationPreset>

/** What a row can do with its preset, one object to a kind of preset, so a row is drawn again only when its own words change */
export interface PresetActs {
  apply: (preset: Preset) => void
  // Puts the preset's settings, as saved, on the clipboard
  copy?: (preset: Preset) => void
  // Writes the settings as they stand, and the picture they draw, into the preset
  update?: (preset: Preset) => void
  rename?: (preset: Preset, name: string) => void
  remove?: (preset: Preset) => void
}

interface PresetItemProps {
  preset: Preset
  acts: PresetActs
  // What the preset shows, read with its name
  description: string
  // Its picture; none leaves a plate
  still?: string
  active: boolean
  // The current setup differs from the active preset
  changed: boolean
  // It is in use and nothing else has moved, but the camera stands elsewhere or it has no picture, and the scene can
  // give it one
  picturable: boolean
  // A film covers the scene: a preset written now has no picture
  filmed: boolean
  // A film is on show: a press on the row brings the scene back, and an act lays the settings over the film
  overFilm: boolean
  // How many settings stand on its Bench
  benched: number
}

// Why a saved preset cannot take a name, over the names of the others as they stand
const problemFor = (id: string) => (name: string) =>
  nameProblem(name, BUILT_IN_NAMES, usePresetStore.getState().presets.filter(other => other.id !== id).map(other => other.name))

// One preset, a row on the panel's grid: a filled mark and the ink's full weight say which one is on, its
// still shows what it draws; a press applies it; F2, the row's menu and, while its settings have not moved, a press
// on the name of the saved one in use type it anew. The active one, once the setup has moved away from it, offers to
// save the change into it. A right click, or the Menu key, opens the row's menu. Deleting and saving over are armed
// in place (use_armed.ts), and after a delete the focus moves to the neighbouring preset instead of falling back to the page. A
// saved preset's acts keep their places at the row's end whether or not they are there, and the armed press stands in
// all, so the name never moves. The list is one Tab stop, and the keys that go along it, and into a row's acts, are its
// own (preset_control.tsx)
const PresetItem = memo(function PresetItem ({ preset, acts, description, still, active, changed, picturable, filmed, overFilm, benched }: PresetItemProps) {
  const { id, name } = preset
  const [renaming, setRenaming] = useState(false)
  const row = useRef<HTMLLIElement>(null)
  const applyButton = useRef<HTMLButtonElement>(null)
  // The row had the focus of its field
  const giveBack = useRef(false)
  const { armed, arm, pressed, second, leave } = useArmed(id, (event) => {
    const item = event.currentTarget.closest('li')
    // The preset after it, or the one before; the last of its group hands the focus to the group below
    const next = item?.nextElementSibling ?? item?.previousElementSibling ?? item?.closest('[data-settings-group]')?.nextElementSibling?.querySelector('[data-group-head]')
    next?.querySelector('button')?.focus()
    acts.remove?.(preset)
  })
  // The button goes away once the preset matches; the focus stays on the preset
  const save = () => {
    applyButton.current?.focus()
    acts.update?.(preset)
  }
  // Saving over the saved settings; the view and the picture alone take one press
  const over = useArmed(`${id} ${changed}`, save)
  useLayoutEffect(() => {
    if (!renaming && giveBack.current) applyButton.current?.focus({ preventScroll: true })
    giveBack.current = false
  }, [renaming])

  const settings = `${benched} ${benched === 1 ? 'setting' : 'settings'}`
  const removal = `Delete ${name}${benched === 0 ? '' : active ? `; its Bench of ${settings} stays on show` : ` and its Bench of ${settings}`}`
  const update = changed
    ? `Update ${name} with the current settings${filmed && still ? '. Its picture is removed: a film covers the scene' : ''}`
    : `Update the view and picture of ${name}`
  // A row whose settings have moved gives its whole width to going back; a moved camera alone does not count
  const renamesByPress = Boolean(acts.rename) && active && !changed && !overFilm
  const handlePress = (event: MouseEvent) => {
    // The first press on the name; the second of a double press that applied it is none
    if (renamesByPress && event.detail === 1 && (event.target as Element).closest('[data-preset-label]')) setRenaming(true)
    else acts.apply(preset)
  }
  const items: MenuItem[] = [
    { label: overFilm ? 'Back to the scene' : 'Apply', onSelect: () => acts.apply(preset) },
    ...(overFilm ? [{ label: 'Lay over film', onSelect: () => layOverFilm(preset) }] : []),
    ...(acts.rename ? [{ label: 'Rename', keys: 'F2', onSelect: () => setRenaming(true) }] : []),
    ...(acts.update && (changed || picturable) ? [{ label: changed ? 'Update' : 'Update view and picture', onSelect: changed ? over.arm : save }] : []),
    ...(acts.copy ? [{ label: 'Copy settings', onSelect: () => acts.copy?.(preset) }] : []),
    ...(acts.remove ? [{ label: 'Delete', danger: true, rule: true, onSelect: arm }] : [])
  ]

  return (
    <li
      ref={row}
      data-preset-id={id}
      className={cn('relative grid h-8 grid-cols-[1.5rem_minmax(0,1fr)_auto_auto] items-stretch border-b border-border text-label has-[[aria-expanded=true]]:bg-hover max-md:[@media(pointer:coarse)]:h-11', active && 'bg-muted/50')}
      onPointerLeave={(event) => {
        leave(event)
        over.leave(event)
      }}
    >
      {/* The menu is asked for on the row itself: its button is not drawn, and the focus it is given back goes on to
          the row's own */}
      {!renaming && (
        <span
          className="pointer-events-none absolute inset-y-0 left-0 w-px overflow-hidden opacity-0"
          onFocus={(event) => { if (event.target.matches('[aria-haspopup="menu"]')) applyButton.current?.focus({ preventScroll: true }) }}
        >
          <PopMenu label={`Actions of ${name}`} items={items} around={row} roving arrowsPass>{null}</PopMenu>
        </span>
      )}
      <span aria-hidden="true" className="flex items-center justify-center">
        <span className={cn('h-[0.3125rem] w-[0.3125rem] rounded-full', active ? 'bg-primary forced-colors:bg-[Highlight]' : 'bg-transparent')} />
      </span>
      {renaming
        ? (
          <div className="flex min-w-0 items-center gap-2 px-0.5">
            <Still address={still} width={48} height={27} />
            <NameField
              name={name}
              problemOf={problemFor(id)}
              onTake={(typed) => { if (cleanPresetName(typed) !== name) acts.rename?.(preset, typed) }}
              onLeave={(focus) => {
                giveBack.current = focus
                setRenaming(false)
              }}
            />
          </div>
        )
        : (
          <button
            ref={applyButton}
            type="button"
            data-preset-apply=""
            // The list's own Tab stop is one of its rows (preset_control.tsx)
            tabIndex={-1}
            aria-current={active || undefined}
            aria-keyshortcuts={acts.rename && 'F2'}
            aria-description={`${description}${still ? '' : '. No picture yet'}${acts.remove ? `. ${acts.rename ? 'F2 renames it, the' : 'The'} right arrow goes to its buttons` : ''}`}
            title={overFilm ? `Back to the scene, ${active ? 'as you left it' : `as ${name}`}` : changed ? `Back to this preset as saved; ${bringsBack('your changes')}` : undefined}
            onClick={handlePress}
            onKeyDown={(event) => {
              if (event.key !== 'F2' || !acts.rename) return
              event.preventDefault()
              setRenaming(true)
            }}
            className={cn(
              'flex h-full min-w-0 items-center gap-2 px-0.5 text-left transition-colors duration-100 hover:text-foreground focus-visible:-outline-offset-2',
              active ? 'font-medium text-foreground' : 'text-foreground'
            )}
          >
            <Still address={still} width={48} height={27} />
            <span
              data-preset-label=""
              title={renamesByPress ? 'Rename (F2)' : undefined}
              className={cn('truncate', renamesByPress && 'cursor-text underline decoration-transparent underline-offset-[3px] transition-colors duration-100 hover:decoration-subtle-foreground')}
            >
              {name}
            </span>
            {changed && <span className="sr-only">, changed</span>}
          </button>
        )}

      {overFilm && (
        <div data-preset-acts="" className="col-start-3 row-start-1 flex items-stretch">
          <button type="button" tabIndex={-1} aria-label={`Lay ${name} over the film`} title={`Lay ${name} over the film`} onClick={() => layOverFilm(preset)} className={itemAction}>
            <Layers2 aria-hidden="true" className="h-3.5 w-3.5" />
          </button>
        </div>
      )}
      {/* The places of its acts are kept, there or not; a built-in one has none and gives its name the room */}
      {acts.remove && (
        <div data-preset-acts="" className={cn('flex shrink-0 items-stretch justify-end', acts.update ? 'w-[4.5rem] max-md:[@media(pointer:coarse)]:w-[8.25rem]' : 'w-12 max-md:[@media(pointer:coarse)]:w-[5.5rem]')}>
          {armed
            ? (
              <button {...second} tabIndex={-1} aria-label={removal} title={removal} className={`h-full w-full ${ARMED_BUTTON}`}>
                Delete
              </button>
            )
            : over.armed
              ? (
                <button {...over.second} tabIndex={-1} aria-label={update} title={update} className={`h-full w-full ${ARMED_BUTTON}`}>
                  Update
                </button>
              )
              : (
                <>
                  {acts.update && (changed || picturable) && (
                    <button
                      ref={over.pressed}
                      type="button"
                      tabIndex={-1}
                      aria-label={update}
                      title={update}
                      onClick={changed ? over.arm : save}
                      className={itemAction}
                    >
                      {changed ? <Save aria-hidden="true" className="h-3.5 w-3.5" /> : <Camera aria-hidden="true" className="h-3.5 w-3.5" />}
                    </button>
                  )}
                  {acts.copy && (
                    <button type="button" tabIndex={-1} aria-label={`Copy settings of ${name}`} title={`Copy settings of ${name}`} onClick={() => acts.copy?.(preset)} className={itemAction}>
                      <Copy aria-hidden="true" className="h-3.5 w-3.5" />
                    </button>
                  )}
                  <button ref={pressed} type="button" tabIndex={-1} aria-label={`Delete ${name}`} title={`Delete ${name}`} onClick={arm} className={itemAction}>
                    <Trash2 aria-hidden="true" className="h-3.5 w-3.5" />
                  </button>
                </>
              )}
        </div>
      )}
    </li>
  )
})

export default PresetItem

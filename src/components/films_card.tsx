import { useEffect, useId, useLayoutEffect, useRef, useState, useSyncExternalStore, type KeyboardEvent as ReactKeyboardEvent, type ReactNode } from 'react'
import { Check, ChevronDown, ChevronRight, Copy, Download, FileDown, FolderOpen, Link2, LoaderCircle, Play, RotateCcw, Search, SlidersHorizontal, WandSparkles, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { useNarrow } from '../hooks/use_narrow'
import { FILM_QUALITIES, LIBRARY_ORDERS, SAVING_HOLDS, sayOverFilm, useFilmStore, type FilmEntry, type LibraryOrder } from '../store/film_store'
import { CHANGED_CARD, useWorkspace } from '../store/workspace_store'
import { LENGTHS, SCENES, type FilmScene } from '../lib/film_scenes'
import { LIBRARY, libraryDetails, libraryFilmOf, loadLibraryDetails, shelfKey, type LibraryFilm } from '../lib/film_library'
import {
  SCENE_FILM, copyFilmLink, copyFilmText, openFilm, openFromScene, openLibraryFilm, openLibraryScene,
  renameFilm, resetFilmSettings, resumeFilm, saveFilmFile, saveVideo, titleInHand
} from '../lib/film_session'
import { filmNameOf, filmNameProblem, type RecentFilm } from '../lib/film_recent'
import { holdsWords } from '../lib/word_match'
import { ARMED_BUTTON, useArmed } from '../hooks/use_armed'
import { useTakenRows } from '../hooks/use_changes'
import { useOneStop } from '../hooks/use_one_stop'
import { useSaveStop } from '../hooks/use_save_stop'
import type { PlanNote } from '../lib/plan_notes'
import NameField from './controls/name_field'
import { PopMenu, type MenuItem } from './controls/pop_menu'
import Still from './controls/still'
import { CHOSEN, FIELD, SEGMENT, SEGMENTS } from '@/components/ui/looks'
import SaveStopButtons from './film_save_stop'
import { LIBRARY_SEARCH_ID, clock, pickFiles, saveEndWords, saveShare, saveWords, sourceWords, stopWords } from '../lib/film_ui'

// The films' card of the deck (deck/card.tsx): the library of this repository's films, the ones opened before and the ways
// to bring another, and the film on show with what is done to it. A film picked here plays where the scene stands
// (film_player.tsx); what each press does is film_session.ts. A chunk of its own, fetched when the card first opens

const QUALITY_LABELS = { medium: 'Medium', high: 'High', max: 'Max' } as const
const COPIED_MS = 1500

const canSaveVideo = typeof window !== 'undefined' && typeof window.VideoEncoder === 'function'

// A quiet label over a group of rows inside a section, in the voice of Settings' FINE TUNING
function GroupLabel ({ id, children }: { id: string, children: ReactNode }) {
  return <h4 id={id} className="pl-6 pt-1 text-micro leading-5 text-muted-foreground">{children}</h4>
}

// A control's hint (CLAUDE.md, UX): in the page's context menu through data-hint, and the same text as a
// hidden line the control names with aria-describedby, which the children get
function Hint ({ text, label, className, children }: { text: string, label: string, className?: string, children: (describedBy: string) => ReactNode }) {
  const id = useId()
  return (
    <div className={className} data-hint={text} data-hint-label={label}>
      {children(id)}
      <span id={id} className="sr-only">{text}</span>
    </div>
  )
}

// Puts the focus on the element the selector names inside root, on the next frame: for a control that
// disappears under the focus (a reset with nothing left to reset, a removed row), so the keyboard is not
// thrown back to the start of the page
function focusSoon (selector: string, root: ParentNode = document) {
  window.requestAnimationFrame(() => root.querySelector<HTMLElement>(selector)?.focus())
}

// The name of a film of the user's own while it may be typed anew: a press on it does so, as F2 does
const RENAMABLE = 'cursor-text underline decoration-transparent underline-offset-[3px] transition-colors duration-100 hover:decoration-current'
// Why a film cannot take a name typed for it, over the others Recent has
const filmProblemOf = (name: string) => (typed: string) =>
  filmNameProblem(typed, useFilmStore.getState().recent.filter(film => film.name !== name).map(film => filmNameOf(film.name)))

// The name being typed anew: whether it is, and what it stood in taking back the focus the field held
function useRenaming () {
  const [renaming, setRenaming] = useState(false)
  const name = useRef<HTMLButtonElement>(null)
  const giveBack = useRef(false)
  useLayoutEffect(() => {
    if (!renaming && giveBack.current) name.current?.focus({ preventScroll: true })
    giveBack.current = false
  }, [renaming])
  return {
    renaming,
    name,
    rename: () => setRenaming(true),
    left: (focus: boolean) => {
      giveBack.current = focus
      setRenaming(false)
    }
  }
}

// What a film of the library's meta.json says beyond its title: there at once once the film mode has fetched
// the meta files (loadLibraryDetails, asked as the mode opens), and read again the moment they arrive
function useDetails (path: string | null) {
  const [, setArrived] = useState(false)
  useEffect(() => {
    let current = true
    void loadLibraryDetails().then(() => { if (current) setArrived(true) })
    return () => { current = false }
  }, [])
  return path ? libraryDetails(path) : null
}

// A disclosure of the card: a quiet word with a chevron that opens more of the card under its rows
function CardToggle ({ open, controls, onToggle, children }: { open: boolean, controls: string, onToggle: () => void, children: ReactNode }) {
  return (
    <button
      type="button"
      aria-expanded={open}
      // Names only a part that is there: the details are built when they open
      aria-controls={open ? controls : undefined}
      onClick={onToggle}
      className="-ml-1 flex h-full shrink-0 items-center gap-0.5 pr-1 text-muted-foreground transition-colors duration-150 hover:text-foreground aria-expanded:text-foreground"
    >
      <ChevronRight aria-hidden="true" className={cn('h-3 w-3 transition-transform duration-150 motion-reduce:transition-none', open && 'rotate-90')} />
      {children}
    </button>
  )
}

// What a part of a film is called in words rather than as its path: "clips/01_ladder" is Clip 01 · ladder,
// "posters/poster2" Poster 2, "voices/omnivoice" Voice · omnivoice
const PART_WORDS: Record<string, string> = { clips: 'Clip', posters: 'Poster', voices: 'Voice', takes: 'Take' }
function partName (label: string) {
  const [folder, ...rest] = label.split('/')
  const word = PART_WORDS[folder]
  if (!word || rest.length === 0) return label.replace(/_/g, ' ')
  const name = rest.join(' · ').replace(/_/g, ' ')
  const numbered = /^(\d+) (.+)$/.exec(name)
  if (numbered) return `${word} ${numbered[1]} · ${numbered[2]}`
  const after = name.slice(name.toLowerCase().startsWith(word.toLowerCase()) ? word.length : 0).trim()
  return after === '' ? word : /^\d+$/.test(after) ? `${word} ${after}` : `${word} · ${after}`
}

// What a film is in words and its picture, by the key its row carries (data-film-about): `film <path>` for one of the
// library or a part of one, `scene <path> <number>`, `recent <name>`
interface Told { name: string, about: string, still?: string }
const stillOf = (film: LibraryFilm) => film.path.includes('/') ? `${import.meta.env.BASE_URL}films/${film.name}.jpg` : undefined
// Only a reel whose clips are no files of its own has a still drawn of each scene (scripts/film_stills.mjs)
const sceneStillOf = (film: LibraryFilm, index: number) => film.parts.length === 0 ? `${import.meta.env.BASE_URL}films/${film.name}_${index + 1}.jpg` : undefined
function toldOf (key: string, recent: readonly RecentFilm[]): Told | null {
  const [kind] = key.split(' ', 1)
  const rest = key.slice(kind.length + 1)
  if (kind === 'recent') {
    const film = recent.find(({ name }) => name === rest)
    return film ? { name: filmNameOf(film.name), about: sourceWords(film.from, film.name, film.changed === true), still: film.still } : null
  }
  const [path, number] = kind === 'scene' ? [rest.slice(0, rest.lastIndexOf(' ')), Number(rest.slice(rest.lastIndexOf(' ') + 1))] : [rest, 0]
  const film = libraryFilmOf(path) ?? LIBRARY.find(entry => entry.path === path)
  if (!film) return null
  if (kind === 'scene') {
    const scenes = SCENES[film.name] ?? []
    return scenes[number] ? { name: scenes[number].name, about: `Scene ${number + 1} of ${scenes.length} in ${film.title}, from ${clock(scenes[number].start)}`, still: sceneStillOf(film, number) ?? stillOf(film) } : null
  }
  const part = film.path === path ? undefined : film.parts.find(entry => entry.path === path)
  return part
    ? { name: partName(part.label), about: `Part of ${film.title}`, still: stillOf(film) }
    : { name: film.title, about: libraryDetails(film.path)?.about ?? '', still: stillOf(film) }
}

// The key of the film in hand, as its row has it
const keyInHand = ({ entry, kept }: { entry: FilmEntry | null, kept: string | null }) =>
  !entry ? null : kept !== null || entry.origin !== 'library' ? `recent ${kept ?? entry.name}` : `film ${entry.name.toLowerCase()}`

// The strip over the list, as the presets' card has one: what the film under the pointer or the focus shows, in its
// picture and its line; with neither on a row the film on show, else the first of the list, which Enter opens from the
// search. The rows say the same to a screen reader (aria-description), so this one is the eye's. A line longer than its
// four is scrolled to here: the strip keeps the last row pointed at while the pointer comes to it
function AboutStrip ({ pointed, first }: { pointed: string | null, first: string | null }) {
  const recent = useFilmStore(state => state.recent)
  const shown = useFilmStore(state => state.open ? keyInHand(state) : null)
  // Read again once the films' lines have come
  useDetails(null)
  const told = [pointed, shown, first].map(key => key === null ? null : toldOf(key, recent)).find(film => film !== null)
  return (
    <div aria-hidden="true" data-film-strip="" className="order-first flex h-[4.125rem] shrink-0 items-center gap-2.5 border-b border-border px-2">
      <Still address={told?.still} width={96} height={54} loading="eager">{told ? 'no picture' : ''}</Still>
      {/* Four lines of the line, anew for every film so each starts at its head */}
      <div key={told?.name} data-film-strip-words="" tabIndex={-1} className="scroll-quiet max-h-16 min-w-0 flex-1">
        <p className="break-words text-micro text-muted-foreground">
          {told && <span className="font-medium text-foreground">{told.name}</span>}
          {told?.about && ` · ${told.about}`}
        </p>
      </div>
    </div>
  )
}

// The film on show by its name, which one made, changed or opened here takes anew in its place, and the way to its
// details: its line whole, who made it and what the planner changed in it, in a box that scrolls. The box opens away
// from the edge it stands on, over this line at the card's foot and under it in a narrow screen's sheet, so the word
// pressed stays under the pointer. The line is there from the first and as tall for every film
function FilmLine ({ narrow }: { narrow: boolean }) {
  const entry = useFilmStore(state => state.entry)
  const notes = useFilmStore(state => state.facts?.notes) ?? NO_NOTES
  const detailsId = useId()
  // The film whose details are open, so a new film opens with them closed
  const [detailsOf, setDetailsOf] = useState<string | null>(null)
  const film = entry?.origin === 'library' ? libraryFilmOf(entry.name) : null
  const details = useDetails(film && entry ? entry.name : null)
  // The name it stands under in Recent, which a library film has once its settings were moved
  const kept = useFilmStore(state => state.kept)
  const ownName = kept ?? (entry && entry.origin !== 'library' ? entry.name : null)
  const title = useFilmStore(titleInHand)
  const { renaming, name, rename, left } = useRenaming()
  if (!entry) return null
  const makers = [...new Set(details?.made.map(line => line.model) ?? [])]
  const made = !film || !details ? '' : makers.length > 0 ? `Made by ${makers.join(', ')}` : 'Maker not recorded'
  const hasDetails = made !== '' || notes.length > 0
  const open = hasDetails && detailsOf === entry.name
  const told = open && (
    <div
      key="told"
      id={detailsId}
      role="group"
      aria-label="Details of the film"
      tabIndex={0}
      className="scroll-quiet flex max-h-40 flex-col gap-1 text-micro text-muted-foreground focus-visible:-outline-offset-2"
    >
      {details?.about && <p>{details.about}</p>}
      {made && <p className="break-words">{made}</p>}
      {notes.length > 0 && (
        <>
          <p className="text-subtle-foreground">Notes on the film · {notes.length}</p>
          <ul aria-label="Notes on the film" className="flex list-disc flex-col gap-1 pl-4">
            {notes.map((note, index) => <li key={index}>{note.message}</li>)}
          </ul>
        </>
      )}
    </div>
  )
  const line = (
    <div key="line" className="relative flex h-6 shrink-0 items-center gap-3 text-label [@media(pointer:coarse)]:h-11">
      {renaming && ownName
        ? <NameField key={ownName} name={title} problemOf={filmProblemOf(ownName)} onTake={typed => renameFilm(ownName, typed)} onLeave={left} />
        : (
          <h3 title={ownName ? undefined : title} className="min-w-0 flex-1 truncate font-semibold text-foreground">
            {ownName
              ? (
                <button
                  ref={name}
                  type="button"
                  data-film-title=""
                  aria-label={`Rename ${title}`}
                  aria-keyshortcuts="F2"
                  title={`${title}: rename (F2)`}
                  onClick={rename}
                  onKeyDown={(event) => {
                    if (event.key !== 'F2') return
                    event.preventDefault()
                    rename()
                  }}
                  className="h-6 max-w-full truncate text-left [@media(pointer:coarse)]:h-11"
                >
                  <span className={RENAMABLE}>{title}</span>
                </button>
              )
              : title}
          </h3>
        )}
      {hasDetails && !renaming && (
        <CardToggle open={open} controls={detailsId} onToggle={() => setDetailsOf(open ? null : entry.name)}>
          {notes.length > 0 ? `Details · ${notes.length} ${notes.length === 1 ? 'note' : 'notes'}` : 'Details'}
        </CardToggle>
      )}
    </div>
  )
  return <div className="flex flex-col gap-1 pl-1">{narrow ? [line, told] : [told, line]}</div>
}
const NO_NOTES: PlanNote[] = []

// Lines set this close cut the tails of their letters: the box they are cut by reaches lower, its place does not
const TAILS = 'pb-0.5 -mb-0.5'
// A square button at a row's end: a reset, a reel's parts, a recent film's removal
const ROW_SIDE_BUTTON = 'flex w-7 shrink-0 items-center justify-center text-subtle-foreground transition-colors duration-150 hover:bg-hover hover:text-foreground ' +
  '[@media(pointer:coarse)]:w-11 focus-visible:-outline-offset-2'

// The film's simulation: every setting of the deck changes the film on show, and this counts the ones that did and opens
// their list, the deck's Changed, with the way back to the film's own beside it
function SimulationButton () {
  const changed = useTakenRows()
  const status = useFilmStore(state => state.status)
  const ready = status === 'ready'
  // Switched off by aria-disabled rather than disabled, so the keyboard still reaches it and hears why
  const hint = status === 'failed' ? 'The film did not load'
    : !ready ? 'Waiting for the film to load' : 'The bar\'s settings change the film as it plays; what you changed is listed here'
  const value = changed > 0 ? `${changed} ${changed === 1 ? 'setting' : 'settings'} changed` : 'Settings as filmed'
  const row = useRef<HTMLDivElement>(null)
  return (
    <Hint text={hint} label="Simulation" className="flex h-full shrink-0">
      {describedBy => (
        <div ref={row} className="flex items-stretch">
          <button
            type="button"
            aria-disabled={!ready || undefined}
            aria-label={`Simulation: ${value}`}
            aria-describedby={describedBy}
            data-film-simulation=""
            title={hint}
            onClick={(event) => { if (ready) useWorkspace.getState().show(CHANGED_CARD, event.currentTarget.getBoundingClientRect().left, event.currentTarget); else sayOverFilm(hint) }}
            className={cn(
              'flex items-center gap-1 px-1 transition-colors duration-100 focus-visible:-outline-offset-2',
              changed > 0 ? 'text-foreground' : 'text-muted-foreground',
              'aria-disabled:cursor-default aria-disabled:text-subtle-foreground hover:[&:not([aria-disabled])]:bg-hover hover:[&:not([aria-disabled])]:text-foreground'
            )}
          >
            <SlidersHorizontal aria-hidden="true" className="h-3 w-3 shrink-0" />
            {value}
          </button>
          {changed > 0 && (
            <button
              type="button"
              aria-label="Reset the simulation to the film's own"
              title="Reset to the film's own"
              onClick={() => {
                resetFilmSettings()
                // The reset goes with what it reset; the focus stays on what says "as filmed" now
                if (row.current) focusSoon('[data-film-simulation]', row.current)
              }}
              className={cn(ROW_SIDE_BUTTON, 'w-6')}
            >
              <RotateCcw aria-hidden="true" className="h-3 w-3" />
            </button>
          )}
        </div>
      )}
    </Hint>
  )
}

// The ways to bring a film that is not in the library, there however far it scrolls: from a file, and of the scene as it
// is set now
function OpenActions () {
  // While the film engine comes for the scene's film the button turns, and a second press waits for the first
  const filming = useFilmStore(state => state.opening === SCENE_FILM)
  const blocked = useFilmStore(state => state.saving !== null) ? SAVING_HOLDS : ''
  return (
    <div className="flex gap-1 [&>*]:flex-auto">
      <Hint text={blocked || 'A .json or .js film; drop or paste works'} label="Open a film">
        {describedBy => (
          <Button
            variant="outline"
            aria-label="Open file"
            aria-disabled={blocked !== '' || undefined}
            aria-describedby={describedBy}
            title={blocked || undefined}
            onClick={() => { if (blocked) sayOverFilm(blocked); else pickFiles() }}
            className="w-full"
          >
            <FolderOpen aria-hidden="true" />
            Open file
          </Button>
        )}
      </Hint>
      <Hint text={blocked || 'A film of the scene as it is set now'} label="Film the scene">
        {describedBy => (
          <Button
            variant="outline"
            aria-disabled={blocked !== '' || undefined}
            aria-describedby={describedBy}
            aria-busy={filming || undefined}
            title={blocked || undefined}
            onClick={() => { if (!filming) void openFromScene() }}
            className="w-full"
          >
            {filming
              ? <LoaderCircle aria-hidden="true" className="animate-spin motion-reduce:animate-none" />
              : <WandSparkles aria-hidden="true" />}
            Film the scene
          </Button>
        )}
      </Hint>
    </div>
  )
}

interface FilmRowProps {
  name: string
  current: boolean
  onOpen: () => void
  // What stands at the row's end: a film's parts, a recent film's removal
  side?: ReactNode
  // Quiet words after the name: a film's kind
  aside?: string
  // What the strip tells of it (toldOf), and the same in words for a screen reader
  tells: string
  about?: string
  // Its text is on its way (the store's opening): the play sign's place turns
  busy?: boolean
  // Its still by its address, null where it may have one and has none yet, and how long it runs as a clock writes it
  still?: string | null
  length?: string
  // A line under the name: where a film of Recent came from
  from?: string
  // The user's to name: by a press on the name of the one in the mode, or F2
  naming?: { problemOf: (typed: string) => string, onTake: (typed: string) => void }
}

// One film to open, a plain line until the pointer is on it: the one on show is marked with the play sign and drawn on
// the accent, the one in hand while the scene is back with the sign alone, for a press to go on with it, and the one on its
// way with a turning ring in that place.
// While a video is being saved every row is dim and says why. The list is one Tab stop, so its buttons are none of
// their own (use_one_stop.ts)
function FilmRow ({ name, current: inHand, onOpen, side, aside, tells, about, busy = false, still, length, from, naming }: FilmRowProps) {
  const open = useFilmStore(state => state.open)
  const current = inHand && open
  const rests = useFilmStore(state => inHand && !state.open && state.time > 0 ? clock(state.time) : '')
  const saving = useFilmStore(state => state.saving !== null)
  const { renaming, name: opens, rename, left } = useRenaming()
  const quiet = saving ? 'text-subtle-foreground' : 'text-muted-foreground'
  const picture = still !== undefined && <Still address={still ?? undefined} width={48} height={27} />
  if (renaming && naming) {
    return (
      <div data-film-row={current ? 'current' : ''} data-film-about={tells} className="relative flex min-h-8 items-center gap-2 pl-6 [@media(pointer:coarse)]:min-h-11">
        {picture}
        <div className="flex h-7 min-w-0 flex-1 [@media(pointer:coarse)]:h-11"><NameField name={name} {...naming} onLeave={left} /></div>
      </div>
    )
  }
  return (
    // A long name takes two lines; the strip over the list has it whole
    <div data-film-row={current ? 'current' : ''} data-film-about={tells} className={cn('flex items-stretch [@media(pointer:coarse)]:min-h-11', picture ? 'min-h-8' : 'min-h-6')}>
      <button
        ref={opens}
        type="button"
        tabIndex={-1}
        data-film-open=""
        aria-current={current || undefined}
        aria-busy={busy || undefined}
        aria-disabled={saving || undefined}
        aria-keyshortcuts={naming && 'F2'}
        aria-description={about || undefined}
        title={saving ? SAVING_HOLDS : rests ? `${name}: go on from ${rests}` : undefined}
        // Refused, with the reason, by the session while a video is being saved
        onClick={(event) => {
          // The first press on the name of the one in the mode; the second of a double press that opened it is none
          if (naming && current && event.detail === 1 && (event.target as Element).closest('[data-film-name]')) rename()
          else onOpen()
        }}
        onKeyDown={(event) => {
          if (event.key !== 'F2' || !naming) return
          event.preventDefault()
          rename()
        }}
        className={cn(
          'flex min-w-0 flex-1 items-center gap-2 pr-2 text-left text-label',
          'focus-visible:-outline-offset-2',
          current
            ? cn(CHOSEN, 'font-medium')
            : cn('transition-colors duration-150', saving ? 'text-subtle-foreground' : 'text-foreground hover:bg-hover hover:text-foreground'),
          saving && 'cursor-default'
        )}
      >
        <span aria-hidden="true" className="-mr-2 flex w-6 shrink-0 justify-center">
          {busy
            ? <LoaderCircle className="h-3 w-3 animate-spin motion-reduce:animate-none" />
            : inHand && <Play className={cn('h-2.5 w-2.5', current && 'fill-current')} />}
        </span>
        {/* A title in Russian is read in Russian */}
        {picture}
        <span className="min-w-0 flex-1 leading-[0.9375rem] [@media(pointer:coarse)]:leading-4">
          <span lang={/[а-яё]/i.test(name) ? 'ru' : undefined} data-film-name="" title={naming && current ? 'Rename (F2)' : undefined} className={cn('break-words', TAILS, from ? 'block truncate' : 'line-clamp-2', naming && current && RENAMABLE)}>{name}</span>
          {from && <span className={cn(TAILS, 'block truncate text-micro leading-[0.875rem]', !current && quiet)}><span className="sr-only">, </span>{from}</span>}
        </span>
        {aside && <span className={cn('shrink-0 text-micro', !current && quiet)}><span className="sr-only">, </span>{aside}</span>}
        {length !== undefined && <span className={cn('shrink-0 font-mono text-micro tabular-nums', !current && quiet)}><span className="sr-only">, </span>{length}</span>}
      </button>
      {side && <span data-film-side="" className="flex shrink-0">{side}</span>}
    </div>
  )
}

// A film opened before: its name, where it came from, its frame as it was last seen or changed. A pasted or changed one
// may be nowhere else, so its cross is armed in place: the button that
// removes it stands over the cross and the name's end, and the name does not move
function RecentRow ({ film, current, onOpen, onForget }: { film: RecentFilm, current: boolean, onOpen: () => void, onForget: () => void }) {
  const { armed, arm, pressed, second, leave } = useArmed(film.name, onForget)
  const name = filmNameOf(film.name)
  return (
    <li className="relative" onPointerLeave={leave}>
      <FilmRow
        name={name}
        current={current}
        tells={`recent ${film.name}`}
        onOpen={onOpen}
        still={film.still ?? null}
        length={film.length === undefined ? undefined : clock(film.length)}
        from={sourceWords(film.from, film.name, film.changed === true)}
        naming={{ problemOf: filmProblemOf(film.name), onTake: typed => renameFilm(film.name, typed) }}
        side={armed
          ? <span className="w-7 shrink-0 [@media(pointer:coarse)]:w-11" />
          : (
            <button
              ref={pressed}
              type="button"
              tabIndex={-1}
              aria-label={`Remove ${name} from recent films`}
              title="Remove from recent"
              onClick={arm}
              className={cn(ROW_SIDE_BUTTON, current && 'bg-muted')}
            >
              <X aria-hidden="true" className="h-3.5 w-3.5" />
            </button>
          )}
      />
      {armed && (
        <span className="absolute inset-y-0 right-0 flex bg-card">
          <button
            {...second}
            data-film-forget=""
            aria-label={`Remove ${name} from recent films now`}
            className={cn(ARMED_BUTTON, 'w-[4.5rem]')}
          >
            Remove
          </button>
        </span>
      )}
    </li>
  )
}

// What the library's list says of a kind beside a film's title; a plain film needs no word
const KIND_ASIDE = { film: '', reel: 'reel' } as const
// ...and none beside a title that says it already: "A reel", "Showreel"
const kindAside = (film: LibraryFilm) => {
  const word = film.kind ? KIND_ASIDE[film.kind] : ''
  return word && !film.title.toLowerCase().includes(word) ? word : undefined
}

// The words a search looks in: what the list shows, the folder's name and, once the meta
// files have come, the film's line, so a film is found by what it is about
const searchTexts = (film: LibraryFilm) => [film.title, film.name, libraryDetails(film.path)?.about ?? '']

// A film of the library by its title, with its parts (a reel's clips, other voices, posters, takes) under it
// on request; a film whose part is open shows its parts from the start, and so does one whose parts a search
// found
// The scenes of a reel: each its name and the second it starts at, with its frame where one is drawn (sceneStillOf), the
// one playing marked. A press goes there, into the reel opened anew when another film is on show
// What hangs from a line under its film reads as its own and not as films of the list
const UNDER_FILM = 'ml-6 flex flex-col border-l border-border'
function ReelScenes ({ id, film, scenes, current }: { id: string, film: LibraryFilm, scenes: { scene: FilmScene, index: number }[], current: boolean }) {
  const playing = useFilmStore((state) => {
    if (!current) return -1
    const second = state.seekTo ?? state.time
    return scenes.reduce((at, { scene, index }) => second >= scene.start - 0.001 ? index : at, 0)
  })
  const list = useRef<HTMLUListElement>(null)
  // The list follows the film, its reel brought to the top as the scenes first come, but never under a pointer or a focus
  // that is on it
  const came = useRef(false)
  useEffect(() => {
    const rows = list.current
    const first = !came.current
    came.current = true
    if (playing < 0 || !rows || rows.closest('[data-library-rows]')?.matches(':hover, :focus-within')) return
    if (first) rows.parentElement?.scrollIntoView({ block: 'start' })
    rows.querySelector('[aria-current]')?.scrollIntoView({ block: 'nearest' })
  }, [playing])
  return (
    <ul ref={list} id={id} aria-label={`Scenes of ${film.title}`} className={UNDER_FILM}>
      {scenes.map(({ scene, index }) => (
        <li key={scene.start} data-film-row="" data-film-about={`scene ${film.path} ${index}`}>
          <button
            type="button"
            tabIndex={-1}
            data-film-open=""
            aria-current={index === playing ? 'true' : undefined}
            onClick={() => openLibraryScene(film.path, scene.start)}
            className={cn(
              'flex w-full items-center gap-2 pr-2 text-left text-label text-foreground transition-colors duration-150 focus-visible:-outline-offset-2 [@media(pointer:coarse)]:min-h-11',
              sceneStillOf(film, index) ? 'min-h-8' : 'min-h-6',
              index === playing ? cn(CHOSEN, 'font-medium') : 'hover:bg-hover'
            )}
          >
            <span aria-hidden="true" className="-mr-2 flex w-5 shrink-0 justify-center">{index === playing && <Play className="h-2.5 w-2.5 fill-current" />}</span>
            {sceneStillOf(film, index) && <Still address={sceneStillOf(film, index)} width={48} height={27} />}
            <span lang={/[а-яё]/i.test(scene.name) ? 'ru' : undefined} className={cn(TAILS, 'line-clamp-2 min-w-0 flex-1 break-words leading-[0.9375rem]')}>{scene.name}</span>
            <span className="shrink-0 font-mono text-micro tabular-nums text-muted-foreground"><span className="sr-only">, </span>{clock(scene.start)}</span>
          </button>
        </li>
      ))}
    </ul>
  )
}

function LibraryRow ({ film, current, parts, scenes }: { film: LibraryFilm, current: string | undefined, parts: LibraryFilm['parts'], scenes: { scene: FilmScene, index: number }[] }) {
  const partsId = useId()
  const onShow = useFilmStore(state => state.open)
  const all = SCENES[film.name]?.length ?? 0
  // A reel on show shows its scenes, a film one of its parts
  const holdsCurrent = current !== undefined && ((all > 0 && film.path === current) || film.parts.some(part => part.path === current))
  const found = parts.length + scenes.length > 0 && parts.length + scenes.length < film.parts.length + all
  // Shown by itself once it holds the film playing, and while a search found its parts; the viewer's own choice,
  // once made, wins until either of those comes again, so the toggle always does what it says. The parts stay as
  // another film is picked: folded then, they would move its row from under the pointer
  const [choice, setChoice] = useState<boolean | null>(null)
  useEffect(() => setChoice(null), [found])
  useEffect(() => { if (holdsCurrent) setChoice(true) }, [holdsCurrent])
  const opening = useFilmStore(state => state.opening)
  const shown = choice ?? (holdsCurrent || found)
  const what = scenes.length === 0 ? 'Parts' : parts.length === 0 ? 'Scenes' : 'Scenes and parts'
  return (
    <li className="flex flex-col">
      <FilmRow
        name={film.title}
        tells={`film ${film.path}`}
        about={libraryDetails(film.path)?.about || undefined}
        still={stillOf(film)}
        length={LENGTHS[film.name] === undefined ? undefined : clock(LENGTHS[film.name] ?? 0)}
        // Its shelf says its kind; the scratch shelf holds every kind
        aside={shelfOf(film) === 'scratch' ? kindAside(film) : undefined}
        current={film.path === current}
        busy={film.path === opening}
        onOpen={() => { void openLibraryFilm(film.path) }}
        side={(parts.length > 0 || scenes.length > 0) && (
          <button
            type="button"
            tabIndex={-1}
            aria-label={`${what} of ${film.title}`}
            aria-expanded={shown}
            aria-controls={shown ? partsId : undefined}
            title={`${shown ? 'Hide' : 'Show'} ${what.toLowerCase()}`}
            onClick={() => setChoice(!shown)}
            className={cn(ROW_SIDE_BUTTON, film.path === current && 'bg-muted')}
          >
            <ChevronRight aria-hidden="true" className={cn('h-3.5 w-3.5 transition-transform duration-150 motion-reduce:transition-none', shown && 'rotate-90')} />
          </button>
        )}
      />
      {scenes.length > 0 && shown && <ReelScenes id={partsId} film={film} scenes={scenes} current={film.path === current && onShow} />}
      {parts.length > 0 && scenes.length > 0 && shown && <p aria-hidden="true" className="ml-6 border-l border-border pl-5 pt-1 text-micro leading-5 text-muted-foreground">Parts</p>}
      {parts.length > 0 && shown && (
        <ul id={scenes.length > 0 ? undefined : partsId} aria-label={`Parts of ${film.title}`} className={UNDER_FILM}>
          {parts.map(part => (
            <li key={part.path}>
              <FilmRow
                name={partName(part.label)}
                tells={`film ${part.path}`}
                current={part.path === current}
                busy={part.path === opening}
                onOpen={() => { void openLibraryFilm(part.path) }}
              />
            </li>
          ))}
        </ul>
      )}
    </li>
  )
}

// The library's search: a film by its title, folder or line, a part by its name, one of Recent by its name or where it
// came from. Escape clears it first; the down arrow goes on to the first film found, and Enter opens it
const SEARCH_HINT = 'Finds a film by its title, its description or the name of a scene or a part; Enter opens the first'
function LibrarySearch ({ query, onQuery, found, first }: { query: string, onQuery: (query: string) => void, found: number, first: () => HTMLElement | null }) {
  const hintId = useId()
  return (
    <div role="search" className="relative min-w-0 flex-1" data-hint={SEARCH_HINT} data-hint-label="Search the library">
      <Search aria-hidden="true" className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-subtle-foreground" />
      <input
        id={LIBRARY_SEARCH_ID}
        type="search"
        value={query}
        onChange={(event) => onQuery(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === 'Escape' && query !== '') {
            event.preventDefault()
            onQuery('')
          } else if (event.key === 'ArrowDown') {
            event.preventDefault()
            first()?.focus()
          } else if (event.key === 'Enter' && query.trim() !== '' && !event.nativeEvent.isComposing) {
            event.preventDefault()
            first()?.click()
          }
        }}
        placeholder={`Search ${LIBRARY.length} films`}
        aria-label="Search the library"
        aria-describedby={hintId}
        autoComplete="off"
        spellCheck={false}
        className={cn(FIELD, 'h-7 w-full px-8 text-label [@media(pointer:coarse)]:h-11 [&::-webkit-search-cancel-button]:hidden')}
      />
      {query !== ''
        ? (
          <button
            type="button"
            aria-label="Clear the search"
            onClick={() => {
              onQuery('')
              document.getElementById(LIBRARY_SEARCH_ID)?.focus()
            }}
            className="absolute right-0 top-0 flex h-full w-8 items-center justify-center text-subtle-foreground hover:text-foreground focus-visible:-outline-offset-2 [@media(pointer:coarse)]:w-11"
          >
            <X aria-hidden="true" className="h-3.5 w-3.5" />
          </button>
        )
        : null}
      <span id={hintId} className="sr-only">{SEARCH_HINT}</span>
      <span role="status" className="sr-only">{query !== '' ? `${found} ${found === 1 ? 'film' : 'films'} found` : ''}</span>
    </div>
  )
}

// What a shelf's films are in order of: the newest first (the library's own order), by title as a shelf
// files it, or the shortest first, a film with no length last
const ORDER_WORDS: Record<LibraryOrder, { word: string, title: string }> = {
  newest: { word: 'Newest', title: 'The newest film first' },
  title: { word: 'A–Z', title: 'By title' },
  length: { word: 'Length', title: 'The shortest film first' }
}
const lengthOf = (film: LibraryFilm) => LENGTHS[film.name] ?? Infinity
const ORDERS: Record<Exclude<LibraryOrder, 'newest'>, (a: LibraryFilm, b: LibraryFilm) => number> = {
  title: (a, b) => shelfKey(a.title).localeCompare(shelfKey(b.title)) || a.name.localeCompare(b.name),
  length: (a, b) => (lengthOf(a) === lengthOf(b) ? 0 : lengthOf(a) - lengthOf(b)) || shelfKey(a.title).localeCompare(shelfKey(b.title))
}

// The order, a quiet word at the search's side that opens its three choices: chosen once and kept
function LibraryOrderChoice () {
  const order = useFilmStore(state => state.order)
  const setOrder = useFilmStore(state => state.setOrder)
  const items = LIBRARY_ORDERS.map((each): MenuItem => ({ label: ORDER_WORDS[each].title, checked: each === order, onSelect: () => setOrder(each) }))
  return (
    <PopMenu label={`Order of the library: ${ORDER_WORDS[order].title.toLowerCase()}`} items={items} className="w-auto gap-1 px-1.5 text-micro max-md:[@media(pointer:coarse)]:w-auto max-md:px-2 [@media(pointer:coarse)]:h-11">
      {ORDER_WORDS[order].word}
      <ChevronDown aria-hidden="true" className="h-3 w-3" />
    </PopMenu>
  )
}

// The shelves the library's films stand on, by what each is; a film made to try something, its folder's or its
// file's name led by an underscore or loose at the top of films/, stands on the last, which opens on request
const SHELVES = [
  { id: 'film', title: 'Films' },
  { id: 'reel', title: 'Reels' },
  { id: 'scratch', title: 'Scratch' }
] as const
type ShelfId = typeof SHELVES[number]['id']
const shelfOf = (film: LibraryFilm): ShelfId => film.name.startsWith('_') || !film.path.includes('/') ? 'scratch' : film.kind ?? 'film'

// The films opened before, the newest first as the card opens. One opened again stays in its place until the
// card opens anew, so the row pressed does not jump from under the pointer; a new one comes in at the top. One given
// another name is the same row, `row` its number, so it stays in its place with the focus: it is known by its text
let rowsMade = 0
function useStandingRecent () {
  const recent = useFilmStore(state => state.recent)
  const [rows, setRows] = useState(() => recent.map(({ name, text }) => ({ row: ++rowsMade, name, text })))
  const strangers = recent.filter(film => !rows.some(({ name }) => name === film.name))
  const standing = rows.flatMap(({ row, name, text }) => {
    const renamed = strangers.findIndex(film => film.text === text)
    const film = recent.find(known => known.name === name) ?? (renamed < 0 ? undefined : strangers.splice(renamed, 1)[0])
    return film ? [{ row, film }] : []
  })
  const now = [...strangers.map(film => ({ row: ++rowsMade, film })), ...standing]
  if (now.length !== rows.length || now.some(({ film }, index) => film.name !== rows[index].name || film.text !== rows[index].text)) {
    setRows(now.map(({ row, film }) => ({ row, name: film.name, text: film.text })))
  }
  return now
}

// The films opened before stand over the library, so more of them than these wait behind a press
const RECENT_FIRST = 6
// A row of the list that folds more of it out: Scratch's name, the rest of Recent
const FOLD_ROW = 'flex h-7 w-full items-center gap-1.5 pl-6 pr-2 text-left text-micro text-muted-foreground hover:text-foreground focus-visible:-outline-offset-2 [@media(pointer:coarse)]:h-11'
const FoldSign = ({ open }: { open: boolean }) =>
  <ChevronRight aria-hidden="true" className={cn('h-3 w-3 shrink-0 transition-transform duration-150 motion-reduce:transition-none', open && 'rotate-90')} />

// The library is one Tab stop: the arrows go along its films and what folds more of them out. To the side they go into a
// row's own buttons while the keyboard is on it; else, and where there are none, they seek the film as everywhere
const ONE_STOP = {
  stops: '[data-film-open], [data-library-fold]',
  row: '[data-film-row]',
  acts: '[data-film-side] button',
  sideways: (target: Element) => target.matches(':focus-visible') || target.closest('[data-film-side]') !== null,
  above: () => document.getElementById(LIBRARY_SEARCH_ID)
}

// A pointer on its way to the strip crosses the rows over the one it read: a row is the strip's once it rests there, in ms
const ROW_RESTS_MS = 100

function Library ({ narrow }: { narrow: boolean }) {
  // The row the pointer rests on or the focus is on, for the strip
  const [pointed, setPointed] = useState<string | null>(null)
  const resting = useRef(0)
  const rowOf = (target: EventTarget) => (target as Element).closest<HTMLElement>('[data-film-about]')?.dataset.filmAbout ?? null
  // Off the rows nothing is taken: the last one stays
  const unrest = () => window.clearTimeout(resting.current)
  const rest = (target: EventTarget) => {
    unrest()
    const row = rowOf(target)
    if (row !== null) resting.current = window.setTimeout(() => setPointed(row), ROW_RESTS_MS)
  }
  const point = (target: EventTarget) => {
    unrest()
    setPointed(rowOf(target))
  }
  const away = () => {
    unrest()
    setPointed(null)
  }
  useEffect(() => unrest, [])
  const onShow = useFilmStore(state => state.open)
  const recent = useStandingRecent()
  const forget = useFilmStore(state => state.forget)
  const entered = useFilmStore(state => state.entry?.name)
  // A library film whose settings were moved is the one kept in Recent
  const current = useFilmStore(state => state.kept !== null && state.recent.some(film => film.name === state.kept) ? state.kept : state.entry?.name)
  const recentId = useId()
  const allId = useId()
  // What is typed, what is unfolded and how far the rows are scrolled outlast the card, which goes as it is closed
  const { query, scratch: scratchOpen, recent: recentOpen } = useFilmStore(state => state.library)
  const leaveLibrary = useFilmStore(state => state.leaveLibrary)
  const setQuery = (typed: string) => leaveLibrary({ query: typed })
  const order = useFilmStore(state => state.order)
  // Read again once the films' lines have come, which the search looks in
  useDetails(null)
  const oneStop = useOneStop({ ...ONE_STOP, current })
  const list = oneStop.ref
  const recentList = useRef<HTMLUListElement>(null)
  const searching = query.trim() !== ''
  const matches = LIBRARY.map(film => {
    const every = (SCENES[film.name] ?? []).map((scene, index) => ({ scene, index }))
    if (holdsWords(query, searchTexts(film))) return { film, parts: film.parts, scenes: every }
    const parts = film.parts.filter(part => holdsWords(query, [film.title, film.name, part.label, partName(part.label)]))
    const scenes = every.filter(({ scene }) => holdsWords(query, [film.title, scene.name]))
    return parts.length + scenes.length > 0 ? { film, parts, scenes } : null
  }).filter(match => match !== null)
  if (order !== 'newest') matches.sort((a, b) => ORDERS[order](a.film, b.film))
  const recentFound = searching
    ? recent.filter(({ film }) => holdsWords(query, [filmNameOf(film.name), sourceWords(film.from, film.name, film.changed === true)]))
    : recentOpen ? recent : recent.filter(({ film }, index) => index < RECENT_FIRST || film.name === current)
  const recentMore = recent.length - RECENT_FIRST
  const found = matches.length + recentFound.length
  // A search shows what it found on Scratch until it is folded away there
  const [scratchFound, setScratchFound] = useState(true)
  useEffect(() => setScratchFound(true), [searching])
  // A removed film takes its row and the focus with it: the focus goes to the film that takes its place, the
  // one before it at the list's end, or the search once the list is gone
  const forgetAt = (name: string, index: number) => {
    forget(name)
    window.requestAnimationFrame(() => {
      const rows = recentList.current?.querySelectorAll<HTMLElement>('[data-film-open]') ?? []
      const next = rows[Math.min(index, rows.length - 1)] ?? document.getElementById(LIBRARY_SEARCH_ID)
      next?.focus()
    })
  }

  // The film on show comes into view by the least the list has to move: one the card would cover as it first
  // comes, and one opened from outside the list (the next film, the palette). The card opened again stands as it was
  // left, moved no more than that and only for another film; opened first, the film it opens with comes to the list's
  // middle. In a narrow screen's sheet it does not, so the film's part stays at the top there
  const [cameBack] = useState(() => useFilmStore.getState().library.scroll !== null)
  const inHand = useRef(current)
  inHand.current = current
  useLayoutEffect(() => {
    const scroller = narrow ? list.current?.closest<HTMLElement>('[data-card-body]') : list.current
    if (!scroller) return
    scroller.scrollTop = useFilmStore.getState().library.scroll ?? 0
    return () => leaveLibrary({ scroll: scroller.scrollTop, film: inHand.current ?? null })
  }, [narrow, list, leaveLibrary])
  const [filmThen] = useState(() => useFilmStore.getState().library.film)
  const shownFirst = useRef(narrow || (cameBack && filmThen === (current ?? null)) ? current : null)
  useEffect(() => {
    if (current === shownFirst.current) return
    const block = shownFirst.current === null && !cameBack ? 'center' : 'nearest'
    shownFirst.current = undefined
    list.current?.querySelector('[data-film-row="current"]')?.scrollIntoView({ block })
  }, [current, cameBack, list])

  // The scratch shelf opened by the film playing stays open as another is picked, as a film's parts do, and folded by
  // hand it stays folded
  const lower = entered?.toLowerCase()
  const holds = ({ path, parts }: LibraryFilm) => path === lower || parts.some(part => part.path === lower)
  const playsScratch = LIBRARY.some(film => shelfOf(film) === 'scratch' && holds(film))
  useEffect(() => {
    if (playsScratch && lower && useFilmStore.getState().library.shownFor !== lower) leaveLibrary({ scratch: true, shownFor: lower })
  }, [playsScratch, lower, leaveLibrary])
  const inLibrary = current === entered ? lower : undefined

  // What Enter opens from the search: the first row there is
  const first = recentFound[0] ? `recent ${recentFound[0].film.name}` : SHELVES.flatMap(({ id }) => matches.filter(({ film }) => shelfOf(film) === id))[0]?.film.path
  return (
    // No box of its own: it hears the pointer leave the strip and the rows both
    <div className="contents" onPointerLeave={away}>
      {/* A finger points at nothing: there the strip is the film on show's, first in the sheet, and none without one */}
      {(!narrow || onShow) && <AboutStrip pointed={narrow ? null : pointed} first={first === undefined ? null : first.startsWith('recent ') ? first : `film ${first}`} />}
      <section aria-label="Library" className={cn('flex flex-col', !narrow && 'min-h-40 flex-1')}>
        <div className="flex shrink-0 flex-col gap-1 border-b border-border p-2">
          <div className="flex items-center gap-1">
            <LibrarySearch query={query} onQuery={setQuery} found={found} first={() => list.current?.querySelector<HTMLElement>('[data-film-open]') ?? null} />
            <LibraryOrderChoice />
          </div>
          <OpenActions />
        </div>
        {/* The rows alone scroll, between the search and the film's part; a sheet scrolls whole. Relative, so the rows'
          hidden words, which stand absolute, scroll here too and not in the card */}
        <div
          {...oneStop}
          data-library-rows=""
          // A wheel scroll under a still pointer brings it over another row and moves it not at all
          onPointerOver={event => rest(event.target)}
          onPointerMove={event => rest(event.target)}
          onPointerLeave={unrest}
          onFocusCapture={event => point(event.target)}
          // A press on the strip takes the focus off a row, and the row stays told
          onBlurCapture={event => { if (!(event.relatedTarget as Element | null)?.closest('[data-film-strip]')) away() }}
          className={cn('relative flex flex-col gap-1 pb-2', !narrow && 'scroll-quiet min-h-0 flex-1')}
        >
          {recentFound.length > 0 && (
            <div role="group" aria-labelledby={recentId} className="flex flex-col">
              <GroupLabel id={recentId}>{`Recent · ${searching ? recentFound.length : recent.length}`}</GroupLabel>
              <ul ref={recentList} className="flex flex-col">
                {recentFound.map(({ row, film }, index) => (
                  <RecentRow
                    key={row}
                    film={film}
                    current={film.name === current}
                    onOpen={() => { if (!(film.name === current && resumeFilm())) void openFilm({ name: film.name, text: film.text, origin: 'file', from: film.from }) }}
                    onForget={() => forgetAt(film.name, index)}
                  />
                ))}
              </ul>
              {!searching && recentMore > 0 && (
                <button type="button" tabIndex={-1} data-library-fold="" aria-expanded={recentOpen} onClick={() => leaveLibrary({ recent: !recentOpen })} className={FOLD_ROW}>
                  <span className="flex-1">{recentOpen ? `Show the newest ${RECENT_FIRST} alone` : `Show ${recentMore} older`}</span>
                  <FoldSign open={recentOpen} />
                </button>
              )}
            </div>
          )}
          {/* A shelf to a kind, each under its name with how many it holds; the scratch films wait behind theirs
            until asked for, a search, or the film playing being one of them, and can be folded away again in each */}
          <div className="flex flex-col">
            {SHELVES.map((shelf) => {
              const films = matches.filter(({ film }) => shelfOf(film) === shelf.id)
              if (films.length === 0) return null
              const labelId = `${allId}-${shelf.id}`
              const folds = shelf.id === 'scratch'
              const shown = !folds || (searching ? scratchFound : scratchOpen)
              return (
                <div key={shelf.id} role="group" aria-labelledby={labelId} className="flex flex-col">
                  {folds
                    ? (
                      <h4 id={labelId} className="pt-1">
                        <button type="button" tabIndex={-1} data-library-fold="" aria-expanded={shown} onClick={() => { if (searching) setScratchFound(!shown); else leaveLibrary({ scratch: !shown }) }} className={FOLD_ROW}>
                          <span className="flex-1">{`${shelf.title} · ${films.length}`}</span>
                          <FoldSign open={shown} />
                        </button>
                      </h4>
                    )
                    : <GroupLabel id={labelId}>{`${shelf.title} · ${films.length}`}</GroupLabel>}
                  {shown && (
                    <ul className="flex flex-col">
                      {films.map(({ film, parts, scenes }) => <LibraryRow key={film.name} film={film} parts={parts} scenes={scenes} current={inLibrary} />)}
                    </ul>
                  )}
                </div>
              )
            })}
          </div>
          {found === 0 && (
            <div className="flex flex-col items-start gap-2 px-6 py-2 text-label text-muted-foreground">
              <p>No film matches “{query.trim()}”.</p>
              <button type="button" onClick={() => setQuery('')} className="text-foreground underline underline-offset-2 [@media(pointer:coarse)]:min-h-11">
              Show every film
              </button>
            </div>
          )}
        </div>
      </section>
    </div>
  )
}

// Why the film cannot be made into a video now; empty where it can
function useVideoBlocked () {
  const status = useFilmStore(state => state.status)
  if (!canSaveVideo) return 'Saving video needs Chrome or Edge'
  if (status === 'failed') return 'The film did not load'
  return status === 'ready' ? '' : 'Waiting for the film to load'
}

// The quality of the MP4, beside the button that makes it. One stop of the tab order, the choice made with the arrows, as
// a radio group is. The choice in use still reads as chosen while none can be made
function QualityChoice () {
  const blocked = useVideoBlocked()
  const off = blocked !== ''
  const quality = useFilmStore(state => state.quality)
  const setQuality = useFilmStore(state => state.setQuality)
  const group = useRef<HTMLDivElement>(null)
  const choose = (at: number) => {
    const choice = FILM_QUALITIES[(at + FILM_QUALITIES.length) % FILM_QUALITIES.length]
    setQuality(choice)
    group.current?.querySelector<HTMLElement>(`[data-quality="${choice}"]`)?.focus()
  }
  const onKey = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    const at = FILM_QUALITIES.indexOf(quality)
    const to = { ArrowRight: at + 1, ArrowDown: at + 1, ArrowLeft: at - 1, ArrowUp: at - 1, Home: 0, End: FILM_QUALITIES.length - 1 }[event.key]
    if (to === undefined) return
    event.preventDefault()
    if (off) sayOverFilm(blocked)
    else choose(to)
  }
  return (
    <Hint text={blocked || 'Video quality. Higher: sharper video, larger file'} label="Video quality" className="flex shrink-0">
      {describedBy => (
        <div ref={group} role="radiogroup" aria-label="Video quality" aria-describedby={describedBy} aria-disabled={off || undefined} onKeyDown={onKey} className={SEGMENTS}>
          {FILM_QUALITIES.map(choice => (
            <button
              key={choice}
              type="button"
              role="radio"
              data-quality={choice}
              aria-checked={quality === choice}
              aria-disabled={off || undefined}
              tabIndex={quality === choice ? 0 : -1}
              title={blocked || `${QUALITY_LABELS[choice]} video quality`}
              onClick={() => { if (off) sayOverFilm(blocked); else setQuality(choice) }}
              className={cn(SEGMENT, 'px-2 text-micro', off && 'cursor-default text-subtle-foreground hover:bg-transparent hover:text-subtle-foreground aria-checked:text-muted-foreground')}
            >
              {QUALITY_LABELS[choice]}
            </button>
          ))}
        </div>
      )}
    </Hint>
  )
}

// The film alone has the screen, not the page with its cards: the stage says how a save goes then (StageSave)
const onFullscreen = (changed: () => void) => {
  document.addEventListener('fullscreenchange', changed)
  return () => document.removeEventListener('fullscreenchange', changed)
}
const isFilmAlone = () => document.fullscreenElement !== null && document.fullscreenElement !== document.documentElement

// The MP4's place in the card. In full screen it keeps its height and nothing else, so a save is asked about, stopped and
// told in one place at a time
function SaveVideo () {
  const covered = useSyncExternalStore(onFullscreen, isFilmAlone)
  return covered ? <div className="h-[3.25rem] [@media(pointer:coarse)]:h-[5.5rem]" /> : <SaveHere />
}

// The MP4, the card's one main action, with its quality beside it: while it is made, its progress and the way to stop it
// in their place. Under it a line that says what the video will be, then what the save does, how it ended and why it did
// not, and at its end what was changed in the film. The focus stays with the save it was on: on
// its progress as it begins, where Space and Enter end nothing, and on the group as it ends, where they begin nothing
function SaveHere () {
  const saving = useFilmStore(state => state.saving)
  const end = useFilmStore(state => state.saveEnd)
  const changed = useFilmStore(state => state.changed.length)
  const blocked = useVideoBlocked()
  const lineId = useId()
  const box = useRef<HTMLDivElement>(null)
  const progress = useRef<HTMLDivElement>(null)
  const stop = useSaveStop(() => progress.current?.focus({ preventScroll: true }))
  const isSaving = saving !== null
  const wasSaving = useRef(isSaving)
  // The focus was here last: what held it goes as the save begins or ends, and tells nothing of it
  const held = useRef(false)
  useLayoutEffect(() => {
    if (wasSaving.current === isSaving) return
    wasSaving.current = isSaving
    const lost = !document.activeElement || document.activeElement === document.body
    if (held.current && lost) (isSaving ? progress : box).current?.focus({ preventScroll: true })
  }, [isSaving])
  const share = saving ? saveShare(saving) : 0
  const words = saving ? stop.armed ? stopWords(saving, stop.closing) : saveWords(saving) : end ? saveEndWords(end) : ''
  const status = useFilmStore(state => state.status)
  const facts = useFilmStore(state => state.facts)
  const factsLine = facts ? `${facts.width}×${facts.height} · ${facts.fps} fps${facts.audio ? ' · sound' : ''}` : status === 'failed' ? 'Did not load' : 'Reading the film…'
  // While it makes ready the bar has no share to show: it is marked as running
  const preparing = saving?.phase === 'preparing'
  const failed = !saving && end?.how === 'failed'
  const hint = blocked || (changed > 0 ? 'Renders the film with your changes' : 'Renders the film on this device')
  return (
    <div
      ref={box}
      role="group"
      aria-label="The film's video"
      tabIndex={-1}
      onFocus={() => { held.current = true }}
      onBlur={() => { if (!box.current?.contains(document.activeElement)) held.current = false }}
      className="flex flex-col"
    >
      {saving
        ? (
          <div className="flex h-7 items-stretch gap-1 [@media(pointer:coarse)]:h-11">
            <div
              ref={progress}
              data-save-progress=""
              tabIndex={-1}
              role="progressbar"
              aria-label="Saving video"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={preparing ? undefined : share}
              aria-valuetext={saveWords(saving)}
              aria-busy={preparing || undefined}
              className="relative min-w-0 flex-1 overflow-hidden border border-input"
            >
              {preparing
                ? <div className="absolute inset-0 animate-pulse bg-muted motion-reduce:animate-none" />
                : (
                  <>
                    <div className="absolute inset-y-0 left-0 bg-primary/30" style={{ width: `${share}%` }} />
                    <div className="absolute inset-y-0 w-px bg-primary" style={{ left: `${share}%` }} />
                  </>
                )}
            </div>
            <SaveStopButtons save={stop} describedBy={lineId} />
          </div>
        )
        : (
          <div className="flex h-7 items-stretch gap-1 [@media(pointer:coarse)]:h-11">
            <Hint text={hint} label="Save MP4" className="min-w-0 flex-1">
              {describedBy => (
                <Button
                  data-save-video=""
                  aria-disabled={blocked !== '' || undefined}
                  aria-describedby={describedBy}
                  title={blocked || undefined}
                  onClick={() => { if (blocked) sayOverFilm(blocked); else void saveVideo() }}
                  className="w-full font-semibold"
                >
                  <Download aria-hidden="true" />
                Save MP4
                </Button>
              )}
            </Hint>
            <QualityChoice />
          </div>
        )}
      {/* One line, whoever speaks in it, so nothing a save says moves Save MP4. Its share changes a few times a second, so
          a screen reader hears the start and the end alone, and the line as the armed button's */}
      <div className="flex h-6 items-center gap-2 text-micro [@media(pointer:coarse)]:h-11">
        <p
          id={lineId}
          aria-hidden={words !== '' || undefined}
          title={words || factsLine}
          data-save-line=""
          className={cn('min-w-0 flex-1 truncate pl-1', failed ? 'text-destructive' : stop.armed ? 'text-foreground' : 'text-muted-foreground', saving && !stop.armed && 'font-mono tabular-nums')}
        >
          {words || factsLine}
        </p>
        {!saving && !failed && <SimulationButton />}
      </div>
      <span role="status" className="sr-only">{saving ? 'Saving the video' : failed ? '' : words}</span>
      <span role="alert" className="sr-only">{failed ? words : ''}</span>
    </div>
  )
}

interface CopyButtonProps {
  // What is copied, on the button's face, and the act whole, its name
  face: string
  label: string
  hint: string
  off: boolean
  // What was copied, as it is said over the film; null where the browser kept its clipboard
  copy: () => Promise<{ said: string, note?: string } | null>
  icon: ReactNode
}

// A button that copies: its face says so for a moment, and what was copied is said over the film
function CopyButton ({ face, label, hint, off, copy, icon }: CopyButtonProps) {
  const [result, setResult] = useState<'copied' | 'failed' | null>(null)
  const copied = result === 'copied'
  const timer = useRef(0)
  useEffect(() => () => window.clearTimeout(timer.current), [])
  const press = async () => {
    if (off) {
      sayOverFilm(hint)
      return
    }
    const done = await copy()
    setResult(done ? 'copied' : 'failed')
    if (done) sayOverFilm(done.said, done.note)
    else sayOverFilm(`${face} not copied: the browser blocks the clipboard`, 'Allow the clipboard for this site, then press again')
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setResult(null), COPIED_MS)
  }
  return (
    <Hint text={hint} label={label}>
      {describedBy => (
        // The name stays the action while the face says what came of it
        <Button
          variant="outline"
          aria-label={label}
          aria-disabled={off || undefined}
          aria-describedby={describedBy}
          title={hint}
          onClick={() => { void press() }}
          className={cn('w-full', copied && 'border-ring')}
        >
          {copied ? <Check aria-hidden="true" /> : result === 'failed' ? <X aria-hidden="true" /> : icon}
          {copied ? 'Copied' : result === 'failed' ? 'Not copied' : face}
        </Button>
      )}
    </Hint>
  )
}

// The film itself rather than its video, which Save MP4 is for: its file, its text and a link to this moment of it
function ShareRow () {
  const entry = useFilmStore(state => state.entry)
  const changed = useTakenRows()
  const linkable = entry?.origin === 'library'
  const without = `your ${changed === 1 ? 'change' : `${changed} changes`}`
  const linkHint = !linkable
    ? 'Only a library film you have not changed has a link: share this one as its file'
    : `Copies a link to this film at this moment${changed > 0 ? `, without ${without}` : ''}`
  const fileHint = `Saves the film's own file, which opens here again: no video${changed > 0 ? `. It holds ${without}` : ''}`
  return (
    <div className="grid grid-cols-3 gap-1">
      <Hint text={fileHint} label="Save the film file">
        {describedBy => (
          <Button
            variant="outline"
            aria-label="Save the film file"
            aria-describedby={describedBy}
            title={fileHint}
            onClick={saveFilmFile}
            className="w-full"
          >
            <FileDown aria-hidden="true" />
            Film file
          </Button>
        )}
      </Hint>
      <CopyButton
        face="Film text"
        label="Copy the film text"
        hint="Copies the film as text, to edit and to paste back onto this page"
        off={false}
        copy={async () => await copyFilmText() ? { said: 'Film text copied', note: changed > 0 ? `With ${without}` : '' } : null}
        icon={<Copy aria-hidden="true" />}
      />
      <CopyButton
        face="Link"
        label="Copy a link to the film"
        hint={linkHint}
        off={!linkable}
        copy={async () => {
          const second = await copyFilmLink()
          return second === null ? null : { said: `Link copied: the film from ${clock(second)}`, note: changed > 0 ? `Without ${without}` : '' }
        }}
        icon={<Link2 aria-hidden="true" />}
      />
    </div>
  )
}

// The film on show and all that is done to it: its name and details, its video with what was changed in it, and its file; nothing while the scene is on show, the card then being the library alone. It stands at the card's foot however
// far the library scrolls, and in a narrow screen's sheet over the library
function ThisFilm ({ narrow }: { narrow: boolean }) {
  const title = useFilmStore(state => state.open ? titleInHand(state) : '')
  if (title === '') return null
  return (
    <section aria-label={`The film: ${title}`} data-film-card="" className={cn('flex shrink-0 flex-col border-input px-2 pb-2 pt-1', narrow ? 'border-b' : 'border-t')}>
      <FilmLine narrow={narrow} />
      <SaveVideo />
      <ShareRow />
    </section>
  )
}

// What a film's card is in the deck: the library with the ways to bring a film, and under it, while a film is on show, that
// film with all that is done to it. The rows alone scroll, between the search and the film's part at the foot; a sheet
// of a narrow screen scrolls whole, the film first (deck/card.tsx sizes both)
function FilmsCard () {
  const narrow = useNarrow()
  const film = <ThisFilm key="film" narrow={narrow} />
  const library = <Library key="library" narrow={narrow} />
  return <div data-films-card="" className={cn('flex flex-col', !narrow && 'h-full min-h-0')}>{narrow ? [film, library] : [library, film]}</div>
}

export default FilmsCard

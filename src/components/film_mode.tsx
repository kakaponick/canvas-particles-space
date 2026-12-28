import { useEffect, useId, useLayoutEffect, useRef, useState, useSyncExternalStore, type KeyboardEvent as ReactKeyboardEvent, type ReactNode } from 'react'
import { ArrowLeft, Check, ChevronRight, Copy, Download, FileDown, FolderOpen, Link2, LoaderCircle, Play, RotateCcw, Search, SlidersHorizontal, WandSparkles, X } from 'lucide-react'
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { Button } from '@/components/ui/button'
import { cn, isTextEntry } from '@/lib/utils'
import { useNarrow } from '../hooks/use_narrow'
import LENGTHS from 'virtual:film-lengths'
import { FILM_QUALITIES, LIBRARY_ORDERS, SAVING_HOLDS, sayOverFilm, sourceOf, useFilmStore, type LibraryOrder } from '../store/film_store'
import { useParticleStore } from '../store/particle_store'
import { LIBRARY, libraryDetails, libraryDetailsCame, libraryFilmOf, loadLibraryDetails, shelfKey, type LibraryFilm } from '../lib/film_library'
import {
  SCENE_FILM, cancelVideo, copyFilmLink, copyFilmText, mirrorFilmSettings, openFilm, openFromScene, openLibraryFilm, openLibraryScene,
  openPasted, renameFilm, resetFilmSettings, saveFilmFile, saveVideo, startFilmSettings, stopFilmSettings, titleInHand
} from '../lib/film_session'
import { filmNameOf, filmNameProblem, type RecentFilm } from '../lib/film_recent'
import { holdsWords } from '../lib/word_match'
import { ARMED_BUTTON, useArmed } from '../hooks/use_armed'
import { useTakenRows } from '../hooks/use_changes'
import { useOneStop } from '../hooks/use_one_stop'
import { useSaveStop } from '../hooks/use_save_stop'
import { useStripYields } from '../hooks/use_timeline_shown'
import NameField from './controls/name_field'
import Still from './controls/still'
import ToggleButton from './controls/toggle_button'
import SaveStopButtons from './film_save_stop'
import { FILMS_PANEL_ID } from '../lib/film_page'
import { LIBRARY_SEARCH_ID, Stage } from './film_player'
import { BLOCKED, clock, pickFiles, playerHoldsEscape, saveEndWords, saveShare, saveWords, sourceWords, stopWords } from '../lib/film_ui'

// The page's film mode: a film played live on a stage beside its panel, from a file, a drop, a paste, the
// library of this repository's films or the scene itself, and saved as its file or an mp4. The stage and its
// transport are film_player.tsx, what they do film_session.ts; the engine loads with the first film. The
// button that opens it, the drop and the places it stands in are mode_shell.tsx, which loads this chunk the
// first time the mode opens

const PANEL_ID = FILMS_PANEL_ID
const TOGGLE_SELECTOR = '[data-films-toggle]'
const QUALITY_LABELS = { medium: 'Medium', high: 'High', max: 'Max' } as const
const COPIED_MS = 1500

const canSaveVideo = typeof window !== 'undefined' && typeof window.VideoEncoder === 'function'

// The panel's one main action, the MP4, stands out by its full ink edge and weight (a fill is what is chosen:
// the film in the mode, a quality); every other action is quiet until it is pointed at
const PRIMARY_ACTION = 'h-8 gap-1.5 rounded-sm border-ink bg-transparent px-2.5 text-label font-semibold text-ink hover:bg-ink/15 hover:text-ink [@media(pointer:coarse)]:h-11'
const QUIET_ACTION = 'h-7 gap-1.5 rounded-sm border-rule-strong bg-transparent px-2 text-label font-medium text-ink-2 hover:border-ink-2 hover:bg-ink/10 hover:text-ink [@media(pointer:coarse)]:h-11'

// A heading of the panel, on the same edge as the rows below it
function Heading ({ id, children }: { id: string, children: ReactNode }) {
  return <h3 id={id} className="pl-3 text-label font-semibold text-ink">{children}</h3>
}

// A quiet label over a group of rows inside a section, in the voice of Settings' FINE TUNING
function GroupLabel ({ id, children }: { id: string, children: ReactNode }) {
  return <h4 id={id} className="pl-3 pt-1 text-micro leading-5 text-ink-2">{children}</h4>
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
      className="-ml-1 flex h-full shrink-0 items-center gap-0.5 pr-1 text-ink-2 transition-colors duration-150 hover:text-ink aria-expanded:text-ink"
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

// The film in the mode. Closed, it is as tall for every film, whether it is still loading and whether its
// meta.json has come, so switching films moves nothing: the title in one line, the line (where
// the film is from, for one from outside the library or a part of one) in two, its frame and the way to its
// details in one. The name of a film made, changed or opened here is its user's to give, in its place. Open, the title and the line are whole, with who made the film and what the planner changed in
// it, in a box that scrolls. The box opens away from the edge the card stands on, over its own line at the
// panel's foot and under it in the narrow strip, so the word pressed stays under the pointer. A reel's
// chapters are the transport's (film_player.tsx)
function NowLoaded ({ narrow }: { narrow: boolean }) {
  const entry = useFilmStore(state => state.entry)
  const facts = useFilmStore(state => state.facts)
  const status = useFilmStore(state => state.status)
  const detailsId = useId()
  // The film whose details are open, so a new film opens with them closed
  const [detailsOf, setDetailsOf] = useState<string | null>(null)
  // A film of the library is told by its meta.json: its title, its line and who made it
  const film = entry?.origin === 'library' ? libraryFilmOf(entry.name) : null
  const details = useDetails(film && entry ? entry.name : null)
  // The name it stands under in Recent, which a library film has once its settings were moved
  const kept = useFilmStore(state => state.kept)
  const ownName = kept ?? (entry && entry.origin !== 'library' ? entry.name : null)
  const changedHere = useFilmStore(state => state.recent.some(known => known.changed === true && known.name === ownName))
  const title = useFilmStore(titleInHand)
  const { renaming, name, rename, left } = useRenaming()
  if (!entry) return null
  const key = entry.name.toLowerCase()
  const own = film !== null && film.path === key
  const part = film && !own ? partName(film.parts.find(found => found.path === key)?.label ?? entry.name) : ''
  const about = ownName
    ? `${sourceWords(sourceOf(entry), ownName, changedHere)}${changedHere ? ' · kept in Recent' : ''}`
    : own ? details?.about ?? '' : part
  // A library film's line while the meta files come: two quiet bars in its two lines' place
  const aboutComing = !ownName && own && !libraryDetailsCame()
  const makers = [...new Set(details?.made.map(line => line.model) ?? [])]
  const made = !film || !details ? '' : makers.length > 0 ? `Made by ${makers.join(', ')}` : 'Maker not recorded'
  const factsLine = facts
    ? `${facts.kind === 'reel' ? 'Reel · ' : ''}${facts.width}×${facts.height} · ${facts.fps} fps${facts.audio ? ' · sound' : ''}`
    : status === 'failed' ? 'Did not load: the player says why' : 'Reading the film…'
  const notes = facts?.notes ?? []
  const hasDetails = made !== '' || notes.length > 0
  const open = hasDetails && detailsOf === entry.name
  const told = (
    <div
      key="told"
      id={detailsId}
      role={open ? 'group' : undefined}
      aria-label={open ? 'Details of the film' : undefined}
      tabIndex={open ? 0 : undefined}
      className={cn(
        'flex flex-col gap-1 text-label leading-5 text-ink-2',
        open ? '-mr-2 max-h-40 overflow-y-auto pr-2 focus-visible:-outline-offset-2' : 'h-10'
      )}
    >
      <p className={cn(!open && 'line-clamp-2')}>
        {aboutComing
          ? (
            <>
              <span aria-hidden="true" className="flex h-10 flex-col justify-center gap-2.5">
                <span className="block h-2 w-11/12 animate-pulse bg-ink/10 motion-reduce:animate-none" />
                <span className="block h-2 w-3/5 animate-pulse bg-ink/10 motion-reduce:animate-none" />
              </span>
              <span className="sr-only">Loading the film's description</span>
            </>
          )
          : about}
      </p>
      {/* A model's name breaks between names, never at its own hyphens */}
      {open && (makers.length > 0
        ? <p>Made by {makers.map((maker, index) => <span key={maker} className="whitespace-nowrap">{maker}{index < makers.length - 1 ? ', ' : ''}</span>)}</p>
        : made && <p>{made}</p>)}
      {open && notes.length > 0 && (
        <>
          <p className="pt-1 text-micro text-ink-3">Notes on the film · {notes.length}</p>
          <ul aria-label="Notes on the film" className="flex list-disc flex-col gap-1 pl-4">
            {notes.map((note, index) => <li key={index}>{note.message}</li>)}
          </ul>
        </>
      )}
    </div>
  )
  // As tall as a target needs to be: 24 px, and a finger's 44 px on a touch screen
  const line = (
    <div key="line" className="flex h-6 shrink-0 items-center gap-3 text-label leading-5 text-ink-2 [@media(pointer:coarse)]:h-11">
      <p className="min-w-0 flex-1 truncate" title={factsLine}>{factsLine}</p>
      {hasDetails && (
        <CardToggle open={open} controls={detailsId} onToggle={() => setDetailsOf(open ? null : entry.name)}>
          Details
        </CardToggle>
      )}
    </div>
  )
  return (
    <div className="flex flex-col gap-1 border-b border-rule pb-1 pl-3">
      {renaming && ownName
        // As tall as the name was, and from its edge
        ? (
          <div className="relative -ml-[7px] flex h-5">
            <NameField key={ownName} name={title} problemOf={filmProblemOf(ownName)} onTake={typed => renameFilm(ownName, typed)} onLeave={left} />
          </div>
        )
        : (
          <h3 title={ownName ? undefined : title} className="min-w-0 text-label font-semibold leading-5 text-ink">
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
                  // A finger's target reaches past the word
                  className="relative block max-w-full text-left leading-5 [@media(pointer:coarse)]:before:absolute [@media(pointer:coarse)]:before:-inset-y-3 [@media(pointer:coarse)]:before:inset-x-0"
                >
                  <span className={cn('block', RENAMABLE, open ? 'break-words' : 'truncate')}>{title}</span>
                </button>
              )
              : <span className={cn('block', open ? 'break-words' : 'truncate')}>{title}</span>}
          </h3>
        )}
      {narrow ? [line, told] : [told, line]}
    </div>
  )
}

// A row over its hairline, as a Settings row is: a name on the left, its value or control on the right
const FIELD_ROW = 'flex h-7 items-center gap-2 border-b border-rule pl-3 text-label [@media(pointer:coarse)]:h-11'

// A square button at a row's end: a reset, a reel's parts, a recent film's removal
const ROW_SIDE_BUTTON = 'flex w-7 shrink-0 items-center justify-center text-ink-3 transition-colors duration-150 hover:bg-ink/10 hover:text-ink ' +
  '[@media(pointer:coarse)]:w-11 focus-visible:-outline-offset-2'

// The film's simulation, one row that goes to the Settings panel, which then changes the film as it plays:
// what was changed is counted on the row, with the way back to the film's own beside it
function SimulationRow () {
  const changed = useTakenRows()
  const status = useFilmStore(state => state.status)
  const setTweaking = useFilmStore(state => state.setTweaking)
  const ready = status === 'ready'
  // Switched off by aria-disabled rather than disabled, so the keyboard still reaches it and hears why
  const hint = status === 'failed' ? 'The film did not load'
    : !ready ? 'Waiting for the film to load' : 'Change the film\'s settings as it plays'
  const value = changed > 0 ? `${changed} changed` : 'As filmed'
  const row = useRef<HTMLDivElement>(null)
  return (
    <Hint text={hint} label="Simulation" className="flex items-stretch gap-px">
      {describedBy => (
        <div ref={row} className="flex min-w-0 flex-1 items-stretch gap-px">
          <button
            type="button"
            aria-disabled={!ready || undefined}
            aria-describedby={describedBy}
            data-film-simulation=""
            title={ready ? undefined : hint}
            onClick={() => { if (ready) setTweaking(true); else sayOverFilm(hint) }}
            className={cn(
              FIELD_ROW, 'min-w-0 flex-1 pr-2 text-left text-ink transition-colors duration-150',
              'aria-disabled:cursor-default aria-disabled:text-ink-3',
              'hover:[&:not([aria-disabled])]:bg-ink/10 hover:[&:not([aria-disabled])]:text-ink',
              'focus-visible:-outline-offset-2'
            )}
          >
            <SlidersHorizontal aria-hidden="true" className="h-3.5 w-3.5 shrink-0" />
            <span className="min-w-0 flex-1 truncate">Simulation</span>
            <span className={cn('shrink-0', changed > 0 ? 'text-ink' : 'text-ink-2')}>{value}</span>
            <ChevronRight aria-hidden="true" className="h-3.5 w-3.5 shrink-0 text-ink-3" />
          </button>
          {changed > 0 && (
            <button
              type="button"
              aria-label="Reset the simulation to the film's own"
              title="Reset to the film's own"
              onClick={() => {
                resetFilmSettings()
                // The reset goes with what it reset; the focus stays on the row, which now says "As filmed"
                if (row.current) focusSoon('[data-film-simulation]', row.current)
              }}
              className={cn(ROW_SIDE_BUTTON, 'bg-ink/[0.06]')}
            >
              <RotateCcw aria-hidden="true" className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      )}
    </Hint>
  )
}

// The note's Reset as its room allows: the word is a second line of the button, cut off under the sign, once
// the two do not stand side by side
const FOLDING_RESET = 'min-w-[2.125rem] shrink-[1000] flex-wrap content-start items-start justify-center overflow-hidden py-0'

// Over the Settings panel while it stands for the film: the way back to the films, which film it changes,
// how many settings are the viewer's, and the way back to the film's own. Short of room the title is cut first,
// to 4rem, then Reset to its sign, then the title again; where less than 3rem of it is left beside the count it goes
// whole, with its dot (TITLE_ROOM). The count is whole at every width
const TITLE_ROOM = '[@container(max-width:16rem)]:hidden'
export function FilmSettingsNote () {
  const shown = useFilmStore(state => state.open && state.tweaking)
  const title = useFilmStore(titleInHand)
  const changed = useTakenRows()
  const setTweaking = useFilmStore(state => state.setTweaking)
  const note = useRef<HTMLDivElement>(null)
  if (!shown || title === '') return null
  return (
    <div ref={note} data-film-note="" className="flex h-full min-w-0 grow items-center justify-end gap-1.5 text-label leading-5 [container-type:inline-size]">
      <Button variant="outline" data-film-back="" aria-label="Back to Films" onClick={() => setTweaking(false)} className={cn(QUIET_ACTION, 'shrink-0 border-transparent bg-transparent')}>
        <ArrowLeft aria-hidden="true" />
        Films
      </Button>
      <span title={title} className={cn('w-16 min-w-0 max-w-max shrink grow truncate text-ink', changed > 0 && TITLE_ROOM)}>{title}</span>
      {changed > 0 && <span aria-hidden="true" className={cn('shrink-0 text-ink-2', TITLE_ROOM)}>·</span>}
      {changed > 0 && <span className="shrink-0 whitespace-nowrap text-ink-2">{changed} changed</span>}
      {/* Said as it changes: a setting taken over, or all of them given back */}
      <span role="status" className="sr-only">
        {changed > 0 ? `${changed} ${changed === 1 ? 'setting' : 'settings'} changed from the film` : 'Every setting is the film\'s own'}
      </span>
      {changed > 0 && (
        <Button
          variant="outline"
          aria-label="Reset to the film's own settings"
          title="Reset to the film's own settings"
          onClick={() => {
            resetFilmSettings()
            // The button goes with what it reset; the focus moves to the way back beside it
            if (note.current) focusSoon('[data-film-back]', note.current)
          }}
          className={cn(QUIET_ACTION, FOLDING_RESET)}
        >
          <span className="flex h-full items-center"><RotateCcw aria-hidden="true" /></span>
          <span className="flex h-full items-center">Reset</span>
        </Button>
      )}
    </div>
  )
}

// The panel's own actions in its header, there however far the library scrolls: a film from a file, and a
// film made of the scene as it is set now
function OpenActions () {
  // While the film engine comes for the scene's film the button turns, and a second press waits for the first
  const filming = useFilmStore(state => state.opening === SCENE_FILM)
  const blocked = useFilmStore(state => state.saving !== null) ? SAVING_HOLDS : ''
  return (
    <div className="ml-auto flex gap-1">
      <Hint text={blocked || 'A .json or .js film; drop or paste works'} label="Open a film">
        {describedBy => (
          <Button
            variant="outline"
            aria-label="Open a film file"
            aria-disabled={blocked !== '' || undefined}
            aria-describedby={describedBy}
            title={blocked || undefined}
            onClick={() => { if (blocked) sayOverFilm(blocked); else pickFiles() }}
            className={cn(QUIET_ACTION, BLOCKED)}
          >
            <FolderOpen aria-hidden="true" />
            Open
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
            className={cn(QUIET_ACTION, BLOCKED)}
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
  // What the pointer resting on the row tells beyond the name: a library film's line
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

// One film to open, a plain line until the pointer is on it: the one in the mode is marked with the play
// sign and drawn in inverse, as the category on show is, and the one on its way with a turning ring in that place.
// While a video is being saved every row is dim and says why. The list is one Tab stop, so its buttons are none of
// their own (use_one_stop.ts)
function FilmRow ({ name, current, onOpen, side, aside, about, busy = false, still, length, from, naming }: FilmRowProps) {
  const saving = useFilmStore(state => state.saving !== null)
  const { renaming, name: opens, rename, left } = useRenaming()
  const quiet = saving ? 'text-ink-3' : 'text-ink-2'
  const picture = still !== undefined && <Still address={still ?? undefined} width={64} height={36} className="my-1" />
  if (renaming && naming) {
    return (
      <div data-film-row={current ? 'current' : ''} className="relative flex min-h-7 items-center gap-2 pl-2 [@media(pointer:coarse)]:min-h-11">
        <span className="w-2.5 shrink-0" />
        {picture}
        <div className="flex h-7 min-w-0 flex-1 [@media(pointer:coarse)]:h-11"><NameField name={name} {...naming} onLeave={left} /></div>
      </div>
    )
  }
  return (
    // A long name wraps onto a second line rather than ending in an ellipsis only a pointer can read past
    <div data-film-row={current ? 'current' : ''} className="flex min-h-7 items-stretch [@media(pointer:coarse)]:min-h-11">
      <button
        ref={opens}
        type="button"
        tabIndex={-1}
        data-film-open=""
        aria-current={current || undefined}
        aria-busy={busy || undefined}
        aria-disabled={saving || undefined}
        aria-keyshortcuts={naming && 'F2'}
        title={saving ? SAVING_HOLDS : about ? `${name}: ${about}` : name}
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
          'flex min-w-0 flex-1 items-center gap-2 px-2 text-left text-label transition-colors duration-150',
          'focus-visible:-outline-offset-2',
          current
            ? 'bg-ink font-medium text-carbon focus-visible:outline-carbon focus-visible:-outline-offset-[3px] forced-colors:bg-[Highlight] forced-colors:text-[HighlightText] forced-colors:[forced-color-adjust:none]'
            : saving ? 'text-ink-3' : 'text-ink hover:bg-ink/10 hover:text-ink',
          saving && 'cursor-default'
        )}
      >
        <span aria-hidden="true" className="flex w-2.5 shrink-0 justify-center">
          {busy
            ? <LoaderCircle className="h-3 w-3 animate-spin motion-reduce:animate-none" />
            : current && <Play className="h-2.5 w-2.5 fill-current" />}
        </span>
        {/* A title in Russian is read in Russian */}
        {picture}
        <span className="min-w-0 flex-1 break-words py-1.5 leading-4">
          <span lang={/[а-яё]/i.test(name) ? 'ru' : undefined} data-film-name="" title={naming && current ? 'Rename (F2)' : undefined} className={cn(naming && current && RENAMABLE)}>{name}</span>
          {from && <span className={cn('block text-micro', !current && quiet)}><span className="sr-only">, </span>{from}</span>}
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
              className={cn(ROW_SIDE_BUTTON, current && 'bg-ink/15')}
            >
              <X aria-hidden="true" className="h-3.5 w-3.5" />
            </button>
          )}
      />
      {armed && (
        <span className="absolute inset-y-0 right-0 flex bg-surface">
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
// The scenes of a reel whose clips are no files of their own: each its frame (public/films/<folder>_<number>.jpg, drawn by
// scripts/film_stills.mjs), its name and the second it starts at, the one playing marked. A press goes there
interface Scene { name: string, start: number }
const NO_SCENES: Scene[] = []
function ReelScenes ({ id, film, scenes, current }: { id: string, film: LibraryFilm, scenes: Scene[], current: boolean }) {
  const playing = useFilmStore((state) => {
    if (!current) return -1
    const second = state.seekTo ?? state.time
    return scenes.reduce((at, scene, index) => second >= scene.start - 0.001 ? index : at, 0)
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
    rows.children[playing]?.scrollIntoView({ block: 'nearest' })
  }, [playing])
  return (
    <ul ref={list} id={id} aria-label={`Scenes of ${film.title}`} className="ml-[13px] flex flex-col border-l border-rule pl-1">
      {scenes.map((scene, index) => (
        <li key={scene.start} data-film-row="">
          <button
            type="button"
            tabIndex={-1}
            data-film-open=""
            aria-current={index === playing ? 'true' : undefined}
            title={scene.name}
            onClick={() => openLibraryScene(film.path, scene.start)}
            className={cn(
              'flex w-full items-center gap-2 px-2 text-left text-label text-ink transition-colors duration-150 focus-visible:-outline-offset-2',
              index === playing ? 'bg-ink/20 font-medium' : 'hover:bg-ink/10'
            )}
          >
            <span aria-hidden="true" className="flex w-2.5 shrink-0 justify-center">{index === playing && <Play className="h-2.5 w-2.5 fill-current" />}</span>
            <Still address={`${import.meta.env.BASE_URL}films/${film.name}_${index + 1}.jpg`} width={80} height={45} className="my-1" />
            <span lang={/[а-яё]/i.test(scene.name) ? 'ru' : undefined} className="min-w-0 flex-1 break-words py-1.5 leading-4">{scene.name}</span>
            <span className="shrink-0 font-mono text-micro tabular-nums text-ink-2"><span className="sr-only">, </span>{clock(scene.start)}</span>
          </button>
        </li>
      ))}
    </ul>
  )
}

function LibraryRow ({ film, current, parts }: { film: LibraryFilm, current: string | undefined, parts: LibraryFilm['parts'] }) {
  const partsId = useId()
  // Known once the reel has been read, and kept as another film is picked, as a film's parts are
  const inHand = film.kind === 'reel' && film.parts.length === 0 && film.path === current
  const read = useFilmStore(state => inHand ? state.facts?.chapters ?? NO_SCENES : NO_SCENES)
  const [scenes, setScenes] = useState(NO_SCENES)
  useEffect(() => { if (read.length > 0) setScenes(read) }, [read])
  const [scenesShown, setScenesShown] = useState(true)
  const holdsCurrent = current !== undefined && film.parts.some(part => part.path === current)
  const found = parts.length > 0 && parts.length < film.parts.length
  // Shown by itself once it holds the film playing, and while a search found its parts; the viewer's own choice,
  // once made, wins until either of those comes again, so the toggle always does what it says. The parts stay as
  // another film is picked: folded then, they would move its row from under the pointer
  const [choice, setChoice] = useState<boolean | null>(null)
  useEffect(() => setChoice(null), [found])
  useEffect(() => { if (holdsCurrent) setChoice(true) }, [holdsCurrent])
  const opening = useFilmStore(state => state.opening)
  const shown = choice ?? (holdsCurrent || found)
  const what = scenes.length > 0 ? 'Scenes' : 'Parts'
  const unfolded = scenes.length > 0 ? scenesShown : shown
  return (
    <li className="flex flex-col">
      <FilmRow
        name={film.title}
        about={libraryDetails(film.path)?.about || undefined}
        // A film with a folder has its still by the folder's name (public/films/<folder>.jpg, drawn by
        // scripts/film_stills.mjs) and its length as the build planned it
        still={film.path.includes('/') ? `${import.meta.env.BASE_URL}films/${film.name}.jpg` : undefined}
        length={LENGTHS[film.name] === undefined ? undefined : clock(LENGTHS[film.name])}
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
            aria-expanded={unfolded}
            aria-controls={unfolded ? partsId : undefined}
            title={`${unfolded ? 'Hide' : 'Show'} ${what.toLowerCase()}`}
            onClick={() => { if (scenes.length > 0) setScenesShown(!scenesShown); else setChoice(!shown) }}
            className={cn(ROW_SIDE_BUTTON, film.path === current && 'bg-ink/15')}
          >
            <ChevronRight aria-hidden="true" className={cn('h-3.5 w-3.5 transition-transform duration-150 motion-reduce:transition-none', unfolded && 'rotate-90')} />
          </button>
        )}
      />
      {scenes.length > 0 && scenesShown && <ReelScenes id={partsId} film={film} scenes={scenes} current={inHand} />}
      {parts.length > 0 && shown && (
        // The parts hang from a line under their film, so they read as its own and not as films of the list
        <ul id={partsId} aria-label={`Parts of ${film.title}`} className="ml-[13px] flex flex-col border-l border-rule pl-1">
          {parts.map(part => (
            <li key={part.path}>
              <FilmRow
                name={partName(part.label)}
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
const SEARCH_HINT = 'Finds a film by its title, its description or the name of one of its parts; Enter opens the first'
function LibrarySearch ({ query, onQuery, found, first }: { query: string, onQuery: (query: string) => void, found: number, first: () => HTMLElement | null }) {
  const hintId = useId()
  return (
    <div role="search" className="relative" data-hint={SEARCH_HINT} data-hint-label="Search the library">
      <Search aria-hidden="true" className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-3" />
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
        aria-keyshortcuts="/"
        autoComplete="off"
        spellCheck={false}
        className="h-8 w-full border border-rule-strong bg-ink/[0.04] pl-8 pr-8 text-label text-ink placeholder:text-ink-3
          focus-visible:border-ink focus-visible:outline-none [@media(pointer:coarse)]:h-11 [&::-webkit-search-cancel-button]:hidden"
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
            className="absolute right-0 top-0 flex h-full w-8 items-center justify-center text-ink-3 hover:text-ink focus-visible:-outline-offset-2 [@media(pointer:coarse)]:w-11"
          >
            <X aria-hidden="true" className="h-3.5 w-3.5" />
          </button>
        )
        : <kbd aria-hidden="true" className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 border border-rule-strong px-1 text-micro text-ink-2 [@media(pointer:coarse)]:hidden">/</kbd>}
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

// The order's three choices beside the library's heading: one Tab stop, the arrows between them
function LibraryOrderChoice () {
  const order = useFilmStore(state => state.order)
  const setOrder = useFilmStore(state => state.setOrder)
  return (
    <div
      role="radiogroup"
      aria-label="Order of the library"
      className="ml-auto flex"
      onKeyDown={(event) => {
        const step = event.key === 'ArrowRight' || event.key === 'ArrowDown' ? 1 : event.key === 'ArrowLeft' || event.key === 'ArrowUp' ? -1 : 0
        if (step === 0) return
        event.preventDefault()
        const next = LIBRARY_ORDERS[(LIBRARY_ORDERS.indexOf(order) + step + LIBRARY_ORDERS.length) % LIBRARY_ORDERS.length]
        setOrder(next)
        event.currentTarget.querySelector<HTMLElement>(`[data-order="${next}"]`)?.focus()
      }}
    >
      {LIBRARY_ORDERS.map(each => (
        <button
          key={each}
          type="button"
          role="radio"
          data-order={each}
          aria-checked={each === order}
          tabIndex={each === order ? 0 : -1}
          title={ORDER_WORDS[each].title}
          onClick={() => setOrder(each)}
          className={cn(
            'h-6 px-1.5 text-micro transition-colors duration-150 focus-visible:-outline-offset-2',
            '[@media(pointer:coarse)]:h-11 [@media(pointer:coarse)]:px-3',
            each === order ? 'bg-ink text-carbon focus-visible:-outline-offset-[3px] focus-visible:outline-carbon forced-colors:bg-[Highlight] forced-colors:text-[HighlightText] forced-colors:[forced-color-adjust:none]' : 'text-ink-2 hover:text-ink'
          )}
        >
          {ORDER_WORDS[each].word}
        </button>
      ))}
    </div>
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

// The films opened before, the newest first as the panel opens. One opened again stays in its place until the
// panel opens anew, so the row pressed does not jump from under the pointer; a new one comes in at the top. One given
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
const FOLD_ROW = 'flex h-7 w-full items-center gap-1.5 pl-3 pr-2 text-left text-micro text-ink-2 hover:text-ink focus-visible:-outline-offset-2 [@media(pointer:coarse)]:h-11'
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

function Library ({ narrow }: { narrow: boolean }) {
  const recent = useStandingRecent()
  const forget = useFilmStore(state => state.forget)
  const entered = useFilmStore(state => state.entry?.name)
  // A library film whose settings were moved is the one kept in Recent
  const current = useFilmStore(state => state.kept !== null && state.recent.some(film => film.name === state.kept) ? state.kept : state.entry?.name)
  const headingId = useId()
  const recentId = useId()
  const allId = useId()
  // What is typed, what is unfolded and how far the rows are scrolled outlast the panel, which goes with each way to
  // Simulation and back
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
    if (holdsWords(query, searchTexts(film))) return { film, parts: film.parts }
    const parts = film.parts.filter(part => holdsWords(query, [film.title, film.name, part.label, partName(part.label)]))
    return parts.length > 0 ? { film, parts } : null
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
  // comes, and one opened from outside the list (the next film, the keys). The panel opened again stands as it was
  // left, moved no more than that and only for another film; opened first, the film it opens with comes to the list's
  // middle. In the narrow strip it does not, so the film's card stays at the top there
  const [cameBack] = useState(() => useFilmStore.getState().library.scroll !== null)
  const inHand = useRef(current)
  inHand.current = current
  useLayoutEffect(() => {
    const scroller = narrow ? document.getElementById(PANEL_ID) : list.current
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

  return (
    <section aria-labelledby={headingId} className={cn('flex flex-col', !narrow && 'min-h-48 flex-1')}>
      <div className="flex shrink-0 flex-col gap-1 border-b border-rule px-3 pb-2 pt-3">
        <div className="flex items-center pr-1">
          <Heading id={headingId}>Library</Heading>
          <LibraryOrderChoice />
        </div>
        <LibrarySearch query={query} onQuery={setQuery} found={found} first={() => list.current?.querySelector<HTMLElement>('[data-film-open]') ?? null} />
      </div>
      {/* The rows alone scroll, between the search and the film's card; in the strip the panel scrolls whole.
          Relative, so the rows' hidden words, which stand absolute, scroll here too and not in the panel */}
      <div {...oneStop} data-library-rows="" className={cn('relative flex flex-col gap-1 pb-2 pl-3 pt-1', narrow ? 'pr-3' : 'scroll-quiet min-h-0 flex-1')}>
        {recentFound.length > 0 && (
          <div role="group" aria-labelledby={recentId} className="flex flex-col">
            <GroupLabel id={recentId}>{`Recent · ${searching ? recentFound.length : recent.length}`}</GroupLabel>
            <ul ref={recentList} className="flex flex-col">
              {recentFound.map(({ row, film }, index) => (
                <RecentRow
                  key={row}
                  film={film}
                  current={film.name === current}
                  onOpen={() => { void openFilm({ name: film.name, text: film.text, origin: 'file', from: film.from }) }}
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
                    {films.map(({ film, parts }) => <LibraryRow key={film.name} film={film} parts={parts} current={inLibrary} />)}
                  </ul>
                )}
              </div>
            )
          })}
        </div>
        {found === 0 && (
          <div className="flex flex-col items-start gap-2 px-3 py-2 text-label text-ink-2">
            <p>No film matches “{query.trim()}”.</p>
            <button type="button" onClick={() => setQuery('')} className="text-ink underline underline-offset-2 [@media(pointer:coarse)]:min-h-11">
              Show every film
            </button>
          </div>
        )}
      </div>
    </section>
  )
}

// Why the film cannot be made into a video now; empty where it can
function useVideoBlocked () {
  const status = useFilmStore(state => state.status)
  if (!canSaveVideo) return 'Saving video needs Chrome or Edge'
  if (status === 'failed') return 'The film did not load'
  return status === 'ready' ? '' : 'Waiting for the film to load'
}

// The quality of the MP4, a Settings row of its own so the three words read as what they choose. One stop
// of the tab order, the choice made with the arrows, as a radio group is. The choice in use still reads as chosen
// while none can be made
function QualityRow () {
  const saving = useFilmStore(state => state.saving !== null)
  const noVideo = useVideoBlocked()
  const blocked = saving ? SAVING_HOLDS : noVideo
  const off = blocked !== ''
  const quality = useFilmStore(state => state.quality)
  const setQuality = useFilmStore(state => state.setQuality)
  const labelId = useId()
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
    <Hint text={blocked || 'Higher: sharper video, larger file'} label="Video quality" className={cn(FIELD_ROW, 'pr-0')}>
      {describedBy => (
        <>
          <span id={labelId} className="min-w-0 flex-1 truncate text-ink">Video quality</span>
          <div ref={group} role="radiogroup" aria-labelledby={labelId} aria-describedby={describedBy} aria-disabled={off || undefined} onKeyDown={onKey} className="flex h-full">
            {FILM_QUALITIES.map(choice => (
              <ToggleButton
                key={choice}
                role="radio"
                data-quality={choice}
                aria-checked={quality === choice}
                aria-pressed={undefined}
                aria-disabled={off || undefined}
                tabIndex={quality === choice ? 0 : -1}
                active={quality === choice}
                title={blocked || undefined}
                onClick={() => { if (off) sayOverFilm(blocked); else setQuality(choice) }}
                className={cn('h-full px-2 text-label', off && (quality === choice
                  ? 'cursor-default border-rule bg-ink/15 text-ink-2 hover:bg-ink/15 focus-visible:outline-ink'
                  : 'cursor-default border-rule text-ink-3 hover:border-rule hover:bg-transparent hover:text-ink-3'))}
              >
                {QUALITY_LABELS[choice]}
              </ToggleButton>
            ))}
          </div>
        </>
      )}
    </Hint>
  )
}

// The film alone has the screen, not the page with its panel: the stage says how a save goes then (StageSave)
const onFullscreen = (changed: () => void) => {
  document.addEventListener('fullscreenchange', changed)
  return () => document.removeEventListener('fullscreenchange', changed)
}
const isFilmAlone = () => document.fullscreenElement !== null && document.fullscreenElement !== document.documentElement

// The MP4's place in the card. In full screen, and where the timeline has the card's place, it keeps its height and
// nothing else, so a save is asked about, stopped and told in one place at a time
function SaveVideo () {
  const covered = useSyncExternalStore(onFullscreen, isFilmAlone)
  const yields = useStripYields()
  return covered || yields ? <div className="h-[3.25rem] [@media(pointer:coarse)]:h-16" /> : <SaveHere />
}

// The MP4, the panel's one main action: while it is made, its progress and the way to stop it in its place, and under
// it a line held for what the save does, how it ended and why it did not. The focus stays with the save it was on: on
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
      className="flex flex-col gap-1"
    >
      {saving
        ? (
          <div className="flex items-center gap-1">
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
              className="relative h-8 min-w-0 flex-1 overflow-hidden border border-rule-strong [@media(pointer:coarse)]:h-11"
            >
              {preparing
                ? <div className="absolute inset-0 animate-pulse bg-ink/10 motion-reduce:animate-none" />
                : (
                  <>
                    <div className="absolute inset-y-0 left-0 bg-ink/20" style={{ width: `${share}%` }} />
                    <div className="absolute inset-y-0 w-px bg-ink" style={{ left: `${share}%` }} />
                  </>
                )}
            </div>
            <SaveStopButtons save={stop} describedBy={lineId} className={cn(QUIET_ACTION, 'h-8')} />
          </div>
        )
        : (
          <Hint text={hint} label="Save MP4">
            {describedBy => (
              <Button
                variant="outline"
                data-save-video=""
                aria-disabled={blocked !== '' || undefined}
                aria-describedby={describedBy}
                title={blocked || undefined}
                onClick={() => { if (blocked) sayOverFilm(blocked); else void saveVideo() }}
                className={cn(PRIMARY_ACTION, BLOCKED, 'w-full aria-disabled:border-rule')}
              >
                <Download aria-hidden="true" />
                Save MP4
              </Button>
            )}
          </Hint>
        )}
      {/* A line of its own, there while it has nothing to say, so nothing a save says moves Save MP4. Its share changes
          a few times a second, so a screen reader hears the start and the end alone, and the line as the armed button's */}
      <p
        id={lineId}
        aria-hidden="true"
        title={words || undefined}
        data-save-line=""
        className={cn('h-4 truncate pl-3 text-micro', failed ? 'text-danger' : stop.armed ? 'text-ink' : 'text-ink-2', saving && !stop.armed && 'font-mono tabular-nums')}
      >
        {words}
      </p>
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
          className={cn(QUIET_ACTION, BLOCKED, 'w-full aria-disabled:border-rule', copied && 'border-ink-3 text-ink')}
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
            className={cn(QUIET_ACTION, 'w-full')}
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

// The film in the mode and all that is done to it, in the order it is done: what it is, its simulation,
// its video and its file; nothing before a film is chosen. It stands at the panel's foot however far the
// library scrolls, and in the narrow strip over the library
function ThisFilm ({ narrow }: { narrow: boolean }) {
  const title = useFilmStore(titleInHand)
  // The stage asks for a film while there is none; the panel then is its library
  if (title === '') return null
  return (
    <section aria-label={`The film: ${title}`} data-film-card="" className={cn('flex shrink-0 flex-col gap-1 border-rule-strong px-3 py-3', narrow ? 'border-b' : 'border-t')}>
      <NowLoaded narrow={narrow} />
      <SimulationRow />
      <QualityRow />
      <SaveVideo />
      <ShareRow />
    </section>
  )
}

function FilmMode () {
  const open = useFilmStore(state => state.open)
  const tweaking = useFilmStore(state => state.tweaking)
  const setOpen = useFilmStore(state => state.setOpen)
  const narrow = useNarrow()
  // Whether the panel opens again on leaving the film's Settings rather than with the mode
  const returning = useRef(false)
  useEffect(() => {
    if (tweaking) returning.current = true
    else if (!open) returning.current = false
  }, [open, tweaking])

  // On a narrow screen the open timeline has the strip's place. The strip is kept as it was under it, out of reach, and
  // gives the focus it held to the button that brings it back
  const yields = useStripYields()
  useLayoutEffect(() => {
    if (yields && document.getElementById(PANEL_ID)?.contains(document.activeElement)) document.querySelector<HTMLElement>('button[aria-label="Timeline"]')?.focus({ preventScroll: true })
  }, [yields])

  // The particle scene rests while the mode is open, and comes back as it was
  useEffect(() => {
    if (!open) return
    const wasPaused = useParticleStore.getState().isPaused
    useParticleStore.setState({ isPaused: true })
    startFilmSettings()
    // The stage leaves with the mode and takes the film with it (attachStage)
    return () => {
      stopFilmSettings()
      useParticleStore.setState({ isPaused: wasPaused })
      // A video still being saved goes with the mode, which has asked (useSaveStop)
      void cancelVideo()
    }
  }, [open])

  // The Settings panel follows the film's values while it stands for the film
  useEffect(() => {
    mirrorFilmSettings(open && tweaking)
    return () => mirrorFilmSettings(false)
  }, [open, tweaking])

  // While the mode is open a film pasted onto the page opens, and anything else is said to be none; the player's keys
  // are film_player.tsx's
  useEffect(() => {
    if (!open) return
    const paste = (event: ClipboardEvent) => {
      if (isTextEntry(event.target) || !event.clipboardData) return
      const files = [...event.clipboardData.files]
      const text = event.clipboardData.getData('text/plain')
      if (files.length === 0 && text.trim() === '') return
      openPasted(files, text)
      event.preventDefault()
    }
    window.addEventListener('paste', paste)
    return () => window.removeEventListener('paste', paste)
  }, [open])

  const film = <ThisFilm key="film" narrow={narrow} />
  const library = <Library key="library" narrow={narrow} />
  return (
    <>
      {open && <Stage />}
      {/* The Settings panel takes this one's place while it changes the film */}
      <Sheet open={open && !tweaking} onOpenChange={setOpen} modal={false}>
        <SheetContent
          id={PANEL_ID}
          side="left"
          hideClose
          // The panel closes only on request, so the film can be watched while the panel is used
          onInteractOutside={(event) => event.preventDefault()}
          // Escape closes the panel the focus is in (CLAUDE.md, UX), so one pressed on the stage leaves the film
          // playing; a menu of the transport closes first, a search is cleared and an armed button put back before the
          // panel goes, and a key held down does it once
          onEscapeKeyDown={(event) => {
            const target = event.target
            const inPanel = target instanceof Node && document.getElementById(PANEL_ID)?.contains(target) === true
            const searching = target instanceof HTMLInputElement && target.id === LIBRARY_SEARCH_ID && target.value !== ''
            const armed = target instanceof Element && target.closest('[data-escape-cancels]') !== null
            if (!inPanel || playerHoldsEscape() || searching || armed || event.repeat) event.preventDefault()
          }}
          // Coming back from the film's Settings, the focus lands on the row that went there
          onOpenAutoFocus={(event) => {
            event.preventDefault()
            const panel = event.currentTarget as HTMLElement
            const row = returning.current ? panel.querySelector<HTMLElement>('[data-film-simulation]') : null
            returning.current = false
            ;(row ?? panel).focus()
          }}
          // Back to the toolbar button only when the focus was in the panel, which is gone by now
          onCloseAutoFocus={(event) => {
            event.preventDefault()
            if (!document.activeElement || document.activeElement === document.body) {
              document.querySelector<HTMLElement>(TOGGLE_SELECTOR)?.focus()
            }
          }}
          // A column at the left beside the stage: its header, the library, whose rows alone scroll, and the film's
          // card at its foot; a window too short for the three scrolls the column whole. On a narrow screen a strip
          // along the bottom, under the stage, scrolled whole, its header with the rest, so none of it takes half
          // the strip
          className={cn(`flex w-[min(340px,100vw)] max-h-screen flex-col gap-0 overflow-y-auto bg-surface p-0 pointer-events-auto outline-none sm:max-w-none
            max-md:top-auto max-md:bottom-0 max-md:h-[46dvh] max-md:w-full max-md:border-r-0 max-md:border-t motion-reduce:!animate-none`, yields && 'invisible')}
        >
          <SheetHeader className="min-h-[49px] shrink-0 flex-row items-center gap-2 space-y-0 border-b border-rule-strong px-3 pb-2 pt-3 text-left sm:text-left">
            <SheetTitle className="text-title font-semibold text-ink">
              Films
            </SheetTitle>
            <SheetDescription className="sr-only">
              Plays a film live in the browser. Pick one from the library, open a .json or .js film, drop it on the page or paste
              its text; a sound file dropped beside a film plays under it. Space plays and pauses, the question mark lists every key.
              Escape or Close films at the top right closes it and brings the particle scene back.
            </SheetDescription>
            <OpenActions />
          </SheetHeader>
          {/* The film's card under the library, over it in the strip: in the page's own order, which the focus
              follows, each kept as it was when the window turns narrow */}
          {narrow ? [film, library] : [library, film]}
        </SheetContent>
      </Sheet>
    </>
  )
}

export default FilmMode

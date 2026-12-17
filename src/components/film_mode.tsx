import { useEffect, useId, useRef, useState, type KeyboardEvent as ReactKeyboardEvent, type ReactNode } from 'react'
import { ArrowLeft, Check, ChevronRight, Copy, Download, FileDown, FolderOpen, Link2, LoaderCircle, Play, RotateCcw, Search, SlidersHorizontal, WandSparkles, X } from 'lucide-react'
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { Button } from '@/components/ui/button'
import { cn, isTextEntry } from '@/lib/utils'
import LENGTHS from 'virtual:film-lengths'
import { FILM_QUALITIES, LIBRARY_ORDERS, useFilmStore, type LibraryOrder } from '../store/film_store'
import { useParticleStore } from '../store/particle_store'
import { LIBRARY, libraryDetails, libraryDetailsCame, libraryFilmOf, loadLibraryDetails, shelfKey, type LibraryFilm } from '../lib/film_library'
import {
  SCENE_FILM, cancelVideo, copyFilmLink, copyFilmText, mirrorFilmSettings, openFiles, openFilm, openFromScene, openLibraryFilm,
  openPasted, resetFilmSettings, saveFilmFile, saveVideo, startFilmSettings, stopFilmSettings
} from '../lib/film_session'
import ToggleButton from './controls/toggle_button'
import { FILMS_PANEL_ID } from '../lib/film_page'
import { LIBRARY_SEARCH_ID, Stage } from './film_player'
import { clock, pickFiles, playerHoldsEscape, saveWords, titleOf } from '../lib/film_ui'

// The page's film mode: a film played live on a stage beside its panel, from a file, a drop, a paste, the
// library of this repository's films or the scene itself, and saved as its file or an mp4. The stage and its
// transport are film_player.tsx, what they do film_session.ts; the engine loads with the first film. The
// button that opens it, the drop and the places it stands in are mode_shell.tsx, which loads this chunk the
// first time the mode opens

const PANEL_ID = FILMS_PANEL_ID
const TOGGLE_SELECTOR = '[data-films-toggle]'
const QUALITY_LABELS = { medium: 'Medium', high: 'High', max: 'Max' } as const
const KIND_LABELS = { film: 'Film', fractal: 'Fractal film', reel: 'Reel' } as const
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

// A length as it is said rather than read off a clock: "1 minute 20 seconds"
function spokenLength (seconds: number) {
  const whole = Math.max(0, Math.round(seconds))
  const minutes = Math.floor(whole / 60)
  const rest = whole % 60
  const say = (count: number, unit: string) => `${count} ${unit}${count === 1 ? '' : 's'}`
  return [minutes > 0 ? say(minutes, 'minute') : '', rest > 0 || minutes === 0 ? say(rest, 'second') : ''].filter(Boolean).join(' ')
}

// Puts the focus on the element the selector names inside root, on the next frame: for a control that
// disappears under the focus (a reset with nothing left to reset, a removed row), so the keyboard is not
// thrown back to the start of the page
function focusSoon (selector: string, root: ParentNode = document) {
  window.requestAnimationFrame(() => root.querySelector<HTMLElement>(selector)?.focus())
}

/// What the card says of a film from outside the library, where a library film has its line
const ORIGIN_LABELS = { library: '', file: 'Opened from a file', paste: 'Pasted onto the page', scene: 'Made from the scene as it was set' } as const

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
      className="-ml-1 flex h-full shrink-0 items-center gap-0.5 pr-1 text-ink-2 transition-colors duration-150 hover:text-ink aria-expanded:text-ink
        focus-visible:outline focus-visible:outline-1 focus-visible:outline-ink"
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

// The film in the mode. Closed, the card is the same four rows for every film of a one-line title, whether it is still loading
// and whether its meta.json has come, so switching films moves nothing below it: the title and length, the
// line (where the film is from, for one from outside the library or a part of one) in two lines, its kind
// and frame, and the way to its details. Open, the details show the whole line, who made the film and what
// the planner changed in it. A reel's chapters are the transport's (film_player.tsx)
function NowLoaded () {
  const entry = useFilmStore(state => state.entry)
  const facts = useFilmStore(state => state.facts)
  const status = useFilmStore(state => state.status)
  const detailsId = useId()
  // The film whose details are open, so a new film opens with them closed
  const [detailsOf, setDetailsOf] = useState<string | null>(null)
  // A film of the library is told by its meta.json: its title, its line and who made it
  const film = entry?.origin === 'library' ? libraryFilmOf(entry.name) : null
  const details = useDetails(film && entry ? entry.name : null)
  if (!entry) return null
  const key = entry.name.toLowerCase()
  const own = film !== null && film.path === key
  const title = film?.title ?? entry.name
  const part = film && !own ? partName(film.parts.find(found => found.path === key)?.label ?? entry.name) : ''
  const about = film ? (own ? details?.about ?? '' : part) : ORIGIN_LABELS[entry.origin]
  // A library film's line while the meta files come: two quiet bars in its two lines' place
  const aboutComing = film !== null && own && !libraryDetailsCame()
  const makers = [...new Set(details?.made.map(line => line.model) ?? [])]
  const made = !film || !details ? '' : makers.length > 0 ? `Made by ${makers.join(', ')}` : 'Maker not recorded'
  const factsLine = facts
    ? `${KIND_LABELS[facts.kind]} · ${facts.width}×${facts.height} · ${facts.fps} fps${facts.audio ? ' · sound' : ''}`
    : status === 'failed' ? 'Did not load: the stage says why' : 'Reading the film…'
  const notes = facts?.notes ?? []
  const hasDetails = made !== '' || notes.length > 0
  const open = hasDetails && detailsOf === entry.name
  return (
    <div className="flex flex-col border-b border-rule px-3 pb-3">
      {/* A long title wraps rather than hiding its end behind an ellipsis only a pointer can read */}
      <div className="flex items-baseline gap-3">
        <h3 className="min-w-0 flex-1 break-words text-label leading-5 text-ink">{title}</h3>
        {facts && (
          <p className="shrink-0 font-mono text-data tabular-nums leading-5 text-ink-2">
            <span aria-hidden="true">{clock(facts.duration)}</span>
            <span className="sr-only">{`Length ${spokenLength(facts.duration)}`}</span>
          </p>
        )}
      </div>
      <p className={cn('mt-1 min-h-10 text-label leading-5 text-ink-2', !open && 'line-clamp-2')}>
        {aboutComing
          ? (
            <>
              <span aria-hidden="true" className="flex h-10 flex-col justify-center gap-2.5">
                <span className="block h-2 w-11/12 animate-pulse bg-ink/10 motion-reduce:animate-none" />
                <span className="block h-2 w-3/5 animate-pulse bg-ink/10 motion-reduce:animate-none" />
              </span>
              <span className="sr-only">Loading the film's line</span>
            </>
          )
          : about}
      </p>
      <p className="mt-1 h-5 truncate text-label leading-5 text-ink-2">{factsLine}</p>
      {/* As tall as a target needs to be: 24 px, and a finger's 40 px on a touch screen */}
      <div className="flex h-6 items-center text-label leading-5 [@media(pointer:coarse)]:h-11">
        {hasDetails && (
          <CardToggle open={open} controls={detailsId} onToggle={() => setDetailsOf(open ? null : entry.name)}>
            Details
          </CardToggle>
        )}
      </div>
      {open && (
        <div id={detailsId} className="mt-1 flex flex-col gap-1 text-label leading-5 text-ink-2">
          {/* A model's name breaks between names, never at its own hyphens */}
          {makers.length > 0
            ? <p>Made by {makers.map((maker, index) => <span key={maker} className="whitespace-nowrap">{maker}{index < makers.length - 1 ? ', ' : ''}</span>)}</p>
            : made && <p>{made}</p>}
          {notes.length > 0 && (
            <>
              <p className="pt-1 text-micro text-ink-3">Planner notes · {notes.length}</p>
              {/* A long list scrolls in its own box, so the actions under the card stay in reach */}
              <ul aria-label="Planner notes" tabIndex={0} className="-mr-2 flex max-h-40 list-disc flex-col gap-1 overflow-y-auto pl-4 pr-2 focus-visible:outline focus-visible:outline-1 focus-visible:outline-ink">
                {notes.map((told, index) => <li key={index}>{told.message}</li>)}
              </ul>
            </>
          )}
        </div>
      )}
    </div>
  )
}

// A row over its hairline, as a Settings row is: a name on the left, its value or control on the right
const FIELD_ROW = 'flex h-7 items-center gap-2 border-b border-rule pl-3 text-label [@media(pointer:coarse)]:h-11'

// A square button at a row's end: a reset, a reel's parts, a recent film's removal
const ROW_SIDE_BUTTON = 'flex w-7 shrink-0 items-center justify-center text-ink-3 transition-colors duration-150 hover:bg-ink/10 hover:text-ink ' +
  '[@media(pointer:coarse)]:w-11 focus-visible:outline focus-visible:outline-1 focus-visible:-outline-offset-1 focus-visible:outline-ink'

// The film's simulation, one row that goes to the Settings panel, which then changes the film as it plays:
// what was changed is counted on the row, with the way back to the film's own beside it. A fractal film has
// no simulation; its row stays, switched off, so the card's actions keep their places from film to film
function SimulationRow () {
  const changed = useFilmStore(state => state.changed.length)
  const kind = useFilmStore(state => state.facts?.kind)
  const status = useFilmStore(state => state.status)
  const setTweaking = useFilmStore(state => state.setTweaking)
  const ready = status === 'ready'
  const fractal = kind === 'fractal'
  // Switched off by aria-disabled rather than disabled, so the keyboard still reaches it and hears why
  const off = !ready || fractal
  const hint = fractal ? 'A Mandelbrot film has no simulation'
    : status === 'failed' ? 'The film did not load'
      : !ready ? 'Waiting for the film to load' : 'Change the film\'s settings as it plays'
  const value = fractal ? 'None' : changed > 0 ? `${changed} changed` : 'As filmed'
  const row = useRef<HTMLDivElement>(null)
  return (
    <Hint text={hint} label="Simulation" className="flex items-stretch gap-px">
      {describedBy => (
        <div ref={row} className="flex min-w-0 flex-1 items-stretch gap-px">
          <button
            type="button"
            aria-disabled={off || undefined}
            aria-describedby={describedBy}
            data-film-simulation=""
            onClick={() => { if (!off) setTweaking(true) }}
            className={cn(
              FIELD_ROW, 'min-w-0 flex-1 pr-2 text-left text-ink transition-colors duration-150',
              'aria-disabled:cursor-default aria-disabled:text-ink-3',
              'hover:[&:not([aria-disabled])]:bg-ink/10 hover:[&:not([aria-disabled])]:text-ink',
              'focus-visible:outline focus-visible:outline-1 focus-visible:-outline-offset-1 focus-visible:outline-ink'
            )}
          >
            <SlidersHorizontal aria-hidden="true" className="h-3.5 w-3.5 shrink-0" />
            <span className="min-w-0 flex-1 truncate">Simulation</span>
            <span className={cn('shrink-0', changed > 0 ? 'text-ink' : 'text-ink-2')}>{value}</span>
            {!fractal && <ChevronRight aria-hidden="true" className="h-3.5 w-3.5 shrink-0 text-ink-3" />}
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

// Over the Settings panel while it stands for the film: the way back to the films, which film it changes,
// how many settings are the viewer's, and the way back to the film's own
export function FilmSettingsNote () {
  const shown = useFilmStore(state => state.open && state.tweaking)
  const entry = useFilmStore(state => state.entry)
  const changed = useFilmStore(state => state.changed.length)
  const setTweaking = useFilmStore(state => state.setTweaking)
  const note = useRef<HTMLDivElement>(null)
  if (!shown || !entry) return null
  return (
    <div ref={note} className="flex h-full min-w-0 items-center gap-2 px-2">
      <Button variant="outline" data-film-back="" aria-label="Back to Films" onClick={() => setTweaking(false)} className={cn(QUIET_ACTION, 'border-transparent bg-transparent')}>
        <ArrowLeft aria-hidden="true" className="h-3.5 w-3.5" />
        Films
      </Button>
      {/* The title gives way to the count, which is what this note is for */}
      <p className="flex min-w-0 flex-1 gap-1.5 whitespace-nowrap text-label leading-5" title={titleOf(entry)}>
        <span className="min-w-0 truncate text-ink">{titleOf(entry)}</span>
        {changed > 0 && <span className="shrink-0 text-ink-2">· {changed} changed</span>}
      </p>
      {/* Said as it changes: a setting taken over, or all of them given back */}
      <span role="status" className="sr-only">
        {changed > 0 ? `${changed} ${changed === 1 ? 'setting' : 'settings'} changed from the film` : 'Every setting is the film\'s own'}
      </span>
      {changed > 0 && (
        <Button
          variant="outline"
          aria-label="Reset to the film's own settings"
          onClick={() => {
            resetFilmSettings()
            // The button goes with what it reset; the focus moves to the way back beside it
            if (note.current) focusSoon('[data-film-back]', note.current)
          }}
          className={QUIET_ACTION}
        >
          <RotateCcw aria-hidden="true" className="h-3.5 w-3.5" />
          Reset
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
  return (
    <div className="ml-auto flex gap-1">
      <Hint text="A .json or .js film; drop or paste works" label="Open a film">
        {describedBy => (
          <Button variant="outline" aria-label="Open a film file" aria-describedby={describedBy} onClick={pickFiles} className={QUIET_ACTION}>
            <FolderOpen aria-hidden="true" className="h-3.5 w-3.5" />
            Open
          </Button>
        )}
      </Hint>
      <Hint text="A film of the scene as it is set now" label="Film the scene">
        {describedBy => (
          <Button variant="outline" aria-describedby={describedBy} aria-busy={filming || undefined} onClick={() => { if (!filming) void openFromScene() }} className={QUIET_ACTION}>
            {filming
              ? <LoaderCircle aria-hidden="true" className="h-3.5 w-3.5 animate-spin motion-reduce:animate-none" />
              : <WandSparkles aria-hidden="true" className="h-3.5 w-3.5" />}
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
  onForget?: () => void
  // Quiet words after the name: a film's kind
  aside?: string
  // What the pointer resting on the row tells beyond the name: a library film's line
  about?: string
  // The parts of a film, opened and closed by a button at the row's end
  parts?: { open: boolean, onToggle: () => void, controls: string }
  // Its text is on its way (the store's opening): the play sign's place turns
  busy?: boolean
  // A library film's still by its address, and how long it runs as a clock writes it
  still?: string
  length?: string
}

// A film's still (public/films/<folder>.jpg, drawn by scripts/film_stills.mjs) in a frame of its own size, so
// one that has not come yet, or a film that has none, leaves a plate and moves nothing
function Still ({ address }: { address: string }) {
  const [missing, setMissing] = useState(false)
  return (
    <span aria-hidden="true" className="my-1 flex h-9 w-16 shrink-0 overflow-hidden border border-rule-strong bg-ink/[0.04]">
      {!missing && <img src={address} alt="" width={64} height={36} loading="lazy" decoding="async" draggable={false} onError={() => setMissing(true)} className="h-full w-full object-cover" />}
    </span>
  )
}

// One film to open, a plain line until the pointer is on it: the one in the mode is marked with the play
// sign and drawn in inverse, as the category on show is, and the one on its way with a turning ring in that place
function FilmRow ({ name, current, onOpen, onForget, aside, about, parts, busy = false, still, length }: FilmRowProps) {
  return (
    // A long name wraps onto a second line rather than ending in an ellipsis only a pointer can read past
    <div data-film-row={current ? 'current' : undefined} className="flex min-h-7 items-stretch [@media(pointer:coarse)]:min-h-11">
      <button
        type="button"
        data-film-open=""
        aria-current={current || undefined}
        aria-busy={busy || undefined}
        title={about ? `${name}: ${about}` : name}
        onClick={onOpen}
        className={cn(
          'flex min-w-0 flex-1 items-center gap-2 px-2 text-left text-label transition-colors duration-150',
          'focus-visible:outline focus-visible:outline-1 focus-visible:-outline-offset-1 focus-visible:outline-ink',
          current
            ? 'bg-ink font-medium text-carbon focus-visible:outline-carbon focus-visible:-outline-offset-[3px] forced-colors:bg-[Highlight] forced-colors:text-[HighlightText] forced-colors:[forced-color-adjust:none]'
            : 'text-ink hover:bg-ink/10 hover:text-ink'
        )}
      >
        <span aria-hidden="true" className="flex w-2.5 shrink-0 justify-center">
          {busy
            ? <LoaderCircle className="h-3 w-3 animate-spin motion-reduce:animate-none" />
            : current && <Play className="h-2.5 w-2.5 fill-current" />}
        </span>
        {/* A title in Russian is read in Russian */}
        {still !== undefined && <Still address={still} />}
        <span lang={/[а-яё]/i.test(name) ? 'ru' : undefined} className="min-w-0 flex-1 break-words py-1.5 leading-4">{name}</span>
        {aside && <span className={cn('shrink-0 text-micro', !current && 'text-ink-2')}><span className="sr-only">, </span>{aside}</span>}
        {length !== undefined && <span className={cn('shrink-0 font-mono text-micro tabular-nums', !current && 'text-ink-2')}><span className="sr-only">, </span>{length}</span>}
      </button>
      {parts && (
        <button
          type="button"
          aria-label={`Parts of ${name}`}
          aria-expanded={parts.open}
          aria-controls={parts.open ? parts.controls : undefined}
          title={parts.open ? 'Hide parts' : 'Show parts'}
          onClick={parts.onToggle}
          className={cn(ROW_SIDE_BUTTON, current && 'bg-ink/15')}
        >
          <ChevronRight aria-hidden="true" className={cn('h-3.5 w-3.5 transition-transform duration-150 motion-reduce:transition-none', parts.open && 'rotate-90')} />
        </button>
      )}
      {onForget && (
        <button
          type="button"
          aria-label={`Remove ${name} from recent films`}
          title="Remove from recent"
          onClick={onForget}
          className={cn(ROW_SIDE_BUTTON, current && 'bg-ink/15')}
        >
          <X aria-hidden="true" className="h-3.5 w-3.5" />
        </button>
      )}
    </div>
  )
}

// What the library's list says of a kind beside a film's title; a plain film needs no word
const KIND_ASIDE = { film: '', fractal: 'fractal', reel: 'reel' } as const
// ...and none beside a title that says it already: "A reel", "Showreel"
const kindAside = (film: LibraryFilm) => {
  const word = film.kind ? KIND_ASIDE[film.kind] : ''
  return word && !film.title.toLowerCase().includes(word) ? word : undefined
}

// The words a search looks for, in lower case: what the list shows, the folder's name and, once the meta
// files have come, the film's line, so a film is found by what it is about
const searchText = (film: LibraryFilm) => `${film.title} ${film.name} ${libraryDetails(film.path)?.about ?? ''}`.toLowerCase()

// A film of the library by its title, with its parts (a reel's clips, other voices, posters, takes) under it
// on request; a film whose part is open shows its parts from the start, and so does one whose parts a search
// found
function LibraryRow ({ film, current, parts }: { film: LibraryFilm, current: string | undefined, parts: LibraryFilm['parts'] }) {
  const partsId = useId()
  const holdsCurrent = current !== undefined && film.parts.some(part => part.path === current)
  const searched = parts.length < film.parts.length
  // Shown by itself while it holds the film playing or a search found its parts; the viewer's own choice,
  // once made, wins until either of those changes, so the toggle always does what it says
  const shownByItself = holdsCurrent || (searched && parts.length > 0)
  const [choice, setChoice] = useState<boolean | null>(null)
  useEffect(() => setChoice(null), [shownByItself])
  const opening = useFilmStore(state => state.opening)
  const shown = choice ?? shownByItself
  return (
    <li className="flex flex-col">
      <FilmRow
        name={film.title}
        about={libraryDetails(film.path)?.about || undefined}
        // A film with a folder has its still by the folder's name and its length as the build planned it
        still={film.path.includes('/') ? `${import.meta.env.BASE_URL}films/${film.name}.jpg` : undefined}
        length={LENGTHS[film.name] === undefined ? undefined : clock(LENGTHS[film.name])}
        // Its shelf says its kind; the scratch shelf holds every kind
        aside={shelfOf(film) === 'scratch' ? kindAside(film) : undefined}
        current={film.path === current}
        busy={film.path === opening}
        onOpen={() => { void openLibraryFilm(film.path) }}
        parts={parts.length > 0 ? { open: shown, onToggle: () => setChoice(!shown), controls: partsId } : undefined}
      />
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

// The library's search: a film by its title, folder or line, a part by its name. Escape clears it first
const SEARCH_HINT = 'Finds a film by its title, line or part'
function LibrarySearch ({ query, onQuery, found }: { query: string, onQuery: (query: string) => void, found: number }) {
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
            className="absolute right-0 top-0 flex h-full w-8 items-center justify-center text-ink-3 hover:text-ink focus-visible:outline focus-visible:outline-1 focus-visible:-outline-offset-1 focus-visible:outline-ink"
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
            'h-6 px-1.5 text-micro transition-colors duration-150 focus-visible:outline focus-visible:outline-1 focus-visible:-outline-offset-1 focus-visible:outline-ink',
            '[@media(pointer:coarse)]:h-11 [@media(pointer:coarse)]:px-3',
            each === order ? 'bg-ink/15 text-ink forced-colors:bg-[Highlight] forced-colors:text-[HighlightText] forced-colors:[forced-color-adjust:none]' : 'text-ink-2 hover:text-ink'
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
  { id: 'fractal', title: 'Fractal zooms' },
  { id: 'scratch', title: 'Scratch' }
] as const
type ShelfId = typeof SHELVES[number]['id']
const shelfOf = (film: LibraryFilm): ShelfId => film.name.startsWith('_') || !film.path.includes('/') ? 'scratch' : film.kind ?? 'film'

function Library () {
  const recent = useFilmStore(state => state.recent)
  const forget = useFilmStore(state => state.forget)
  const current = useFilmStore(state => state.entry?.name)
  const headingId = useId()
  const recentId = useId()
  const allId = useId()
  const [query, setQuery] = useState('')
  const order = useFilmStore(state => state.order)
  // Read again once the films' lines have come, which the search looks in
  useDetails(null)
  const list = useRef<HTMLDivElement>(null)
  const recentList = useRef<HTMLUListElement>(null)
  const [scratchOpen, setScratchOpen] = useState(false)
  const words = query.trim().toLowerCase()
  const matches = LIBRARY.map(film => {
    if (!words || searchText(film).includes(words)) return { film, parts: film.parts }
    const parts = film.parts.filter(part => `${part.label} ${partName(part.label)}`.toLowerCase().includes(words))
    return parts.length > 0 ? { film, parts } : null
  }).filter(match => match !== null)
  if (order !== 'newest') matches.sort((a, b) => ORDERS[order](a.film, b.film))
  // A search looks in the library; the films opened before are the way back to what was played, not results
  const recentShown = words === '' && recent.length > 0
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

  // A film opened from outside the list (the next film, the keys) comes into view in it. Not the film the
  // panel opens with, so the card of the film playing stays at the top
  const shownFirst = useRef(current)
  useEffect(() => {
    if (current === shownFirst.current) return
    shownFirst.current = undefined
    list.current?.querySelector('[data-film-row="current"]')?.scrollIntoView({ block: 'nearest' })
  }, [current])

  return (
    <section aria-labelledby={headingId} className="flex flex-col gap-1">
      <div className="flex items-center pr-1">
        <Heading id={headingId}>Library</Heading>
        <LibraryOrderChoice />
      </div>
      <LibrarySearch query={query} onQuery={setQuery} found={matches.length} />
      {recentShown && (
        <div role="group" aria-labelledby={recentId} className="flex flex-col">
          <GroupLabel id={recentId}>Recent</GroupLabel>
          <ul ref={recentList} className="flex flex-col">
            {recent.map((film, index) => (
              <li key={film.name}>
                <FilmRow
                  name={film.name}
                  current={film.name === current}
                  onOpen={() => { void openFilm({ name: film.name, text: film.text, origin: 'file' }) }}
                  onForget={() => forgetAt(film.name, index)}
                />
              </li>
            ))}
          </ul>
        </div>
      )}
      {/* A shelf to a kind, each under its name with how many it holds; the scratch films wait behind theirs
          until asked for, a search, or the film playing being one of them */}
      <div ref={list} className="flex flex-col">
        {SHELVES.map((shelf) => {
          const films = matches.filter(({ film }) => shelfOf(film) === shelf.id)
          if (films.length === 0) return null
          const labelId = `${allId}-${shelf.id}`
          const lower = current?.toLowerCase()
          const holdsCurrent = films.some(({ film }) => film.path === lower || film.parts.some(part => part.path === lower))
          const folds = shelf.id === 'scratch'
          const shown = !folds || scratchOpen || words !== '' || holdsCurrent
          return (
            <div key={shelf.id} role="group" aria-labelledby={labelId} className="flex flex-col">
              {folds
                ? (
                  <h4 id={labelId} className="pt-1">
                    <button type="button" aria-expanded={shown} onClick={() => setScratchOpen(!shown)} className="flex h-7 w-full items-center gap-1.5 pl-3 pr-2 text-left text-micro text-ink-2 hover:text-ink [@media(pointer:coarse)]:h-11">
                      <span className="flex-1">{`${shelf.title} · ${films.length}`}</span>
                      <span aria-hidden="true">{shown ? 'hide' : 'show'}</span>
                    </button>
                  </h4>
                )
                : <GroupLabel id={labelId}>{`${shelf.title} · ${films.length}`}</GroupLabel>}
              {shown && (
                <ul className="flex flex-col">
                  {films.map(({ film, parts }) => <LibraryRow key={film.name} film={film} parts={parts} current={lower} />)}
                </ul>
              )}
            </div>
          )
        })}
      </div>
      {matches.length === 0 && (
        <div className="flex flex-col items-start gap-2 px-3 py-2 text-label text-ink-2">
          <p>No film matches “{query.trim()}”.</p>
          <button type="button" onClick={() => setQuery('')} className="text-ink underline underline-offset-2 focus-visible:outline focus-visible:outline-1 focus-visible:outline-ink">
            Show every film
          </button>
        </div>
      )}
    </section>
  )
}

// A control that cannot act now stays in the tab order with aria-disabled, so the keyboard reaches it and
// its hint says why (Copy link on a film from a file, Save MP4 in a browser without the encoder); the
// pointer passes through it to its row, whose context menu still opens
const OFF = 'aria-disabled:pointer-events-none aria-disabled:opacity-50'

// The quality of the MP4, a Settings row of its own so the three words read as what they choose. One stop
// of the tab order, the choice made with the arrows, as a radio group is
function QualityRow ({ off }: { off: boolean }) {
  const quality = useFilmStore(state => state.quality)
  const setQuality = useFilmStore(state => state.setQuality)
  const labelId = useId()
  const group = useRef<HTMLDivElement>(null)
  const choose = (at: number) => {
    const choice = FILM_QUALITIES[(at + FILM_QUALITIES.length) % FILM_QUALITIES.length]
    if (!off) setQuality(choice)
    group.current?.querySelector<HTMLElement>(`[data-quality="${choice}"]`)?.focus()
  }
  const onKey = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    const at = FILM_QUALITIES.indexOf(quality)
    const to = { ArrowRight: at + 1, ArrowDown: at + 1, ArrowLeft: at - 1, ArrowUp: at - 1, Home: 0, End: FILM_QUALITIES.length - 1 }[event.key]
    if (to === undefined || off) return
    event.preventDefault()
    choose(to)
  }
  return (
    <Hint text="Higher: sharper video, larger file" label="Video quality" className={cn(FIELD_ROW, 'pr-0')}>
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
                onClick={() => { if (!off) setQuality(choice) }}
                className={cn('h-full px-2 text-label', OFF)}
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

// The MP4, the panel's one main action: while it is made, its progress and the way to stop it in its place.
// The focus follows the control that takes the place of the one it was on, and the start and the end of the
// work are said
function SaveVideo () {
  const saving = useFilmStore(state => state.saving)
  const ready = useFilmStore(state => state.status === 'ready')
  const problem = useFilmStore(state => state.saveProblem)
  const changed = useFilmStore(state => state.changed.length)
  const box = useRef<HTMLDivElement>(null)
  const [said, setSaid] = useState('')
  // What the viewer did last: pressed Save, or Cancel, so the end is told as a save or as a stop
  const pressed = useRef<'save' | 'cancel' | null>(null)
  const isSaving = saving !== null
  const wasSaving = useRef(isSaving)
  useEffect(() => {
    if (wasSaving.current === isSaving) return
    wasSaving.current = isSaving
    const lost = !document.activeElement || document.activeElement === document.body
    const target = box.current?.querySelector<HTMLElement>(isSaving ? '[data-save-cancel]' : '[data-save-video]')
    if (lost || pressed.current) target?.focus()
    const failed = useFilmStore.getState().saveProblem !== ''
    setSaid(isSaving ? 'Saving the video' : failed ? '' : pressed.current === 'cancel' ? 'Saving stopped' : 'Video saved')
    pressed.current = null
  }, [isSaving])
  // While it makes ready the bar has no share to show: it is marked as running and says what it does
  const share = !saving || saving.phase === 'preparing' ? 0 : saving.phase === 'finishing' ? 100 : Math.round(saving.frame / Math.max(1, saving.frames) * 100)
  const words = saving ? saveWords(saving) : ''
  const preparing = saving?.phase === 'preparing'
  const off = !canSaveVideo || !ready
  const hint = !canSaveVideo
    ? 'Saving video needs Chrome or Edge'
    : changed > 0 ? 'Renders the film with your changes' : 'Renders the film on this device'
  return (
    <div ref={box} className="flex flex-col gap-1">
      {saving
        ? (
          <div className="flex items-center gap-1">
            <div
              role="progressbar"
              aria-label="Saving video"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={preparing ? undefined : share}
              aria-valuetext={words}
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
              <span aria-hidden="true" className="absolute inset-0 flex items-center truncate whitespace-nowrap px-3 font-mono text-data tabular-nums text-ink">
                Saving · {words}
              </span>
            </div>
            <Button
              variant="outline"
              data-save-cancel=""
              aria-label="Cancel saving the video"
              onClick={() => {
                pressed.current = 'cancel'
                void cancelVideo()
              }}
              className={cn(QUIET_ACTION, 'h-8')}
            >
              <X aria-hidden="true" className="h-3.5 w-3.5" />
              Cancel
            </Button>
          </div>
        )
        : (
          <Hint text={hint} label="Save MP4">
            {describedBy => (
              <Button
                variant="outline"
                data-save-video=""
                aria-disabled={off || undefined}
                aria-describedby={describedBy}
                onClick={() => {
                  if (off) return
                  pressed.current = 'save'
                  void saveVideo()
                }}
                className={cn(PRIMARY_ACTION, OFF, 'w-full')}
              >
                <Download aria-hidden="true" className="h-3.5 w-3.5" />
                Save MP4
              </Button>
            )}
          </Hint>
        )}
      <span role="status" className="sr-only">{said}</span>
      {problem && <p role="alert" className="pl-3 text-micro leading-5 text-ink-2">{problem}</p>}
    </div>
  )
}

// A button that copies, and says so for a moment
function CopyButton ({ label, done, hint, off, copy, icon }: { label: string, done: string, hint: string, off: boolean, copy: () => Promise<boolean>, icon: ReactNode }) {
  // What the last press came to, shown on the face and said for a moment: a refused clipboard is told too
  const [result, setResult] = useState<'copied' | 'failed' | null>(null)
  const copied = result === 'copied'
  const timer = useRef(0)
  useEffect(() => () => window.clearTimeout(timer.current), [])
  const press = async () => {
    if (off) return
    setResult(await copy() ? 'copied' : 'failed')
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setResult(null), COPIED_MS)
  }
  return (
    <Hint text={hint} label={label}>
      {describedBy => (
        <>
          <Button
            variant="outline"
            aria-disabled={off || undefined}
            aria-describedby={describedBy}
            onClick={() => { void press() }}
            className={cn(QUIET_ACTION, OFF, 'w-full', copied && 'border-ink-3 text-ink')}
          >
            {copied ? <Check aria-hidden="true" className="h-3.5 w-3.5" /> : result === 'failed' ? <X aria-hidden="true" className="h-3.5 w-3.5" /> : icon}
            {/* The name stays the action while the face says what came of it, which the status line says aloud */}
            <span aria-hidden="true">{copied ? 'Copied' : result === 'failed' ? 'Not copied' : label}</span>
            <span className="sr-only">{label}</span>
          </Button>
          <span role="status" className="sr-only">
            {copied ? done : result === 'failed' ? 'Could not copy: the browser kept the clipboard closed' : ''}
          </span>
        </>
      )}
    </Hint>
  )
}

// The film itself rather than its video: its file, its text and a link to this moment of it
function ShareRow () {
  const entry = useFilmStore(state => state.entry)
  const changed = useFilmStore(state => state.changed.length)
  const linkable = entry?.origin === 'library'
  const linkHint = !linkable
    ? 'Only a library film has a link'
    : changed > 0 ? 'A link to this moment, without your changes' : 'Copies a link to this film at this moment'
  return (
    <div className="grid grid-cols-3 gap-1">
      <Hint text={changed > 0 ? 'The film\'s file, with your changes' : 'The film\'s own file, to edit or share'} label="Save file">
        {describedBy => (
          <Button
            variant="outline"
            aria-disabled={!entry || undefined}
            aria-describedby={describedBy}
            onClick={() => { if (entry) saveFilmFile() }}
            className={cn(QUIET_ACTION, OFF, 'w-full')}
          >
            <FileDown aria-hidden="true" className="h-3.5 w-3.5" />
            Save file
          </Button>
        )}
      </Hint>
      <CopyButton
        label="Copy text"
        done="Film text copied"
        hint="Copies the film's text to the clipboard"
        off={!entry}
        copy={copyFilmText}
        icon={<Copy aria-hidden="true" className="h-3.5 w-3.5" />}
      />
      <CopyButton
        label="Copy link"
        done="Link to this moment copied"
        hint={linkHint}
        off={!linkable}
        copy={copyFilmLink}
        icon={<Link2 aria-hidden="true" className="h-3.5 w-3.5" />}
      />
    </div>
  )
}

// The film in the mode and all that is done to it, in the order it is done: what it is, its simulation,
// its video and its file; nothing before a film is chosen
function ThisFilm () {
  const entry = useFilmStore(state => state.entry)
  const status = useFilmStore(state => state.status)
  const saving = useFilmStore(state => state.saving !== null)
  // The stage asks for a film while there is none; the panel then is its library
  if (!entry) return null
  return (
    <section aria-label={`The film: ${titleOf(entry)}`} className="-mx-3 flex flex-col gap-1 border-b border-rule-strong px-3 pb-3">
      <NowLoaded />
      <div className="mt-1 flex flex-col gap-1">
        <SimulationRow />
        <QualityRow off={!canSaveVideo || status !== 'ready' || saving} />
        <SaveVideo />
        <ShareRow />
      </div>
    </section>
  )
}

function FilmMode () {
  const open = useFilmStore(state => state.open)
  const tweaking = useFilmStore(state => state.tweaking)
  const setOpen = useFilmStore(state => state.setOpen)
  // Whether the panel opens again on leaving the film's Settings rather than with the mode
  const returning = useRef(false)
  useEffect(() => {
    if (tweaking) returning.current = true
    else if (!open) returning.current = false
  }, [open, tweaking])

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
      // A video still being saved goes with the mode
      if (useFilmStore.getState().saving) void cancelVideo()
    }
  }, [open])

  // The Settings panel follows the film's values while it stands for the film
  useEffect(() => {
    mirrorFilmSettings(open && tweaking)
    return () => mirrorFilmSettings(false)
  }, [open, tweaking])

  // While the mode is open a film pasted onto the page opens; the player's keys are film_player.tsx's
  useEffect(() => {
    if (!open) return
    const paste = (event: ClipboardEvent) => {
      if (isTextEntry(event.target) || !event.clipboardData) return
      const files = [...event.clipboardData.files]
      const text = event.clipboardData.getData('text/plain')
      if (files.length > 0) void openFiles(files)
      else if (text.trim() !== '') openPasted(text)
      else return
      event.preventDefault()
    }
    window.addEventListener('paste', paste)
    return () => window.removeEventListener('paste', paste)
  }, [open])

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
          // playing; a menu of the transport closes first, and a search is cleared before the panel goes
          onEscapeKeyDown={(event) => {
            const target = event.target
            const inPanel = target instanceof Node && document.getElementById(PANEL_ID)?.contains(target) === true
            const searching = target instanceof HTMLInputElement && target.id === LIBRARY_SEARCH_ID && target.value !== ''
            if (!inPanel || playerHoldsEscape() || searching) event.preventDefault()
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
          // A column at the left beside the stage; on a narrow screen a strip along the bottom, under the stage.
          // The scroll padding keeps a row the focus reaches clear of the sticky header; in the short strip a narrow
          // screen gives the panel the header scrolls away with the rest, so it never takes half the strip
          className="flex w-[min(340px,100vw)] max-h-screen scroll-pt-14 flex-col max-md:scroll-pt-0 gap-3 overflow-y-auto bg-surface p-3 pointer-events-auto outline-none sm:max-w-none
            max-md:top-auto max-md:bottom-0 max-md:h-[46dvh] max-md:w-full max-md:border-r-0 max-md:border-t motion-reduce:!animate-none"
        >
          <SheetHeader className="sticky -top-3 z-10 max-md:static -mx-3 -mt-3 min-h-[49px] flex-row items-center gap-2 space-y-0 border-b border-rule-strong bg-surface px-3 pb-2 pt-3 text-left sm:text-left">
            <SheetTitle className="text-title font-semibold text-ink">
              Films
            </SheetTitle>
            <SheetDescription className="sr-only">
              Plays a film live in the browser. Pick one from the library, open a .json or .js film, drop it on the page or paste
              its text; a sound file dropped beside a film plays under it. Space plays and pauses, the question mark lists every key.
              Escape or the Films button at the top right closes it and brings the particle scene back.
            </SheetDescription>
            <OpenActions />
          </SheetHeader>
          <ThisFilm />
          <Library />
        </SheetContent>
      </Sheet>
    </>
  )
}

export default FilmMode

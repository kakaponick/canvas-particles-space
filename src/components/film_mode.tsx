import { useEffect, useId, useRef, useState, type KeyboardEvent as ReactKeyboardEvent, type ReactNode } from 'react'
import { ArrowLeft, Check, ChevronRight, Clapperboard, Copy, Download, FileDown, FolderOpen, Link2, Play, RotateCcw, Search, SlidersHorizontal, WandSparkles, X } from 'lucide-react'
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { Button } from '@/components/ui/button'
import { cn, isTextEntry } from '@/lib/utils'
import { FILM_QUALITIES, useFilmStore } from '../store/film_store'
import { useParticleStore } from '../store/particle_store'
import { useFractalStore } from '../store/fractal_store'
import { useIntroDebugStore } from '../store/intro_debug_store'
import { closeIntroDebugger } from '../lib/intro_dock'
import { LIBRARY, libraryDetails, libraryFilmOf, loadLibraryDetails, type LibraryFilm } from '../lib/film_library'
import {
  cancelVideo, copyFilmLink, copyFilmText, leaveFilms, mirrorFilmSettings, openFiles, openFilm, openFromAddress, openFromScene, openLibraryFilm,
  openPasted, resetFilmSettings, saveFilmFile, saveVideo, startFilmSettings, stopFilmSettings
} from '../lib/film_session'
import ToggleButton from './controls/toggle_button'
import { LIBRARY_SEARCH_ID, Stage } from './film_player'
import { clock, pickFiles, playerHoldsEscape, saveLeft, titleOf } from '../lib/film_ui'

// The page's film mode: a film played live on a stage beside its panel, from a file, a drop, a paste, the
// library of this repository's films or the scene itself, and saved as its file or an mp4. The stage and its
// transport are film_player.tsx, what they do film_session.ts; the engine loads with the first film. The
// button that opens it sits in the scene toolbar (control_panel.tsx)

const PANEL_ID = 'films-panel'
const TOGGLE_SELECTOR = '[data-films-toggle]'
const QUALITY_LABELS = { medium: 'Medium', high: 'High', max: 'Max' } as const
const KIND_LABELS = { film: 'Film', fractal: 'Fractal film', reel: 'Reel' } as const
const COPIED_MS = 1500

const canSaveVideo = typeof window !== 'undefined' && typeof window.VideoEncoder === 'function'

// The panel's one main action, the MP4, stands out by its fill; every other action is quiet until it is pointed at
const PRIMARY_ACTION = 'h-8 gap-1.5 uppercase border-neon-cyan bg-neon-cyan/10 px-2 font-mono text-xs text-neon-cyan hover:bg-neon-cyan/25 hover:text-neon-cyan [@media(pointer:coarse)]:h-10'
const QUIET_ACTION = 'h-7 gap-1.5 uppercase border-text-light/40 px-2 font-mono text-xs text-text-light/80 hover:bg-neon-cyan/20 hover:text-neon-cyan [@media(pointer:coarse)]:h-10'

// The toolbar button, the one place the mode opens and closes. While Settings stands for the film the
// films panel is not shown, so the button is not lit and brings the panel back. A leaf: opening the mode
// re-renders this button and nothing else of the toolbar
export function FilmToggle ({ className }: { className: string }) {
  const open = useFilmStore(state => state.open)
  const tweaking = useFilmStore(state => state.tweaking)
  const setOpen = useFilmStore(state => state.setOpen)
  const setTweaking = useFilmStore(state => state.setTweaking)
  const shown = open && !tweaking
  return (
    <Button
      variant="outline"
      size="icon"
      data-films-toggle=""
      aria-label="Films"
      aria-expanded={shown}
      aria-controls={shown ? PANEL_ID : undefined}
      title={shown ? 'Close films' : open ? 'Back to the films' : 'Films'}
      onClick={() => { if (open && tweaking) setTweaking(false); else setOpen(!open) }}
      className={className}
    >
      <Clapperboard aria-hidden="true" className="h-4 w-4" />
    </Button>
  )
}

// A film dropped anywhere on the page opens in the mode. Always mounted, and it opens the film the
// address names when the page starts with one
export function FilmDrop () {
  const [over, setOver] = useState(false)

  useEffect(() => {
    openFromAddress()
    // dragenter and dragleave fire for every element crossed; the count says whether the drag is still over the page
    let depth = 0
    const carriesFiles = (event: DragEvent) => event.dataTransfer?.types.includes('Files') ?? false
    const enter = (event: DragEvent) => {
      if (!carriesFiles(event)) return
      depth++
      setOver(true)
    }
    const leave = (event: DragEvent) => {
      if (!carriesFiles(event)) return
      depth = Math.max(0, depth - 1)
      if (depth === 0) setOver(false)
    }
    const overPage = (event: DragEvent) => {
      if (!carriesFiles(event)) return
      event.preventDefault()
      if (event.dataTransfer) event.dataTransfer.dropEffect = 'copy'
    }
    const drop = (event: DragEvent) => {
      if (!carriesFiles(event)) return
      event.preventDefault()
      depth = 0
      setOver(false)
      const files = [...(event.dataTransfer?.files ?? [])]
      if (files.length > 0) void openFiles(files)
    }
    window.addEventListener('dragenter', enter)
    window.addEventListener('dragleave', leave)
    window.addEventListener('dragover', overPage)
    window.addEventListener('drop', drop)
    return () => {
      window.removeEventListener('dragenter', enter)
      window.removeEventListener('dragleave', leave)
      window.removeEventListener('dragover', overPage)
      window.removeEventListener('drop', drop)
    }
  }, [])

  if (!over) return null
  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-3 z-[80] flex items-center justify-center border-2 border-dashed border-neon-cyan bg-[rgba(10,10,15,0.96)]">
      <p className="font-orbitron text-sm tracking-[1px] text-neon-cyan">DROP TO PLAY THE FILM</p>
    </div>
  )
}

// A heading of the panel, on the same edge as the rows below it
function Heading ({ id, children }: { id: string, children: ReactNode }) {
  return <h3 id={id} className="pl-3 font-orbitron text-xs uppercase tracking-[0.5px] text-neon-cyan">{children}</h3>
}

// A quiet label over a group of rows inside a section, in the voice of Settings' FINE TUNING
function GroupLabel ({ id, children }: { id: string, children: ReactNode }) {
  return <h4 id={id} className="pl-3 pt-1 font-mono text-[11px] uppercase leading-5 tracking-[0.5px] text-text-light/70">{children}</h4>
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
      className="-ml-1 flex h-full shrink-0 items-center gap-0.5 pr-1 text-text-light/70 transition-colors duration-150 hover:text-neon-cyan aria-expanded:text-neon-cyan
        focus-visible:outline focus-visible:outline-1 focus-visible:outline-neon-cyan"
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
  const makers = [...new Set(details?.made.map(line => line.model) ?? [])]
  const made = !film || !details ? '' : makers.length > 0 ? `Made by ${makers.join(', ')}` : 'Maker not recorded'
  const factsLine = facts
    ? `${KIND_LABELS[facts.kind]} · ${facts.width}×${facts.height} · ${facts.fps} fps${facts.audio ? ' · sound' : ''}`
    : status === 'failed' ? 'Did not load: the stage says why' : 'Reading the film…'
  const notes = facts?.notes ?? []
  const hasDetails = made !== '' || notes.length > 0
  const open = hasDetails && detailsOf === entry.name
  return (
    <div className="flex flex-col bg-text-light/[0.06] px-3 py-2">
      {/* A long title wraps rather than hiding its end behind an ellipsis only a pointer can read */}
      <div className="flex items-baseline gap-3">
        <h3 className="min-w-0 flex-1 break-words text-sm leading-5 text-text-light">{title}</h3>
        {facts && (
          <p className="shrink-0 font-mono text-xs tabular-nums leading-5 text-text-light/70">
            <span aria-hidden="true">{clock(facts.duration)}</span>
            <span className="sr-only">{`Length ${spokenLength(facts.duration)}`}</span>
          </p>
        )}
      </div>
      <p className={cn('mt-1 min-h-10 text-xs leading-5 text-text-light/80', !open && 'line-clamp-2')}>{about}</p>
      <p className="mt-1 h-5 truncate font-mono text-xs leading-5 text-text-light/70">{factsLine}</p>
      {/* As tall as a target needs to be: 24 px, and a finger's 40 px on a touch screen */}
      <div className="flex h-6 items-center font-mono text-xs leading-5 [@media(pointer:coarse)]:h-10">
        {hasDetails && (
          <CardToggle open={open} controls={detailsId} onToggle={() => setDetailsOf(open ? null : entry.name)}>
            Details
          </CardToggle>
        )}
      </div>
      {open && (
        <div id={detailsId} className="mt-1 flex flex-col gap-1 font-mono text-xs leading-5 text-text-light/80">
          {/* A model's name breaks between names, never at its own hyphens */}
          {makers.length > 0
            ? <p>Made by {makers.map((maker, index) => <span key={maker} className="whitespace-nowrap">{maker}{index < makers.length - 1 ? ', ' : ''}</span>)}</p>
            : made && <p>{made}</p>}
          {notes.length > 0 && (
            <>
              <p className="pt-1 text-[11px] uppercase tracking-[0.5px] text-text-light/70">Planner notes · {notes.length}</p>
              {/* A long list scrolls in its own box, so the actions under the card stay in reach */}
              <ul aria-label="Planner notes" tabIndex={0} className="-mr-2 flex max-h-40 list-disc flex-col gap-1 overflow-y-auto pl-4 pr-2 focus-visible:outline focus-visible:outline-1 focus-visible:outline-neon-cyan">
                {notes.map((note, index) => <li key={index}>{note}</li>)}
              </ul>
            </>
          )}
        </div>
      )}
    </div>
  )
}

// A row on the quiet field of a Settings row: a name on the left, its value or control on the right
const FIELD_ROW = 'flex h-7 items-center gap-2 bg-text-light/[0.06] pl-3 font-mono text-xs [@media(pointer:coarse)]:h-10'

// A square button at a row's end: a reset, a reel's parts, a recent film's removal
const ROW_SIDE_BUTTON = 'flex w-7 shrink-0 items-center justify-center text-text-light/60 transition-colors duration-150 hover:bg-neon-cyan/10 hover:text-neon-cyan ' +
  '[@media(pointer:coarse)]:w-10 focus-visible:outline focus-visible:outline-1 focus-visible:-outline-offset-1 focus-visible:outline-neon-cyan'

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
              FIELD_ROW, 'min-w-0 flex-1 pr-2 text-left text-text-light/90 transition-colors duration-150',
              'aria-disabled:cursor-default aria-disabled:text-text-light/60',
              'hover:[&:not([aria-disabled])]:bg-neon-cyan/10 hover:[&:not([aria-disabled])]:text-neon-cyan',
              'focus-visible:outline focus-visible:outline-1 focus-visible:-outline-offset-1 focus-visible:outline-neon-cyan'
            )}
          >
            <SlidersHorizontal aria-hidden="true" className="h-3.5 w-3.5 shrink-0" />
            <span className="min-w-0 flex-1 truncate">Simulation</span>
            <span className={cn('shrink-0', changed > 0 ? 'text-neon-cyan' : 'text-text-light/70')}>{value}</span>
            {!fractal && <ChevronRight aria-hidden="true" className="h-3.5 w-3.5 shrink-0 text-text-light/60" />}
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
              className={cn(ROW_SIDE_BUTTON, 'bg-text-light/[0.06]')}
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
    <div ref={note} className="mb-1 flex items-center gap-2 border border-neon-cyan/30 bg-neon-cyan/[0.08] p-1 pr-1">
      <Button variant="outline" data-film-back="" aria-label="Back to Films" onClick={() => setTweaking(false)} className={cn(QUIET_ACTION, 'border-transparent bg-transparent')}>
        <ArrowLeft aria-hidden="true" className="h-3.5 w-3.5" />
        Films
      </Button>
      {/* The title gives way to the count, which is what this note is for */}
      <p className="flex min-w-0 flex-1 gap-1.5 whitespace-nowrap font-mono text-xs leading-5" title={titleOf(entry)}>
        <span className="min-w-0 truncate text-neon-cyan">{titleOf(entry)}</span>
        {changed > 0 && <span className="shrink-0 text-text-light/70">· {changed} changed</span>}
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
          <Button variant="outline" aria-describedby={describedBy} onClick={() => { void openFromScene() }} className={QUIET_ACTION}>
            <WandSparkles aria-hidden="true" className="h-3.5 w-3.5" />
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
}

// One film to open, a plain line until the pointer is on it: the one in the mode is marked with the play
// sign and the accent
function FilmRow ({ name, current, onOpen, onForget, aside, about, parts }: FilmRowProps) {
  return (
    // A long name wraps onto a second line rather than ending in an ellipsis only a pointer can read past
    <div data-film-row={current ? 'current' : undefined} className="flex min-h-7 items-stretch [@media(pointer:coarse)]:min-h-10">
      <button
        type="button"
        data-film-open=""
        aria-current={current || undefined}
        title={about ? `${name}: ${about}` : name}
        onClick={onOpen}
        className={cn(
          'flex min-w-0 flex-1 items-center gap-2 px-2 text-left font-mono text-xs transition-colors duration-150',
          'focus-visible:outline focus-visible:outline-1 focus-visible:-outline-offset-1 focus-visible:outline-neon-cyan',
          current ? 'bg-neon-cyan/15 text-neon-cyan' : 'text-text-light/90 hover:bg-neon-cyan/10 hover:text-neon-cyan'
        )}
      >
        <span aria-hidden="true" className="flex w-2.5 shrink-0 justify-center">
          {current && <Play className="h-2.5 w-2.5 fill-current" />}
        </span>
        <span className="min-w-0 flex-1 break-words py-1.5 leading-4">{name}</span>
        {aside && <span className="shrink-0 text-[11px] text-text-light/60"><span className="sr-only">, </span>{aside}</span>}
      </button>
      {parts && (
        <button
          type="button"
          aria-label={`Parts of ${name}`}
          aria-expanded={parts.open}
          aria-controls={parts.open ? parts.controls : undefined}
          title={parts.open ? 'Hide parts' : 'Show parts'}
          onClick={parts.onToggle}
          className={cn(ROW_SIDE_BUTTON, current && 'bg-neon-cyan/15')}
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
          className={cn(ROW_SIDE_BUTTON, current && 'bg-neon-cyan/15')}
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
  const shown = choice ?? shownByItself
  return (
    <li className="flex flex-col">
      <FilmRow
        name={film.title}
        about={libraryDetails(film.path)?.about || undefined}
        aside={kindAside(film)}
        current={film.path === current}
        onOpen={() => { void openLibraryFilm(film.path) }}
        parts={parts.length > 0 ? { open: shown, onToggle: () => setChoice(!shown), controls: partsId } : undefined}
      />
      {parts.length > 0 && shown && (
        // The parts hang from a line under their film, so they read as its own and not as films of the list
        <ul id={partsId} aria-label={`Parts of ${film.title}`} className="ml-[13px] flex flex-col border-l border-text-light/15 pl-1">
          {parts.map(part => (
            <li key={part.path}>
              <FilmRow
                name={partName(part.label)}
                current={part.path === current}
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
      <Search aria-hidden="true" className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-text-light/60" />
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
        className="h-8 w-full border border-text-light/40 bg-text-light/[0.04] pl-8 pr-8 font-mono text-xs text-text-light placeholder:text-text-light/60
          focus-visible:border-neon-cyan focus-visible:outline-none [@media(pointer:coarse)]:h-10 [&::-webkit-search-cancel-button]:hidden"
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
            className="absolute right-0 top-0 flex h-full w-8 items-center justify-center text-text-light/60 hover:text-neon-cyan focus-visible:outline focus-visible:outline-1 focus-visible:-outline-offset-1 focus-visible:outline-neon-cyan"
          >
            <X aria-hidden="true" className="h-3.5 w-3.5" />
          </button>
        )
        : <kbd aria-hidden="true" className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 border border-text-light/25 px-1 font-mono text-[10px] leading-4 text-text-light/60 [@media(pointer:coarse)]:hidden">/</kbd>}
      <span id={hintId} className="sr-only">{SEARCH_HINT}</span>
      <span role="status" className="sr-only">{query !== '' ? `${found} ${found === 1 ? 'film' : 'films'} found` : ''}</span>
    </div>
  )
}

function Library () {
  const recent = useFilmStore(state => state.recent)
  const forget = useFilmStore(state => state.forget)
  const current = useFilmStore(state => state.entry?.name)
  const headingId = useId()
  const recentId = useId()
  const allId = useId()
  const [query, setQuery] = useState('')
  // Read again once the films' lines have come, which the search looks in
  useDetails(null)
  const list = useRef<HTMLUListElement>(null)
  const recentList = useRef<HTMLUListElement>(null)
  const words = query.trim().toLowerCase()
  const matches = LIBRARY.map(film => {
    if (!words || searchText(film).includes(words)) return { film, parts: film.parts }
    const parts = film.parts.filter(part => `${part.label} ${partName(part.label)}`.toLowerCase().includes(words))
    return parts.length > 0 ? { film, parts } : null
  }).filter(match => match !== null)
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
      <Heading id={headingId}>Library</Heading>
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
      {/* A group of its own only beside Recent; alone, the list is the section's and needs no second name */}
      <div role={recentShown ? 'group' : undefined} aria-labelledby={recentShown ? allId : undefined} className="flex flex-col">
        {recentShown && <GroupLabel id={allId}>All films</GroupLabel>}
        <ul ref={list} className="flex flex-col">
          {matches.map(({ film, parts }) => <LibraryRow key={film.name} film={film} parts={parts} current={current?.toLowerCase()} />)}
        </ul>
      </div>
      {matches.length === 0 && (
        <div className="flex flex-col items-start gap-2 px-3 py-2 font-mono text-xs text-text-light/80">
          <p>No film matches “{query.trim()}”.</p>
          <button type="button" onClick={() => setQuery('')} className="text-neon-cyan underline underline-offset-2 focus-visible:outline focus-visible:outline-1 focus-visible:outline-neon-cyan">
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
          <span id={labelId} className="min-w-0 flex-1 truncate text-text-light/90">Video quality</span>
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
                className={cn('h-full px-2 font-mono text-xs', OFF)}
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
  const share = saving ? Math.round(saving.frame / Math.max(1, saving.frames) * 100) : 0
  const left = saving ? saveLeft(saving) : ''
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
              aria-valuenow={share}
              aria-valuetext={left ? `${share}%, ${left}` : `${share}%`}
              className="relative h-8 min-w-0 flex-1 border border-neon-cyan/40 [@media(pointer:coarse)]:h-10"
            >
              <div className="absolute inset-y-0 left-0 bg-neon-cyan/20" style={{ width: `${share}%` }} />
              <div className="absolute inset-y-0 w-px bg-neon-cyan" style={{ left: `${share}%` }} />
              <span aria-hidden="true" className="absolute inset-0 flex items-center truncate whitespace-nowrap px-3 font-mono text-xs tabular-nums text-text-light/90">
                Saving {share}%{left && ` · ${left}`}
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
      {problem && <p role="alert" className="pl-3 font-mono text-[11px] leading-5 text-text-light/80">{problem}</p>}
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
            className={cn(QUIET_ACTION, OFF, 'w-full', copied && 'border-neon-cyan/60 text-neon-cyan')}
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
    <section aria-label={`The film: ${titleOf(entry)}`} className="-mx-3 flex flex-col gap-1 border-b border-neon-cyan/20 px-3 pb-3">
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

  // The particle scene rests while the mode is open, and comes back as it was; the Mandelbrot mode and the
  // intro debugger give way to it
  useEffect(() => {
    if (!open) return
    const wasPaused = useParticleStore.getState().isPaused
    useParticleStore.setState({ isPaused: true })
    useFractalStore.getState().setOpen(false)
    closeIntroDebugger()
    startFilmSettings()
    return () => {
      stopFilmSettings()
      leaveFilms()
      useParticleStore.setState({ isPaused: wasPaused })
      // A video still being saved goes with the mode
      if (useFilmStore.getState().saving) void cancelVideo()
    }
  }, [open])

  // The Mandelbrot mode and the intro debugger stand in for the film: opening either leaves the mode
  useEffect(() => {
    const leave = () => useFilmStore.getState().setOpen(false)
    const offFractal = useFractalStore.subscribe((state, before) => { if (state.open && !before.open) leave() })
    const offDebugger = useIntroDebugStore.subscribe((state, before) => { if (state.open && !before.open) leave() })
    return () => {
      offFractal()
      offDebugger()
    }
  }, [])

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
          className="flex w-[min(340px,100vw)] max-h-screen scroll-pt-14 flex-col max-sm:scroll-pt-0 gap-3 overflow-y-auto bg-[rgba(10,10,15,0.98)] p-3 pointer-events-auto outline-none sm:max-w-none
            max-sm:top-auto max-sm:bottom-0 max-sm:h-[45vh] max-sm:w-full max-sm:border-r-0 max-sm:border-t motion-reduce:!animate-none"
        >
          <SheetHeader className="sticky -top-3 z-10 max-sm:static -mx-3 -mt-3 min-h-[49px] flex-row items-center gap-2 space-y-0 border-b border-neon-cyan/20 bg-[rgb(10,10,15)] px-3 pb-2 pt-3 text-left sm:text-left">
            <SheetTitle className="font-orbitron text-sm uppercase tracking-[1px] text-neon-cyan" style={{ textShadow: '0 0 10px #00ffff' }}>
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

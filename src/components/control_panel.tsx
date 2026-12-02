import { useCallback, useEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from 'react'
import { createPortal } from 'react-dom'
import {
  Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger
} from '@/components/ui/sheet'
import { Button } from '@/components/ui/button'
import { ChartGantt, Settings, Maximize, Minimize } from 'lucide-react'
import SettingsBody from './settings_body'
import { cn, isTextEntry } from '@/lib/utils'
import { useIntroDebugStore } from '../store/intro_debug_store'
import { useParticleStore } from '../store/particle_store'
import { MeasuredFps } from './controls/frame_rate_control'
import { INTRO_DOCK_ID, closeIntroDebugger, isInDock, toggleIntroDebugger } from '../lib/intro_dock'
import HintMenu from './controls/hint_menu'
import { SETTINGS_PANE_ID, SettingsSearch } from './controls/settings_pane'
import { useSettingsNav } from '../store/settings_nav_store'
import { FilmSettingsNote, FilmToggle, WgmToggle } from './mode_shell'
import { fullscreenTarget } from '../lib/film_page'
import { useFractalStore } from '../store/fractal_store'
import { useFilmStore } from '../store/film_store'
import { useWgmStore } from '../store/wgm_store'

function keepOpen (event: Event) { event.preventDefault() }

const SCENE_BUTTON = cn(
  'h-9 w-9 border-neon-cyan bg-bg-dark/95 text-neon-cyan shadow-scene-button',
  'hover:bg-neon-cyan/[0.12] hover:text-neon-cyan',
  'aria-expanded:bg-neon-cyan aria-expanded:text-bg-dark aria-expanded:hover:bg-neon-cyan/85 aria-expanded:hover:text-bg-dark',
  'forced-colors:aria-expanded:bg-[Highlight] forced-colors:aria-expanded:text-[HighlightText] forced-colors:aria-expanded:hover:bg-[Highlight] forced-colors:aria-expanded:hover:text-[HighlightText]',
  'focus-visible:ring-2 focus-visible:ring-neon-cyan focus-visible:ring-offset-2 focus-visible:ring-offset-bg-dark'
)

function IntroDebuggerToggle () {
  const open = useIntroDebugStore(state => state.open)
  return <Button variant="outline" size="icon" data-intro-toggle="" aria-label="Intro debugger" aria-expanded={open}
    aria-controls={open ? INTRO_DOCK_ID : undefined} aria-keyshortcuts="Alt+Shift+D"
    title={open ? 'Close intro debugger (Alt+Shift+D)' : 'Intro debugger (Alt+Shift+D)'} onClick={toggleIntroDebugger} className={SCENE_BUTTON}>
    <ChartGantt aria-hidden="true" className="h-4 w-4" />
  </Button>
}

function SceneFps () {
  const shown = useParticleStore(state => state.fpsCounter)
  if (!shown) return null
  return <div className="flex h-9 min-w-[4.5rem] items-center justify-center bg-bg-dark/80 px-2"><MeasuredFps className="text-text-light/90" /></div>
}

function keepsEscape (target: EventTarget | null) {
  return isTextEntry(target) || (target instanceof HTMLElement && target.closest('[data-escape-cancels]') !== null)
}

const TABBABLE = 'button:not([disabled]), input, textarea, select, [tabindex]:not([tabindex="-1"])'

function leaveAtTheEnd (event: ReactKeyboardEvent<HTMLDivElement>) {
  if (event.key !== 'Tab' || event.shiftKey || event.altKey || event.ctrlKey || event.metaKey) return
  const reachable = [...event.currentTarget.querySelectorAll<HTMLElement>(TABBABLE)]
    .filter(element => element.tabIndex >= 0 && element.getClientRects().length > 0 && !element.closest('[inert]'))
  if (event.target !== reachable[reachable.length - 1]) return
  const button = document.querySelector<HTMLElement>('[data-settings-toggle]')
  if (!button) return
  event.preventDefault()
  button.focus()
}

function isInSearchResults (target: EventTarget | null) {
  return useSettingsNav.getState().query.trim() !== '' && target instanceof Element && target.closest(`#${SETTINGS_PANE_ID}`) !== null
}

function PreparedSettings ({ host }: { host: HTMLElement }) {
  const attach = useCallback((node: HTMLDivElement | null) => { if (node) node.appendChild(host) }, [host])
  return <div ref={attach} className="min-h-0 flex-1" />
}

function makeSettingsHost () {
  const host = document.createElement('div')
  host.className = 'h-full'
  return host
}

const panelWidth = new ResizeObserver(([entry]) => {
  document.documentElement.style.setProperty('--settings-width', `${entry.target.getBoundingClientRect().width}px`)
})
const toolbarReach = new ResizeObserver(([entry]) => {
  const toolbar = entry.target as HTMLElement
  const reach = toolbar.getBoundingClientRect().width + parseFloat(getComputedStyle(toolbar).right)
  document.documentElement.style.setProperty('--toolbar-reach', `${reach}px`)
})
function followToolbar (toolbar: HTMLDivElement | null) { toolbarReach.disconnect(); if (toolbar) toolbarReach.observe(toolbar) }
function followPanelWidth (panel: HTMLDivElement | null) { panelWidth.disconnect(); if (panel) panelWidth.observe(panel) }

function ControlPanel () {
  const [isOpen, setIsOpen] = useState(false)
  const [settingsHost] = useState(makeSettingsHost)
  const searchRef = useRef<HTMLInputElement>(null)
  const openToSearch = useRef(false)
  const [isFullscreen, setIsFullscreen] = useState(false)

  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) await fullscreenTarget().requestFullscreen()
      else await document.exitFullscreen()
    } catch (error) { console.warn('Fullscreen toggle failed:', error) }
  }

  useEffect(() => {
    const handleFullscreenChange = () => setIsFullscreen(!!document.fullscreenElement)
    document.addEventListener('fullscreenchange', handleFullscreenChange)
    return () => document.removeEventListener('fullscreenchange', handleFullscreenChange)
  }, [])

  useEffect(() => {
    const films = useFilmStore.getState()
    if (!isOpen) { if (films.tweaking) films.setTweaking(false); return }
    useFractalStore.getState().setOpen(false)
    useWgmStore.getState().setOpen(false)
    if (films.open && !films.tweaking) films.setTweaking(true)
  }, [isOpen])

  useEffect(() => {
    const offFractal = useFractalStore.subscribe((state, before) => { if (state.open && !before.open) setIsOpen(false) })
    const offWgm = useWgmStore.subscribe((state, before) => { if (state.open && !before.open) setIsOpen(false) })
    const offFilms = useFilmStore.subscribe((state, before) => {
      if (state.open && !before.open) setIsOpen(false)
      if (state.tweaking !== before.tweaking) setIsOpen(state.tweaking)
    })
    return () => { offFractal(); offWgm(); offFilms() }
  }, [])

  useEffect(() => {
    const root = document.documentElement
    if (isOpen) root.dataset.settingsOpen = ''
    else delete root.dataset.settingsOpen
    return () => { delete root.dataset.settingsOpen }
  }, [isOpen])

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if ((event.key !== 'Escape' && event.key !== '/') || event.defaultPrevented || event.repeat) return
      if (event.ctrlKey || event.altKey || event.metaKey || isTextEntry(event.target)) return
      if (event.target instanceof Element && event.target.closest('[data-intro-dock]')) return
      if (event.key === '/') {
        const films = useFilmStore.getState()
        if (films.open && !films.tweaking) return
        event.preventDefault()
        if (searchRef.current) { searchRef.current.focus(); searchRef.current.select() }
        else openToSearch.current = true
        setIsOpen(true)
        return
      }
      if (event.shiftKey) return
      setIsOpen(true)
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [])

  return (
    <Sheet open={isOpen} onOpenChange={setIsOpen} modal={false}>
      <div ref={followToolbar} role="group" aria-label="Scene controls" className="fixed right-3 top-3 z-[60] flex gap-2">
        <SceneFps />
        <FilmToggle className={SCENE_BUTTON} />
        <WgmToggle className={SCENE_BUTTON} />
        <IntroDebuggerToggle />
        <SheetTrigger asChild>
          <Button variant="outline" size="icon" aria-label="Settings" data-settings-toggle="" aria-keyshortcuts="Escape"
            title={isOpen ? 'Close Settings (Esc)' : 'Settings (Esc)'} className={SCENE_BUTTON}>
            <Settings aria-hidden="true" className="h-4 w-4" />
          </Button>
        </SheetTrigger>
        <Button variant="outline" size="icon" onClick={toggleFullscreen} aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
          title={isFullscreen ? 'Exit fullscreen' : 'Fullscreen'} className={SCENE_BUTTON}>
          {isFullscreen ? <Minimize aria-hidden="true" className="h-4 w-4" /> : <Maximize aria-hidden="true" className="h-4 w-4" />}
        </Button>
      </div>
      <SheetContent side="left" hideClose onInteractOutside={keepOpen} onKeyDown={leaveAtTheEnd}
        onEscapeKeyDown={(event) => {
          if (keepsEscape(event.target)) event.preventDefault()
          else if (isInSearchResults(event.target)) { event.preventDefault(); searchRef.current?.focus(); searchRef.current?.select() }
          else if (isInDock(event.target)) { event.preventDefault(); closeIntroDebugger() }
        }}
        onOpenAutoFocus={(event) => {
          event.preventDefault()
          if (openToSearch.current && searchRef.current) { searchRef.current.focus(); searchRef.current.select() }
          else (event.currentTarget as HTMLElement).focus()
          openToSearch.current = false
        }}
        onCloseAutoFocus={(event) => { if (document.activeElement && document.activeElement !== document.body) event.preventDefault() }}
        ref={followPanelWidth}
        className="settings-panel flex max-h-screen w-max max-w-[100vw] flex-col gap-0 overflow-hidden bg-bg-dark p-0 pointer-events-auto [outline:none] sm:max-w-[100vw] max-md:top-auto max-md:bottom-0 max-md:h-[46dvh] max-md:!w-full max-md:border-r-0 max-md:border-t motion-reduce:!animate-none">
        <SheetHeader className="min-h-[3.0625rem] shrink-0 flex-row items-center [contain:inline-size] max-md:min-h-14 gap-3 space-y-0 border-b border-neon-cyan/20 px-3 text-left md:pr-[clamp(0.75rem,calc(var(--settings-width,0px)_+_var(--toolbar-reach,0px)_+_0.5rem_-_100vw),24rem)]">
          <SheetTitle className="shrink-0 font-orbitron text-sm tracking-[1px] text-neon-cyan max-md:sr-only glow-title">SETTINGS</SheetTitle>
          <SettingsSearch ref={searchRef} />
          <SheetDescription className="sr-only">Choose a category, or press slash to find a setting by name.</SheetDescription>
        </SheetHeader>
        <div className="shrink-0 px-2 pt-2 [contain:inline-size] empty:hidden"><FilmSettingsNote /></div>
        <PreparedSettings host={settingsHost} />
      </SheetContent>
      {createPortal(<SettingsBody />, settingsHost)}
      <HintMenu />
    </Sheet>
  )
}

export default ControlPanel

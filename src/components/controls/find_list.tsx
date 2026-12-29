import {
  memo, startTransition, useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type FocusEvent as ReactFocusEvent, type KeyboardEvent as ReactKeyboardEvent,
  type ReactNode, type RefObject
} from 'react'
import { Search, X } from 'lucide-react'
import { Kbd } from '@/components/ui/kbd'
import { LIST_ACTIVE } from '@/components/ui/looks'
import { cn } from '@/lib/utils'
import { pictureOnShow } from '../../lib/film_page'

// A field that finds by what is typed, with the list of what it found under it: the deck's palette (deck/bar.tsx) and
// the field a film's timeline takes a lane from (film_timeline.tsx). The arrows move along the list, Enter takes the
// line they are on, the first one until then, Escape empties the field and, empty, leaves it. The field gives the focus
// back to what held it as it is left by Escape or by a line that moves the focus nowhere itself. What answers comes
// ranked by word_match.ts

// How many results the list shows; past them it says how many more there are
const MOST_HITS = 50
// How many of them a letter draws at once, as many as the tallest list holds in sight, so the scene's frame waits for no
// more; the rest come once the hand has paused this long, ms, and not with every letter of a word
const FIRST_HITS = 16
const REST_AFTER_MS = 200
// The room the list leaves under it inside what holds it, and the least it is given, CSS pixels
const FOOT = 6
const LEAST_ROOM = 84

export interface FindLine {
  key: string
  name: string
  // What a pointer resting on the line reads
  title?: string
  // What it is, for a script that looks for one
  kind?: string
  // What the line says at its right end
  facts: () => ReactNode
}

interface FindFieldProps<T> {
  // What the field finds, said to a screen reader, and in the field while it is empty
  label: string
  placeholder: string
  // What answers a query, the best first, and how one is written
  find: (query: string) => T[]
  line: (hit: T) => FindLine
  onTake: (hit: T, field: HTMLInputElement | null) => void
  // Every line taken puts the focus somewhere itself, when its work is done and only if nothing holds it by then: the
  // field lets it go and gives it back to nothing
  takenMovesFocus?: boolean
  // What the field offers, asked for, before a word is typed, under these words; none, and it opens no list
  offers?: { title: string, find: () => T[] }
  // The list's words where nothing answers
  nothing: string
  // The key that brings the field, a key alone, which pressed in the field picks its words to type over
  shortcut?: string
  // The field's own marks for the page's keys and scripts
  marks?: Record<`data-${string}`, string>
  fieldRef?: RefObject<HTMLInputElement>
  onFocus?: () => void
  // The element the list stays inside of, by its selector among those round the field; the window's own height else
  within?: string
  className?: string
  fieldClassName?: string
  listClassName?: string
}

// A name with what was typed underlined in it, each word where it first stands
function Marked ({ text, query }: { text: string, query: string }) {
  const name = text.toLowerCase()
  const found = query.trim().toLowerCase().split(/\s+/).map(word => ({ from: word ? name.indexOf(word) : -1, length: word.length }))
    .filter(({ from }) => from >= 0).sort((a, b) => a.from - b.from)
  const parts: ReactNode[] = []
  let end = 0
  for (const { from, length } of found) {
    // Two words may answer in one place
    const start = Math.max(from, end)
    if (from + length <= start) continue
    parts.push(text.slice(end, start), <span key={start} className="underline decoration-[1.5px] underline-offset-2">{text.slice(start, from + length)}</span>)
    end = from + length
  }
  return <>{parts}{text.slice(end)}</>
}

interface LineProps<T> {
  hit: T
  index: number
  active: boolean
  id: string
  query: string
  line: (hit: T) => FindLine
  onPoint: (index: number) => void
  onTake: (hit: T) => void
}

// Drawn anew only as the lines change or as it becomes the active one, or stops being it
const Line = memo(function Line<T> ({ hit, index, active, id, query, line, onPoint, onTake }: LineProps<T>) {
  const { name, title, kind, facts } = line(hit)
  return (
    <li
      id={id}
      role="option"
      aria-selected={active}
      data-hit={kind ?? ''}
      title={title}
      onPointerMove={() => onPoint(index)}
      onClick={() => onTake(hit)}
      className={cn('flex h-7 cursor-default items-center gap-3 px-2 text-label max-md:h-11 [@media(pointer:coarse)]:h-11', active ? LIST_ACTIVE : 'text-foreground')}
    >
      <span className="min-w-0 flex-1 truncate"><Marked text={name} query={query} /></span>
      {facts()}
    </li>
  )
}) as <T>(props: LineProps<T>) => ReactNode

// Gives the focus to what held it, or to the picture where that is gone or nothing did
function giveFocus (held: HTMLElement | null) {
  if (held?.isConnected) held.focus({ preventScroll: true })
  if (!held || document.activeElement !== held) pictureOnShow()?.focus({ preventScroll: true })
}

export function FindField<T> ({ label, placeholder, find, line, onTake, takenMovesFocus = false, offers, nothing, shortcut, marks, fieldRef, onFocus, within, className, fieldClassName, listClassName }: FindFieldProps<T>) {
  const [query, setQuery] = useState('')
  const [active, setActive] = useState(0)
  const [focused, setFocused] = useState(false)
  const ownRef = useRef<HTMLInputElement>(null)
  const inputRef = fieldRef ?? ownRef
  const listRef = useRef<HTMLUListElement>(null)
  const listId = useId()
  const typed = query.trim() !== ''
  // Asked for by a press, its key or the arrow down, never by the focus alone, which comes back here as a card closes
  const [asked, setAsked] = useState(false)
  const offered = useMemo(() => focused && asked && !typed && offers ? offers.find() : [], [focused, asked, typed, offers])
  const open = focused && (typed || offered.length > 0)
  const found = useMemo(() => typed ? focused ? find(query) : [] : offered, [find, focused, typed, query, offered])
  // The answer whose every line is drawn
  const [whole, setWhole] = useState<T[]>(found)
  const hits = useMemo(() => found.slice(0, whole === found ? MOST_HITS : FIRST_HITS), [found, whole])
  useEffect(() => {
    if (found.length <= FIRST_HITS) return
    const timer = window.setTimeout(() => startTransition(() => setWhole(found)), REST_AFTER_MS)
    return () => window.clearTimeout(timer)
  }, [found])

  // Inside what holds it the list is as tall as the room under the field, and scrolls there
  useLayoutEffect(() => {
    const list = listRef.current
    const holder = within ? list?.closest(within) : null
    if (list && holder) list.style.maxHeight = `${Math.max(LEAST_ROOM, holder.getBoundingClientRect().bottom - list.getBoundingClientRect().top - FOOT)}px`
  }, [open, within])

  // What the keys make active is brought into sight, once it is drawn; the pointer's line is there
  const followRef = useRef(false)
  // Where the pointer stood as the wheel turned: the list moves under it with no move of its own, and the line that comes
  // under it becomes the active one, so that what a click takes is what is marked. A scroll the keys or a letter make
  // moves no mark
  const wheelRef = useRef<{ x: number, y: number } | null>(null)
  const handleScroll = () => {
    const at = wheelRef.current
    const line = at && document.elementFromPoint(at.x, at.y)?.closest('[role="option"]')
    if (!line) return
    const index = [...listRef.current?.querySelectorAll('[role="option"]') ?? []].indexOf(line)
    if (index >= 0) setActive(index)
  }
  useLayoutEffect(() => {
    if (!followRef.current) return
    followRef.current = false
    listRef.current?.querySelectorAll('[role="option"]')[active]?.scrollIntoView({ block: 'nearest' })
  })

  // What held the focus before the field did. The window given the focus again gives it to the field from nowhere, and
  // what held it before stays
  const heldRef = useRef<HTMLElement | null>(null)
  const keptRef = useRef(false)
  const handleFocus = ({ relatedTarget }: ReactFocusEvent) => {
    if (!keptRef.current) heldRef.current = relatedTarget instanceof HTMLElement ? relatedTarget : null
    setFocused(true)
    onFocus?.()
  }
  const handleBlur = () => {
    keptRef.current = document.activeElement === inputRef.current
    setFocused(false)
    setAsked(false)
  }

  // The focus is back before the line does its work, which then moves it where it will: to a card, a row, a field for
  // a name. What held it may go with that work
  const onTakeRef = useRef(onTake)
  useLayoutEffect(() => { onTakeRef.current = onTake })
  const take = useCallback((hit: T) => {
    const held = heldRef.current
    setQuery('')
    inputRef.current?.blur()
    if (!takenMovesFocus) giveFocus(held)
    onTakeRef.current(hit, inputRef.current)
    if (!takenMovesFocus) requestAnimationFrame(() => { if (!document.activeElement || document.activeElement === document.body) giveFocus(held) })
  }, [inputRef, takenMovesFocus])
  const leave = () => {
    inputRef.current?.blur()
    giveFocus(heldRef.current)
  }
  const handleKey = (event: ReactKeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault()
      wheelRef.current = null
      if (!open) {
        setActive(0)
        setAsked(true)
        return
      }
      const next = Math.min(Math.max(active + (event.key === 'ArrowDown' ? 1 : -1), 0), Math.max(Math.min(found.length, MOST_HITS) - 1, 0))
      // Past the first lines before the rest have come
      if (next >= hits.length) setWhole(found)
      followRef.current = true
      setActive(next)
    } else if (event.key === 'Enter' && hits[active]) {
      event.preventDefault()
      take(hits[active])
    } else if (event.key === 'Escape') {
      event.preventDefault()
      event.stopPropagation()
      if (query) setQuery('')
      else leave()
    } else if (event.key === shortcut) {
      // The key that brings the search, pressed in it: its words picked, to type the next over them
      event.preventDefault()
      event.currentTarget.select()
    }
  }

  return (
    <div role="search" className={cn('relative flex items-stretch', className)}>
      <label className={cn('flex min-w-0 flex-1 items-center gap-2 text-muted-foreground focus-within:text-foreground focus-within:outline focus-within:outline-2 focus-within:-outline-offset-2 focus-within:outline-ring', fieldClassName)}>
        <Search aria-hidden="true" className="h-3.5 w-3.5 shrink-0" strokeWidth={2} />
        <input
          ref={inputRef}
          type="text"
          role="combobox"
          aria-label={label}
          aria-expanded={open}
          aria-controls={listId}
          aria-activedescendant={open && hits[active] ? `${listId}-${active}` : undefined}
          aria-keyshortcuts={shortcut}
          autoComplete="off"
          spellCheck={false}
          {...marks}
          placeholder={placeholder}
          value={query}
          // A new answer is read from its top, where its best lines are
          onChange={(event) => {
            setQuery(event.target.value)
            setActive(0)
            wheelRef.current = null
            if (listRef.current) listRef.current.scrollTop = 0
          }}
          onFocus={handleFocus}
          // Asked for anew with the last words still in it: they are picked, so the next are typed over them. A press
          // that dragged over some of them keeps what it picked, and the next press places the caret
          onClick={(event) => {
            const field = event.currentTarget
            if (!asked) {
              setActive(0)
              if (field.selectionStart === field.selectionEnd) field.select()
            }
            setAsked(true)
          }}
          onBlur={handleBlur}
          onKeyDown={handleKey}
          className="h-full min-w-0 flex-1 bg-transparent text-label text-foreground placeholder:text-muted-foreground [outline:none]"
        />
        {query
          ? (
            // Under a finger it reaches back over the field's end, its cross at the edge: a phone's field is short of room
            // for the words themselves
            <button
              type="button"
              aria-label="Clear"
              tabIndex={-1}
              onMouseDown={event => event.preventDefault()}
              onClick={() => { setQuery(''); inputRef.current?.focus() }}
              className="flex h-6 w-6 shrink-0 items-center justify-center text-muted-foreground hover:text-foreground [@media(pointer:coarse)]:-ml-6 [@media(pointer:coarse)]:-mr-1.5 [@media(pointer:coarse)]:h-11 [@media(pointer:coarse)]:w-11 [@media(pointer:coarse)]:justify-end [@media(pointer:coarse)]:pr-1.5"
            >
              <X aria-hidden="true" className="h-3.5 w-3.5" />
            </button>
          )
          : shortcut && focused && (
            // On a narrow screen the field in focus covers the bar: the way back to it
            <button type="button" aria-label="Close the search" tabIndex={-1} onMouseDown={event => event.preventDefault()} onClick={leave} className="flex h-11 w-11 shrink-0 items-center justify-center text-muted-foreground hover:text-foreground md:hidden">
              <X aria-hidden="true" className="h-3.5 w-3.5" />
            </button>
          )}
        {!query && shortcut && <Kbd aria-hidden="true" className="shrink-0 max-md:hidden">{shortcut}</Kbd>}
      </label>
      {/* How many were found, or what to try where none was, told to a screen reader as the list changes */}
      <span role="status" className="sr-only">{open ? (found.length === 0 ? nothing : `${found.length} found`) : ''}</span>
      {open && (
        <ul
          ref={listRef}
          id={listId}
          role="listbox"
          aria-label="Found"
          data-find-list=""
          // A press in the list must not take the focus from the field before it is taken as a choice
          onMouseDown={event => event.preventDefault()}
          onWheel={(event) => { wheelRef.current = { x: event.clientX, y: event.clientY } }}
          onScroll={handleScroll}
          className={cn('raised scroll-quiet absolute left-0 top-full z-[59] w-[32rem] border border-input bg-popover p-1', listClassName)}
        >
          {!typed && offers && <li role="presentation" className="flex h-6 items-center px-2 text-micro text-muted-foreground">{offers.title}</li>}
          {hits.length === 0 && <li role="presentation" className="px-2 py-1.5 text-micro text-muted-foreground">{nothing}</li>}
          {hits.map((hit, index) => (
            <Line key={line(hit).key} hit={hit} index={index} active={index === active} id={`${listId}-${index}`} query={query} line={line} onPoint={setActive} onTake={take} />
          ))}
          {found.length > MOST_HITS && (
            <li role="presentation" data-more="" className="px-2 py-1.5 text-micro text-muted-foreground">{`${found.length - MOST_HITS} more: add a word to narrow them`}</li>
          )}
        </ul>
      )}
    </div>
  )
}

/** Where a found setting lives, at a line's right end */
export function FoundIn ({ children, className }: { children: ReactNode, className?: string }) {
  return <span className={cn('w-[9.5rem] shrink-0 truncate text-right text-micro text-muted-foreground max-md:hidden', className)}>{children}</span>
}

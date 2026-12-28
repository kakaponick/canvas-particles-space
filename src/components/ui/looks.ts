// Mira's looks that more than one part of the shell wears (shadcn, preset b3ESkHaFec). The parts keep their own behaviour, which
// shadcn's have not: a row's menu under a long press, one Tab stop, a list walked from a field. No blur and no shadow: what
// lies over the scene has its edge alone (DESIGN.md, "Elevation & Depth")

/** A menu's box, on the raised step (index.css). Its place, its size and its scroll are its own */
export const MENU = 'raised border border-input bg-popover p-1 text-popover-foreground'

/** A line of a menu, a hairline between runs of them, and the key at a line's end */
export const MENU_ITEM = 'flex min-h-7 w-full cursor-default select-none items-center gap-2 px-2 text-left text-label hover:bg-accent focus-visible:bg-accent focus-visible:outline-1 focus-visible:-outline-offset-1 max-md:min-h-11 [@media(pointer:coarse)]:min-h-11'
export const MENU_RULE = '-mx-1 my-1 border-t border-border'
export const MENU_KEYS = 'ml-auto pl-4 font-sans text-micro text-muted-foreground'

/** The line under the arrows of a list walked from a field, which holds no focus: forced colours say it by the system's own,
 * on every word in it, for the pair is kept as written and a word with a tone of its own would keep that too */
export const LIST_ACTIVE = 'bg-accent text-accent-foreground forced-colors:bg-[Highlight] forced-colors:text-[HighlightText] forced-colors:[&_*]:!text-[HighlightText] forced-colors:[forced-color-adjust:none]'

/** What is chosen of a list or a set and stays so */
export const CHOSEN = LIST_ACTIVE

/** A field that is typed in, as a box of its own */
export const FIELD = 'min-w-0 border border-input bg-input-fill text-foreground placeholder:text-muted-foreground focus-visible:border-ring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/30 aria-[invalid=true]:border-destructive aria-[invalid=true]:focus-visible:ring-destructive/30'

/** A set of two to four that takes one: its buttons share their edges, and the one taken has a line under it, which none has under
 * the pointer */
export const SEGMENTS = 'flex border border-input'
export const SEGMENT = 'flex items-center justify-center border-l border-input font-medium text-muted-foreground transition-colors duration-100 first:border-l-0 hover:bg-hover hover:text-foreground aria-checked:bg-muted aria-checked:text-foreground aria-checked:shadow-[inset_0_-2px_0_0_theme(colors.foreground)] forced-colors:aria-checked:bg-[Highlight] forced-colors:aria-checked:text-[HighlightText] forced-colors:aria-checked:[forced-color-adjust:none]'

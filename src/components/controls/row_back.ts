import { createContext, useContext } from 'react'
import { useFilmBack } from '../../hooks/use_changes'

// The way back of a row that is measured from something else than the defaults: whether there is one now, what it goes to in
// words ("Kerr's 0.990"), and the going; and what the row says it came from (RowWas, row_parts.tsx). It is the row's one
// way back: its reset, its menu's, Delete and a double click all go by it
export interface RowBack {
  shown: boolean
  to: string
  onReset: () => void
  // Whose value it is and the value as the row writes it, which stand in the default's place; null where the row writes
  // nothing there (a film's value that its keyframes move), left out where it is the default itself
  was?: { name: string, value: string } | null | undefined
}

// Set by a list that measures its rows from the preset in use, or the film (deck/changed_list.tsx)
export const RowBackContext = createContext<RowBack | null>(null)

/** A row's way back where it is not to the default: the one its list gives it, or the film's while the deck stands for a film; null otherwise */
export function useRowBack (key: string | undefined) {
  const given = useContext(RowBackContext)
  const film = useFilmBack(given ? undefined : key)
  return given ?? film
}

/** What the row's menu offers as its Reset (hint_menu.tsx): the way back, or the default where the row is measured from that */
export const resetMarks = (back: RowBack | null, initial: string | undefined) => back
  ? { 'data-hint-reset': back.shown ? back.to : undefined, 'data-hint-off': back.shown ? '' : undefined }
  : { 'data-hint-reset': initial }

import { ClipboardPaste } from 'lucide-react'
import { sayOverFilm } from '../store/film_store'
import { useTimelineStore } from '../store/timeline_store'
import { withKeys } from '../store/undo_words'
import { countOfKeys, pasteCopied } from '../lib/film_lane_edits'
import { sayWay } from '../lib/key_ways'
import { DockTool } from './film_key_editor'

const KEYS = sayWay(['Ctrl', 'V'])
const NONE = 'Nothing is copied yet: pick keyframes, then press Copy'

/**
 * Paste, in the timeline's header beside Keep, which makes keyframes at the playhead too: for a finger, which has no
 * keyboard's. Always there, so the keys copied here go into another film as well, dim while none are
 */
export function DockPaste () {
  const copied = useTimelineStore(state => state.copied)
  const what = copied ? countOfKeys(Object.values(copied).flat().length) : 'keyframes'
  return (
    <DockTool
      data-film-paste=""
      label={copied ? `Paste ${what} at the playhead` : 'Paste keyframes'}
      title={copied ? withKeys(`Paste ${what} at the playhead`, KEYS) : `Paste keyframes\n${NONE}`}
      off={copied === null}
      onClick={() => { if (copied) pasteCopied(copied); else sayOverFilm(NONE) }}
    >
      <ClipboardPaste aria-hidden="true" />
    </DockTool>
  )
}

import { memo } from 'react'
import { ChevronDown } from 'lucide-react'
import { loopsText, readLoops } from '../../lib/knob_loops'
import { loopWords, loopsWords } from '../../lib/loop_words'
import { settingName } from '../../lib/setting_names'
import { PLAIN_SETTING_NAMES } from '../../lib/simulation_specs'
import { useFilmStore } from '../../store/film_store'
import { openLoop, stopLoops } from '../../store/loop_store'
import { useParticleStore } from '../../store/particle_store'
import { LOOPS_ROW } from '../../store/setting_changes'
import { revealSetting } from '../deck/hosts'
import { PopMenu, type MenuItem } from './pop_menu'
import { SettingsRow } from './settings_section'

const NAME = PLAIN_SETTING_NAMES[LOOPS_ROW] ?? LOOPS_ROW
const NONE_YET = 'None yet: point at a slider and press the loop sign by its number'

// Every slider a loop leads, by name, wherever its row stands: a press goes to the row and opens its editor there, which stops it
// too; the last line stops them all
function LoopsRow () {
  const text = useParticleStore(state => state.loops)
  const film = useFilmStore(state => state.open)
  const loops = readLoops(text)
  const items: MenuItem[] = loops.length === 0
    ? [{ label: NONE_YET, onSelect: () => {}, disabled: true }]
    : [
      ...loops.map((loop): MenuItem => ({ label: `${settingName(loop.key)}, ${loopWords(loop)}`, onSelect: () => revealSetting(loop.key, undefined, undefined, row => openLoop(loop.key, row)) })),
      { label: loops.length > 1 ? `Stop all ${loops.length}` : 'Stop it', onSelect: stopLoops, rule: true }
    ]
  return (
    <SettingsRow
      label={NAME}
      help="Sliders that move by themselves, in rounds"
      settingKey={LOOPS_ROW}
      idle={film ? 'a film moves its settings by its timeline' : undefined}
      shift={text === '' ? null : 'moved'}
      resetTo="none"
      onReset={() => useParticleStore.setState({ loops: '' })}
      // Its menu says the loops in words, as the row does, and copies the text that Paste takes back
      valueText={loopsWords(text)}
      onCopy={() => text || 'none'}
      onPaste={(pasted) => {
        try {
          useParticleStore.setState({ loops: loopsText(pasted.trim() === 'none' ? '' : pasted.trim()) })
          return true
        } catch {
          return false
        }
      }}
    >
      {() => (
        <PopMenu
          label={`${NAME}: ${loopsWords(text)}`}
          items={items}
          className="h-full w-auto max-w-[11.5rem] justify-end gap-1 rounded-none px-1 text-foreground max-md:[@media(pointer:coarse)]:w-auto"
        >
          <span className="row-value truncate font-mono text-data font-medium">{loopsWords(text)}</span>
          <ChevronDown aria-hidden="true" className="h-3 w-3 shrink-0 text-subtle-foreground" />
        </PopMenu>
      )}
    </SettingsRow>
  )
}

export default memo(LoopsRow)

import { useEffect, useRef, useState } from 'react'
import { Eye, EyeOff, Plus, RotateCcw, X } from 'lucide-react'
import { cn, hexToRgb, rgbToHex } from '../../lib/utils'
import { useColorPaletteStore } from '../../hooks/use_color_palette_store'
import { useParticleStore } from '../../store/particle_store'
import { PALETTE_ROW, resetRows, shiftOf } from '../../store/setting_changes'
import { useRowBack } from './row_back'
import SliderControl from './slider_control'
import { Button } from '@/components/ui/button'

// A new color starts white with this weight and opens the picker at once
const NEW_COLOR = { r: 255, g: 255, b: 255, enabled: true, percent: 10 }

// As tall as the row it ends, and 44 px on the narrow sheet, where a finger works it and the rows grow as much
const ICON_BUTTON = 'flex h-[1.625rem] w-6 shrink-0 items-center justify-center text-subtle-foreground transition-colors duration-100 hover:text-foreground focus-visible:-outline-offset-2 disabled:pointer-events-none disabled:opacity-40 max-md:h-11 max-md:w-11'

// The particle colors: each one's swatch opens the picker, its axis sets how common it is, and its value
// is its share of the mix the particles are drawn from. The palette is one setting: off its default, the
// way back for the whole of it stands beside Add a color, in a place kept for it
function ColorPalette () {
  const { colorPalette, addColor, removeColor, updateColor } = useColorPaletteStore()
  const moved = useParticleStore(state => shiftOf(PALETTE_ROW, state) !== null)
  // Over a film the way back is to the film's own palette
  const back = useRowBack(PALETTE_ROW)
  const pickers = useRef<(HTMLInputElement | null)[]>([])
  const [openPicker, setOpenPicker] = useState(-1)
  const listRef = useRef<HTMLDivElement>(null)

  // Opens the picker of a color that was just added, once its row exists
  useEffect(() => {
    if (openPicker < 0) return
    pickers.current[openPicker]?.click()
    setOpenPicker(-1)
  }, [openPicker])

  const totalWeight = colorPalette.reduce((total, color) => total + (color.enabled ? color.percent : 0), 0)
  const share = (percent: number) => totalWeight > 0 ? Math.round(percent / totalWeight * 100) : 0
  const onlyColor = colorPalette.length <= 1

  return (
    // Each row shows its color's share of the mix, so the list itself is the mix
    <div ref={listRef}>
      {colorPalette.map((color, index) => {
        const hex = rgbToHex(color.r, color.g, color.b)
        return (
          <div key={index} className="row">
            <span aria-hidden="true" />
            <div className="flex min-w-0 items-stretch gap-1.5">
              {/* Forced colours keep the swatch's own colour: it is the value, not decoration */}
              <label
                className="relative my-auto h-4 w-4 shrink-0 cursor-pointer border border-foreground/40 transition-colors duration-100 hover:border-foreground forced-colors:[forced-color-adjust:none]
                  focus-within:outline focus-within:outline-2 focus-within:outline-offset-1 focus-within:outline-ring max-md:h-7 max-md:w-7"
                style={{ backgroundColor: hex }}
                title="Change color"
              >
                <input
                  ref={(element) => { pickers.current[index] = element }}
                  type="color"
                  value={hex}
                  aria-label={`Color ${index + 1}`}
                  onChange={(event) => {
                    const rgb = hexToRgb(event.target.value)
                    if (rgb) updateColor(index, rgb)
                  }}
                  className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
                />
              </label>
              <SliderControl
                bare
                id={`color-weight-${index}`}
                label={hex.toUpperCase()}
                ariaLabel={`Color ${index + 1} ${hex.toUpperCase()} share`}
                value={color.percent}
                min={1}
                max={100}
                step={1}
                formatValue={() => color.enabled ? `${share(color.percent)}%` : 'OFF'}
                onChange={(percent) => updateColor(index, { percent })}
                fillColor={hex}
              />
              <button
                type="button"
                aria-pressed={color.enabled}
                aria-label={`Use color ${index + 1}`}
                title={color.enabled ? 'Leave this color out' : 'Use this color'}
                onClick={() => updateColor(index, { enabled: !color.enabled })}
                className={cn(ICON_BUTTON, color.enabled && 'text-foreground')}
              >
                {color.enabled ? <Eye aria-hidden="true" className="h-3.5 w-3.5" /> : <EyeOff aria-hidden="true" className="h-3.5 w-3.5" />}
              </button>
              <button
                type="button"
                aria-label={`Remove color ${index + 1}`}
                title={onlyColor ? 'The last color cannot be removed' : 'Remove color'}
                disabled={onlyColor}
                onClick={() => {
                  // The rows are keyed by position, so after the removal the Remove button at this index belongs
                  // to the color that moved up and the focus stays on it, ready for the next removal; it goes to
                  // Add a color when the last row went or the one color left cannot be removed
                  const toAdd = index >= colorPalette.length - 1 || colorPalette.length <= 2
                  removeColor(index)
                  requestAnimationFrame(() => {
                    const target = toAdd
                      ? listRef.current?.querySelector<HTMLElement>('[data-add-color]')
                      : listRef.current?.querySelector<HTMLElement>(`[aria-label="Remove color ${index + 1}"]`)
                    target?.focus()
                  })
                }}
                className={ICON_BUTTON}
              >
                <X aria-hidden="true" className="h-3.5 w-3.5" />
              </button>
            </div>
            <span aria-hidden="true" />
          </div>
        )
      })}

      <div className="row mt-2">
        <span aria-hidden="true" />
        <div className="flex min-w-0 gap-1.5">
          <Button
            variant="outline"
            data-add-color=""
            onClick={() => {
              addColor({ ...NEW_COLOR })
              setOpenPicker(colorPalette.length)
            }}
            className="h-7 min-w-0 flex-1 max-md:h-11"
          >
            <Plus aria-hidden="true" className="h-3.5 w-3.5" />
            Add a color
          </Button>
          {/* Its place is kept while the palette is the default one */}
          <Button
            variant="outline"
            onClick={(event) => {
              // The button goes with what it reset; the focus moves to its neighbour
              event.currentTarget.parentElement?.querySelector<HTMLElement>('[data-add-color]')?.focus()
              if (back) back.onReset()
              else resetRows({ key: PALETTE_ROW })
            }}
            aria-label={`Reset the particle colors to ${back ? back.to : 'the default palette'}`}
            title={`Back to ${back ? back.to : 'the default palette'}`}
            className={cn('h-7 w-[4.5rem] shrink-0 max-md:h-11', !(back ? back.shown : moved) && 'invisible')}
          >
            <RotateCcw aria-hidden="true" className="h-3 w-3" />
            Reset
          </Button>
        </div>
        <span aria-hidden="true" />
      </div>
    </div>
  )
}

export default ColorPalette

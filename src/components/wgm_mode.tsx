import { useEffect, useMemo, useRef, useState } from 'react'
import { Pause, Play, RotateCcw, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useWgmStore } from '../store/wgm_store'
import { DEFAULT_WGM_CONFIG, simulateWgm, type WgmConfig, type Vec3 } from '../lib/wgm_simulation'

// The WGM lab visualizes a geometric ray in a spherical dielectric resonator.
// The 2D canvas is an equatorial cross-section, not a full electromagnetic field plot.
const CONTROL_CLASS = 'w-full accent-[hsl(var(--neon-cyan))]'

function pointOnCanvas(point: Vec3, center: number, scale: number): [number, number] {
  return [center + point[0] * scale, center - point[2] * scale]
}

function RayView({ config, playing }: { config: WgmConfig, playing: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const result = useMemo(() => simulateWgm(config), [config])
  const phaseRef = useRef(0)

  useEffect(() => {
    let frame = 0
    let previous = 0
    const draw = (now: number) => {
      const canvas = canvasRef.current
      const context = canvas?.getContext('2d')
      if (!canvas || !context) return
      const width = canvas.clientWidth
      const height = canvas.clientHeight
      const ratio = Math.min(window.devicePixelRatio || 1, 2)
      if (canvas.width !== Math.round(width * ratio) || canvas.height !== Math.round(height * ratio)) {
        canvas.width = Math.round(width * ratio)
        canvas.height = Math.round(height * ratio)
      }
      context.setTransform(ratio, 0, 0, ratio, 0, 0)
      context.clearRect(0, 0, width, height)
      context.fillStyle = '#03070b'
      context.fillRect(0, 0, width, height)

      const center = Math.min(width, height) * 0.5
      const radius = Math.min(width, height) * 0.39
      context.strokeStyle = 'rgba(80, 210, 230, 0.32)'
      context.lineWidth = 1
      context.beginPath()
      context.arc(width / 2, height / 2, radius, 0, Math.PI * 2)
      context.stroke()

      // The dotted critical-angle guide shows the near-surface region where TIR occurs.
      context.setLineDash([3, 6])
      context.strokeStyle = 'rgba(80, 210, 230, 0.13)'
      context.beginPath()
      context.arc(width / 2, height / 2, radius * Math.sin(result.criticalAngleDeg * Math.PI / 180), 0, Math.PI * 2)
      context.stroke()
      context.setLineDash([])

      const cx = width / 2
      const cy = height / 2
      const scale = radius / config.radiusUm
      const count = result.segments.length
      result.segments.forEach((segment, index) => {
        const [x1, y1] = pointOnCanvas(segment.start, cx, scale)
        const [x2, y2] = pointOnCanvas(segment.end, cx, scale)
        const alpha = Math.max(0.06, Math.min(0.9, segment.intensity))
        context.beginPath()
        context.moveTo(x1, y1)
        context.lineTo(x2, y2)
        context.strokeStyle = segment.totalInternalReflection
          ? `rgba(65, 225, 255, ${alpha})`
          : `rgba(255, 170, 80, ${alpha})`
        context.lineWidth = 1.5
        context.stroke()
        if (index === count - 1) {
          context.fillStyle = '#fff'
          context.beginPath()
          context.arc(x2, y2, 3, 0, Math.PI * 2)
          context.fill()
        }
      })

      if (count > 0) {
        const progress = (phaseRef.current % count)
        const index = Math.floor(progress)
        const fraction = progress - index
        const segment = result.segments[index]
        if (segment) {
          const [x1, y1] = pointOnCanvas(segment.start, cx, scale)
          const [x2, y2] = pointOnCanvas(segment.end, cx, scale)
          const x = x1 + (x2 - x1) * fraction
          const y = y1 + (y2 - y1) * fraction
          const glow = context.createRadialGradient(x, y, 0, x, y, 18)
          glow.addColorStop(0, 'rgba(255,255,255,0.95)')
          glow.addColorStop(0.25, 'rgba(75,225,255,0.6)')
          glow.addColorStop(1, 'rgba(75,225,255,0)')
          context.fillStyle = glow
          context.beginPath()
          context.arc(x, y, 18, 0, Math.PI * 2)
          context.fill()
        }
      }

      context.fillStyle = 'rgba(185, 220, 230, 0.65)'
      context.font = '10px monospace'
      context.fillText('EQUATORIAL CROSS-SECTION · GEOMETRIC RAY', 14, 20)
      context.fillText(`n = ${config.refractiveIndex.toFixed(3)} · λ₀ = ${config.wavelengthNm} nm`, 14, height - 14)

      if (playing && now - previous > 15) {
        phaseRef.current += (now - (previous || now)) * 0.012
        previous = now
      }
      frame = requestAnimationFrame(draw)
    }
    frame = requestAnimationFrame(draw)
    return () => cancelAnimationFrame(frame)
  }, [config, playing, result])

  return <canvas ref={canvasRef} className="block h-full min-h-[280px] w-full" aria-label="Animated ray path inside a spherical optical resonator" />
}

function RangeControl({ label, value, min, max, step, unit, onChange }: {
  label: string, value: number, min: number, max: number, step: number, unit: string, onChange: (value: number) => void
}) {
  return (
    <label className="flex flex-col gap-2">
      <span className="flex items-center justify-between font-mono text-xs text-text-light/80">
        <span>{label}</span><span className="text-neon-cyan tabular-nums">{Number(value.toFixed(3))} {unit}</span>
      </span>
      <input className={CONTROL_CLASS} type="range" min={min} max={max} step={step} value={value}
        onChange={event => onChange(Number(event.target.value))} />
    </label>
  )
}

export default function WgmMode() {
  const open = useWgmStore(state => state.open)
  const setOpen = useWgmStore(state => state.setOpen)
  const [config, setConfig] = useState<WgmConfig>(DEFAULT_WGM_CONFIG)
  const [playing, setPlaying] = useState(true)
  const result = useMemo(() => simulateWgm(config), [config])
  const update = <K extends keyof WgmConfig>(key: K, value: WgmConfig[K]) => setConfig(current => ({ ...current, [key]: value }))
  const setDefaults = () => { setConfig(DEFAULT_WGM_CONFIG); setPlaying(true) }

  if (!open) return null
  return (
    <main className="fixed inset-0 z-[70] flex flex-col overflow-y-auto bg-[#03070b] text-text-light">
      <header className="flex min-h-14 items-center justify-between border-b border-neon-cyan/20 px-4">
        <div>
          <p className="font-orbitron text-sm tracking-[2px] text-neon-cyan">OPTICAL LAB / 01</p>
          <p className="font-mono text-[10px] text-text-light/50">WHISPERING GALLERY MODE</p>
        </div>
        <Button variant="outline" size="icon" aria-label="Close optical lab" onClick={() => setOpen(false)} className="border-neon-cyan/50 text-neon-cyan">
          <X className="h-4 w-4" />
        </Button>
      </header>

      <div className="grid min-h-0 flex-1 grid-cols-1 lg:grid-cols-[minmax(0,1fr)_340px]">
        <section className="flex min-h-[320px] flex-col border-b border-neon-cyan/15 lg:border-b-0 lg:border-r">
          <div className="flex items-center justify-between px-4 py-3">
            <div><p className="font-mono text-xs text-text-light/80">RAY PROPAGATION</p><p className="font-mono text-[10px] text-text-light/40">Spherical dielectric resonator</p></div>
            <div className="flex gap-2">
              <Button variant="outline" size="icon" aria-label={playing ? 'Pause ray animation' : 'Play ray animation'} onClick={() => setPlaying(!playing)} className="h-8 w-8 border-neon-cyan/40 text-neon-cyan">
                {playing ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
              </Button>
              <Button variant="outline" size="icon" aria-label="Reset optical parameters" onClick={setDefaults} className="h-8 w-8 border-neon-cyan/40 text-neon-cyan"><RotateCcw className="h-3.5 w-3.5" /></Button>
            </div>
          </div>
          <div className="min-h-[280px] flex-1"><RayView config={config} playing={playing} /></div>
          <div className="grid grid-cols-2 gap-3 border-t border-neon-cyan/15 p-4 sm:grid-cols-4">
            <Metric label="BOUNCES" value={String(result.completedBounces)} />
            <Metric label="CRITICAL ANGLE" value={`${result.criticalAngleDeg.toFixed(1)}°`} />
            <Metric label="AZIMUTHAL m" value={String(result.azimuthalOrder)} />
            <Metric label="REMAINING INTENSITY" value={`${(result.finalIntensity * 100).toFixed(2)}%`} />
          </div>
        </section>

        <aside className="flex flex-col gap-5 p-4">
          <div><p className="font-orbitron text-xs tracking-[1px] text-neon-cyan">RESONATOR PARAMETERS</p><p className="mt-1 font-mono text-[10px] leading-4 text-text-light/50">Change the material, scale and launch angle. The ray is recalculated immediately.</p></div>
          <RangeControl label="Radius" value={config.radiusUm} min={10} max={500} step={5} unit="μm" onChange={v => update('radiusUm', v)} />
          <RangeControl label="Refractive index" value={config.refractiveIndex} min={1.1} max={2.5} step={0.005} unit="n" onChange={v => update('refractiveIndex', v)} />
          <RangeControl label="Vacuum wavelength" value={config.wavelengthNm} min={400} max={2000} step={10} unit="nm" onChange={v => update('wavelengthNm', v)} />
          <RangeControl label="Incidence angle" value={config.incidenceDeg} min={25} max={89} step={0.5} unit="°" onChange={v => update('incidenceDeg', v)} />
          <RangeControl label="Absorption" value={config.absorptionDbPerCm} min={0} max={5} step={0.01} unit="dB/cm" onChange={v => update('absorptionDbPerCm', v)} />
          <RangeControl label="Surface scattering / bounce" value={config.scatterLoss} min={0} max={0.02} step={0.0001} unit="" onChange={v => update('scatterLoss', v)} />
          <RangeControl label="Maximum reflections" value={config.maxBounces} min={10} max={500} step={10} unit="" onChange={v => update('maxBounces', v)} />

          <div className="border-t border-neon-cyan/15 pt-4">
            <p className="font-mono text-xs text-neon-cyan">LIVE PHYSICS READOUT</p>
            <div className="mt-3 space-y-2 font-mono text-[11px] text-text-light/70">
              <p>Critical angle: <span className="text-text-light">{result.criticalAngleDeg.toFixed(3)}°</span></p>
              <p>Ray incidence: <span className="text-text-light">{config.incidenceDeg.toFixed(1)}°</span></p>
              <p>Path length: <span className="text-text-light">{result.totalPathUm.toFixed(1)} μm</span></p>
              <p>Estimated azimuthal order: <span className="text-text-light">{result.azimuthalOrder}</span></p>
              <p>Ray escaped: <span className={result.escaped ? 'text-amber-300' : 'text-emerald-300'}>{result.escaped ? 'YES · below TIR condition' : 'NO · total internal reflection'}</span></p>
            </div>
          </div>
          <div className="border border-amber-300/20 bg-amber-300/[0.04] p-3">
            <p className="font-mono text-[10px] leading-4 text-amber-100/80">MODEL LIMIT</p>
            <p className="mt-1 text-[11px] leading-5 text-text-light/60">Geometric ray approximation with unpolarized Fresnel reflectance and phenomenological losses. It does not solve Maxwell eigenmodes, interference, phase matching or the exact WGM spectrum.</p>
          </div>
        </aside>
      </div>
    </main>
  )
}

function Metric({ label, value }: { label: string, value: string }) {
  return <div><p className="font-mono text-[9px] tracking-[1px] text-text-light/40">{label}</p><p className="mt-1 font-mono text-sm text-neon-cyan tabular-nums">{value}</p></div>
}

// The title's sprite, as the scene takes it (scene.useTitle): two masks in one opaque bitmap, the letters in
// the red channel and their glow, the same letters blurred, in the green one. The composite shader turns the
// letters into dust that the explosion's light front lights up, so the sprite carries only shapes.
// This module says what a sprite is and what it is drawn from, with no canvas made and no face waited for, so
// the scene, the planner and the audit read it anywhere; title_draw.ts draws one, on the page's side.

export const TITLE_FONTS = {
  unbounded: { family: 'Unbounded', label: 'UNBOUNDED' },
  orbitron: { family: 'Orbitron', label: 'ORBITRON' },
  geistMono: { family: 'Geist Mono', label: 'GEIST MONO' }
} as const

export type TitleFontKey = keyof typeof TITLE_FONTS

export interface TitleStyle {
  // Lines are separated by \n
  text: string
  font: TitleFontKey
  uppercase: boolean
  // 100–900; only variable faces (Unbounded, Geist Mono) change with it
  weight: number
  // Letter spacing in em
  tracking: number
  // Width of the widest line as a share of the viewport width, and the most it may be, CSS pixels
  size: number
  maxWidth: number
  // Distance from one line to the next, in em
  lineHeight: number
  // How far the glow reaches from the letters, CSS pixels; 0 draws none
  haloRadius: number
  // How much wider than tall the glow is
  haloStreak: number
}

export interface TitleSprite {
  canvas: HTMLCanvasElement
  // Logical size in CSS pixels; the bitmap is this times the pixel ratio
  width: number
  height: number
  // Size of the words themselves, without the room left around them for the glow
  textWidth: number
  textHeight: number
}

export function titleLines (style: TitleStyle): string[] {
  const text = style.uppercase ? style.text.toUpperCase() : style.text
  return text.split('\n').map(line => line.trim()).filter(line => line.length > 0)
}

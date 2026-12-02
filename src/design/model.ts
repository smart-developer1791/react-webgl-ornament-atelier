import snowflake from '../marks/snowflake.svg?raw'
import sprig from '../marks/sprig.svg?raw'
import star from '../marks/star.svg?raw'
import { cleanSvg } from './svg'

export const shapes = {
  bauble: 'Bauble',
  drop: 'Drop',
  fluted: 'Fluted',
} as const

export const metals = {
  brass: { label: 'Brass', color: '#d1a16b', tone: '#d2a46e' },
  silver: { label: 'Silver', color: '#ccd4d7', tone: '#cbd3d4' },
  copper: { label: 'Copper', color: '#d89579', tone: '#dc997e' },
} as const

export const glassColors = [
  { name: 'Pine', hex: '#087a63' },
  { name: 'Cranberry', hex: '#a81646' },
  { name: 'Ice blue', hex: '#397bca' },
  { name: 'Amber', hex: '#d38030' },
  { name: 'Pearl', hex: '#b8b8c5' },
] as const

export const marks = {
  snowflake: { label: 'Snowflake', source: snowflake },
  star: { label: 'Star', source: star },
  sprig: { label: 'Fir sprig', source: sprig },
  none: { label: 'None', source: '' },
} as const

export type Shape = keyof typeof shapes
export type Metal = keyof typeof metals
export type Mark = keyof typeof marks | 'custom'
export type Ornament = {
  shape: Shape
  glass: string
  metal: Metal
  mark: Mark
  svg: string
  lights: boolean
}
export type Design = Ornament & { recipient: string; message: string }
export const limits = { recipient: 48, message: 240 }
export const collections = {
  evergreen: { label: 'Evergreen', shape: 'bauble', glass: glassColors[0].hex, metal: 'brass', mark: 'snowflake' },
  winter: { label: 'Winter Sky', shape: 'drop', glass: glassColors[2].hex, metal: 'silver', mark: 'star' },
  solstice: { label: 'Solstice', shape: 'fluted', glass: glassColors[1].hex, metal: 'copper', mark: 'sprig' },
} as const
export type Collection = keyof typeof collections

export const defaultMessage = 'May your New Year be filled with warmth and little moments of wonder.'
export const defaults: Design = {
  shape: collections.evergreen.shape, glass: collections.evergreen.glass, metal: collections.evergreen.metal,
  mark: collections.evergreen.mark, lights: true, svg: '', recipient: '', message: '',
}

export function engraving(ornament: Ornament) {
  return ornament.mark === 'custom' ? ornament.svg : marks[ornament.mark].source
}

export function glassName(hex: string) {
  return glassColors.find(color => color.hex === hex)?.name ?? 'Custom colour'
}

function hasKey<T extends object>(object: T, key: unknown): key is keyof T {
  return typeof key === 'string' && Object.hasOwn(object, key)
}

export function normalise(value: unknown): Design {
  const input = value && typeof value === 'object' ? value as Partial<Design> : {}
  let svg = ''
  if (typeof input.svg === 'string' && input.svg) {
    try { svg = cleanSvg(input.svg) } catch { /* An invalid stored vector can be replaced in the editor. */ }
  }
  const text = (field: keyof typeof limits) => {
    const value = input[field]
    if (typeof value !== 'string') return ''
    return Array.from(value.replace(/\r\n?/g, '\n').normalize('NFC').trim()).slice(0, limits[field]).join('')
  }
  return {
    shape: hasKey(shapes, input.shape) ? input.shape : defaults.shape,
    glass: typeof input.glass === 'string' && /^#[0-9a-f]{6}$/i.test(input.glass) ? input.glass.toLowerCase() : defaults.glass,
    metal: hasKey(metals, input.metal) ? input.metal : defaults.metal,
    mark: input.mark === 'custom' && svg ? 'custom' : hasKey(marks, input.mark) ? input.mark : defaults.mark,
    svg,
    lights: typeof input.lights === 'boolean' ? input.lights : true,
    recipient: text('recipient'),
    message: text('message'),
  }
}

const draftKey = 'ornament-atelier.draft.v1'
export function readDraft() {
  try {
    return normalise(JSON.parse(localStorage.getItem(draftKey) ?? 'null'))
  } catch {
    return { ...defaults }
  }
}
export function saveDraft(design: Design) {
  try {
    localStorage.setItem(draftKey, JSON.stringify(design))
  } catch {
    // Sharing still works when local storage is unavailable.
  }
}

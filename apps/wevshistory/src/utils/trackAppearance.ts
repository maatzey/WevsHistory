export const TRACK_COLORS = [
  '#b54732',
  '#286a8a',
  '#657a35',
  '#7d5790',
  '#a76524',
  '#2e7d73',
] as const

export const TRACK_FONTS = [
  { label: 'Arial', value: 'Arial, Helvetica, sans-serif' },
  { label: 'Verdana', value: 'Verdana, Geneva, sans-serif' },
  { label: 'Tahoma', value: 'Tahoma, Geneva, sans-serif' },
  { label: 'Trebuchet MS', value: '"Trebuchet MS", sans-serif' },
  { label: 'Georgia', value: 'Georgia, serif' },
] as const

export type TrackFontFamily = (typeof TRACK_FONTS)[number]['value']

export function isTrackColor(value: unknown): value is string {
  return typeof value === 'string' && /^#[\da-f]{6}$/i.test(value)
}

export function isTrackFontFamily(value: unknown): value is TrackFontFamily {
  return TRACK_FONTS.some((font) => font.value === value)
}

export function getTrackFontFamily(fontFamily: string | undefined): TrackFontFamily {
  return isTrackFontFamily(fontFamily) ? fontFamily : TRACK_FONTS[0].value
}

function colorFromHue(hue: number): string {
  const saturation = 0.58
  const lightness = 0.4
  const channel = (step: number) => {
    const position = (step + hue / 30) % 12
    const amplitude = saturation * Math.min(lightness, 1 - lightness)
    return lightness - amplitude * Math.max(-1, Math.min(position - 3, 9 - position, 1))
  }
  const hex = [channel(0), channel(8), channel(4)]
    .map((value) => Math.round(value * 255).toString(16).padStart(2, '0'))
    .join('')
  return `#${hex}`
}

export function getTrackColor(color: string | undefined, index: number): string {
  if (isTrackColor(color)) return color
  if (index < TRACK_COLORS.length) return TRACK_COLORS[index]
  return colorFromHue((index * 137.508 + 17) % 360)
}

export function getTrackFontWeight(index: number, bold?: boolean): 700 | 400 {
  return (bold ?? index % 3 === 0) ? 700 : 400
}

export function getTrackFontStyle(index: number, italic?: boolean): 'normal' | 'italic' {
  return (italic ?? index % 3 === 2) ? 'italic' : 'normal'
}

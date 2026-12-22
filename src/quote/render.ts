/** Instagram's square post size, in pixels. */
export const CANVAS_SIZE = 1080

const PADDING = 120
const MAX_FONT_SIZE = 110
const MIN_FONT_SIZE = 24
/** Below this, wrapping long lines reads better than shrinking them to fit. */
const MIN_UNWRAPPED_FONT_SIZE = 60
const FONT_SIZE_STEP = 2
const LINE_HEIGHT = 1.25
const QUOTEE_FONT_SIZE = 40
/** Space between the quote and a quotee placed under it. */
const QUOTEE_GAP = 40
/** Distance from the canvas bottom edge to the bottom of a quotee placed at the bottom. */
const QUOTEE_BOTTOM_MARGIN = 60

export type TextColor = 'black' | 'white'
export type QuoteePlacement = 'under' | 'bottom'

const COLORS: Record<TextColor, string> = { black: '#000000', white: '#ffffff' }
const OPPOSITE: Record<TextColor, TextColor> = { black: 'white', white: 'black' }

export interface QuoteFont {
  id: string
  label: string
  /** CSS font family; its @font-face must be loaded from @fontsource in main.tsx. */
  family: string
  weight: number
  style: 'normal' | 'italic'
}

export const QUOTE_FONTS: readonly QuoteFont[] = [
  { id: 'playfair', label: 'Playfair Display', family: 'Playfair Display', weight: 700, style: 'normal' },
  { id: 'dancing', label: 'Dancing Script', family: 'Dancing Script', weight: 700, style: 'normal' },
  { id: 'montserrat', label: 'Montserrat', family: 'Montserrat', weight: 600, style: 'normal' },
  { id: 'lora', label: 'Lora Italic', family: 'Lora', weight: 400, style: 'italic' },
  { id: 'bebas', label: 'Bebas Neue', family: 'Bebas Neue', weight: 400, style: 'normal' },
  { id: 'im-fell', label: 'IM Fell Great Primer', family: 'IM Fell Great Primer', weight: 400, style: 'normal' },
]

export function fontString(font: QuoteFont, size: number): string {
  return `${font.style} ${font.weight} ${size}px "${font.family}"`
}

/** Splits on the user's line breaks, then wraps each line at word boundaries to fit `maxWidth`. */
export function wrapQuote(
  text: string,
  maxWidth: number,
  measure: (text: string) => number,
): string[] {
  return text.split('\n').flatMap((paragraph) => {
    const words = paragraph.split(/\s+/).filter(Boolean)
    if (words.length === 0) return ['']

    const lines: string[] = []
    let line = words[0]
    for (const word of words.slice(1)) {
      const candidate = `${line} ${word}`
      if (measure(candidate) <= maxWidth) {
        line = candidate
      } else {
        lines.push(line)
        line = word
      }
    }
    lines.push(line)
    return lines
  })
}

interface FitOptions {
  measure: (text: string, fontSize: number) => number
  maxWidth: number
  maxHeight: number
  maxSize: number
  minSize: number
  minUnwrappedSize: number
  lineHeight: number
}

/**
 * Largest font size at which the quote fits the box: keeping the user's line breaks as typed
 * if that works at `minUnwrappedSize` or above, otherwise wrapping (down to `minSize`).
 */
export function fitQuote(text: string, options: FitOptions): { fontSize: number; lines: string[] } {
  const { measure, maxWidth, maxHeight, maxSize, minSize, minUnwrappedSize, lineHeight } = options
  const typed = text.split('\n').map((line) => line.split(/\s+/).filter(Boolean).join(' '))
  for (let size = maxSize; size >= minUnwrappedSize; size -= FONT_SIZE_STEP) {
    const fits =
      typed.length * size * lineHeight <= maxHeight &&
      typed.every((line) => measure(line, size) <= maxWidth)
    if (fits) return { fontSize: size, lines: typed }
  }
  for (let size = maxSize; size > minSize; size -= FONT_SIZE_STEP) {
    const lines = wrapQuote(text, maxWidth, (line) => measure(line, size))
    const fits =
      lines.length * size * lineHeight <= maxHeight &&
      lines.every((line) => measure(line, size) <= maxWidth)
    if (fits) return { fontSize: size, lines }
  }
  return { fontSize: minSize, lines: wrapQuote(text, maxWidth, (line) => measure(line, minSize)) }
}

/** Source rectangle that crops the centre of an image to a square, zoomed in by `scale`. */
export function coverCrop(width: number, height: number, scale = 1) {
  const side = Math.min(width, height) / scale
  return { sx: (width - side) / 2, sy: (height - side) / 2, sw: side, sh: side }
}

export interface QuoteDrawing {
  text: string
  font: QuoteFont
  textColor: TextColor
  background: HTMLImageElement | null
  /** -1 fades the photo fully to black, 0 leaves it as is, 1 fades it fully to white. */
  tone: number
  /** Background zoom, 1 or more. */
  scale: number
  /** Multiplies the auto-fitted quote size. */
  textScale: number
  /** Multiplies the quotee's base size. */
  quoteeScale: number
  /** Who said it; left out when blank. */
  quotee: string
  quoteePlacement: QuoteePlacement
}

export function drawQuote(ctx: CanvasRenderingContext2D, drawing: QuoteDrawing): void {
  const { text, font, textColor, background, tone, scale, textScale, quoteeScale, quotee, quoteePlacement } =
    drawing

  ctx.save()
  if (background) {
    const { sx, sy, sw, sh } = coverCrop(background.width, background.height, scale)
    ctx.drawImage(background, sx, sy, sw, sh, 0, 0, CANVAS_SIZE, CANVAS_SIZE)
    if (tone !== 0) {
      ctx.globalAlpha = Math.abs(tone)
      ctx.fillStyle = tone < 0 ? COLORS.black : COLORS.white
      ctx.fillRect(0, 0, CANVAS_SIZE, CANVAS_SIZE)
      ctx.globalAlpha = 1
    }
  } else {
    ctx.fillStyle = COLORS[OPPOSITE[textColor]]
    ctx.fillRect(0, 0, CANVAS_SIZE, CANVAS_SIZE)
  }

  const box = CANVAS_SIZE - PADDING * 2
  const quoteeSize = Math.round(QUOTEE_FONT_SIZE * quoteeScale)
  const quoteeStep = quoteeSize * LINE_HEIGHT
  const quoteeLines = quotee.trim()
    ? wrapQuote(`— ${quotee.trim()}`, box, (line) => {
        ctx.font = fontString(font, quoteeSize)
        return ctx.measureText(line).width
      })
    : []
  const quoteeHeight = quoteeLines.length * quoteeStep
  const quoteeUnder = quoteeLines.length > 0 && quoteePlacement === 'under'
  const reserved = quoteeUnder ? QUOTEE_GAP + quoteeHeight : 0

  const fitted = fitQuote(text, {
    measure: (line, size) => {
      ctx.font = fontString(font, size)
      return ctx.measureText(line).width
    },
    maxWidth: box,
    maxHeight: box - reserved,
    maxSize: MAX_FONT_SIZE,
    minSize: MIN_FONT_SIZE,
    minUnwrappedSize: MIN_UNWRAPPED_FONT_SIZE,
    lineHeight: LINE_HEIGHT,
  })

  const { lines } = fitted
  const fontSize = Math.round(fitted.fontSize * textScale)
  const lineStep = fontSize * LINE_HEIGHT
  const quoteHeight = lines.length * lineStep
  const top = CANVAS_SIZE / 2 - (quoteHeight + reserved) / 2
  ctx.font = fontString(font, fontSize)
  ctx.fillStyle = COLORS[textColor]
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  lines.forEach((line, index) => {
    ctx.fillText(line, CANVAS_SIZE / 2, top + lineStep * (index + 0.5))
  })

  const quoteeTop = quoteeUnder
    ? top + quoteHeight + QUOTEE_GAP
    : CANVAS_SIZE - QUOTEE_BOTTOM_MARGIN - quoteeHeight
  ctx.font = fontString(font, quoteeSize)
  quoteeLines.forEach((line, index) => {
    ctx.fillText(line, CANVAS_SIZE / 2, quoteeTop + quoteeStep * (index + 0.5))
  })
  ctx.restore()
}

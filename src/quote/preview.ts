import {
  CANVAS_SIZE,
  drawQuote,
  fontString,
  type QuoteFont,
  type QuoteePlacement,
  type TextColor,
} from './render.ts'

export interface QuoteImageOptions {
  text: string
  font: QuoteFont
  textColor: TextColor
  backgroundSrc: string | null
  /** Tried when `backgroundSrc` fails to load or doesn't allow CORS. */
  backgroundFallbackSrc: string | null
  tone: number
  scale: number
  textScale: number
  quoteeScale: number
  quotee: string
  quoteePlacement: QuoteePlacement
}

const images = new Map<string, Promise<HTMLImageElement>>()

function loadImage(src: string): Promise<HTMLImageElement> {
  let image = images.get(src)
  if (!image) {
    image = new Promise((resolve, reject) => {
      const element = new Image()
      // Without CORS the canvas is tainted and can't be exported as a PNG.
      element.crossOrigin = 'anonymous'
      element.onload = () => resolve(element)
      element.onerror = () => reject(new Error(`Couldn't load ${src}`))
      element.src = src
    })
    image.catch(() => images.delete(src))
    images.set(src, image)
  }
  return image
}

/** Draws the quote image on an offscreen 1080x1080 canvas and returns it as a PNG. */
export async function renderQuotePng(options: QuoteImageOptions): Promise<Blob> {
  const { backgroundSrc, backgroundFallbackSrc, ...drawing } = options
  const loadBackground = async () => {
    if (!backgroundSrc) return null
    try {
      return await loadImage(backgroundSrc)
    } catch (error) {
      if (!backgroundFallbackSrc) throw error
      return loadImage(backgroundFallbackSrc)
    }
  }
  const [background] = await Promise.all([
    loadBackground(),
    document.fonts.load(fontString(options.font, 100), `${options.text} — ${options.quotee}`),
  ])

  const canvas = document.createElement('canvas')
  canvas.width = CANVAS_SIZE
  canvas.height = CANVAS_SIZE
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Canvas 2D is not supported')

  drawQuote(ctx, { ...drawing, background })

  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('PNG export failed'))), 'image/png')
  })
}

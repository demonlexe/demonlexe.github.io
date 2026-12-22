import { describe, expect, it, vi } from 'vitest'
import {
  CANVAS_SIZE,
  QUOTE_FONTS,
  coverCrop,
  drawQuote,
  fitQuote,
  fontString,
  wrapQuote,
} from './render.ts'

/** Every character is half the font size wide. */
const halfEm = (text: string, size: number) => text.length * size * 0.5

describe('QUOTE_FONTS', () => {
  it('offers six fonts with unique ids, including IM Fell Great Primer', () => {
    expect(QUOTE_FONTS).toHaveLength(6)
    expect(new Set(QUOTE_FONTS.map((font) => font.id)).size).toBe(6)
    expect(QUOTE_FONTS.map((font) => font.family)).toContain('IM Fell Great Primer')
  })
})

describe('fontString', () => {
  it('builds a canvas font shorthand with the family quoted', () => {
    expect(fontString({ id: 'x', label: 'X', family: 'Lora', weight: 400, style: 'italic' }, 48)).toBe(
      'italic 400 48px "Lora"',
    )
  })
})

describe('wrapQuote', () => {
  const measure = (text: string) => text.length

  it('keeps the line breaks the user typed, including blank lines', () => {
    expect(wrapQuote('one\n\ntwo', 100, measure)).toEqual(['one', '', 'two'])
  })

  it('wraps long lines at word boundaries', () => {
    expect(wrapQuote('the quick brown fox', 10, measure)).toEqual(['the quick', 'brown fox'])
  })

  it('collapses runs of spaces between words', () => {
    expect(wrapQuote('a    b', 100, measure)).toEqual(['a b'])
  })

  it('leaves a word longer than the width on its own line', () => {
    expect(wrapQuote('hi supercalifragilistic yo', 5, measure)).toEqual([
      'hi',
      'supercalifragilistic',
      'yo',
    ])
  })
})

describe('fitQuote', () => {
  it("keeps the user's own line breaks when they fit at a readable size", () => {
    const { fontSize, lines } = fitQuote('I love you to\nthe moon and back.', {
      measure: halfEm,
      maxWidth: 840,
      maxHeight: 840,
      maxSize: 110,
      minSize: 24,
      minUnwrappedSize: 60,
      lineHeight: 1.25,
    })
    expect(lines).toEqual(['I love you to', 'the moon and back.'])
    expect(fontSize).toBe(92)
  })

  it('wraps a line too long to fit unwrapped at a readable size', () => {
    const { lines } = fitQuote('a'.repeat(40) + ' ' + 'b'.repeat(40), {
      measure: halfEm,
      maxWidth: 840,
      maxHeight: 840,
      maxSize: 110,
      minSize: 24,
      minUnwrappedSize: 60,
      lineHeight: 1.25,
    })
    expect(lines).toEqual(['a'.repeat(40), 'b'.repeat(40)])
  })

  it('shrinks the font until a long quote fits vertically', () => {
    const text = Array.from({ length: 30 }, () => 'word').join(' ')
    const { fontSize, lines } = fitQuote(text, {
      measure: halfEm,
      maxWidth: 840,
      maxHeight: 840,
      maxSize: 110,
      minSize: 24,
      minUnwrappedSize: 60,
      lineHeight: 1.25,
    })
    expect(lines.length * fontSize * 1.25).toBeLessThanOrEqual(840)
    for (const line of lines) expect(halfEm(line, fontSize)).toBeLessThanOrEqual(840)
    expect(fontSize).toBeLessThan(110)
  })

  it('never goes below the minimum size', () => {
    const { fontSize } = fitQuote('x'.repeat(2000), {
      measure: halfEm,
      maxWidth: 100,
      maxHeight: 100,
      maxSize: 110,
      minSize: 24,
      minUnwrappedSize: 60,
      lineHeight: 1.25,
    })
    expect(fontSize).toBe(24)
  })
})

describe('coverCrop', () => {
  it('crops the middle of a portrait image to a square', () => {
    expect(coverCrop(600, 800)).toEqual({ sx: 0, sy: 100, sw: 600, sh: 600 })
  })

  it('crops the middle of a landscape image to a square', () => {
    expect(coverCrop(1600, 900)).toEqual({ sx: 350, sy: 0, sw: 900, sh: 900 })
  })

  it('zooms into the centre when scaled up', () => {
    expect(coverCrop(600, 800, 2)).toEqual({ sx: 150, sy: 250, sw: 300, sh: 300 })
  })
})

function fakeContext() {
  return {
    font: '',
    fillStyle: '',
    globalAlpha: 1,
    textAlign: 'start',
    textBaseline: 'alphabetic',
    fillRect: vi.fn(),
    drawImage: vi.fn(),
    fillText: vi.fn(),
    measureText: vi.fn((text: string) => {
      const size = Number(/(\d+)px/.exec(ctx.font)?.[1] ?? 10)
      return { width: halfEm(text, size) }
    }),
    save: vi.fn(),
    restore: vi.fn(),
  }
}
let ctx = fakeContext()

describe('drawQuote', () => {
  const font = QUOTE_FONTS[0]
  const image = { width: 600, height: 800 } as unknown as HTMLImageElement

  /** Draws, recording each fillRect's colour and alpha. */
  function draw(overrides: Partial<Parameters<typeof drawQuote>[1]> = {}) {
    ctx = fakeContext()
    const fills: [string, number][] = []
    ctx.fillRect.mockImplementation(() => fills.push([ctx.fillStyle, ctx.globalAlpha]))
    drawQuote(ctx as unknown as CanvasRenderingContext2D, {
      text: 'I love you to\nthe moon and back.',
      font,
      textColor: 'white',
      background: image,
      tone: 0,
      scale: 1,
      textScale: 1,
      quoteeScale: 1,
      quotee: '',
      quoteePlacement: 'under',
      ...overrides,
    })
    return Object.assign(ctx, { fills })
  }

  it('draws the photo cover-cropped across the whole square at full strength', () => {
    const c = draw()
    expect(c.drawImage).toHaveBeenCalledWith(image, 0, 100, 600, 600, 0, 0, CANVAS_SIZE, CANVAS_SIZE)
    expect(c.fills).toEqual([])
  })

  it('zooms the photo by the chosen scale', () => {
    expect(draw({ scale: 2 }).drawImage).toHaveBeenCalledWith(
      image, 150, 250, 300, 300, 0, 0, CANVAS_SIZE, CANVAS_SIZE,
    )
  })

  it('fades the photo towards black for a negative tone', () => {
    const c = draw({ tone: -0.4 })
    expect(c.fills).toEqual([['#000000', 0.4]])
    expect(c.fillRect).toHaveBeenCalledWith(0, 0, CANVAS_SIZE, CANVAS_SIZE)
  })

  it('fades the photo towards white for a positive tone', () => {
    expect(draw({ tone: 0.25 }).fills).toEqual([['#ffffff', 0.25]])
  })

  it('fills with the opposite of the text colour when there is no photo', () => {
    expect(draw({ background: null, textColor: 'white' }).fills).toEqual([['#000000', 1]])
    expect(draw({ background: null, textColor: 'black' }).fills).toEqual([['#ffffff', 1]])
  })

  it('draws each line centred horizontally, with the block centred vertically', () => {
    const c = draw()
    const calls = c.fillText.mock.calls
    expect(calls.map(([text]) => text)).toEqual(['I love you to', 'the moon and back.'])
    for (const [, x] of calls) expect(x).toBe(CANVAS_SIZE / 2)
    const ys = calls.map(([, , y]) => y as number)
    expect((ys[0] + ys[1]) / 2).toBeCloseTo(CANVAS_SIZE / 2)
    expect(c.textAlign).toBe('center')
    expect(c.textBaseline).toBe('middle')
  })

  it('draws nothing extra when the quotee is blank', () => {
    expect(draw({ quotee: '   ' }).fillText).toHaveBeenCalledTimes(2)
  })

  it('puts the quotee directly under the quote, centring quote and quotee together', () => {
    const calls = draw({ quotee: 'Jane Doe', quoteePlacement: 'under' }).fillText.mock.calls
    expect(calls.map(([text]) => text)).toEqual(['I love you to', 'the moon and back.', '— Jane Doe'])
    const [first, last, quotee] = calls.map(([, , y]) => y as number)
    expect(calls[2][1]).toBe(CANVAS_SIZE / 2)
    expect(quotee).toBeGreaterThan(last)
    expect(quotee - last).toBeLessThan(200)
    expect((first + quotee) / 2).toBeLessThan(CANVAS_SIZE / 2 + 40)
    expect((first + quotee) / 2).toBeGreaterThan(CANVAS_SIZE / 2 - 40)
  })

  it('puts the quotee at the bottom middle, leaving the quote centred', () => {
    const calls = draw({ quotee: 'Jane Doe', quoteePlacement: 'bottom' }).fillText.mock.calls
    const ys = calls.map(([, , y]) => y as number)
    expect(calls[2][0]).toBe('— Jane Doe')
    expect(calls[2][1]).toBe(CANVAS_SIZE / 2)
    expect(ys[2]).toBeGreaterThan(CANVAS_SIZE - 120)
    expect(ys[2]).toBeLessThan(CANVAS_SIZE)
    expect((ys[0] + ys[1]) / 2).toBeCloseTo(CANVAS_SIZE / 2)
  })

  it('scales the fitted quote size by the text size', () => {
    const fontAt = (textScale: number) => {
      const fonts: string[] = []
      ctx = fakeContext()
      ctx.fillText.mockImplementation(() => fonts.push(ctx.font))
      drawQuote(ctx as unknown as CanvasRenderingContext2D, {
        text: 'hi', font, textColor: 'white', background: null, tone: 0, scale: 1,
        textScale, quoteeScale: 1, quotee: '', quoteePlacement: 'under',
      })
      return fonts[0]
    }
    expect(fontAt(1)).toContain(' 110px ')
    expect(fontAt(1.2)).toContain(' 132px ')
    expect(fontAt(0.5)).toContain(' 55px ')
  })

  it('scales the quotee size on its own', () => {
    const quoteeFont = (quoteeScale: number, textScale = 1) => {
      const fonts: string[] = []
      ctx = fakeContext()
      ctx.fillText.mockImplementation(() => fonts.push(ctx.font))
      drawQuote(ctx as unknown as CanvasRenderingContext2D, {
        text: 'hi', font, textColor: 'white', background: null, tone: 0, scale: 1,
        textScale, quoteeScale, quotee: 'Jane', quoteePlacement: 'bottom',
      })
      return fonts[1]
    }
    expect(quoteeFont(1)).toContain(' 40px ')
    expect(quoteeFont(1.5)).toContain(' 60px ')
    expect(quoteeFont(1, 0.5)).toContain(' 40px ')
  })

  it('uses the chosen font and text colour at full opacity', () => {
    const states: [string, string, number][] = []
    ctx = fakeContext()
    ctx.fillText.mockImplementation(() => states.push([ctx.font, ctx.fillStyle, ctx.globalAlpha]))
    drawQuote(ctx as unknown as CanvasRenderingContext2D, {
      text: 'hi',
      font,
      textColor: 'black',
      background: image,
      tone: -0.3,
      scale: 1,
      textScale: 1,
      quoteeScale: 1,
      quotee: '',
      quoteePlacement: 'under',
    })
    const [fontValue, fill, alpha] = states[0]
    expect(fontValue).toContain(`"${font.family}"`)
    expect(fill).toBe('#000000')
    expect(alpha).toBe(1)
  })
})

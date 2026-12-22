import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { OpenverseError, searchOpenverse } from './openverse.ts'
import { renderQuotePng } from './preview.ts'
import QuotePage from './QuotePage.tsx'
import { QUOTE_FONTS } from './render.ts'

vi.mock('./preview.ts', () => ({
  renderQuotePng: vi.fn(),
}))

vi.mock('./openverse.ts', async (importOriginal) => ({
  ...(await importOriginal<typeof import('./openverse.ts')>()),
  searchOpenverse: vi.fn(),
}))

const render$ = vi.mocked(renderQuotePng)
const search$ = vi.mocked(searchOpenverse)

const photo = {
  id: 'abc',
  title: 'Crescent moon',
  pageUrl: 'https://www.flickr.com/photos/jane/1',
  creator: 'Jane Doe',
  creatorUrl: 'https://www.flickr.com/photos/jane',
  license: 'CC BY 2.0',
  licenseUrl: 'https://creativecommons.org/licenses/by/2.0/',
  thumb: 'https://api.openverse.org/v1/images/abc/thumb/',
  full: 'https://live.staticflickr.com/full.jpg',
}

function lastRender() {
  return render$.mock.calls.at(-1)![0]
}

describe('QuotePage', () => {
  let blobCount = 0

  beforeEach(() => {
    blobCount = 0
    render$.mockReset().mockResolvedValue(new Blob(['png'], { type: 'image/png' }))
    search$.mockReset().mockResolvedValue({ photos: [], hasMore: false })
    URL.createObjectURL = vi.fn(() => `blob:preview-${++blobCount}`)
    URL.revokeObjectURL = vi.fn()
    window.gtag = vi.fn()
  })

  afterEach(() => {
    delete window.gtag
  })

  async function renderPage() {
    const result = render(<QuotePage />)
    await waitFor(() => expect(render$).toHaveBeenCalled())
    return result
  }

  it('names the tool in the page heading', async () => {
    await renderPage()
    expect(
      screen.getByRole('heading', { level: 1, name: 'Instagram Quote Generator' }),
    ).toBeInTheDocument()
  })

  it('explains how to make an Instagram quote image in crawlable text', async () => {
    await renderPage()
    const section = screen.getByRole('region', { name: 'How to make an Instagram quote image' })
    expect(within(section).getByText(/1080 × 1080/)).toBeInTheDocument()
    expect(within(section).getAllByText(/free/i).length).toBeGreaterThan(0)
  })

  it('has a "Report an issue" link in the footer', async () => {
    await renderPage()
    const footer = screen.getByRole('contentinfo')
    expect(within(footer).getByRole('link', { name: 'Report an issue' })).toHaveAttribute(
      'href',
      'https://github.com/demonlexe/demonlexe.github.io/issues',
    )
  })

  it('has no empty navigation menu in the header', async () => {
    await renderPage()
    expect(screen.queryByRole('button', { name: 'Toggle navigation' })).not.toBeInTheDocument()
  })

  it('starts with the moon quote over the untinted moon photo, in white', async () => {
    await renderPage()

    expect(screen.getByRole('textbox', { name: 'Quote' })).toHaveValue(
      'I love you to\nthe moon and back.',
    )
    expect(lastRender()).toEqual({
      text: 'I love you to\nthe moon and back.',
      font: QUOTE_FONTS[0],
      textColor: 'white',
      backgroundSrc: '/quote/moon.png',
      backgroundFallbackSrc: null,
      tone: 0,
      scale: 1,
      textScale: 1,
      quoteeScale: 1,
      quotee: '',
      quoteePlacement: 'under',
    })
  })

  it('re-renders the preview as the quote is edited, keeping new lines', async () => {
    await renderPage()
    fireEvent.change(screen.getByRole('textbox', { name: 'Quote' }), {
      target: { value: 'line one\nline two' },
    })
    await waitFor(() => expect(lastRender().text).toBe('line one\nline two'))
  })

  it('offers six fonts under a "Font" label, each previewed in its own typeface', async () => {
    await renderPage()

    const group = screen.getByRole('group', { name: 'Font' })
    expect(within(group).getAllByRole('radio')).toHaveLength(6)
    for (const font of QUOTE_FONTS) {
      const option = within(group).getByRole('radio', { name: font.label })
      const label = group.querySelector(`label[for="${option.id}"]`) as HTMLElement
      expect(label.style.fontFamily).toContain(font.family)
    }
    expect(within(group).getByRole('radio', { name: QUOTE_FONTS[0].label })).toBeChecked()

    fireEvent.click(within(group).getByRole('radio', { name: QUOTE_FONTS[3].label }))
    await waitFor(() => expect(lastRender().font).toBe(QUOTE_FONTS[3]))
  })

  it('has an optional Quotee field, placed under the quote by default', async () => {
    await renderPage()

    const quotee = screen.getByRole('textbox', { name: /Quotee/ })
    expect(quotee).toHaveValue('')
    expect(quotee).not.toBeRequired()
    fireEvent.change(quotee, { target: { value: 'Jane Doe' } })
    await waitFor(() => expect(lastRender().quotee).toBe('Jane Doe'))

    const group = screen.getByRole('group', { name: 'Quotee placement' })
    expect(within(group).getByRole('radio', { name: 'Under' })).toBeChecked()
    fireEvent.click(within(group).getByRole('radio', { name: 'Bottom' }))
    await waitFor(() => expect(lastRender().quoteePlacement).toBe('bottom'))
  })

  it('lets the user pick black or white text', async () => {
    await renderPage()

    const group = screen.getByRole('group', { name: 'Text color' })
    expect(within(group).getByRole('radio', { name: 'White' })).toBeChecked()
    fireEvent.click(within(group).getByRole('radio', { name: 'Black' }))
    await waitFor(() => expect(lastRender().textColor).toBe('black'))
  })

  it('tones the background from black to white with a slider, the photo in the middle', async () => {
    await renderPage()

    const slider = screen.getByRole('slider', { name: /Background tone/ })
    expect(slider).toHaveAttribute('min', '-1')
    expect(slider).toHaveAttribute('max', '1')
    expect(slider).toHaveValue('0')
    expect(screen.getByText('Original photo')).toBeInTheDocument()

    fireEvent.change(slider, { target: { value: '-0.35' } })
    await waitFor(() => expect(lastRender().tone).toBe(-0.35))
    expect(screen.getByText('35% black')).toBeInTheDocument()

    fireEvent.change(slider, { target: { value: '1' } })
    await waitFor(() => expect(lastRender().tone).toBe(1))
    expect(screen.getByText('100% white')).toBeInTheDocument()
  })

  it('zooms the background from 1x to 3x with a scale slider', async () => {
    await renderPage()

    const slider = screen.getByRole('slider', { name: /Background scale/ })
    expect(slider).toHaveAttribute('min', '1')
    expect(slider).toHaveAttribute('max', '3')
    expect(slider).toHaveValue('1')
    expect(screen.getByText('1.00×')).toBeInTheDocument()

    fireEvent.change(slider, { target: { value: '1.5' } })
    await waitFor(() => expect(lastRender().scale).toBe(1.5))
    expect(screen.getByText('1.50×')).toBeInTheDocument()
  })

  it('scales the quote text size from 50% to 125%', async () => {
    await renderPage()

    const slider = screen.getByRole('slider', { name: /Text size/ })
    expect(slider).toHaveAttribute('min', '0.5')
    expect(slider).toHaveAttribute('max', '1.25')
    expect(slider).toHaveValue('1')

    fireEvent.change(slider, { target: { value: '0.8' } })
    await waitFor(() => expect(lastRender().textScale).toBe(0.8))
    expect(screen.getByText('80%')).toBeInTheDocument()
  })

  it('scales the quotee size separately, from 50% to 200%', async () => {
    await renderPage()

    const slider = screen.getByRole('slider', { name: /Quotee size/ })
    expect(slider).toHaveAttribute('min', '0.5')
    expect(slider).toHaveAttribute('max', '2')
    expect(slider).toHaveValue('1')

    fireEvent.change(slider, { target: { value: '1.5' } })
    await waitFor(() => expect(lastRender().quoteeScale).toBe(1.5))
    expect(lastRender().textScale).toBe(1)
    expect(screen.getByText('150%')).toBeInTheDocument()
  })

  it('puts text size, quotee size and text color side by side in one row', async () => {
    await renderPage()

    const cells = [
      screen.getByRole('slider', { name: /Text size/ }),
      screen.getByRole('slider', { name: /Quotee size/ }),
      screen.getByRole('group', { name: 'Text color' }),
    ].map((element) => element.closest('[class*="col-"]'))
    expect(new Set(cells).size).toBe(3)
    for (const cell of cells) {
      expect(cell!.parentElement).toBe(cells[0]!.parentElement)
      expect(cell!.parentElement).toHaveClass('row')
    }
  })

  it('puts the tone and scale sliders side by side in one row, each half width', async () => {
    await renderPage()

    const tone = screen.getByRole('slider', { name: /Background tone/ }).closest('.col-6')
    const scale = screen.getByRole('slider', { name: /Background scale/ }).closest('.col-6')
    expect(tone).not.toBeNull()
    expect(scale).not.toBeNull()
    expect(tone).not.toBe(scale)
    expect(tone!.parentElement).toBe(scale!.parentElement)
    expect(tone!.parentElement).toHaveClass('row')
  })

  it('shows the rendered PNG as an <img> so it can be right-click copied', async () => {
    await renderPage()

    const preview = await screen.findByRole('img', { name: 'Quote image preview' })
    expect(preview.tagName).toBe('IMG')
    await waitFor(() => expect(preview).toHaveAttribute('src', expect.stringMatching(/^blob:preview-/)))
  })

  it('has a Download link under the preview that saves the same PNG', async () => {
    await renderPage()

    const preview = await screen.findByRole('img', { name: 'Quote image preview' })
    const download = screen.getByRole('link', { name: 'Download' })
    await waitFor(() => expect(download).toHaveAttribute('href', preview.getAttribute('src')))
    expect(download).toHaveAttribute('download', 'instagram-quote.png')
    expect(preview.compareDocumentPosition(download) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  })

  it('frees the previous preview URL when a new one is rendered', async () => {
    await renderPage()
    await screen.findByRole('img', { name: 'Quote image preview' })
    fireEvent.change(screen.getByRole('textbox', { name: 'Quote' }), { target: { value: 'new' } })
    await waitFor(() => expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:preview-1'))
  })

  describe('background photo', () => {
    async function searchFor(term: string) {
      fireEvent.change(screen.getByRole('searchbox', { name: 'Search photos' }), {
        target: { value: term },
      })
      fireEvent.click(screen.getByRole('button', { name: 'Search' }))
    }

    it('prefills and runs a "moon" search on load, keeping the built-in moon background', async () => {
      search$.mockResolvedValue({ photos: [photo], hasMore: false })
      await renderPage()

      expect(screen.getByRole('searchbox', { name: 'Search photos' })).toHaveValue('moon')
      expect(search$).toHaveBeenCalledWith('moon', { page: 1 })
      const result = await screen.findByRole('button', { name: /Crescent moon/ })
      expect(result).toHaveAttribute('aria-pressed', 'false')
      expect(lastRender().backgroundSrc).toBe('/quote/moon.png')
      expect(screen.queryByTestId('photo-credit')).not.toBeInTheDocument()
    })

    it('has an "Add API key" button in the Background photo header', async () => {
      await renderPage()
      const header = screen.getByText('Background photo').parentElement!
      expect(within(header).getByRole('button', { name: 'Add API key' })).toBeInTheDocument()
    })

    it('has no separate link to switch back to the moon photo', async () => {
      search$.mockResolvedValue({ photos: [photo], hasMore: false })
      await renderPage()
      fireEvent.click(await screen.findByRole('button', { name: /Crescent moon/ }))
      await waitFor(() => expect(lastRender().backgroundSrc).toBe(photo.full))
      expect(screen.queryByRole('button', { name: /moon photo/i })).not.toBeInTheDocument()
    })

    it('stays quiet when the initial search fails', async () => {
      search$.mockRejectedValue(new Error('offline'))
      await renderPage()
      await waitFor(() => expect(search$).toHaveBeenCalled())
      expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    })

    it('searches Openverse with no API key and uses the picked photo, with credit', async () => {
      await renderPage()
      search$.mockResolvedValue({ photos: [photo], hasMore: false })
      expect(screen.queryByLabelText(/API key/)).not.toBeInTheDocument()

      await searchFor('moon')
      const result = await screen.findByRole('button', { name: 'Use “Crescent moon” by Jane Doe' })
      expect(search$).toHaveBeenCalledWith('moon', { page: 1 })
      expect(within(result).getByRole('img')).toHaveAttribute('src', photo.thumb)

      await act(async () => fireEvent.click(result))
      await waitFor(() => expect(lastRender().backgroundSrc).toBe(photo.full))
      expect(lastRender().backgroundFallbackSrc).toBe(photo.thumb)

      const credit = screen.getByTestId('photo-credit')
      expect(within(credit).getByRole('link', { name: 'Crescent moon' })).toHaveAttribute(
        'href',
        photo.pageUrl,
      )
      expect(within(credit).getByRole('link', { name: 'Jane Doe' })).toHaveAttribute(
        'href',
        photo.creatorUrl,
      )
      expect(within(credit).getByRole('link', { name: 'CC BY 2.0' })).toHaveAttribute(
        'href',
        photo.licenseUrl,
      )
    })

    it('falls back to the original image when a thumbnail fails to load', async () => {
      search$.mockResolvedValue({ photos: [photo], hasMore: false })
      await renderPage()

      const thumb = within(
        await screen.findByRole('button', { name: /Crescent moon/ }),
      ).getByRole('img')
      fireEvent.error(thumb)
      expect(thumb).toHaveAttribute('src', photo.full)
    })

    it('explains that search only finds public-domain photos that need no credit', async () => {
      await renderPage()
      expect(screen.getByRole('link', { name: 'Openverse' })).toHaveAttribute(
        'href',
        'https://openverse.org',
      )
      expect(screen.getByText(/no credit required/i)).toBeInTheDocument()
    })

    it('loads the next page of results on demand', async () => {
      await renderPage()
      search$
        .mockResolvedValueOnce({ photos: [photo], hasMore: true })
        .mockResolvedValueOnce({ photos: [{ ...photo, id: 'def', creator: 'Sam' }], hasMore: false })

      await searchFor('stars')
      fireEvent.click(await screen.findByRole('button', { name: 'Load more' }))

      await screen.findByRole('button', { name: /by Sam/ })
      expect(search$).toHaveBeenLastCalledWith('stars', { page: 2 })
      expect(screen.queryByRole('button', { name: 'Load more' })).not.toBeInTheDocument()
    })

    it('explains when Openverse is rate limiting searches', async () => {
      await renderPage()
      search$.mockRejectedValue(new OpenverseError('Too many requests', true))
      await searchFor('moon')
      expect(await screen.findByRole('alert')).toHaveTextContent(/too many searches/i)
    })

    it('uses an uploaded photo as the background, without a credit', async () => {
      await renderPage()
      const file = new File(['img'], 'me.jpg', { type: 'image/jpeg' })

      fireEvent.change(screen.getByLabelText('Upload your own photo'), { target: { files: [file] } })

      await waitFor(() => expect(lastRender().backgroundSrc).toMatch(/^blob:preview-/))
      expect(URL.createObjectURL).toHaveBeenCalledWith(file)
      expect(lastRender().backgroundFallbackSrc).toBeNull()
      expect(screen.queryByTestId('photo-credit')).not.toBeInTheDocument()
    })

    it('shows a spinner over the preview while a new background loads', async () => {
      await renderPage()
      await screen.findByRole('img', { name: 'Quote image preview' })
      expect(screen.queryByRole('status', { name: 'Loading background' })).not.toBeInTheDocument()

      let finish: (blob: Blob) => void = () => {}
      render$.mockImplementationOnce(() => new Promise((resolve) => (finish = resolve)))
      const file = new File(['img'], 'me.jpg', { type: 'image/jpeg' })
      fireEvent.change(screen.getByLabelText('Upload your own photo'), { target: { files: [file] } })

      expect(await screen.findByRole('status', { name: 'Loading background' })).toBeInTheDocument()
      expect(screen.getByRole('img', { name: 'Quote image preview' })).toBeInTheDocument()

      await act(async () => finish(new Blob(['png'], { type: 'image/png' })))
      expect(screen.queryByRole('status', { name: 'Loading background' })).not.toBeInTheDocument()
    })

    it('does not show the background spinner for text-only changes', async () => {
      await renderPage()
      await screen.findByRole('img', { name: 'Quote image preview' })

      render$.mockImplementationOnce(() => new Promise(() => {}))
      fireEvent.change(screen.getByRole('textbox', { name: 'Quote' }), { target: { value: 'new' } })
      await waitFor(() => expect(lastRender().text).toBe('new'))
      expect(screen.queryByRole('status', { name: 'Loading background' })).not.toBeInTheDocument()
    })
  })
})

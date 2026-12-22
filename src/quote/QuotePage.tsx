import { type ChangeEvent, useEffect, useRef, useState } from 'react'
import Col from 'react-bootstrap/Col'
import Container from 'react-bootstrap/Container'
import Form from 'react-bootstrap/Form'
import Row from 'react-bootstrap/Row'
import Spinner from 'react-bootstrap/Spinner'
import ToggleButton from 'react-bootstrap/ToggleButton'
import ToggleButtonGroup from 'react-bootstrap/ToggleButtonGroup'
import { trackEvent } from '../analytics.ts'
import Footer from '../components/Footer.tsx'
import SiteHeader from '../components/SiteHeader.tsx'
import type { StockPhoto } from './openverse.ts'
import OpenverseKeySettings from './OpenverseKeySettings.tsx'
import PhotoSearch from './PhotoSearch.tsx'
import { renderQuotePng } from './preview.ts'
import { QUOTE_FONTS, type QuoteePlacement, type TextColor } from './render.ts'

const DEFAULT_QUOTE = 'I love you to\nthe moon and back.'
const DEFAULT_BACKGROUND = `${import.meta.env.BASE_URL}quote/moon.png`
const TEXT_COLORS: readonly { value: TextColor; label: string }[] = [
  { value: 'black', label: 'Black' },
  { value: 'white', label: 'White' },
]

interface Background {
  src: string
  fallbackSrc: string | null
  /** Set for search results; null for the moon photo and uploads. */
  photo: StockPhoto | null
}

const MOON_BACKGROUND: Background = { src: DEFAULT_BACKGROUND, fallbackSrc: null, photo: null }

function toneLabel(tone: number): string {
  if (tone === 0) return 'Original photo'
  return `${Math.round(Math.abs(tone) * 100)}% ${tone < 0 ? 'black' : 'white'}`
}

const percent = (value: number) => `${Math.round(value * 100)}%`

interface SliderFieldProps {
  id: string
  label: string
  value: number
  /** Current value as shown next to the label. */
  display: string
  min: number
  max: number
  step: number
  onChange: (value: number) => void
  className?: string
  /** Captions under each end of the track. */
  ends?: [string, string]
}

function SliderField({ id, label, value, display, min, max, step, onChange, className, ends }: SliderFieldProps) {
  return (
    <Form.Group controlId={id}>
      <div className="d-flex justify-content-between gap-2">
        <Form.Label className="quote-label">{label}</Form.Label>
        <output htmlFor={id} className="small text-secondary">
          {display}
        </output>
      </div>
      <Form.Range
        className={className}
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
      />
      {ends && (
        <div className="d-flex justify-content-between small text-secondary" aria-hidden="true">
          <span>{ends[0]}</span>
          <span>{ends[1]}</span>
        </div>
      )}
    </Form.Group>
  )
}

const QUOTEE_PLACEMENTS: readonly { value: QuoteePlacement; label: string }[] = [
  { value: 'under', label: 'Under' },
  { value: 'bottom', label: 'Bottom' },
]

function QuotePage() {
  const [text, setText] = useState(DEFAULT_QUOTE)
  const [fontId, setFontId] = useState(QUOTE_FONTS[0].id)
  const [textColor, setTextColor] = useState<TextColor>('white')
  const [tone, setTone] = useState(0)
  const [scale, setScale] = useState(1)
  const [textScale, setTextScale] = useState(1)
  const [quoteeScale, setQuoteeScale] = useState(1)
  const [quotee, setQuotee] = useState('')
  const [quoteePlacement, setQuoteePlacement] = useState<QuoteePlacement>('under')
  const [background, setBackground] = useState(MOON_BACKGROUND)
  const uploadUrlRef = useRef<string | null>(null)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const [previewFailed, setPreviewFailed] = useState(false)
  const [renderedSrc, setRenderedSrc] = useState<string | null>(null)
  const previewUrlRef = useRef<string | null>(null)

  const font = QUOTE_FONTS.find((option) => option.id === fontId) ?? QUOTE_FONTS[0]
  const { photo } = background

  useEffect(() => {
    let cancelled = false
    const src = background.src
    renderQuotePng({
      text,
      font,
      textColor,
      backgroundSrc: background.src,
      backgroundFallbackSrc: background.fallbackSrc,
      tone,
      scale,
      textScale,
      quoteeScale,
      quotee,
      quoteePlacement,
    })
      .then((blob) => {
        if (cancelled) return
        if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current)
        previewUrlRef.current = URL.createObjectURL(blob)
        setPreviewUrl(previewUrlRef.current)
        setRenderedSrc(src)
        setPreviewFailed(false)
      })
      .catch(() => {
        if (!cancelled) setPreviewFailed(true)
      })
    return () => {
      cancelled = true
    }
  }, [text, font, textColor, background, tone, scale, textScale, quoteeScale, quotee, quoteePlacement])

  const loadingBackground = previewUrl !== null && renderedSrc !== background.src && !previewFailed

  function changeBackground(next: Background) {
    if (uploadUrlRef.current && uploadUrlRef.current !== next.src) {
      URL.revokeObjectURL(uploadUrlRef.current)
      uploadUrlRef.current = null
    }
    setBackground(next)
  }

  function pickPhoto(next: StockPhoto) {
    changeBackground({ src: next.full, fallbackSrc: next.thumb, photo: next })
  }

  function uploadPhoto(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    if (!file) return
    const src = URL.createObjectURL(file)
    changeBackground({ src, fallbackSrc: null, photo: null })
    uploadUrlRef.current = src
    event.target.value = ''
  }

  return (
    <div className="d-flex flex-column min-vh-100">
      <SiteHeader brand="DemonLexe Tools" brandHref="#tool" brandClassName="fs-4" links={[]} />

      <main className="flex-grow-1">
        <section id="tool" aria-labelledby="tool-heading" className="py-5">
          <Container>
            <h1 id="tool-heading" className="mb-2">
              Instagram Quote Generator
            </h1>
            <p className="quote-intro mb-4">
              Type a quote, pick a font and a background photo, and download a 1080&times;1080
              image ready to post.
            </p>

            <Row className="g-4 align-items-start">
              <Col lg={{ span: 6, order: 2 }} className="quote-preview-col">
                <div className="quote-preview">
                  {previewUrl ? (
                    <img src={previewUrl} alt="Quote image preview" className="quote-preview__image" />
                  ) : (
                    <div className="quote-preview__placeholder">Rendering preview&hellip;</div>
                  )}
                  {loadingBackground && (
                    <div className="quote-preview__loading">
                      <Spinner animation="border" variant="light" role="status" aria-label="Loading background" />
                    </div>
                  )}
                </div>
                {previewFailed && (
                  <p className="small text-danger mt-2 mb-0" role="status">
                    Couldn&apos;t load that background photo. Try another one.
                  </p>
                )}
                <div className="d-flex flex-wrap align-items-center gap-3 mt-3">
                  <a
                    className={`btn btn-primary quote-download${previewUrl ? '' : ' disabled'}`}
                    href={previewUrl ?? undefined}
                    download="instagram-quote.png"
                    aria-disabled={!previewUrl}
                    onClick={() =>
                      trackEvent('download_quote_image', { font: font.id, text_color: textColor })
                    }
                  >
                    Download
                  </a>
                  <span className="small text-secondary">
                    Or right-click the image to copy it.
                  </span>
                </div>
                {photo && (
                  <p className="small text-secondary mt-2 mb-0" data-testid="photo-credit">
                    <a href={photo.pageUrl} target="_blank" rel="noreferrer">
                      {photo.title}
                    </a>{' '}
                    by{' '}
                    {photo.creatorUrl ? (
                      <a href={photo.creatorUrl} target="_blank" rel="noreferrer">
                        {photo.creator}
                      </a>
                    ) : (
                      photo.creator
                    )}
                    ,{' '}
                    <a href={photo.licenseUrl} target="_blank" rel="noreferrer">
                      {photo.license}
                    </a>
                  </p>
                )}
              </Col>

              <Col lg={{ span: 6, order: 1 }}>
                <Form.Group className="mb-4" controlId="quote-text">
                  <Form.Label className="quote-label">Quote</Form.Label>
                  <Form.Control
                    as="textarea"
                    rows={5}
                    className="quote-textbox quote-input"
                    value={text}
                    onChange={(event) => setText(event.target.value)}
                  />
                </Form.Group>

                <div className="mb-4">
                  <Form.Label htmlFor="quote-quotee" className="quote-label">
                    Quotee <span className="fw-normal text-secondary small">(optional)</span>
                  </Form.Label>
                  <div className="d-flex flex-wrap gap-2">
                    <Form.Control
                      id="quote-quotee"
                      className="quote-textbox quote-quotee-input"
                      placeholder="Who said it?"
                      value={quotee}
                      onChange={(event) => setQuotee(event.target.value)}
                    />
                    <ToggleButtonGroup
                      type="radio"
                      name="quote-quotee-placement"
                      aria-label="Quotee placement"
                      value={quoteePlacement}
                      onChange={(next: QuoteePlacement) => setQuoteePlacement(next)}
                    >
                      {QUOTEE_PLACEMENTS.map((option) => (
                        <ToggleButton
                          key={option.value}
                          id={`quote-quotee-${option.value}`}
                          value={option.value}
                          variant="outline-dark"
                          className="quote-choice"
                        >
                          {option.label}
                        </ToggleButton>
                      ))}
                    </ToggleButtonGroup>
                  </div>
                </div>

                <div className="mb-4">
                  <div id="quote-font-label" className="quote-label mb-2">
                    Font
                  </div>
                  <ToggleButtonGroup
                    type="radio"
                    name="quote-font"
                    aria-labelledby="quote-font-label"
                    className="quote-font-grid"
                    value={font.id}
                    onChange={(next: string) => setFontId(next)}
                  >
                    {QUOTE_FONTS.map((option) => (
                      <ToggleButton
                        key={option.id}
                        id={`quote-font-${option.id}`}
                        value={option.id}
                        variant="outline-dark"
                        className="quote-font-option"
                        style={{
                          fontFamily: `"${option.family}"`,
                          fontWeight: option.weight,
                          fontStyle: option.style,
                        }}
                      >
                        {option.label}
                      </ToggleButton>
                    ))}
                  </ToggleButtonGroup>
                </div>

                <Row className="mb-4 g-3 align-items-start">
                  <Col xs={6} md={4}>
                    <SliderField
                      id="quote-text-size"
                      label="Text size"
                      value={textScale}
                      display={percent(textScale)}
                      min={0.5}
                      max={1.25}
                      step={0.05}
                      onChange={setTextScale}
                    />
                  </Col>
                  <Col xs={6} md={4}>
                    <SliderField
                      id="quote-quotee-size"
                      label="Quotee size"
                      value={quoteeScale}
                      display={percent(quoteeScale)}
                      min={0.5}
                      max={2}
                      step={0.05}
                      onChange={setQuoteeScale}
                    />
                  </Col>
                  <Col xs={12} md={4}>
                    <div id="quote-color-label" className="quote-label mb-2">
                      Text color
                    </div>
                    <ToggleButtonGroup
                      type="radio"
                      name="quote-color"
                      aria-labelledby="quote-color-label"
                      value={textColor}
                      onChange={(next: TextColor) => setTextColor(next)}
                    >
                      {TEXT_COLORS.map((option) => (
                        <ToggleButton
                          key={option.value}
                          id={`quote-color-${option.value}`}
                          value={option.value}
                          variant="outline-dark"
                          className="quote-choice quote-color-option"
                        >
                          <span
                            aria-hidden="true"
                            className={`quote-swatch quote-swatch--${option.value}`}
                          />
                          {option.label}
                        </ToggleButton>
                      ))}
                    </ToggleButtonGroup>
                  </Col>
                </Row>

                <Row className="mb-4 g-3">
                  <Col xs={6}>
                    <SliderField
                      id="quote-tone"
                      label="Background tone"
                      value={tone}
                      display={toneLabel(tone)}
                      min={-1}
                      max={1}
                      step={0.05}
                      onChange={setTone}
                      className="quote-tone-range"
                      ends={['Darker', 'Lighter']}
                    />
                  </Col>
                  <Col xs={6}>
                    <SliderField
                      id="quote-scale"
                      label="Background scale"
                      value={scale}
                      display={`${scale.toFixed(2)}×`}
                      min={1}
                      max={3}
                      step={0.05}
                      onChange={setScale}
                      ends={['Fit', 'Zoomed']}
                    />
                  </Col>
                </Row>

                <div>
                  <div className="d-flex justify-content-between align-items-center gap-2 mb-2">
                    <div className="quote-label">Background photo</div>
                    <OpenverseKeySettings />
                  </div>
                  <PhotoSearch
                    selectedId={photo?.id ?? null}
                    onPick={pickPhoto}
                    initialQuery="moon"
                  />
                  <Form.Group controlId="quote-upload" className="mt-3">
                    <Form.Label className="small mb-1">Upload your own photo</Form.Label>
                    <Form.Control
                      type="file"
                      accept="image/*"
                      className="quote-textbox"
                      onChange={uploadPhoto}
                    />
                  </Form.Group>
                </div>
              </Col>
            </Row>
          </Container>
        </section>

        <section id="how-it-works" aria-labelledby="how-heading" className="pb-5">
          <Container>
            <div className="quote-intro">
              <h2 id="how-heading" className="h4">
                How to make an Instagram quote image
              </h2>
              <ol>
                <li>Type or paste your quote. Line breaks are kept exactly as you type them.</li>
                <li>Add who said it, if you like, under the quote or at the bottom of the image.</li>
                <li>Pick one of six fonts, black or white text, and adjust the text size.</li>
                <li>
                  Search free public-domain photos for a background, or upload your own. Darken,
                  lighten, or zoom the photo so the quote stands out.
                </li>
                <li>
                  Download the 1080 × 1080 PNG, the size Instagram uses for square posts, or
                  right-click the preview to copy it.
                </li>
              </ol>
              <p className="mb-0">
                The quote maker is free, with no sign-up and no watermark. :) It&apos;s on the house!
                Everything runs in your browser, so your quotes and uploaded photos never leave your
                device. Search results are CC0 or public domain, so you don&apos;t need to credit the
                photographer.
              </p>
            </div>
          </Container>
        </section>
      </main>

      <Footer title="Instagram Quote Generator" showReportIssue />
    </div>
  )
}

export default QuotePage

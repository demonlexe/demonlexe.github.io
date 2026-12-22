import { type FormEvent, useEffect, useState } from 'react'
import Alert from 'react-bootstrap/Alert'
import Button from 'react-bootstrap/Button'
import Form from 'react-bootstrap/Form'
import InputGroup from 'react-bootstrap/InputGroup'
import { trackEvent } from '../analytics.ts'
import { OpenverseError, searchOpenverse, type StockPhoto } from './openverse.ts'

interface PhotoSearchProps {
  selectedId: string | null
  onPick: (photo: StockPhoto) => void
  /** Searched as soon as the picker mounts; failures are silent. */
  initialQuery?: string
}

function PhotoSearch({ selectedId, onPick, initialQuery = '' }: PhotoSearchProps) {
  const [query, setQuery] = useState(initialQuery)
  const [searchedQuery, setSearchedQuery] = useState('')
  const [photos, setPhotos] = useState<StockPhoto[]>([])
  const [page, setPage] = useState(1)
  const [hasMore, setHasMore] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!initialQuery) return
    let ignore = false
    searchOpenverse(initialQuery, { page: 1 })
      .then((result) => {
        if (ignore) return
        setPhotos(result.photos)
        setPage(1)
        setHasMore(result.hasMore)
        setSearchedQuery(initialQuery)
      })
      .catch(() => {})
    return () => {
      ignore = true
    }
  }, [initialQuery])

  async function load(term: string, nextPage: number) {
    setLoading(true)
    setError(null)
    try {
      const result = await searchOpenverse(term, { page: nextPage })
      setPhotos((current) => (nextPage === 1 ? result.photos : [...current, ...result.photos]))
      setPage(nextPage)
      setHasMore(result.hasMore)
      setSearchedQuery(term)
    } catch (caught) {
      setError(
        caught instanceof OpenverseError && caught.rateLimited
          ? 'Openverse has had too many searches from this browser. Wait a minute and try again.'
          : "Couldn't reach Openverse. Check your connection and try again.",
      )
    } finally {
      setLoading(false)
    }
  }

  function search(event: FormEvent) {
    event.preventDefault()
    const term = query.trim()
    if (!term) return
    trackEvent('search', { search_term: term })
    void load(term, 1)
  }

  return (
    <div>
      <Form onSubmit={search} role="search">
        <InputGroup>
          <Form.Control
            type="search"
            aria-label="Search photos"
            placeholder="Search photos, e.g. ocean, flowers, city"
            className="quote-textbox"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
          <Button type="submit" variant="dark" disabled={loading || !query.trim()}>
            Search
          </Button>
        </InputGroup>
      </Form>

      {error && (
        <Alert variant="warning" className="py-2 small mt-3 mb-0" role="alert">
          {error}
        </Alert>
      )}

      {photos.length > 0 && (
        <ul className="quote-photo-grid list-unstyled mt-3 mb-0" aria-label="Photo results">
          {photos.map((photo) => (
            <li key={photo.id}>
              <button
                type="button"
                className="quote-photo-option"
                aria-label={`Use “${photo.title}” by ${photo.creator}`}
                aria-pressed={photo.id === selectedId}
                onClick={() => onPick(photo)}
              >
                <img
                  src={photo.thumb}
                  alt={photo.title}
                  loading="lazy"
                  onError={(event) => {
                    if (event.currentTarget.src !== photo.full) event.currentTarget.src = photo.full
                  }}
                />
              </button>
            </li>
          ))}
        </ul>
      )}
      {searchedQuery && photos.length === 0 && !loading && !error && (
        <p className="small text-secondary mt-3 mb-0">No photos found for “{searchedQuery}”.</p>
      )}
      {hasMore && (
        <Button
          variant="outline-dark"
          className="quote-load-more mt-3 w-100 py-2"
          disabled={loading}
          onClick={() => void load(searchedQuery, page + 1)}
        >
          Load more
        </Button>
      )}

      <p className="small text-secondary mt-3 mb-0">
        Public-domain photos (CC0 and Public Domain Mark) from{' '}
        <a href="https://openverse.org" target="_blank" rel="noreferrer">
          Openverse
        </a>
        , so no credit required.
      </p>
    </div>
  )
}

export default PhotoSearch

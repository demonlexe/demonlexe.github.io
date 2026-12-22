import { type FormEvent, useState } from 'react'
import Alert from 'react-bootstrap/Alert'
import Button from 'react-bootstrap/Button'
import Form from 'react-bootstrap/Form'
import Modal from 'react-bootstrap/Modal'
import Spinner from 'react-bootstrap/Spinner'
import { OpenverseKeyError, removeOpenverseKey, savedOpenverseKey, saveOpenverseKey } from './openverseAuth.ts'

const DOCS_URL = 'https://api.openverse.org/v1/#tag/auth'
const REGISTER_COMMAND = `curl -X POST https://api.openverse.org/v1/auth_tokens/register/ \\
  -H "Content-Type: application/json" \\
  -d '{"name": "My quote maker", "description": "Quote images", "email": "you@example.com"}'`

function OpenverseKeySettings() {
  const [saved, setSaved] = useState(savedOpenverseKey)
  const [show, setShow] = useState(false)
  const [clientId, setClientId] = useState('')
  const [clientSecret, setClientSecret] = useState('')
  const [remember, setRemember] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  function open() {
    setClientId('')
    setClientSecret('')
    setRemember(saved?.remembered ?? true)
    setError(null)
    setShow(true)
  }

  async function save(event: FormEvent) {
    event.preventDefault()
    setSaving(true)
    setError(null)
    try {
      await saveOpenverseKey({ clientId: clientId.trim(), clientSecret: clientSecret.trim() }, { remember })
      setSaved(savedOpenverseKey())
      setShow(false)
    } catch (caught) {
      setError(
        caught instanceof OpenverseKeyError && caught.reason === 'rejected'
          ? "Openverse didn't accept that client ID and secret. Check them, and make sure you clicked the verification link in Openverse's email."
          : "Couldn't reach Openverse. Check your connection and try again.",
      )
    } finally {
      setSaving(false)
    }
  }

  function remove() {
    removeOpenverseKey()
    setSaved(null)
    setShow(false)
  }

  return (
    <>
      <Button variant={saved ? 'outline-success' : 'outline-secondary'} size="sm" onClick={open}>
        {saved ? 'API key added' : 'Add API key'}
      </Button>

      <Modal show={show} onHide={() => setShow(false)} aria-labelledby="openverse-key-title" centered>
        <Form onSubmit={save}>
          <Modal.Header closeButton>
            <Modal.Title id="openverse-key-title" className="h5">
              Openverse API key
            </Modal.Title>
          </Modal.Header>
          <Modal.Body>
            <p className="small">
              Optional. Photo search works without a key, but Openverse limits how many searches
              each visitor can make. A free key of your own raises that limit.
            </p>
            <ol className="small ps-3">
              <li className="mb-2">
                Register an app with Openverse by running this in a terminal, with your own app
                name and email (the name must be unique):
                <pre className="quote-key-command mt-2 mb-0">
                  <code>{REGISTER_COMMAND}</code>
                </pre>
                It replies with a <code>client_id</code> and <code>client_secret</code>.
              </li>
              <li className="mb-2">Click the verification link Openverse emails you.</li>
              <li>Paste the client ID and secret below.</li>
            </ol>
            <p className="small">
              More detail in the{' '}
              <a href={DOCS_URL} target="_blank" rel="noreferrer">
                Openverse API docs
              </a>
              .
            </p>

            {saved && (
              <Alert variant="success" className="small py-2">
                Searches use the key <code>{saved.clientId}</code>,{' '}
                {saved.remembered ? 'remembered on this device' : 'for this tab only'}. Enter a new
                key below to replace it.
              </Alert>
            )}

            <Form.Group className="mb-3" controlId="openverse-client-id">
              <Form.Label className="small mb-1">Client ID</Form.Label>
              <Form.Control
                autoComplete="off"
                spellCheck={false}
                value={clientId}
                onChange={(event) => setClientId(event.target.value)}
              />
            </Form.Group>
            <Form.Group className="mb-3" controlId="openverse-client-secret">
              <Form.Label className="small mb-1">Client secret</Form.Label>
              <Form.Control
                type="password"
                autoComplete="off"
                value={clientSecret}
                onChange={(event) => setClientSecret(event.target.value)}
              />
            </Form.Group>
            <Form.Check
              id="openverse-remember"
              label="Remember on this device"
              checked={remember}
              onChange={(event) => setRemember(event.target.checked)}
            />
            <p className="small text-secondary mt-2 mb-0">
              Your key is kept only in this browser and is sent only to Openverse. Anyone using
              this browser can read it, so untick &ldquo;Remember&rdquo; on a shared computer.
            </p>

            {error && (
              <Alert variant="warning" className="small py-2 mt-3 mb-0" role="alert">
                {error}
              </Alert>
            )}
          </Modal.Body>
          <Modal.Footer>
            {saved && (
              <Button variant="outline-danger" className="me-auto" onClick={remove}>
                Remove key
              </Button>
            )}
            <Button variant="outline-secondary" onClick={() => setShow(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="dark" disabled={saving || !clientId.trim() || !clientSecret.trim()}>
              {saving && <Spinner animation="border" size="sm" className="me-2" aria-hidden="true" />}
              Save key
            </Button>
          </Modal.Footer>
        </Form>
      </Modal>
    </>
  )
}

export default OpenverseKeySettings

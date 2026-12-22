import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import OpenverseKeySettings from './OpenverseKeySettings.tsx'
import { savedOpenverseKey } from './openverseAuth.ts'

const fetchMock = vi.fn<typeof fetch>()

function tokenResponse() {
  return new Response(JSON.stringify({ access_token: 'tok-1', token_type: 'Bearer', expires_in: 36000 }))
}

function openModal() {
  fireEvent.click(screen.getByRole('button', { name: /api key/i }))
  return screen.getByRole('dialog', { name: 'Openverse API key' })
}

function fillKey(dialog: HTMLElement, clientId = 'my-id', clientSecret = 'my-secret') {
  fireEvent.change(within(dialog).getByLabelText('Client ID'), { target: { value: clientId } })
  fireEvent.change(within(dialog).getByLabelText('Client secret'), { target: { value: clientSecret } })
}

describe('OpenverseKeySettings', () => {
  beforeEach(() => {
    localStorage.clear()
    sessionStorage.clear()
    fetchMock.mockReset().mockResolvedValue(tokenResponse())
    vi.stubGlobal('fetch', fetchMock)
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('offers an "Add API key" button that opens instructions for getting one', () => {
    render(<OpenverseKeySettings />)
    const dialog = openModal()

    expect(within(dialog).getByRole('link', { name: /openverse api docs/i })).toHaveAttribute(
      'href',
      'https://api.openverse.org/v1/#tag/auth',
    )
    expect(within(dialog).getByText(/auth_tokens\/register/)).toBeInTheDocument()
    expect(within(dialog).getByText(/verification link/i)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Add API key' })).toBeInTheDocument()
  })

  it('hides the secret as it is typed and explains where it is kept', () => {
    render(<OpenverseKeySettings />)
    const dialog = openModal()

    expect(within(dialog).getByLabelText('Client secret')).toHaveAttribute('type', 'password')
    expect(within(dialog).getByLabelText('Remember on this device')).toBeChecked()
    expect(within(dialog).getByText(/only in this browser/i)).toBeInTheDocument()
  })

  it('needs both a client ID and a secret before saving', () => {
    render(<OpenverseKeySettings />)
    const dialog = openModal()
    const save = within(dialog).getByRole('button', { name: 'Save key' })

    expect(save).toBeDisabled()
    fireEvent.change(within(dialog).getByLabelText('Client ID'), { target: { value: 'my-id' } })
    expect(save).toBeDisabled()
    fillKey(dialog)
    expect(save).toBeEnabled()
  })

  it('checks the key with Openverse, saves it, and shows that it is in use', async () => {
    render(<OpenverseKeySettings />)
    const dialog = openModal()
    fillKey(dialog)
    fireEvent.click(within(dialog).getByRole('button', { name: 'Save key' }))

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(String(fetchMock.mock.calls[0][0])).toBe('https://api.openverse.org/v1/auth_tokens/token/')
    expect(savedOpenverseKey()).toEqual({ clientId: 'my-id', remembered: true })
    expect(screen.getByRole('button', { name: 'API key added' })).toBeInTheDocument()
  })

  it('keeps the key only for this tab when "Remember on this device" is off', async () => {
    render(<OpenverseKeySettings />)
    const dialog = openModal()
    fillKey(dialog)
    fireEvent.click(within(dialog).getByLabelText('Remember on this device'))
    fireEvent.click(within(dialog).getByRole('button', { name: 'Save key' }))

    await waitFor(() => expect(savedOpenverseKey()).toEqual({ clientId: 'my-id', remembered: false }))
    expect(localStorage.length).toBe(0)
  })

  it('explains, without saving, when Openverse rejects the key', async () => {
    fetchMock.mockResolvedValue(new Response('{"error":"invalid_client"}', { status: 401 }))
    render(<OpenverseKeySettings />)
    const dialog = openModal()
    fillKey(dialog)
    fireEvent.click(within(dialog).getByRole('button', { name: 'Save key' }))

    expect(await within(dialog).findByRole('alert')).toHaveTextContent(/didn.t accept/i)
    expect(savedOpenverseKey()).toBeNull()
    expect(screen.getByRole('dialog')).toBeInTheDocument()
  })

  it('explains when Openverse cannot be reached', async () => {
    fetchMock.mockRejectedValue(new TypeError('Failed to fetch'))
    render(<OpenverseKeySettings />)
    const dialog = openModal()
    fillKey(dialog)
    fireEvent.click(within(dialog).getByRole('button', { name: 'Save key' }))

    expect(await within(dialog).findByRole('alert')).toHaveTextContent(/couldn.t reach openverse/i)
  })

  it('shows which key is saved, never its secret, and lets the user remove it', async () => {
    render(<OpenverseKeySettings />)
    let dialog = openModal()
    fillKey(dialog)
    fireEvent.click(within(dialog).getByRole('button', { name: 'Save key' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())

    dialog = openModal()
    expect(within(dialog).getByText(/my-id/)).toBeInTheDocument()
    expect(document.body.innerHTML).not.toContain('my-secret')
    expect(within(dialog).getByLabelText('Client secret')).toHaveValue('')

    fireEvent.click(within(dialog).getByRole('button', { name: 'Remove key' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(savedOpenverseKey()).toBeNull()
    expect(screen.getByRole('button', { name: 'Add API key' })).toBeInTheDocument()
  })
})

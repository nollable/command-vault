import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, expect, test, vi } from 'vitest'
import { AddCommand } from './AddCommand'

const git = { name: 'Git', color: '#f05032' }

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

test('sparar kommandot och visar vilka fält det får', async () => {
  const fetchMock = vi.fn<typeof fetch>(async () => new Response(null, { status: 201 }))
  vi.stubGlobal('fetch', fetchMock)
  const onAdded = vi.fn()
  const user = userEvent.setup()
  render(<AddCommand titles={[]} technologies={[git]} onAdded={onAdded} />)

  await user.type(screen.getByLabelText(/Vad gör/), 'Lista poddar')
  await user.type(screen.getByLabelText('Teknik'), 'Kubernetes')
  // {{ betyder { i user.type, så fyra blir två
  await user.type(screen.getByLabelText(/^Kommando/), 'kubectl get pods -n {{{{namespace}}')
  expect(screen.getByText('Fält att fylla i: namespace')).toBeTruthy()
  await user.click(screen.getByRole('button', { name: 'Spara' }))

  const [url, options] = fetchMock.mock.calls[0]
  expect(url).toBe('/api/commands')
  expect(JSON.parse(options?.body as string)).toMatchObject({
    title: 'Lista poddar',
    technology: 'Kubernetes',
    template: 'kubectl get pods -n {{namespace}}',
  })
  expect(onAdded).toHaveBeenCalledWith('Lista poddar')
})

test('färg går bara att välja för en ny teknik', async () => {
  const user = userEvent.setup()
  render(<AddCommand titles={[]} technologies={[git]} onAdded={vi.fn()} />)

  await user.type(screen.getByLabelText('Teknik'), 'git')
  expect(screen.queryByLabelText(/Färg/)).toBeNull()

  await user.type(screen.getByLabelText('Teknik'), 'hub')
  expect(screen.getByLabelText(/Färg/)).toBeTruthy()
})

test('visar API:ets fel och behåller det man har skrivit', async () => {
  const detail = 'Kommandot finns redan under "Visa status".'
  vi.stubGlobal('fetch', vi.fn(async () => Response.json({ detail }, { status: 409 })))
  const onAdded = vi.fn()
  const user = userEvent.setup()
  render(<AddCommand titles={[]} technologies={[git]} onAdded={onAdded} />)

  await user.type(screen.getByLabelText(/Vad gör/), 'Status')
  await user.type(screen.getByLabelText('Teknik'), 'Git')
  await user.type(screen.getByLabelText(/^Kommando/), 'git status{Enter}')

  expect((await screen.findByRole('alert')).textContent).toBe(detail)
  expect(screen.getByLabelText<HTMLInputElement>(/Vad gör/).value).toBe('Status')
  expect(onAdded).not.toHaveBeenCalled()
})

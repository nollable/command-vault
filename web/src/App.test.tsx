import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { App } from './App'
import { command, howTo } from './testData'

const howTos = [
  howTo('Följ loggar', ['logs'], [
    command('Docker', 'docker logs --tail {{rader}} {{container}}', {
      parameters: [
        { name: 'rader', defaultValue: '100' },
        { name: 'container', defaultValue: null },
      ],
    }),
  ]),
  howTo('Kasta ändringar', ['ångra'], [
    command('Git', 'git restore .', { warning: 'Går inte att få tillbaka.' }),
  ]),
]

beforeEach(() => {
  history.replaceState(null, '', '/')
  vi.stubGlobal('fetch', vi.fn(async () => Response.json(howTos)))
})

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

test('fyller i fältet och kopierar hela kommandot', async () => {
  const user = userEvent.setup()
  render(<App />)

  await user.type(await screen.findByLabelText('container'), 'api{Enter}')

  expect(await navigator.clipboard.readText()).toBe('docker logs --tail 100 api')
  expect(screen.getByText('Kopierat!')).toBeTruthy()
})

test('Enter i sökfältet hoppar till ett tomt fält i stället för att kopiera', async () => {
  const user = userEvent.setup()
  render(<App />)
  await screen.findByText('Följ loggar')

  await user.type(screen.getByRole('searchbox'), 'logs{Enter}')

  expect(document.activeElement).toBe(screen.getByLabelText('container'))
  expect(screen.queryByText('Kopierat!')).toBeNull()
})

test('visar varningen för farliga kommandon', async () => {
  render(<App />)

  expect(await screen.findByText(/Går inte att få tillbaka/)).toBeTruthy()
})

test('?q= i adressen fyller i sökningen', async () => {
  history.replaceState(null, '', '/?q=git')
  render(<App />)

  expect(await screen.findByText('Kasta ändringar')).toBeTruthy()
  expect(screen.queryByText('Följ loggar')).toBeNull()
})

test('säger till när API:et inte svarar', async () => {
  vi.stubGlobal('fetch', vi.fn(async () => new Response(null, { status: 502 })))
  render(<App />)

  expect((await screen.findByRole('alert')).textContent).toContain('Kunde inte hämta')
})

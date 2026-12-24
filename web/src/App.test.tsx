import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { App } from './App'
import { command, flagGroup, howTo, recipe } from './testData'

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

const containerField = { parameters: [{ name: 'container', defaultValue: null }] }
const recipes = [
  recipe('Felsöka en container', ['krasch', 'logs'], [
    ['Läs loggen', command('Docker', 'docker logs {{container}}', containerField)],
    ['Fundera en stund', null],
    ['Starta om', command('Docker', 'docker restart {{container}}', containerField)],
  ]),
]

const flagGroups = [
  {
    ...flagGroup('docker logs', [['-n', '--tail', 'Så många rader från slutet'], ['-f', '--follow', 'Följer loggen']]),
    combinations: [{ flags: '-f --tail', meaning: 'Följ de senaste', template: 'docker logs -f --tail 5 {{container}}' }],
  },
  flagGroup('mkdir', [['-p', '--parents', 'Skapar mapparna ovanför']]),
]

function answer(url: string, savedHowTos = howTos) {
  if (url === '/api/recipes') return Response.json(recipes)
  if (url === '/api/flags') return Response.json(flagGroups)
  return Response.json(savedHowTos)
}

beforeEach(() => {
  history.replaceState(null, '', '/')
  vi.stubGlobal('fetch', vi.fn(async (url: string) => answer(url)))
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

test('flöden visas bara som en länk när man söker på kommandon', async () => {
  const user = userEvent.setup()
  render(<App />)
  await screen.findByText('Följ loggar')
  expect(screen.queryByText(/Felsöka en container/)).toBeNull()

  await user.type(screen.getByRole('searchbox'), 'logs')
  await user.click(screen.getByRole('button', { name: /Flöde: Felsöka en container/ }))

  expect(screen.getByText('Fundera en stund')).toBeTruthy()
})

test('förklarar flaggorna under kommandot, men bara de som används', async () => {
  render(<App />)

  expect(await screen.findByText('Vad betyder -n?')).toBeTruthy()
  expect(screen.getByText('Så många rader från slutet')).toBeTruthy()
  expect(screen.queryByText('Följer loggen')).toBeNull()
})

test('en sökning på en flagga leder till fliken Flaggor', async () => {
  const user = userEvent.setup()
  render(<App />)
  await screen.findByText('Följ loggar')

  await user.type(screen.getByRole('searchbox'), '-p')
  await user.click(screen.getByRole('button', { name: /Vad betyder -p/ }))

  expect(screen.getByText('Skapar mapparna ovanför')).toBeTruthy()
  expect(screen.queryByText('Följer loggen')).toBeNull()
})

test('kombinationer går att fylla i och kopiera', async () => {
  const user = userEvent.setup()
  render(<App />)
  await screen.findByText('Följ loggar')
  await user.click(screen.getByRole('button', { name: 'Flaggor' }))

  await user.type(screen.getByLabelText('container'), 'api{Enter}')

  expect(await navigator.clipboard.readText()).toBe('docker logs -f --tail 5 api')
})

test('stegen i ett flöde delar på fält med samma namn', async () => {
  const user = userEvent.setup()
  render(<App />)
  await screen.findByText('Följ loggar')
  await user.click(screen.getByRole('button', { name: 'Flöden' }))
  await user.click(screen.getByRole('button', { name: /Felsöka en container/ }))

  const [first, second] = screen.getAllByLabelText<HTMLInputElement>('container')
  await user.type(first, 'api')

  expect(second.value).toBe('api')
})

test('egna kommandon går att ta bort, men först efter en extra fråga', async () => {
  let saved = [howTo('Lista poddar', [], [command('Kubernetes', 'kubectl get pods', { id: 77, isOwn: true })]), ...howTos]
  const fetchMock = vi.fn(async (url: string, options?: RequestInit) => {
    if (options?.method === 'DELETE') {
      saved = howTos
      return new Response(null, { status: 204 })
    }
    return answer(url, saved)
  })
  vi.stubGlobal('fetch', fetchMock)
  const user = userEvent.setup()
  render(<App />)

  // Bara det egna kommandot har en knapp
  await user.click(await screen.findByRole('button', { name: 'Ta bort' }))
  expect(fetchMock).not.toHaveBeenCalledWith('/api/commands/77', expect.anything())

  await user.click(screen.getByRole('button', { name: 'Ja, ta bort' }))
  expect(fetchMock).toHaveBeenCalledWith('/api/commands/77', { method: 'DELETE' })
  await vi.waitFor(() => expect(screen.queryByText('Lista poddar')).toBeNull())
})

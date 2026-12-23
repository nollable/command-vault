import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { loadProgress } from '../lib/progress'
import { command, howTo } from '../testData'
import { Practice } from './Practice'

const listFiles = howTo('Lista filer', [], [command('Bash', 'ls -la')])

beforeEach(() => localStorage.clear())
afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

test('rätt svar sparas och Enter går vidare', async () => {
  const user = userEvent.setup()
  render(<Practice howTos={[listFiles]} />)

  await user.type(screen.getByLabelText('Ditt svar'), 'ls -la{Enter}')
  expect(screen.getByText('Rätt!')).toBeTruthy()
  expect(loadProgress()).toEqual({ 'Bash: ls -la': 1 })

  await user.keyboard('{Enter}')
  expect(screen.getByLabelText<HTMLInputElement>('Ditt svar').value).toBe('')
})

test('ett svar som rättas fel går att godkänna själv', async () => {
  const user = userEvent.setup()
  render(<Practice howTos={[listFiles]} />)

  await user.type(screen.getByLabelText('Ditt svar'), 'ls -al{Enter}')
  expect(loadProgress()).toEqual({ 'Bash: ls -la': 0 })

  await user.click(screen.getByRole('button', { name: 'Mitt svar fungerar också' }))
  expect(loadProgress()).toEqual({ 'Bash: ls -la': 1 })
})

test('ett annat sätt att lösa uppgiften ger ett nytt försök', async () => {
  vi.spyOn(Math, 'random').mockReturnValue(0) // väljer det första kommandot, git reset
  const user = userEvent.setup()
  const undo = howTo('Ångra', [], [command('Git', 'git reset'), command('Git', 'git revert')])
  render(<Practice howTos={[undo]} />)

  const input = screen.getByLabelText('Ditt svar')
  await user.type(input, 'git revert{Enter}')
  expect(screen.getByText(/annat sätt/)).toBeTruthy()

  await user.clear(input)
  await user.type(input, 'git reset{Enter}')
  expect(screen.getByText('Rätt!')).toBeTruthy()
})

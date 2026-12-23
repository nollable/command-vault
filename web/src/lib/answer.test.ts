import { expect, test } from 'vitest'
import { command } from '../testData'
import { isCorrect } from './answer'

test('fälten får innehålla vad som helst, men inte vara tomma', () => {
  const commit = command('Git', 'git commit -m "{{meddelande}}"')
  expect(isCorrect(commit, 'git commit -m "rättar stavfel"')).toBe(true)
  expect(isCorrect(commit, "git commit -m 'rättar stavfel'")).toBe(true)
  expect(isCorrect(commit, 'git commit -m ""')).toBe(false)
})

test('extra mellanslag gör inget, men allt måste vara med', () => {
  expect(isCorrect(command('Git', 'git add .'), '  git   add . ')).toBe(true)
  expect(isCorrect(command('Git', 'git add .'), 'git add')).toBe(false)
  expect(isCorrect(command('Git', 'git add .'), 'git add x')).toBe(false)
})

test('stora och små bokstäver spelar roll i vi men inte i SQL', () => {
  expect(isCorrect(command('vi och Vim', 'P'), 'p')).toBe(false)
  expect(isCorrect(command('vi och Vim', 'Ctrl+R'), 'ctrl+r')).toBe(true)
  expect(isCorrect(command('SQL', 'SELECT * FROM {{tabell}};'), 'select * from Movies')).toBe(true)
})

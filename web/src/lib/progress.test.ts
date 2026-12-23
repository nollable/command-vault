import { expect, test } from 'vitest'
import { command } from '../testData'
import { pickNext, progressKey } from './progress'

const known = command('Git', 'git status')
const unknown = command('Git', 'git stash')
const progress = { [progressKey(known)]: 3 }

test('det du inte kan kommer oftare', () => {
  // Vikterna är 1 för det du kan och 8 för det du inte kan
  const picks = Array.from({ length: 90 }, (_, i) => pickNext([known, unknown], progress, null, () => i / 90))
  expect(picks.filter(c => c === unknown)).toHaveLength(80)
})

test('samma fråga kommer inte två gånger i rad, om det finns fler', () => {
  expect(pickNext([known, unknown], progress, unknown, () => 0.99)).toBe(known)
  expect(pickNext([known], progress, known)).toBe(known)
  expect(pickNext([], progress, null)).toBeNull()
})

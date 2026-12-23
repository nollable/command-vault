import { expect, test } from 'vitest'
import { command, howTo } from '../testData'
import { createSearch, filterByTechnology, HOW_TO_KEYS } from './search'

const howTos = [
  howTo('Ångra senaste commit', ['undo'], [command('Git', 'git reset --soft HEAD~1')]),
  howTo('Följ loggar för en container', ['logs'], [command('Docker', 'docker logs -f')]),
  howTo('Lista filer', ['ls'], [command('Bash', 'ls -la'), command('PowerShell', 'Get-ChildItem')]),
]

const titles = (query: string) => createSearch(howTos, HOW_TO_KEYS)(query).map(h => h.title)

test('tom sökning visar allt', () => {
  expect(titles('  ')).toHaveLength(3)
})

test('hittar på titel, tagg och kommando', () => {
  expect(titles('ångra')).toEqual(['Ångra senaste commit'])
  expect(titles('undo')).toEqual(['Ångra senaste commit'])
  expect(titles('get-childitem')).toEqual(['Lista filer'])
})

test('tål stavfel', () => {
  expect(titles('contaner')).toEqual(['Följ loggar för en container'])
})

test('orden får finnas på olika ställen, men alla måste finnas', () => {
  expect(titles('docker loggar')).toEqual(['Följ loggar för en container'])
  expect(titles('docker filer')).toEqual([])
})

test('filtret visar bara den valda teknikens kommandon', () => {
  const [result, ...rest] = filterByTechnology(howTos, 'PowerShell')
  expect(rest).toEqual([])
  expect(result.commands.map(c => c.template)).toEqual(['Get-ChildItem'])
})

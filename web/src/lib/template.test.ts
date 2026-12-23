import { expect, test } from 'vitest'
import { fillTemplate, findEmptyField, splitTemplate } from './template'

test('byter ut alla fält, även samma fält flera gånger', () => {
  expect(fillTemplate('cp {{fil}} {{fil}}.bak', { fil: 'app.db' })).toBe('cp app.db app.db.bak')
})

test('fältnamn med å, ä och ö fungerar', () => {
  expect(fillTemplate('ssh {{användare}}@pi', { användare: 'andreas' })).toBe('ssh andreas@pi')
})

test('dockers egen syntax är inget fält', () => {
  const template = "docker ps --format '{{.Names}}'"
  expect(splitTemplate(template)).toEqual([{ type: 'text', value: template }])
})

test('hittar första fältet som är tomt eller bara mellanslag', () => {
  expect(findEmptyField('{{a}} {{b}}', { a: 'x', b: ' ' })).toBe('b')
  expect(findEmptyField('{{a}} {{b}}', { a: 'x', b: 'y' })).toBeUndefined()
})

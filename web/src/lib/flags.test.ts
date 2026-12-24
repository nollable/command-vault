import { readdirSync, readFileSync } from 'node:fs'
import { expect, test } from 'vitest'
import { flagGroup } from '../testData'
import type { FlagGroup, Technology } from '../types'
import { explainFlags, searchFlags } from './flags'

const groups = [
  flagGroup('docker run', [
    ['-i', '--interactive', 'Håller inmatningen öppen'],
    ['-t', '--tty', 'Ger en terminal'],
    ['-p', '--publish', 'Öppnar en port'],
    ['-P', '--publish-all', 'Öppnar alla portar'],
  ]),
  flagGroup('docker compose', [['-p', '--project-name', 'Projektets namn']]),
  flagGroup('docker compose up', [['-d', '--detach', 'Kör i bakgrunden']]),
  flagGroup('mkdir', [['-p', '--parents', 'Skapar mapparna ovanför']]),
  flagGroup('sort', [['-h', '--human-numeric-sort', 'Förstår 2K och 1G']]),
  flagGroup('du', [['-h', '--human-readable', 'Läsbar storlek'], ['-d', '--max-depth', 'Antal nivåer']]),
  flagGroup('mvn', [['-DskipTests', null, 'Hoppar över testerna']]),
]

const meanings = (template: string) => explainFlags(template, groups).map(f => f.meaning)

test.each([
  ['delar upp ihopskrivna flaggor', 'docker run -it nginx', ['Håller inmatningen öppen', 'Ger en terminal']],
  ['samma flagga betyder olika saker i olika kommandon', 'sudo mkdir -p a/b', ['Skapar mapparna ovanför']],
  ['stora och små bokstäver är olika flaggor', 'docker run -P nginx', ['Öppnar alla portar']],
  ['det längsta kommandot vinner', 'docker compose up -d', ['Kör i bakgrunden']],
  ['varje del av en pipe har sina egna flaggor', 'du --max-depth=1 | sort -h', ['Antal nivåer', 'Förstår 2K och 1G']],
  ['långa flaggor med ett streck delas inte upp', 'mvn test -DskipTests', ['Hoppar över testerna']],
  ['text inom citattecken är inte flaggor', 'docker run nginx "-p"', []],
  ['en okänd bokstav ger ingen förklaring', 'docker run -itx nginx', []],
  ['okända kommandon ger ingen förklaring', 'mkdirs -p', []],
])('%s', (_, template, expected) => {
  expect(meanings(template)).toEqual(expected)
})

test.each([
  ['-p', ['docker run -p', 'docker compose -p', 'mkdir -p']],
  ['docker -p', ['docker run -p', 'docker compose -p']],
  ['-it', ['docker run -i', 'docker run -t']],
  ['--pub', ['docker run -p', 'docker run -P']],
  ['bakgrunden', ['docker compose up -d']],
  ['mkdir', ['mkdir -p']],
])('sökning på %s', (query, expected) => {
  expect(searchFlags(groups, query).flatMap(g => g.flags.map(f => `${g.command} ${f.flag}`))).toEqual(expected)
})

// Läser de riktiga filerna. Går det här sönder har ett kommando fått en flagga som saknar förklaring.
type StarterFile = {
  technology: Technology
  howTos: { commands: { template: string }[] }[]
  flagGroups?: (Omit<FlagGroup, 'combinations'> & Partial<FlagGroup>)[]
}

test('alla flaggor i startpaketet har en förklaring', () => {
  const folder = '../src/CommandVault.Infrastructure/StarterPack/Data/'
  const files = readdirSync(folder).map(name => JSON.parse(readFileSync(folder + name, 'utf8')) as StarterFile)
  const all = files.flatMap(f => (f.flagGroups ?? []).map(g => ({ ...g, technology: f.technology, combinations: g.combinations ?? [] })))
  const templates = [
    ...files.flatMap(f => f.howTos.flatMap(h => h.commands.map(c => c.template))),
    ...all.flatMap(g => g.combinations.map(c => c.template)),
  ]

  const unexplained = templates.flatMap(template => {
    const known = explainFlags(template, all)
    return template
      .replace(/"[^"]*"|'[^']*'/g, '')
      .split(/[\s();]+/)
      .map(word => word.split('=')[0])
      .filter(word => /^--?[a-z]/i.test(word) || /^-\d+$/.test(word))
      .filter(word => !known.some(f => f.flag === word || f.long === word))
      .filter(word => !/^-[a-z]{2,}$/i.test(word) || ![...word.slice(1)].every(l => known.some(f => f.flag === `-${l}`)))
      .map(word => `${word} i ${template}`)
  })

  // Två undantag: --help finns för alla kommandon, och tar och sh körs här inne i en container
  expect(unexplained.filter(text => !/^--help|alpine (tar|sh)/.test(text))).toEqual([])
})

import type { Flag, FlagGroup } from '../types'

// Hittar vad flaggorna i ett kommando betyder. "docker run -it {{image}}" ger -i och -t.
// En flagga som inte finns i listan hoppas över. Hellre ingen förklaring än en som är fel.
export function explainFlags(template: string, groups: FlagGroup[]): Flag[] {
  const found = new Set<Flag>()

  // Text inom citattecken är inte flaggor. Efter |, &&, ; och parenteser börjar ett nytt kommando.
  const parts = template.replace(/"[^"]*"|'[^']*'/g, '').split(/&&|[|;()]/)

  for (const part of parts) {
    const group = findGroup(part, groups)
    if (!group) continue
    for (const word of part.split(/\s+/)) findFlags(word, group).forEach(flag => found.add(flag))
  }

  return [...found]
}

function findGroup(part: string, groups: FlagGroup[]): FlagGroup | undefined {
  const command = part.trim().replace(/^(sudo|nohup|if|while) /, '')
  return groups
    .filter(group => `${command} `.startsWith(`${group.command} `))
    // "docker compose up" ska vinna över "docker compose"
    .sort((a, b) => b.command.length - a.command.length)[0]
}

function findFlags(word: string, group: FlagGroup): Flag[] {
  // --max-depth=1 är flaggan --max-depth med ett värde
  const name = word.split('=')[0]
  const exact = group.flags.find(f => f.flag === name || f.long === name)
  if (exact) return [exact]

  // -it är -i och -t ihopskrivna. Alla bokstäver måste finnas, annars är det något annat.
  if (!/^-[a-z]{2,}$/i.test(name)) return []
  const letters = [...name.slice(1)].map(letter => group.flags.find(f => f.flag === `-${letter}`))
  return letters.every(flag => flag !== undefined) ? letters : []
}

// Alla ord måste stämma. "docker -p" ger bara -p för Docker, "mkdir" ger alla flaggor för mkdir.
export function searchFlags(groups: FlagGroup[], query: string): FlagGroup[] {
  const words = query.trim().split(/\s+/).filter(Boolean)

  return groups
    .map(group => {
      const name = `${group.command} ${group.technology.name}`.toLowerCase()
      const rest = words.filter(word => !name.includes(word.toLowerCase()))
      return {
        ...group,
        flags: group.flags.filter(f => rest.every(word => matchesFlag(word, f, group))),
        combinations: group.combinations.filter(c => rest.every(word => matches(word, c.flags.split(' '), c.meaning))),
      }
    })
    .filter(group => group.flags.length > 0 || group.combinations.length > 0)
}

function matchesFlag(word: string, flag: Flag, group: FlagGroup): boolean {
  // Söker man på -it visas även raderna för -i och -t
  return matches(word, [flag.flag, flag.long ?? ''], flag.meaning) || findFlags(word, group).includes(flag)
}

function matches(word: string, flags: string[], meaning: string): boolean {
  // Stora och små bokstäver är olika flaggor, så -p ska inte hitta -P
  if (word.startsWith('--')) return flags.some(flag => flag.startsWith(word))
  if (word.startsWith('-')) return flags.includes(word)
  return `${flags.join(' ')} ${meaning}`.toLowerCase().includes(word.toLowerCase())
}

import Fuse from 'fuse.js'
import type { HowTo } from '../types'

const KEYS = [
  { name: 'title', weight: 3 },
  { name: 'tags', weight: 3 },
  { name: 'commands.template', weight: 1 },
  { name: 'commands.technology.name', weight: 1 },
  { name: 'commands.whenToUse', weight: 0.5 },
]

export function createSearch(howTos: HowTo[]) {
  const fuse = new Fuse(howTos, {
    keys: KEYS,
    threshold: 0.3, // 0 = måste stämma exakt, 1 = allt matchar
    ignoreLocation: true, // träffen får ligga var som helst i texten
  })

  return (query: string): HowTo[] => {
    const words = query.trim().split(/\s+/).filter(Boolean)
    if (words.length === 0) return howTos

    // Alla ord måste finnas, men de får finnas på olika ställen.
    // "docker loggar" hittar en uppgift där tekniken är Docker och titeln handlar om loggar.
    return fuse
      .search({ $and: words.map(word => ({ $or: KEYS.map(key => ({ [key.name]: word })) })) })
      .map(result => result.item)
  }
}

// Visar bara kommandon för den valda tekniken, och döljer uppgifter som inte har något
export function filterByTechnology(howTos: HowTo[], technology: string | null): HowTo[] {
  if (technology === null) return howTos

  return howTos
    .map(howTo => ({ ...howTo, commands: howTo.commands.filter(c => c.technology.name === technology) }))
    .filter(howTo => howTo.commands.length > 0)
}

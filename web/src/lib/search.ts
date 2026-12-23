import Fuse from 'fuse.js'
import type { HowTo, Recipe } from '../types'

type SearchKey = { name: string; weight: number }

export const HOW_TO_KEYS: SearchKey[] = [
  { name: 'title', weight: 3 },
  { name: 'tags', weight: 3 },
  { name: 'commands.template', weight: 1 },
  { name: 'commands.technology.name', weight: 1 },
  { name: 'commands.whenToUse', weight: 0.5 },
]

export const RECIPE_KEYS: SearchKey[] = [
  { name: 'title', weight: 3 },
  { name: 'tags', weight: 3 },
  { name: 'steps.command.technology.name', weight: 1 },
]

export function createSearch<T>(items: T[], keys: SearchKey[]) {
  const fuse = new Fuse(items, {
    keys,
    threshold: 0.3, // 0 = måste stämma exakt, 1 = allt matchar
    ignoreLocation: true, // träffen får ligga var som helst i texten
  })

  return (query: string): T[] => {
    const words = query.trim().split(/\s+/).filter(Boolean)
    if (words.length === 0) return items

    // Alla ord måste finnas, men de får finnas på olika ställen.
    // "docker loggar" hittar en uppgift där tekniken är Docker och titeln handlar om loggar.
    return fuse
      .search({ $and: words.map(word => ({ $or: keys.map(key => ({ [key.name]: word })) })) })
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

export function filterRecipesByTechnology(recipes: Recipe[], technology: string | null): Recipe[] {
  if (technology === null) return recipes
  return recipes.filter(recipe => recipe.steps.some(step => step.command?.technology.name === technology))
}

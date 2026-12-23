import type { Command } from '../types'

// Hur säker du är på varje kommando: 0 = ny eller fel senast, MAX_LEVEL = rätt tre gånger i rad
export type Progress = Record<string, number>

export const MAX_LEVEL = 3
const STORAGE_KEY = 'command-vault-progress'

// Id:n ändras om databasen skapas om, men det gör inte tekniken och mallen
export const progressKey = (command: Command) => `${command.technology.name}: ${command.template}`

export function loadProgress(): Progress {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}') as Progress
  } catch {
    return {} // trasig eller blockerad lagring ska inte stoppa övningen
  }
}

export function saveProgress(progress: Progress) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(progress))
  } catch {
    // Går det inte att spara fungerar övningen ändå, fast bara tills sidan stängs
  }
}

// Det du inte kan kommer oftare: nivå 0 är åtta gånger så vanlig som nivå 3
export function pickNext(
  commands: Command[],
  progress: Progress,
  previous: Command | null,
  random: () => number = Math.random,
): Command | null {
  const candidates = commands.length > 1 ? commands.filter(c => c.id !== previous?.id) : commands
  const weights = candidates.map(c => 2 ** (MAX_LEVEL - (progress[progressKey(c)] ?? 0)))

  let point = random() * weights.reduce((sum, weight) => sum + weight, 0)
  return candidates.find((_, i) => (point -= weights[i]) < 0) ?? null
}

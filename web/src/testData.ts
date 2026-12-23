import type { Command, HowTo, Recipe } from './types'

let nextId = 1

export function command(technology: string, template: string, extra: Partial<Command> = {}): Command {
  return {
    id: nextId++,
    technology: { name: technology, color: null },
    template,
    whenToUse: null,
    warning: null,
    isOwn: false,
    copyCount: 0,
    parameters: [],
    ...extra,
  }
}

export function howTo(title: string, tags: string[], commands: Command[]): HowTo {
  return { id: nextId++, title, description: null, tags, commands }
}

export function recipe(title: string, tags: string[], steps: [text: string, command: Command | null][]): Recipe {
  return {
    id: nextId++,
    title,
    description: null,
    tags,
    steps: steps.map(([text, command], i) => ({ order: i + 1, text, command })),
  }
}

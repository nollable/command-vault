import type { Command, HowTo } from './types'

let nextId = 1

export function command(technology: string, template: string, extra: Partial<Command> = {}): Command {
  return {
    id: nextId++,
    technology: { name: technology, color: null },
    template,
    whenToUse: null,
    warning: null,
    copyCount: 0,
    parameters: [],
    ...extra,
  }
}

export function howTo(title: string, tags: string[], commands: Command[]): HowTo {
  return { id: nextId++, title, description: null, tags, commands }
}

import { useFieldValues } from '../lib/useFieldValues'
import type { Command, HowTo } from '../types'
import { CommandRow } from './CommandRow'

export function HowToCard({ howTo }: { howTo: HowTo }) {
  return (
    <article className="card">
      <h2>{howTo.title}</h2>
      {howTo.description && <p className="description">{howTo.description}</p>}
      {howTo.commands.map(command => (
        <SingleCommand key={command.id} command={command} />
      ))}
    </article>
  )
}

// Kommandona i ett kort är olika sätt att göra samma sak, så de har egna fält
function SingleCommand({ command }: { command: Command }) {
  return <CommandRow command={command} {...useFieldValues([command])} />
}

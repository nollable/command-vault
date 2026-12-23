import { useFieldValues } from '../lib/useFieldValues'
import type { Command, HowTo } from '../types'
import { CommandRow } from './CommandRow'
import { DeleteButton } from './DeleteButton'

type Props = {
  howTo: HowTo
  onDelete: (id: number) => Promise<void>
}

export function HowToCard({ howTo, onDelete }: Props) {
  return (
    <article className="card">
      <h2>{howTo.title}</h2>
      {howTo.description && <p className="description">{howTo.description}</p>}
      {howTo.commands.map(command => (
        <div key={command.id}>
          <SingleCommand command={command} />
          {command.isOwn && (
            <div className="own-actions">
              <span>Egen</span>
              <DeleteButton onDelete={() => onDelete(command.id)} />
            </div>
          )}
        </div>
      ))}
    </article>
  )
}

// Kommandona i ett kort är olika sätt att göra samma sak, så de har egna fält
function SingleCommand({ command }: { command: Command }) {
  return <CommandRow command={command} {...useFieldValues([command])} />
}

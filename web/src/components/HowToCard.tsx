import { useMemo } from 'react'
import { explainFlags } from '../lib/flags'
import { useFieldValues } from '../lib/useFieldValues'
import type { Command, FlagGroup, HowTo } from '../types'
import { CommandRow } from './CommandRow'
import { DeleteButton } from './DeleteButton'

type Props = {
  howTo: HowTo
  flagGroups: FlagGroup[]
  onDelete: (id: number) => Promise<void>
}

export function HowToCard({ howTo, flagGroups, onDelete }: Props) {
  return (
    <article className="card">
      <h2>{howTo.title}</h2>
      {howTo.description && <p className="description">{howTo.description}</p>}
      {howTo.commands.map(command => (
        <div key={command.id}>
          <SingleCommand command={command} flagGroups={flagGroups} />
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
function SingleCommand({ command, flagGroups }: { command: Command; flagGroups: FlagGroup[] }) {
  const flags = useMemo(() => explainFlags(command.template, flagGroups), [command.template, flagGroups])
  return <CommandRow command={command} flags={flags} {...useFieldValues([command])} />
}

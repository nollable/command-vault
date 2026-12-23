import type { HowTo } from '../types'
import { CommandRow } from './CommandRow'

export function HowToCard({ howTo }: { howTo: HowTo }) {
  return (
    <article className="card">
      <h2>{howTo.title}</h2>
      {howTo.description && <p className="description">{howTo.description}</p>}
      {howTo.commands.map(command => (
        <CommandRow key={command.id} command={command} />
      ))}
    </article>
  )
}

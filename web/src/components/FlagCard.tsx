import { useFieldValues } from '../lib/useFieldValues'
import type { FlagCombination, FlagGroup, Technology } from '../types'
import { CommandRow } from './CommandRow'
import { FlagList } from './FlagList'

export function FlagCard({ group }: { group: FlagGroup }) {
  return (
    <article className="card">
      <h2>
        <code>{group.command}</code>
      </h2>
      <FlagList flags={group.flags} />

      {group.combinations.length > 0 && <h3>Vanliga kombinationer</h3>}
      {group.combinations.map(combination => (
        <Combination key={combination.flags} combination={combination} technology={group.technology} />
      ))}
    </article>
  )
}

function Combination({ combination, technology }: { combination: FlagCombination; technology: Technology }) {
  const { flags, meaning, template } = combination
  return (
    <CommandRow
      command={{ technology, template, whenToUse: `${flags}: ${meaning}`, warning: null }}
      {...useFieldValues([])}
    />
  )
}

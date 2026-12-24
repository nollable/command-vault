import type { Flag } from '../types'

export function FlagList({ flags }: { flags: Flag[] }) {
  return (
    <dl className="flags">
      {flags.map(({ flag, long, meaning }) => (
        <div key={flag}>
          <dt>
            <code>{flag}</code>
            {long && <code className="long">{long}</code>}
          </dt>
          <dd>{meaning}</dd>
        </div>
      ))}
    </dl>
  )
}

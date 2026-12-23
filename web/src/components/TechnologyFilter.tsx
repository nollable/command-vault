import type { Technology } from '../types'

type Props = {
  technologies: Technology[]
  selected: string | null
  onSelect: (name: string | null) => void
}

export function TechnologyFilter({ technologies, selected, onSelect }: Props) {
  return (
    <div className="filter" role="group" aria-label="Filtrera på teknik">
      <button type="button" aria-pressed={selected === null} onClick={() => onSelect(null)}>
        Alla
      </button>
      {technologies.map(({ name, color }) => (
        <button
          key={name}
          type="button"
          aria-pressed={selected === name}
          // Ett klick till på samma teknik tar bort filtret
          onClick={() => onSelect(selected === name ? null : name)}
        >
          <span className="dot" style={{ background: color ?? 'var(--muted)' }} />
          {name}
        </button>
      ))}
    </div>
  )
}

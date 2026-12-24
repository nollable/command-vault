import { explainFlags } from '../lib/flags'
import { useFieldValues } from '../lib/useFieldValues'
import type { FlagGroup, Recipe } from '../types'
import { CommandRow } from './CommandRow'

type Props = {
  recipe: Recipe
  flagGroups: FlagGroup[]
  open: boolean
  onToggle: () => void
}

export function RecipeCard({ recipe, flagGroups, open, onToggle }: Props) {
  // Alla steg delar på fälten. Skriver du containernamnet i ett steg fylls det i överallt.
  const fields = useFieldValues(recipe.steps.flatMap(step => step.command ?? []))

  return (
    <article className="card">
      <h2>
        <button type="button" className="recipe-toggle" aria-expanded={open} onClick={onToggle}>
          <span>{recipe.title}</span>
          <span className="step-count">{recipe.steps.length} steg</span>
        </button>
      </h2>
      {recipe.description && <p className="description">{recipe.description}</p>}

      {open && (
        <ol className="steps">
          {recipe.steps.map(step => (
            <li key={step.order}>
              <p>{step.text}</p>
              {step.command && (
                <CommandRow command={step.command} flags={explainFlags(step.command.template, flagGroups)} {...fields} />
              )}
            </li>
          ))}
        </ol>
      )}
    </article>
  )
}

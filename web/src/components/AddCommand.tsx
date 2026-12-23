import { useState } from 'react'
import { addCommand } from '../lib/api'
import { splitTemplate } from '../lib/template'
import type { Technology } from '../types'

const EMPTY = { title: '', technology: '', color: '#6cb6ff', template: '', whenToUse: '', warning: '', tags: '' }

type Props = {
  titles: string[]
  technologies: Technology[]
  onAdded: (title: string) => void
}

export function AddCommand({ titles, technologies, onAdded }: Props) {
  const [form, setForm] = useState(EMPTY)
  const [error, setError] = useState<string | null>(null)
  const [isSaving, setIsSaving] = useState(false)

  const typedTechnology = form.technology.trim().toLowerCase()
  const isNewTechnology = typedTechnology !== '' && !technologies.some(t => t.name.toLowerCase() === typedTechnology)
  const fields = new Set(splitTemplate(form.template).flatMap(p => (p.type === 'field' ? p.value : [])))

  // Ger ett fält sitt värde och ser till att det som skrivs hamnar i form
  const bind = (name: keyof typeof EMPTY) => ({
    value: form[name],
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => {
      setForm({ ...form, [name]: e.target.value })
      setError(null)
    },
  })

  async function save() {
    setIsSaving(true)
    setError(null)
    try {
      await addCommand({ ...form, tags: form.tags.split(',') })
      onAdded(form.title.trim())
    } catch (e) {
      // Formuläret är kvar, så inget du har skrivit går förlorat
      setError(e instanceof Error ? e.message : 'Kunde inte spara.')
      setIsSaving(false)
    }
  }

  return (
    <form
      className="card add-form"
      aria-label="Lägg till kommando"
      onSubmit={e => {
        e.preventDefault()
        void save()
      }}
    >
      <label>
        Vad gör kommandot?
        <input {...bind('title')} required maxLength={200} list="titles" placeholder="Lista poddar" autoFocus />
        <small>Finns uppgiften redan hamnar kommandot i samma kort.</small>
      </label>
      <datalist id="titles">
        {titles.map(title => (
          <option key={title} value={title} />
        ))}
      </datalist>

      <div className="add-row">
        <label>
          Teknik
          <input {...bind('technology')} required maxLength={50} list="technologies" placeholder="Kubernetes" />
        </label>
        {isNewTechnology && (
          <label>
            Färg (ny teknik)
            <input {...bind('color')} type="color" />
          </label>
        )}
      </div>
      <datalist id="technologies">
        {technologies.map(({ name }) => (
          <option key={name} value={name} />
        ))}
      </datalist>

      <label>
        Kommando
        <input
          {...bind('template')}
          className="template"
          required
          maxLength={2000}
          placeholder="kubectl get pods -n {{namespace}}"
          autoComplete="off"
          autoCapitalize="off"
          spellCheck={false}
        />
        <small>
          {fields.size > 0
            ? `Fält att fylla i: ${[...fields].join(', ')}`
            : 'Skriv {{namn}} runt det som ändras från gång till gång, så blir det ett fält.'}
        </small>
      </label>

      <label>
        När använder man det? (valfritt)
        <input {...bind('whenToUse')} maxLength={500} />
      </label>
      <label>
        Varning, om något kan gå fel (valfritt)
        <input {...bind('warning')} maxLength={500} />
      </label>
      <label>
        Sökord med komma emellan (valfritt)
        <input {...bind('tags')} placeholder="k8s, pods" />
      </label>

      {error && (
        <p className="warning" role="alert">
          {error}
        </p>
      )}
      <button type="submit" className="save-button" disabled={isSaving}>
        Spara
      </button>
    </form>
  )
}

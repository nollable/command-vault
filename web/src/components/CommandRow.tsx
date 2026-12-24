import { useEffect, useRef, useState } from 'react'
import { copyText } from '../lib/clipboard'
import { fillTemplate, findEmptyField, splitTemplate, type FieldValues } from '../lib/template'
import type { Command, Flag } from '../types'
import { FlagList } from './FlagList'

type CopyStatus = 'idle' | 'copied' | 'failed'

const BUTTON_TEXT: Record<CopyStatus, string> = {
  idle: 'Kopiera',
  copied: 'Kopierat!',
  failed: 'Gick inte',
}

type Props = {
  command: Pick<Command, 'technology' | 'template' | 'whenToUse' | 'warning'>
  // Värdena ägs av den som visar raden, så att flera steg i ett flöde kan dela på samma fält
  values: FieldValues
  onChange: (name: string, value: string) => void
  // Förklaringar till flaggorna i kommandot, gömda tills man klickar
  flags?: Flag[]
}

export function CommandRow({ command, values, onChange, flags = [] }: Props) {
  const [status, setStatus] = useState<CopyStatus>('idle')
  const rowRef = useRef<HTMLFormElement>(null)

  // Knappen går tillbaka till "Kopiera" efter en stund
  useEffect(() => {
    if (status === 'idle') return
    const timer = setTimeout(() => setStatus('idle'), 1500)
    return () => clearTimeout(timer)
  }, [status])

  async function copy() {
    // Kopiera aldrig ett halvfärdigt kommando. Hoppa till fältet som saknas i stället.
    const empty = findEmptyField(command.template, values)
    if (empty !== undefined) {
      rowRef.current?.querySelector<HTMLInputElement>(`input[name="${empty}"]`)?.focus()
      return
    }

    setStatus((await copyText(fillTemplate(command.template, values))) ? 'copied' : 'failed')
  }

  return (
    <form
      ref={rowRef}
      className="command"
      onSubmit={e => {
        e.preventDefault()
        void copy()
      }}
    >
      <div className="command-info">
        <span className="technology">
          <span className="dot" style={{ background: command.technology.color ?? 'var(--muted)' }} />
          {command.technology.name}
        </span>
        {command.whenToUse && <span>{command.whenToUse}</span>}
      </div>

      <div className="command-line">
        <code>
          {splitTemplate(command.template).map((part, i) =>
            part.type === 'text' ? (
              part.value
            ) : (
              <input
                key={i}
                name={part.value}
                aria-label={part.value.replaceAll('_', ' ')}
                placeholder={part.value.replaceAll('_', ' ')}
                value={values[part.value] ?? ''}
                style={{ width: `calc(${Math.max((values[part.value] || part.value).length, 2) + 2}ch + 6px)` }}
                autoComplete="off"
                autoCapitalize="off"
                spellCheck={false}
                onChange={e => onChange(part.value, e.target.value)}
              />
            ),
          )}
        </code>
        <button type="submit" className={`copy-button ${status}`} aria-live="polite">
          {BUTTON_TEXT[status]}
        </button>
      </div>

      {command.warning && <p className="warning">⚠ {command.warning}</p>}

      {flags.length > 0 && (
        <details>
          <summary>Vad betyder {flags.map(f => f.flag).join(' ')}?</summary>
          <FlagList flags={flags} />
        </details>
      )}
    </form>
  )
}

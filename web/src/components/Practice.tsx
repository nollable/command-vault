import { useState } from 'react'
import { isCorrect } from '../lib/answer'
import { loadProgress, MAX_LEVEL, pickNext, progressKey, saveProgress } from '../lib/progress'
import { splitTemplate } from '../lib/template'
import type { HowTo } from '../types'

type Status = 'asking' | 'otherWay' | 'right' | 'wrong' | 'revealed'

export function Practice({ howTos }: { howTos: HowTo[] }) {
  const commands = howTos.flatMap(howTo => howTo.commands)
  const [progress, setProgress] = useState(loadProgress)
  const [command, setCommand] = useState(() => pickNext(commands, progress, null))
  const [answer, setAnswer] = useState('')
  const [status, setStatus] = useState<Status>('asking')
  const [levelBefore, setLevelBefore] = useState(0)

  const howTo = howTos.find(h => h.commands.some(c => c.id === command?.id))
  if (!command || !howTo) return <p className="message">Det finns inget att öva på här.</p>

  const isDone = status === 'right' || status === 'wrong' || status === 'revealed'
  const fields = [
    ...new Set(splitTemplate(command.template).flatMap(p => (p.type === 'field' ? p.value.replaceAll('_', ' ') : []))),
  ]
  const known = commands.filter(c => progress[progressKey(c)] === MAX_LEVEL).length

  function finish(newStatus: Status, level: number) {
    const updated = { ...progress, [progressKey(command!)]: Math.min(level, MAX_LEVEL) }
    setProgress(updated)
    saveProgress(updated)
    setStatus(newStatus)
  }

  function check() {
    if (answer.trim() === '') return
    const level = progress[progressKey(command!)] ?? 0
    setLevelBefore(level)

    if (isCorrect(command!, answer)) finish('right', level + 1)
    // Löser svaret samma uppgift på ett annat sätt får man försöka igen
    else if (howTo!.commands.some(c => isCorrect(c, answer))) setStatus('otherWay')
    else finish('wrong', 0)
  }

  function next() {
    setCommand(pickNext(commands, progress, command))
    setAnswer('')
    setStatus('asking')
  }

  return (
    <article className="card practice" aria-label="Övning">
      <p className="practice-progress">
        Du kan {known} av {commands.length}
      </p>
      <h2>{howTo.title}</h2>
      <p className="command-info">
        <span className="technology">
          <span className="dot" style={{ background: command.technology.color ?? 'var(--muted)' }} />
          {command.technology.name}
        </span>
        {command.whenToUse && <span>{command.whenToUse}</span>}
      </p>
      {fields.length > 0 && <p className="description">Hitta på egna värden för: {fields.join(', ')}</p>}

      <form
        className="command-line"
        onSubmit={e => {
          e.preventDefault()
          check()
        }}
      >
        <input
          key={command.id}
          className="answer"
          aria-label="Ditt svar"
          placeholder="Skriv kommandot"
          autoComplete="off"
          autoCapitalize="off"
          autoCorrect="off"
          spellCheck={false}
          autoFocus
          readOnly={isDone}
          value={answer}
          onChange={e => {
            setAnswer(e.target.value)
            setStatus('asking')
          }}
        />
        {!isDone && (
          <button type="submit" className="copy-button">
            Svara
          </button>
        )}
      </form>

      <div role="status">
        {status === 'otherWay' && (
          <p className="warning">Det löser också uppgiften, men här söks ett annat sätt. Prova igen.</p>
        )}
        {status === 'right' && <p className="right">Rätt!</p>}
        {status === 'wrong' && <p className="warning">Inte riktigt. Så här står det i samlingen:</p>}
        {isDone && <code className="solution">{command.template.replace(/\{\{([\p{L}\p{N}_]+)\}\}/gu, '<$1>')}</code>}
        {isDone && command.warning && <p className="warning">⚠ {command.warning}</p>}
      </div>

      <div className="practice-buttons">
        {isDone ? (
          // autoFocus gör att Enter går vidare. key behövs för att React ska skapa en ny knapp i stället för att byta text.
          <button key="next" type="button" autoFocus onClick={next}>
            Nästa
          </button>
        ) : (
          <button key="reveal" type="button" onClick={() => finish('revealed', 0)}>
            Visa svaret
          </button>
        )}
        {status === 'wrong' && (
          // Rättningen känner bara till ett sätt att skriva. ls -al är lika rätt som ls -la.
          <button type="button" onClick={() => finish('right', levelBefore + 1)}>
            Mitt svar fungerar också
          </button>
        )}
      </div>
    </article>
  )
}

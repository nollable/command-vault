import { useState } from 'react'

// Frågar en gång till innan något tas bort
export function DeleteButton({ onDelete }: { onDelete: () => Promise<void> }) {
  const [status, setStatus] = useState<'idle' | 'asking' | 'failed'>('idle')

  if (status !== 'asking') {
    return (
      <button type="button" className="link-button" onClick={() => setStatus('asking')}>
        {status === 'failed' ? 'Gick inte. Försök igen' : 'Ta bort'}
      </button>
    )
  }

  return (
    <>
      <button type="button" className="link-button danger" onClick={() => onDelete().catch(() => setStatus('failed'))}>
        Ja, ta bort
      </button>
      <button type="button" className="link-button" onClick={() => setStatus('idle')}>
        Avbryt
      </button>
    </>
  )
}

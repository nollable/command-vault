import { useState } from 'react'
import type { Command } from '../types'
import type { FieldValues } from './template'

// Håller det man skriver i fälten. Skickas flera kommandon in delar de på fält med samma namn.
export function useFieldValues(commands: Command[]) {
  const [values, setValues] = useState<FieldValues>(() => {
    const defaults: FieldValues = {}
    for (const { name, defaultValue } of commands.flatMap(c => c.parameters)) {
      defaults[name] ||= defaultValue ?? ''
    }
    return defaults
  })

  const onChange = (name: string, value: string) => setValues(old => ({ ...old, [name]: value }))

  return { values, onChange }
}

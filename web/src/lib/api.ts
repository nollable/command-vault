import type { FlagGroup, HowTo, NewCommand, Recipe } from '../types'

export type Data = { howTos: HowTo[]; recipes: Recipe[]; flagGroups: FlagGroup[] }

export async function fetchData(): Promise<Data> {
  const responses = await Promise.all([send('/api/howtos'), send('/api/recipes'), send('/api/flags')])
  const [howTos, recipes, flagGroups] = (await Promise.all(responses.map(r => r.json()))) as [HowTo[], Recipe[], FlagGroup[]]
  return { howTos, recipes, flagGroups }
}

export async function addCommand(command: NewCommand): Promise<void> {
  await send('/api/commands', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(command),
  })
}

export async function deleteCommand(id: number): Promise<void> {
  await send(`/api/commands/${id}`, { method: 'DELETE' })
}

async function send(url: string, options?: RequestInit): Promise<Response> {
  const response = await fetch(url, options)
  if (response.ok) return response

  // API:et förklarar i detail vad som är fel, till exempel att kommandot redan finns
  const problem = (await response.json().catch(() => null)) as { detail?: string } | null
  throw new Error(problem?.detail ?? `Något gick fel (${response.status}).`)
}

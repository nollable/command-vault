import type { Command } from '../types'
import { splitTemplate } from './template'

// Här spelar stora och små bokstäver ingen roll. I Bash, Git och vi gör de det: i vi är p och P olika saker.
const IGNORES_CASE = new Set(['PowerShell', 'SQL'])

// Tangenternas namn är ett undantag: esc och ctrl+r duger lika bra som Esc och Ctrl+R
const KEY_NAME = /^(Ctrl\+|Alt\+|Esc$)/

// Fälten får innehålla vad som helst: git commit -m "vad du vill" är rätt svar på git commit -m "{{meddelande}}"
export function isCorrect(command: Command, answer: string): boolean {
  const pattern = splitTemplate(command.template.replace(/;$/, ''))
    .map(part => (part.type === 'field' ? '.+' : textPattern(part.value)))
    .join('')

  const ignoresCase = IGNORES_CASE.has(command.technology.name) || KEY_NAME.test(command.template)
  return new RegExp(`^${pattern}$`, ignoresCase ? 'i' : '').test(answer.trim().replace(/;$/, ''))
}

function textPattern(text: string): string {
  return text
    .replace(/[.*+?^${}()|[\]\\/]/g, '\\$&') // tecken som betyder något särskilt i ett reguljärt uttryck
    .replace(/\s+/g, '\\s+') // extra mellanslag gör inget
    .replace(/["']/g, '["\']') // enkla och dubbla citattecken godtas lika
}

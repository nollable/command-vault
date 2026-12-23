// Samma regel som CommandTemplate.cs i API:et: bara {{namn}} är ett fält.
// \p{L} behövs för å, ä och ö, som \w inte räknar som bokstäver i JavaScript.
const FIELD = /\{\{([\p{L}\p{N}_]+)\}\}/gu

export type FieldValues = Record<string, string>

export type TemplatePart = { type: 'text' | 'field'; value: string }

// "docker logs {{container}}" blir [text "docker logs ", fält "container"]
export function splitTemplate(template: string): TemplatePart[] {
  return template
    .split(FIELD)
    .map((value, i): TemplatePart => ({ type: i % 2 === 0 ? 'text' : 'field', value }))
    .filter(part => part.value !== '')
}

export function findEmptyField(template: string, values: FieldValues): string | undefined {
  return splitTemplate(template).find(part => part.type === 'field' && !values[part.value]?.trim())?.value
}

export function fillTemplate(template: string, values: FieldValues): string {
  return splitTemplate(template)
    .map(part => (part.type === 'field' ? (values[part.value] ?? '') : part.value))
    .join('')
}

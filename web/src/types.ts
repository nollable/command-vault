// Samma form som API:et svarar med, se HowToDto.cs

export type Technology = { name: string; color: string | null }

export type Parameter = { name: string; defaultValue: string | null }

export type Command = {
  id: number
  technology: Technology
  template: string
  whenToUse: string | null
  warning: string | null
  copyCount: number
  parameters: Parameter[]
}

export type HowTo = {
  id: number
  title: string
  description: string | null
  tags: string[]
  commands: Command[]
}

export type RecipeStep = {
  order: number
  text: string
  command: Command | null
}

// Heter "Flöde" på sidan
export type Recipe = {
  id: number
  title: string
  description: string | null
  tags: string[]
  steps: RecipeStep[]
}

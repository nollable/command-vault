// Samma form som API:et svarar med, se HowToDto.cs

export type Technology = { name: string; color: string | null }

export type Parameter = { name: string; defaultValue: string | null }

export type Command = {
  id: number
  technology: Technology
  template: string
  whenToUse: string | null
  warning: string | null
  isOwn: boolean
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

// Se FlagGroupDto.cs. long är samma flagga utskriven, till exempel --interactive för -i.
export type Flag = { flag: string; long: string | null; meaning: string }

export type FlagCombination = { flags: string; meaning: string; template: string }

export type FlagGroup = {
  technology: Technology
  command: string
  flags: Flag[]
  combinations: FlagCombination[]
}

// Det som skickas till API:et, se CreateCommandDto.cs
export type NewCommand = {
  title: string
  technology: string
  color: string
  template: string
  whenToUse: string
  warning: string
  tags: string[]
}

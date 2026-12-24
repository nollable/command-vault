import { useEffect, useMemo, useRef, useState } from 'react'
import { AddCommand } from './components/AddCommand'
import { FlagCard } from './components/FlagCard'
import { HowToCard } from './components/HowToCard'
import { Practice } from './components/Practice'
import { RecipeCard } from './components/RecipeCard'
import { SearchBar } from './components/SearchBar'
import { TechnologyFilter } from './components/TechnologyFilter'
import { deleteCommand, fetchData, type Data } from './lib/api'
import { searchFlags } from './lib/flags'
import {
  createSearch,
  filterByTechnology,
  filterRecipesByTechnology,
  HOW_TO_KEYS,
  RECIPE_KEYS,
} from './lib/search'
import type { HowTo, Technology } from './types'

type View = 'commands' | 'flags' | 'recipes' | 'practice' | 'add'

const EMPTY: Data = { howTos: [], recipes: [], flagGroups: [] }
const MAX_HINTS = 2

export function App() {
  const [data, setData] = useState<Data | null>(null)
  const [failed, setFailed] = useState(false)
  // ?q=docker i adressen fyller i sökningen, så att startsidan kan länka direkt till en sökning
  const [search, setSearch] = useState(() => new URLSearchParams(location.search).get('q') ?? '')
  const [technology, setTechnology] = useState<string | null>(null)
  const [view, setView] = useState<View>('commands')
  const [openRecipeId, setOpenRecipeId] = useState<number | null>(null)
  const resultsRef = useRef<HTMLElement>(null)

  // Hämtar allt en gång. Sedan sker sökningen här i webbläsaren.
  useEffect(() => {
    fetchData()
      .then(setData)
      .catch(() => setFailed(true))
  }, [])

  const { howTos, recipes, flagGroups } = data ?? EMPTY
  const technologies = useMemo(() => listTechnologies(howTos), [howTos])
  const searchHowTos = useMemo(() => createSearch(howTos, HOW_TO_KEYS), [howTos])
  const searchRecipes = useMemo(() => createSearch(recipes, RECIPE_KEYS), [recipes])

  const foundHowTos = useMemo(
    () => filterByTechnology(searchHowTos(search), technology),
    [searchHowTos, search, technology],
  )
  const foundRecipes = useMemo(
    () => filterRecipesByTechnology(searchRecipes(search), technology),
    [searchRecipes, search, technology],
  )

  const foundFlagGroups = useMemo(
    () => searchFlags(flagGroups, search).filter(g => technology === null || g.technology.name === technology),
    [flagGroups, search, technology],
  )

  // Övningen följer teknikfiltret men inte sökningen
  const practiceHowTos = useMemo(() => filterByTechnology(howTos, technology), [howTos, technology])

  const isEmpty =
    data !== null &&
    ((view === 'commands' && foundHowTos.length === 0) ||
      (view === 'flags' && foundFlagGroups.length === 0) ||
      (view === 'recipes' && foundRecipes.length === 0))
  // Tipsa bara om flöden när man har sökt på något
  const hints = view === 'commands' && search.trim() !== '' ? foundRecipes.slice(0, MAX_HINTS) : []
  // Söker man på en flagga, till exempel -p, är det oftast förklaringen man vill åt
  const showFlagHint = view === 'commands' && /(^|\s)-/.test(search) && foundFlagGroups.length > 0

  function openRecipe(id: number) {
    setView('recipes')
    setOpenRecipeId(id)
  }

  // Hämtar om allt efter en ändring, så att sidan alltid visar det som finns i databasen
  const reload = () => fetchData().then(setData, () => setFailed(true))

  async function showAdded(title: string) {
    await reload()
    setTechnology(null)
    setSearch(title)
    setView('commands')
  }

  async function removeCommand(id: number) {
    await deleteCommand(id)
    await reload()
  }

  function submitSearch() {
    if (view === 'recipes') {
      if (foundRecipes.length > 0) setOpenRecipeId(foundRecipes[0].id)
      return
    }
    // Enter i sökfältet gör samma sak som att klicka på första träffens knapp
    resultsRef.current?.querySelector<HTMLButtonElement>('.copy-button')?.click()
  }

  return (
    <main>
      <h1>Command Vault</h1>
      {(view === 'commands' || view === 'flags' || view === 'recipes') && (
        <SearchBar
          search={search}
          setSearch={setSearch}
          onSubmit={submitSearch}
          placeholder={
            view === 'flags' ? 'Sök flagga eller kommando. Till exempel -p' : 'Vad vill du göra? Till exempel ångra commit'
          }
        />
      )}

      <div className="views" role="group" aria-label="Visa">
        <button type="button" aria-pressed={view === 'commands'} onClick={() => setView('commands')}>
          Kommandon
        </button>
        <button type="button" aria-pressed={view === 'flags'} onClick={() => setView('flags')}>
          Flaggor
        </button>
        <button type="button" aria-pressed={view === 'recipes'} onClick={() => setView('recipes')}>
          Flöden
        </button>
        <button type="button" aria-pressed={view === 'practice'} onClick={() => setView('practice')}>
          Öva
        </button>
        <button type="button" aria-pressed={view === 'add'} onClick={() => setView('add')}>
          Lägg till
        </button>
      </div>

      {view !== 'add' && (
        <TechnologyFilter technologies={technologies} selected={technology} onSelect={setTechnology} />
      )}

      {failed && (
        <p className="message" role="alert">
          Kunde inte hämta kommandona. Kontrollera att API:et är igång och ladda om sidan.
        </p>
      )}
      {!failed && data === null && <p className="message">Hämtar kommandon …</p>}

      {(showFlagHint || hints.length > 0) && (
        <div className="hints">
          {showFlagHint && (
            <button type="button" onClick={() => setView('flags')}>
              Vad betyder {search.trim()}? →
            </button>
          )}
          {hints.map(recipe => (
            <button key={recipe.id} type="button" onClick={() => openRecipe(recipe.id)}>
              Flöde: {recipe.title} →
            </button>
          ))}
        </div>
      )}

      {isEmpty && <p className="message">Inga träffar. Prova ett annat ord eller ta bort filtret.</p>}

      <section ref={resultsRef} aria-label="Resultat">
        {view === 'commands' &&
          foundHowTos.map(howTo => (
            <HowToCard key={howTo.id} howTo={howTo} flagGroups={flagGroups} onDelete={removeCommand} />
          ))}
        {view === 'flags' && foundFlagGroups.map(group => <FlagCard key={group.command} group={group} />)}
        {view === 'recipes' &&
          foundRecipes.map(recipe => (
            <RecipeCard
              key={recipe.id}
              recipe={recipe}
              flagGroups={flagGroups}
              open={recipe.id === openRecipeId}
              onToggle={() => setOpenRecipeId(recipe.id === openRecipeId ? null : recipe.id)}
            />
          ))}
        {/* key gör att en ny fråga väljs när man byter teknik */}
        {view === 'practice' && data !== null && <Practice key={technology} howTos={practiceHowTos} />}
        {view === 'add' && data !== null && (
          <AddCommand titles={howTos.map(h => h.title)} technologies={technologies} onAdded={showAdded} />
        )}
      </section>
    </main>
  )
}

function listTechnologies(howTos: HowTo[]): Technology[] {
  const byName = new Map(howTos.flatMap(h => h.commands).map(c => [c.technology.name, c.technology]))
  return [...byName.values()].sort((a, b) => a.name.localeCompare(b.name, 'sv'))
}

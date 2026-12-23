import { useEffect, useMemo, useRef, useState } from 'react'
import { HowToCard } from './components/HowToCard'
import { SearchBar } from './components/SearchBar'
import { TechnologyFilter } from './components/TechnologyFilter'
import { createSearch, filterByTechnology } from './lib/search'
import type { HowTo, Technology } from './types'

export function App() {
  const [howTos, setHowTos] = useState<HowTo[] | null>(null)
  const [failed, setFailed] = useState(false)
  // ?q=docker i adressen fyller i sökningen, så att startsidan kan länka direkt till en sökning
  const [search, setSearch] = useState(() => new URLSearchParams(location.search).get('q') ?? '')
  const [technology, setTechnology] = useState<string | null>(null)
  const resultsRef = useRef<HTMLElement>(null)

  // Hämtar allt en gång. Sedan sker sökningen här i webbläsaren.
  useEffect(() => {
    fetch('/api/howtos')
      .then(response => {
        if (!response.ok) throw new Error(`API:et svarade ${response.status}`)
        return response.json() as Promise<HowTo[]>
      })
      .then(setHowTos)
      .catch(() => setFailed(true))
  }, [])

  const technologies = useMemo(() => listTechnologies(howTos ?? []), [howTos])
  const runSearch = useMemo(() => createSearch(howTos ?? []), [howTos])
  const results = useMemo(
    () => filterByTechnology(runSearch(search), technology),
    [runSearch, search, technology],
  )

  return (
    <main>
      <h1>Command Vault</h1>
      <SearchBar
        search={search}
        setSearch={setSearch}
        // Enter i sökfältet gör samma sak som att klicka på första träffens knapp
        onSubmit={() => resultsRef.current?.querySelector<HTMLButtonElement>('.copy-button')?.click()}
      />
      <TechnologyFilter technologies={technologies} selected={technology} onSelect={setTechnology} />

      {failed && (
        <p className="message" role="alert">
          Kunde inte hämta kommandona. Kontrollera att API:et är igång och ladda om sidan.
        </p>
      )}
      {!failed && howTos === null && <p className="message">Hämtar kommandon …</p>}
      {howTos !== null && results.length === 0 && (
        <p className="message">Inga träffar. Prova ett annat ord eller ta bort filtret.</p>
      )}

      <section ref={resultsRef} aria-label="Resultat">
        {results.map(howTo => (
          <HowToCard key={howTo.id} howTo={howTo} />
        ))}
      </section>
    </main>
  )
}

function listTechnologies(howTos: HowTo[]): Technology[] {
  const byName = new Map(howTos.flatMap(h => h.commands).map(c => [c.technology.name, c.technology]))
  return [...byName.values()].sort((a, b) => a.name.localeCompare(b.name, 'sv'))
}

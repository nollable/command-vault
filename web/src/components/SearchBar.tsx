import { useEffect, useRef } from 'react'

type Props = {
  search: string
  setSearch: (value: string) => void
  onSubmit: () => void
  placeholder: string
}

export function SearchBar({ search, setSearch, onSubmit, placeholder }: Props) {
  const inputRef = useRef<HTMLInputElement>(null)

  // "/" hoppar till sökfältet, om man inte redan skriver i ett fält
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === '/' && document.activeElement?.tagName !== 'INPUT') {
        e.preventDefault()
        inputRef.current?.focus()
      }
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [])

  return (
    <form
      role="search"
      onSubmit={e => {
        e.preventDefault()
        onSubmit()
      }}
    >
      <input
        ref={inputRef}
        className="search"
        type="search"
        aria-label="Sök kommando"
        placeholder={placeholder}
        autoComplete="off"
        autoFocus
        value={search}
        onChange={e => setSearch(e.target.value)}
        onKeyDown={e => {
          if (e.key === 'Escape') setSearch('')
        }}
      />
    </form>
  )
}

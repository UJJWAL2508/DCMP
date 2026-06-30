import { useEffect, useState, useRef } from 'react'
import { Link } from 'react-router-dom'
import { getCategories, getPublicPages, searchPages } from '../api'
import type { Category, Page } from '../types'
import { formatDate } from '../utils/textUtils'

type ActiveTab = 'home' | Category

export default function HomePage() {
  const [categories, setCategories] = useState<Category[]>([])
  const [activeTab, setActiveTab] = useState<ActiveTab>('home')
  const [pages, setPages] = useState<Page[]>([])
  const [query, setQuery] = useState('')
  const [searchResults, setSearchResults] = useState<Page[]>([])
  const [searching, setSearching] = useState(false)
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    getCategories().then(cats => setCategories(cats))
  }, [])

  // Load pages when a category tab is selected
  useEffect(() => {
    if (activeTab === 'home') return
    getPublicPages(activeTab.slug).then(setPages)
  }, [activeTab])

  // Debounced search
  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current)
    if (!query.trim()) { setSearchResults([]); setSearching(false); return }
    setSearching(true)
    debounceRef.current = setTimeout(async () => {
      try {
        const results = await searchPages(query.trim())
        setSearchResults(Array.isArray(results) ? results : [])
      } catch {
        setSearchResults([])
      }
      setSearching(false)
    }, 300)
  }, [query])

  const handleTabClick = (tab: ActiveTab) => {
    setActiveTab(tab)
    setQuery('')
    setSearchResults([])
  }

  return (
    <div className="min-h-screen bg-black">
      <header className="bg-zinc-950 border-b border-zinc-800">
        <div className="max-w-6xl mx-auto px-4 py-4 flex justify-between items-center">
          <Link to="/" className="text-2xl font-bold text-white tracking-tight">UjjwalJainBlogs</Link>
          <Link to="/admin" className="text-sm text-zinc-400 hover:text-white border border-zinc-700 rounded px-3 py-1.5 transition-colors">
            Admin
          </Link>
        </div>
      </header>

      {/* Tabs */}
      <div className="bg-zinc-950 border-b border-zinc-800">
        <div className="max-w-6xl mx-auto px-4">
          <div className="flex space-x-1 overflow-x-auto">

            {/* Home tab */}
            <button
              onClick={() => handleTabClick('home')}
              className={`px-5 py-3 text-sm font-medium border-b-2 whitespace-nowrap transition-colors ${
                activeTab === 'home'
                  ? 'border-indigo-500 text-indigo-400'
                  : 'border-transparent text-zinc-500 hover:text-zinc-300 hover:border-zinc-600'
              }`}
            >
              Home
            </button>

            {/* Category tabs */}
            {categories.map(cat => (
              <button
                key={cat.id}
                onClick={() => handleTabClick(cat)}
                className={`px-5 py-3 text-sm font-medium border-b-2 whitespace-nowrap transition-colors ${
                  activeTab !== 'home' && (activeTab as Category).id === cat.id
                    ? 'border-indigo-500 text-indigo-400'
                    : 'border-transparent text-zinc-500 hover:text-zinc-300 hover:border-zinc-600'
                }`}
              >
                {cat.name}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Content area */}
      <div className="max-w-6xl mx-auto px-4 py-8">

        {/* Home tab: search */}
        {activeTab === 'home' && (
          <div>
            <div className="mb-6">
              <p className="text-zinc-400 text-sm mb-3">Search across all published pages</p>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-600">
                  <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-4.35-4.35M17 11A6 6 0 1 1 5 11a6 6 0 0 1 12 0z" />
                  </svg>
                </span>
                <input
                  value={query}
                  onChange={e => setQuery(e.target.value)}
                  placeholder="Search pages by title..."
                  autoFocus
                  className="w-full bg-zinc-900 border border-zinc-700 rounded-lg pl-9 pr-4 py-3 text-white placeholder-zinc-600 focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm"
                />
                {query && (
                  <button
                    onClick={() => setQuery('')}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-600 hover:text-zinc-400"
                  >
                    ✕
                  </button>
                )}
              </div>
            </div>

            {/* Search results */}
            {query.trim() && (
              <div>
                {searching ? (
                  <p className="text-zinc-600 text-sm">Searching...</p>
                ) : searchResults.length === 0 ? (
                  <p className="text-zinc-600 text-sm">No pages found matching "<span className="text-zinc-400">{query}</span>"</p>
                ) : (
                  <>
                    <p className="text-zinc-600 text-xs mb-3">{searchResults.length} result{searchResults.length !== 1 ? 's' : ''} for "<span className="text-zinc-400">{query}</span>"</p>
                    <div className="grid gap-2">
                      {searchResults.map(page => (
                        <Link
                          key={page.id}
                          to={`/${page.categorySlug}/${page.slug}`}
                          className="flex items-center justify-between bg-zinc-900 rounded-lg border border-zinc-800 px-5 py-4 hover:border-indigo-500 hover:bg-zinc-800 transition-all group"
                        >
                          <span className="text-white font-medium group-hover:text-indigo-300 transition-colors">
                            {highlightMatch(page.title, query)}
                          </span>
                          <span className="text-xs text-zinc-600 ml-4 shrink-0">{page.categorySlug}</span>
                        </Link>
                      ))}
                    </div>
                  </>
                )}
              </div>
            )}

            {/* Empty state when no query */}
            {!query.trim() && (
              <div className="text-center py-16 text-zinc-700">
                <svg xmlns="http://www.w3.org/2000/svg" className="w-10 h-10 mx-auto mb-3 opacity-40" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M21 21l-4.35-4.35M17 11A6 6 0 1 1 5 11a6 6 0 0 1 12 0z" />
                </svg>
                <p className="text-sm">Type to search through all published pages</p>
              </div>
            )}
          </div>
        )}

        {/* Category tab: page list */}
        {activeTab !== 'home' && (
          <>
            <h2 className="text-xl font-semibold text-white mb-4">{(activeTab as Category).name}</h2>
            {pages.length === 0 ? (
              <p className="text-zinc-600">No published pages yet.</p>
            ) : (
              <div className="grid gap-2">
                {pages.map(page => (
                  <Link
                    key={page.id}
                    to={`/${(activeTab as Category).slug}/${page.slug}`}
                    className="block bg-zinc-900 rounded-lg border border-zinc-800 px-5 py-4 hover:border-indigo-500 hover:bg-zinc-800 transition-all"
                  >
                    <span className="text-white font-medium">{page.title}</span>
                    <span className="block text-xs text-zinc-600 mt-1">Updated {formatDate(page.updatedAt)}</span>
                  </Link>
                ))}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  )
}

// Bold the matching substring in the title
function highlightMatch(title: string, query: string) {
  const idx = title.toLowerCase().indexOf(query.toLowerCase())
  if (idx === -1) return <>{title}</>
  return (
    <>
      {title.slice(0, idx)}
      <span className="text-indigo-400 font-semibold">{title.slice(idx, idx + query.length)}</span>
      {title.slice(idx + query.length)}
    </>
  )
}

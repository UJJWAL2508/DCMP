import { useEffect, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { getPublicPage, getCategories } from '../api'
import type { Page, Category } from '../types'
import BlockRenderer from '../components/BlockRenderer'
import { toHeadingId, estimateReadingTime, formatDate } from '../utils/textUtils'

interface TocEntry { level: number; text: string; id: string }

export default function ContentPage() {
  const { categorySlug, pageSlug } = useParams<{ categorySlug: string; pageSlug: string }>()
  const [page, setPage] = useState<Page | null>(null)
  const [category, setCategory] = useState<Category | null>(null)
  const [error, setError] = useState(false)
  const [activeId, setActiveId] = useState<string>('')

  useEffect(() => {
    if (!pageSlug) return
    getPublicPage(pageSlug)
      .then(p => { setPage(p); document.title = `${p.title} — UjjwalJainBlogs` })
      .catch(() => setError(true))
    if (categorySlug) {
      getCategories().then(cats => setCategory(cats.find(c => c.slug === categorySlug) || null))
    }
    return () => { document.title = 'UjjwalJainBlogs' }
  }, [pageSlug, categorySlug])

  // Highlight active TOC entry on scroll
  useEffect(() => {
    if (!page?.blocks) return
    const observer = new IntersectionObserver(entries => {
      entries.forEach(e => { if (e.isIntersecting) setActiveId(e.target.id) })
    }, { rootMargin: '-20% 0px -70% 0px' })
    document.querySelectorAll('h1[id],h2[id],h3[id],h4[id],h5[id],h6[id]')
      .forEach(el => observer.observe(el))
    return () => observer.disconnect()
  }, [page])

  if (error) return (
    <div className="min-h-screen bg-black flex items-center justify-center">
      <p className="text-zinc-500">Page not found or not published.</p>
    </div>
  )
  if (!page) return null

  const toc: TocEntry[] = (page.blocks || [])
    .filter(b => b.type === 'heading')
    .map(b => {
      try {
        const c = JSON.parse(b.content)
        return { level: c.level || 1, text: c.text || '', id: toHeadingId(c.text || '') }
      } catch { return null }
    })
    .filter((e): e is TocEntry => e !== null && e.text.length > 0)

  const readingTime = estimateReadingTime(page.blocks || [])
  const hasToc = toc.length >= 2

  return (
    <div className="min-h-screen bg-black">
      <header className="bg-zinc-950 border-b border-zinc-800">
        <div className="max-w-6xl mx-auto px-4 py-4 flex justify-between items-center">
          <Link to="/" className="text-2xl font-bold text-white tracking-tight">UjjwalJainBlogs</Link>
          <Link to="/admin" className="text-sm text-zinc-400 hover:text-white border border-zinc-700 rounded px-3 py-1.5 transition-colors">Admin</Link>
        </div>
      </header>

      <div className="max-w-6xl mx-auto px-4 py-6">
        {/* Breadcrumb */}
        <nav className="flex items-center gap-1.5 text-sm text-zinc-600 mb-6">
          <Link to="/" className="hover:text-zinc-400 transition-colors">Home</Link>
          <span>/</span>
          {category && (
            <>
              <Link to={`/${categorySlug}`} className="hover:text-zinc-400 transition-colors">{category.name}</Link>
              <span>/</span>
            </>
          )}
          <span className="text-zinc-400 truncate">{page.title}</span>
        </nav>

        <div className={`flex gap-10 ${hasToc ? 'items-start' : ''}`}>
          {/* Main content */}
          <article className="flex-1 min-w-0">
            {/* Page meta */}
            <div className="flex items-center gap-3 text-xs text-zinc-600 mb-6 flex-wrap">
              <span>{readingTime} min read</span>
              <span>·</span>
              <span>Updated {formatDate(page.updatedAt)}</span>
            </div>

            {(page.blocks || []).map(block => (
              <BlockRenderer key={block.id} block={block} />
            ))}
          </article>

          {/* Table of Contents — sticky sidebar */}
          {hasToc && (
            <aside className="hidden lg:block w-56 shrink-0">
              <div className="sticky top-8">
                <p className="text-xs font-semibold text-zinc-500 uppercase tracking-wider mb-3">On this page</p>
                <nav className="space-y-1">
                  {toc.map(entry => (
                    <a
                      key={entry.id}
                      href={`#${entry.id}`}
                      onClick={e => {
                        e.preventDefault()
                        document.getElementById(entry.id)?.scrollIntoView({ behavior: 'smooth' })
                        setActiveId(entry.id)
                      }}
                      className={`block text-sm py-0.5 transition-colors border-l-2 pl-3 ${
                        activeId === entry.id
                          ? 'border-indigo-500 text-indigo-400'
                          : 'border-transparent text-zinc-600 hover:text-zinc-300 hover:border-zinc-600'
                      }`}
                      style={{ paddingLeft: `${(entry.level - 1) * 10 + 12}px` }}
                    >
                      {entry.text}
                    </a>
                  ))}
                </nav>
              </div>
            </aside>
          )}
        </div>
      </div>
    </div>
  )
}

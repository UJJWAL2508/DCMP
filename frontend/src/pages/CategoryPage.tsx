import { useEffect, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { getPublicPages, getCategories } from '../api'
import type { Category, Page } from '../types'
import { formatDate } from '../utils/textUtils'

export default function CategoryPage() {
  const { categorySlug } = useParams<{ categorySlug: string }>()
  const [pages, setPages] = useState<Page[]>([])
  const [category, setCategory] = useState<Category | null>(null)

  useEffect(() => {
    if (!categorySlug) return
    getCategories().then(cats => setCategory(cats.find(c => c.slug === categorySlug) || null))
    getPublicPages(categorySlug).then(setPages)
  }, [categorySlug])

  return (
    <div className="min-h-screen bg-black">
      <header className="bg-zinc-950 border-b border-zinc-800">
        <div className="max-w-6xl mx-auto px-4 py-4 flex justify-between items-center">
          <Link to="/" className="text-2xl font-bold text-white tracking-tight">UjjwalJainBlogs</Link>
          <Link to="/admin" className="text-sm text-zinc-400 hover:text-white border border-zinc-700 rounded px-3 py-1.5 transition-colors">Admin</Link>
        </div>
      </header>
      <div className="max-w-6xl mx-auto px-4 py-8">
        <Link to="/" className="text-sm text-indigo-400 hover:text-indigo-300 mb-4 block">← Back</Link>
        <h1 className="text-2xl font-bold text-white mb-6">{category?.name}</h1>
        <div className="grid gap-2">
          {pages.map(page => (
            <Link key={page.id} to={`/${categorySlug}/${page.slug}`}
              className="block bg-zinc-900 rounded-lg border border-zinc-800 px-5 py-4 hover:border-indigo-500 hover:bg-zinc-800 transition-all">
              <span className="text-white font-medium">{page.title}</span>
              <span className="block text-xs text-zinc-600 mt-1">Updated {formatDate(page.updatedAt)}</span>
            </Link>
          ))}
        </div>
      </div>
    </div>
  )
}

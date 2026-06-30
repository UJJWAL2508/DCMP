import { useEffect, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import {
  DndContext, closestCenter, PointerSensor, KeyboardSensor, useSensor, useSensors, type DragEndEvent
} from '@dnd-kit/core'
import {
  arrayMove, SortableContext, sortableKeyboardCoordinates, verticalListSortingStrategy, useSortable
} from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { getCategories, getPagesForCategory, createPage, updatePage, deletePage, reorderPages } from '../../api'
import type { Category, Page } from '../../types'

function SortablePage({ page, onEdit, onDelete }: {
  page: Page; onEdit: (p: Page) => void; onDelete: (id: number) => void
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: page.id })
  const style = { transform: CSS.Transform.toString(transform), transition, opacity: isDragging ? 0.4 : 1 }
  return (
    <div ref={setNodeRef} style={style}
      className="flex items-center gap-3 bg-zinc-900 rounded-lg border border-zinc-800 px-4 py-3">
      <span {...attributes} {...listeners} className="cursor-grab text-zinc-600 hover:text-zinc-400 text-lg select-none">⠿</span>
      <div className="flex-1">
        <span className="font-medium text-white">{page.title}</span>
        <span className={`ml-2 text-xs px-1.5 py-0.5 rounded ${page.status === 'published' ? 'bg-green-900/60 text-green-400' : 'bg-zinc-800 text-zinc-500'}`}>
          {page.status}
        </span>
        <span className="ml-2 text-xs text-zinc-600">/{page.slug}</span>
      </div>
      <Link to={`/admin/pages/${page.id}/edit`}
        className="text-xs text-indigo-400 hover:text-indigo-300 mr-3 transition-colors">Edit Content</Link>
      <button onClick={() => onEdit(page)} className="text-xs text-zinc-500 hover:text-white mr-2 transition-colors">Edit</button>
      <button onClick={() => onDelete(page.id)} className="text-xs text-red-500 hover:text-red-400 transition-colors">Delete</button>
    </div>
  )
}

export default function AdminPages() {
  const { categoryId } = useParams<{ categoryId: string }>()
  const [category, setCategory] = useState<Category | null>(null)
  const [pages, setPages] = useState<Page[]>([])
  const [newTitle, setNewTitle] = useState('')
  const [editingPage, setEditingPage] = useState<Page | null>(null)

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  )

  useEffect(() => {
    if (!categoryId) return
    getCategories().then(cats => setCategory(cats.find(c => c.id === Number(categoryId)) || null))
    getPagesForCategory(Number(categoryId)).then(setPages)
  }, [categoryId])

  const handleCreate = async () => {
    if (!newTitle.trim() || !categoryId) return
    const p = await createPage(Number(categoryId), newTitle.trim())
    setPages(prev => [...prev, p])
    setNewTitle('')
  }

  const handleDelete = async (id: number) => {
    if (!confirm('Delete this page?')) return
    await deletePage(id)
    setPages(prev => prev.filter(p => p.id !== id))
  }

  const handleEditSave = async () => {
    if (!editingPage) return
    const updated = await updatePage(editingPage.id, {
      title: editingPage.title, slug: editingPage.slug, status: editingPage.status
    })
    setPages(prev => prev.map(p => p.id === updated.id ? updated : p))
    setEditingPage(null)
  }

  const handleDragEnd = async (event: DragEndEvent) => {
    const { active, over } = event
    if (!over || active.id === over.id) return
    const oldIndex = pages.findIndex(p => p.id === active.id)
    const newIndex = pages.findIndex(p => p.id === over.id)
    const reordered = arrayMove(pages, oldIndex, newIndex)
    setPages(reordered)
    await reorderPages(reordered.map(p => p.id))
  }

  return (
    <div>
      <Link to="/admin/categories" className="text-sm text-indigo-400 hover:text-indigo-300 mb-4 block">← Back to Categories</Link>
      <h1 className="text-2xl font-bold text-white mb-6">Pages in: <span className="text-indigo-400">{category?.name}</span></h1>

      <div className="bg-zinc-900 rounded-lg border border-zinc-800 p-4 mb-6 flex gap-2">
        <input
          value={newTitle}
          onChange={e => setNewTitle(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && handleCreate()}
          placeholder="New page title..."
          className="flex-1 bg-zinc-800 border border-zinc-700 rounded px-3 py-2 text-sm text-white placeholder-zinc-600 focus:outline-none focus:ring-2 focus:ring-indigo-500"
        />
        <button onClick={handleCreate}
          className="bg-indigo-600 text-white px-4 py-2 rounded text-sm hover:bg-indigo-500 transition-colors">Add Page</button>
      </div>

      {editingPage && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50">
          <div className="bg-zinc-900 border border-zinc-700 rounded-xl shadow-2xl p-6 w-full max-w-md">
            <h2 className="text-lg font-semibold text-white mb-4">Edit Page</h2>
            <label className="block text-sm text-zinc-400 mb-1">Title</label>
            <input value={editingPage.title}
              onChange={e => setEditingPage({ ...editingPage, title: e.target.value })}
              className="w-full bg-zinc-800 border border-zinc-700 rounded px-3 py-2 text-white mb-3 focus:outline-none focus:ring-2 focus:ring-indigo-500" />
            <label className="block text-sm text-zinc-400 mb-1">Slug</label>
            <input value={editingPage.slug}
              onChange={e => setEditingPage({ ...editingPage, slug: e.target.value })}
              className="w-full bg-zinc-800 border border-zinc-700 rounded px-3 py-2 text-white mb-3 focus:outline-none focus:ring-2 focus:ring-indigo-500" />
            <label className="block text-sm text-zinc-400 mb-1">Status</label>
            <select value={editingPage.status}
              onChange={e => setEditingPage({ ...editingPage, status: e.target.value as 'draft' | 'published' })}
              className="w-full bg-zinc-800 border border-zinc-700 rounded px-3 py-2 text-white mb-4 focus:outline-none focus:ring-2 focus:ring-indigo-500">
              <option value="draft">Draft</option>
              <option value="published">Published</option>
            </select>
            <div className="flex gap-2 justify-end">
              <button onClick={() => setEditingPage(null)} className="px-4 py-2 text-sm text-zinc-400 hover:text-white transition-colors">Cancel</button>
              <button onClick={handleEditSave} className="px-4 py-2 text-sm bg-indigo-600 text-white rounded hover:bg-indigo-500 transition-colors">Save</button>
            </div>
          </div>
        </div>
      )}

      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
        <SortableContext items={pages.map(p => p.id)} strategy={verticalListSortingStrategy}>
          <div className="space-y-2">
            {pages.map(page => (
              <SortablePage key={page.id} page={page} onEdit={setEditingPage} onDelete={handleDelete} />
            ))}
          </div>
        </SortableContext>
      </DndContext>
      {pages.length === 0 && <p className="text-zinc-600 text-sm">No pages yet.</p>}
    </div>
  )
}

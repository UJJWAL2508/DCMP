import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  DndContext, closestCenter, KeyboardSensor, PointerSensor, useSensor, useSensors,
  type DragEndEvent
} from '@dnd-kit/core'
import {
  arrayMove, SortableContext, sortableKeyboardCoordinates, verticalListSortingStrategy,
  useSortable
} from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { getCategories, createCategory, updateCategory, deleteCategory, reorderCategories } from '../../api'
import type { Category } from '../../types'

function SortableCategory({ category, onEdit, onDelete }: {
  category: Category
  onEdit: (c: Category) => void
  onDelete: (id: number) => void
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: category.id })
  const style = { transform: CSS.Transform.toString(transform), transition, opacity: isDragging ? 0.4 : 1 }
  return (
    <div ref={setNodeRef} style={style}
      className="flex items-center gap-3 bg-zinc-900 rounded-lg border border-zinc-800 px-4 py-3">
      <span {...attributes} {...listeners} className="cursor-grab text-zinc-600 hover:text-zinc-400 text-lg select-none">⠿</span>
      <div className="flex-1">
        <span className="font-medium text-white">{category.name}</span>
        <span className="ml-2 text-xs text-zinc-600">/{category.slug}</span>
      </div>
      <Link to={`/admin/categories/${category.id}/pages`}
        className="text-xs text-indigo-400 hover:text-indigo-300 mr-3">Manage Pages</Link>
      <button onClick={() => onEdit(category)}
        className="text-xs text-zinc-500 hover:text-white mr-2 transition-colors">Edit</button>
      <button onClick={() => onDelete(category.id)}
        className="text-xs text-red-500 hover:text-red-400 transition-colors">Delete</button>
    </div>
  )
}

export default function AdminCategories() {
  const [categories, setCategories] = useState<Category[]>([])
  const [newName, setNewName] = useState('')
  const [editingId, setEditingId] = useState<number | null>(null)
  const [editName, setEditName] = useState('')
  const [editSlug, setEditSlug] = useState('')

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  )

  useEffect(() => { getCategories().then(setCategories) }, [])

  const handleCreate = async () => {
    if (!newName.trim()) return
    const cat = await createCategory(newName.trim())
    setCategories(prev => [...prev, cat])
    setNewName('')
  }

  const handleEdit = (c: Category) => {
    setEditingId(c.id); setEditName(c.name); setEditSlug(c.slug)
  }

  const handleEditSave = async () => {
    if (!editingId) return
    const updated = await updateCategory(editingId, editName, editSlug)
    setCategories(prev => prev.map(c => c.id === editingId ? updated : c))
    setEditingId(null)
  }

  const handleDelete = async (id: number) => {
    if (!confirm('Delete this category?')) return
    await deleteCategory(id)
    setCategories(prev => prev.filter(c => c.id !== id))
  }

  const handleDragEnd = async (event: DragEndEvent) => {
    const { active, over } = event
    if (!over || active.id === over.id) return
    const oldIndex = categories.findIndex(c => c.id === active.id)
    const newIndex = categories.findIndex(c => c.id === over.id)
    const reordered = arrayMove(categories, oldIndex, newIndex)
    setCategories(reordered)
    await reorderCategories(reordered.map(c => c.id))
  }

  return (
    <div>
      <h1 className="text-2xl font-bold text-white mb-6">Categories</h1>

      <div className="bg-zinc-900 rounded-lg border border-zinc-800 p-4 mb-6 flex gap-2">
        <input
          value={newName}
          onChange={e => setNewName(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && handleCreate()}
          placeholder="New category name..."
          className="flex-1 bg-zinc-800 border border-zinc-700 rounded px-3 py-2 text-sm text-white placeholder-zinc-600 focus:outline-none focus:ring-2 focus:ring-indigo-500"
        />
        <button onClick={handleCreate}
          className="bg-indigo-600 text-white px-4 py-2 rounded text-sm hover:bg-indigo-500 transition-colors">
          Add Category
        </button>
      </div>

      {editingId && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50">
          <div className="bg-zinc-900 border border-zinc-700 rounded-xl shadow-2xl p-6 w-full max-w-md">
            <h2 className="text-lg font-semibold text-white mb-4">Edit Category</h2>
            <label className="block text-sm text-zinc-400 mb-1">Name</label>
            <input value={editName} onChange={e => setEditName(e.target.value)}
              className="w-full bg-zinc-800 border border-zinc-700 rounded px-3 py-2 text-white mb-3 focus:outline-none focus:ring-2 focus:ring-indigo-500" />
            <label className="block text-sm text-zinc-400 mb-1">Slug</label>
            <input value={editSlug} onChange={e => setEditSlug(e.target.value)}
              className="w-full bg-zinc-800 border border-zinc-700 rounded px-3 py-2 text-white mb-4 focus:outline-none focus:ring-2 focus:ring-indigo-500" />
            <div className="flex gap-2 justify-end">
              <button onClick={() => setEditingId(null)} className="px-4 py-2 text-sm text-zinc-400 hover:text-white transition-colors">Cancel</button>
              <button onClick={handleEditSave} className="px-4 py-2 text-sm bg-indigo-600 text-white rounded hover:bg-indigo-500 transition-colors">Save</button>
            </div>
          </div>
        </div>
      )}

      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
        <SortableContext items={categories.map(c => c.id)} strategy={verticalListSortingStrategy}>
          <div className="space-y-2">
            {categories.map(cat => (
              <SortableCategory key={cat.id} category={cat} onEdit={handleEdit} onDelete={handleDelete} />
            ))}
          </div>
        </SortableContext>
      </DndContext>
      {categories.length === 0 && <p className="text-zinc-600 text-sm">No categories yet.</p>}
    </div>
  )
}

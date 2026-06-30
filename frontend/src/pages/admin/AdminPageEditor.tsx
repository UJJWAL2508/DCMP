import { useEffect, useState, useRef } from 'react'
import { useParams, Link } from 'react-router-dom'
import {
  DndContext, closestCenter, PointerSensor, KeyboardSensor, useSensor, useSensors, type DragEndEvent
} from '@dnd-kit/core'
import {
  arrayMove, SortableContext, sortableKeyboardCoordinates, verticalListSortingStrategy, useSortable
} from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { getPage, updatePage, createBlock, updateBlock, deleteBlock, reorderBlocks, uploadImage } from '../../api'
import type { Block, Page, BlockType } from '../../types'

const LANGUAGES = ['java', 'javascript', 'typescript', 'python', 'sql', 'bash', 'json', 'yaml', 'xml', 'html', 'css']

const inputCls = "w-full bg-zinc-800 border border-zinc-700 rounded px-3 py-2 text-white placeholder-zinc-600 focus:outline-none focus:ring-2 focus:ring-indigo-500"
const labelCls = "block text-xs font-medium text-zinc-400 mb-1"

function parseContent<T>(content: string): T {
  try { return JSON.parse(content) } catch { return {} as T }
}

function BlockForm({ block, onSave, onCancel }: {
  block: Partial<Block> & { type: BlockType }
  onSave: (type: BlockType, content: string) => void
  onCancel: () => void
}) {
  const [type, setType] = useState<BlockType>(block.type)
  const fileRef = useRef<HTMLInputElement>(null)

  const parsed = block.content ? parseContent<any>(block.content) : {}
  const [headingLevel, setHeadingLevel] = useState<number>(parsed.level || 1)
  const [headingText, setHeadingText] = useState<string>(parsed.text || '')
  const [paraText, setParaText] = useState<string>(parsed.text || '')
  const [imgUrl, setImgUrl] = useState<string>(parsed.url || '')
  const [imgAlt, setImgAlt] = useState<string>(parsed.alt || '')
  const [imgCaption, setImgCaption] = useState<string>(parsed.caption || '')
  const [imgMode, setImgMode] = useState<'upload' | 'url'>(parsed.url?.startsWith('/uploads/') ? 'upload' : 'url')
  const [uploadInfo, setUploadInfo] = useState<{ originalSize: string; compressedSize: string } | null>(null)
  const [uploading, setUploading] = useState(false)
  const [codeLang, setCodeLang] = useState<string>(parsed.language || 'java')
  const [codeText, setCodeText] = useState<string>(parsed.code || '')
  const [quoteText, setQuoteText] = useState<string>(parsed.text || '')
  const [quoteAuthor, setQuoteAuthor] = useState<string>(parsed.author || '')

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    setUploading(true)
    try {
      const result = await uploadImage(file)
      setImgUrl(result.url)
      setUploadInfo({ originalSize: result.originalSize, compressedSize: result.compressedSize })
    } finally {
      setUploading(false)
    }
  }

  const handleSave = () => {
    let content = ''
    switch (type) {
      case 'heading':   content = JSON.stringify({ level: headingLevel, text: headingText }); break
      case 'paragraph': content = JSON.stringify({ text: paraText }); break
      case 'image':     content = JSON.stringify({ url: imgUrl, alt: imgAlt, caption: imgCaption }); break
      case 'code':      content = JSON.stringify({ language: codeLang, code: codeText }); break
      case 'quote':     content = JSON.stringify({ text: quoteText, author: quoteAuthor }); break
      case 'divider':   content = '{}'; break
    }
    onSave(type, content)
  }

  return (
    <div className="bg-zinc-900 border border-zinc-700 rounded-lg p-4 space-y-3">
      <div>
        <label className={labelCls}>Block Type</label>
        <select value={type} onChange={e => setType(e.target.value as BlockType)}
          className="bg-zinc-800 border border-zinc-700 rounded px-3 py-1.5 text-sm text-white focus:outline-none focus:ring-2 focus:ring-indigo-500">
          <option value="heading">Heading</option>
          <option value="paragraph">Paragraph</option>
          <option value="image">Image</option>
          <option value="code">Code</option>
          <option value="quote">Quote</option>
          <option value="divider">Divider</option>
        </select>
      </div>

      {type === 'heading' && (
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <label className="text-xs text-zinc-400">Level:</label>
            {[1,2,3,4,5,6].map(l => (
              <button key={l} onClick={() => setHeadingLevel(l)}
                className={`w-8 h-8 rounded text-sm font-bold transition-colors ${headingLevel === l ? 'bg-indigo-600 text-white' : 'bg-zinc-800 border border-zinc-700 text-zinc-400 hover:text-white'}`}>
                H{l}
              </button>
            ))}
          </div>
          <input value={headingText} onChange={e => setHeadingText(e.target.value)}
            placeholder="Heading text..." className={`${inputCls} text-sm`} />
        </div>
      )}

      {type === 'paragraph' && (
        <textarea value={paraText} onChange={e => setParaText(e.target.value)}
          placeholder="Paragraph text..." rows={4}
          className={`${inputCls} text-sm resize-y`} />
      )}

      {type === 'image' && (
        <div className="space-y-3">
          {/* Mode toggle */}
          <div className="flex rounded-lg overflow-hidden border border-zinc-700 w-fit">
            <button onClick={() => setImgMode('upload')}
              className={`px-4 py-1.5 text-sm transition-colors ${imgMode === 'upload' ? 'bg-indigo-600 text-white' : 'bg-zinc-800 text-zinc-400 hover:text-white'}`}>
              Upload File
            </button>
            <button onClick={() => setImgMode('url')}
              className={`px-4 py-1.5 text-sm transition-colors ${imgMode === 'url' ? 'bg-indigo-600 text-white' : 'bg-zinc-800 text-zinc-400 hover:text-white'}`}>
              Internet URL
            </button>
          </div>

          {imgMode === 'upload' ? (
            <div>
              <input ref={fileRef} type="file" accept="image/*" onChange={handleUpload} className="hidden" />
              <button onClick={() => fileRef.current?.click()} disabled={uploading}
                className="w-full border-2 border-dashed border-zinc-700 hover:border-indigo-500 rounded-lg py-6 text-sm text-zinc-500 hover:text-indigo-400 transition-colors disabled:opacity-50">
                {uploading ? 'Compressing & uploading…' : '+ Click to upload image'}
              </button>
              {uploadInfo && (
                <p className="text-xs text-zinc-600 mt-1.5">
                  Compressed: <span className="text-green-500">{uploadInfo.originalSize} → {uploadInfo.compressedSize}</span>
                  <span className="ml-2 text-zinc-700">(max 1920px, 80% quality)</span>
                </p>
              )}
            </div>
          ) : (
            <input value={imgUrl} onChange={e => setImgUrl(e.target.value)}
              placeholder="https://example.com/image.jpg"
              className={`${inputCls} text-sm`} />
          )}

          {imgUrl && (
            <img src={imgUrl} alt="preview"
              className="rounded-lg max-h-48 object-contain border border-zinc-800 bg-zinc-950 w-full" />
          )}

          <input value={imgAlt} onChange={e => setImgAlt(e.target.value)}
            placeholder="Alt text (for accessibility)..." className={`${inputCls} text-sm`} />
          <input value={imgCaption} onChange={e => setImgCaption(e.target.value)}
            placeholder="Caption (optional)..." className={`${inputCls} text-sm`} />
        </div>
      )}

      {type === 'code' && (
        <div className="space-y-2">
          <select value={codeLang} onChange={e => setCodeLang(e.target.value)}
            className="bg-zinc-800 border border-zinc-700 rounded px-3 py-1.5 text-sm text-white focus:outline-none focus:ring-2 focus:ring-indigo-500">
            {LANGUAGES.map(l => <option key={l} value={l}>{l}</option>)}
          </select>
          <textarea value={codeText} onChange={e => setCodeText(e.target.value)}
            placeholder="// code here..." rows={8}
            className="w-full bg-black border border-zinc-700 rounded px-3 py-2 text-sm font-mono text-green-400 placeholder-zinc-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 resize-y" />
        </div>
      )}

      {type === 'quote' && (
        <div className="space-y-2">
          <textarea value={quoteText} onChange={e => setQuoteText(e.target.value)}
            placeholder="Quote text..." rows={3}
            className={`${inputCls} text-sm resize-y`} />
          <input value={quoteAuthor} onChange={e => setQuoteAuthor(e.target.value)}
            placeholder="Author (optional)..." className={`${inputCls} text-sm`} />
        </div>
      )}

      {type === 'divider' && (
        <p className="text-sm text-zinc-600 italic">A horizontal divider will be rendered.</p>
      )}

      <div className="flex gap-2 pt-1">
        <button onClick={handleSave}
          className="px-4 py-2 text-sm bg-indigo-600 text-white rounded hover:bg-indigo-500 transition-colors">Save Block</button>
        <button onClick={onCancel}
          className="px-4 py-2 text-sm text-zinc-400 hover:text-white transition-colors">Cancel</button>
      </div>
    </div>
  )
}

function BlockPreview({ block }: { block: Block }) {
  const p = parseContent<any>(block.content)
  switch (block.type) {
    case 'heading':   return <span className="font-bold text-white">H{p.level}: {p.text}</span>
    case 'paragraph': return <span className="text-zinc-400 truncate">{p.text}</span>
    case 'image':     return <span className="text-zinc-500">Image: {p.url || 'no URL'}{p.alt ? ` (${p.alt})` : ''}</span>
    case 'code':      return <span className="font-mono text-xs text-green-500">[{p.language}] {String(p.code || '').substring(0, 40)}…</span>
    case 'quote':     return <span className="italic text-zinc-400">"{p.text}"</span>
    case 'divider':   return <span className="text-zinc-600">— Divider —</span>
    default:          return <span>{block.type}</span>
  }
}

function SortableBlock({ block, onEdit, onDelete }: {
  block: Block; onEdit: (b: Block) => void; onDelete: (id: number) => void
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: block.id })
  const style = { transform: CSS.Transform.toString(transform), transition, opacity: isDragging ? 0.4 : 1 }
  return (
    <div ref={setNodeRef} style={style}
      className="flex items-center gap-3 bg-zinc-900 rounded-lg border border-zinc-800 px-4 py-3">
      <span {...attributes} {...listeners} className="cursor-grab text-zinc-600 hover:text-zinc-400 text-lg select-none">⠿</span>
      <span className="text-xs bg-zinc-800 text-zinc-500 px-2 py-0.5 rounded capitalize w-20 text-center shrink-0">
        {block.type}
      </span>
      <div className="flex-1 text-sm overflow-hidden"><BlockPreview block={block} /></div>
      <button onClick={() => onEdit(block)} className="text-xs text-indigo-400 hover:text-indigo-300 mr-2 transition-colors">Edit</button>
      <button onClick={() => onDelete(block.id)} className="text-xs text-red-500 hover:text-red-400 transition-colors">Delete</button>
    </div>
  )
}

export default function AdminPageEditor() {
  const { pageId } = useParams<{ pageId: string }>()
  const [page, setPage] = useState<Page | null>(null)
  const [blocks, setBlocks] = useState<Block[]>([])
  const [addingBlock, setAddingBlock] = useState(false)
  const [editingBlock, setEditingBlock] = useState<Block | null>(null)

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  )

  useEffect(() => {
    if (!pageId) return
    getPage(Number(pageId)).then(p => {
      setPage(p)
      setBlocks(p.blocks || [])
    })
  }, [pageId])

  const handleAddBlock = async (type: BlockType, content: string) => {
    if (!pageId) return
    const block = await createBlock(Number(pageId), type, content)
    setBlocks(prev => [...prev, block])
    setAddingBlock(false)
  }

  const handleEditBlock = async (type: BlockType, content: string) => {
    if (!editingBlock) return
    const updated = await updateBlock(editingBlock.id, type, content)
    setBlocks(prev => prev.map(b => b.id === updated.id ? updated : b))
    setEditingBlock(null)
  }

  const handleDeleteBlock = async (id: number) => {
    if (!confirm('Delete this block?')) return
    await deleteBlock(id)
    setBlocks(prev => prev.filter(b => b.id !== id))
  }

  const handleDragEnd = async (event: DragEndEvent) => {
    const { active, over } = event
    if (!over || active.id === over.id || !pageId) return
    const oldIndex = blocks.findIndex(b => b.id === active.id)
    const newIndex = blocks.findIndex(b => b.id === over.id)
    const reordered = arrayMove(blocks, oldIndex, newIndex)
    setBlocks(reordered)
    await reorderBlocks(Number(pageId), reordered.map(b => b.id))
  }

  const togglePublish = async () => {
    if (!page || !pageId) return
    const updated = await updatePage(Number(pageId), { status: page.status === 'published' ? 'draft' : 'published' })
    setPage(updated)
  }

  if (!page) return <div className="text-zinc-600">Loading…</div>

  return (
    <div>
      <Link to={`/admin/categories/${page.categoryId}/pages`}
        className="text-sm text-indigo-400 hover:text-indigo-300 mb-4 block transition-colors">← Back to Pages</Link>

      <div className="flex justify-between items-start mb-6">
        <div>
          <h1 className="text-2xl font-bold text-white">{page.title}</h1>
          <p className="text-sm text-zinc-600 mt-1 font-mono">/{page.slug}</p>
        </div>
        <div className="flex gap-2 items-center">
          <span className={`text-xs px-2 py-1 rounded ${page.status === 'published' ? 'bg-green-900/60 text-green-400' : 'bg-zinc-800 text-zinc-500'}`}>
            {page.status}
          </span>
          <button onClick={togglePublish}
            className={`px-4 py-2 text-sm rounded transition-colors ${page.status === 'published' ? 'bg-zinc-700 text-white hover:bg-zinc-600' : 'bg-green-700 text-white hover:bg-green-600'}`}>
            {page.status === 'published' ? 'Unpublish' : 'Publish'}
          </button>
        </div>
      </div>

      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
        <SortableContext items={blocks.map(b => b.id)} strategy={verticalListSortingStrategy}>
          <div className="space-y-2 mb-4">
            {blocks.map(block => (
              <div key={block.id}>
                {editingBlock?.id === block.id ? (
                  <BlockForm block={editingBlock} onSave={handleEditBlock} onCancel={() => setEditingBlock(null)} />
                ) : (
                  <SortableBlock block={block} onEdit={setEditingBlock} onDelete={handleDeleteBlock} />
                )}
              </div>
            ))}
          </div>
        </SortableContext>
      </DndContext>

      {blocks.length === 0 && !addingBlock && (
        <div className="text-center py-12 text-zinc-700 border-2 border-dashed border-zinc-800 rounded-lg mb-4">
          No blocks yet. Add your first block below.
        </div>
      )}

      {addingBlock ? (
        <BlockForm block={{ type: 'heading' }} onSave={handleAddBlock} onCancel={() => setAddingBlock(false)} />
      ) : (
        <button onClick={() => setAddingBlock(true)}
          className="w-full border-2 border-dashed border-zinc-700 text-zinc-500 hover:border-indigo-500 hover:text-indigo-400 rounded-lg py-3 text-sm font-medium transition-colors">
          + Add Block
        </button>
      )}
    </div>
  )
}

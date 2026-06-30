import { useRef, useState } from 'react'
import { exportData, importData } from '../../api'

export default function AdminData() {
  const fileRef = useRef<HTMLInputElement>(null)
  const [importing, setImporting] = useState(false)
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null)

  const handleExport = async () => {
    const data = await exportData()
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `ujjwalblogs-backup-${new Date().toISOString().slice(0, 10)}.json`
    a.click()
    URL.revokeObjectURL(url)
  }

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    if (!confirm('This will replace ALL current data. Are you sure?')) {
      e.target.value = ''
      return
    }
    setImporting(true)
    setMessage(null)
    try {
      const text = await file.text()
      const snapshot = JSON.parse(text)
      await importData(snapshot)
      setMessage({ type: 'success', text: 'Data imported successfully. Refresh the page to see changes.' })
    } catch {
      setMessage({ type: 'error', text: 'Import failed — make sure the file is a valid backup JSON.' })
    } finally {
      setImporting(false)
      e.target.value = ''
    }
  }

  return (
    <div>
      <h1 className="text-2xl font-bold text-white mb-2">Data</h1>
      <p className="text-zinc-500 text-sm mb-8">Export a backup of all content, or restore from a previous backup.</p>

      <div className="grid gap-4 max-w-lg">
        {/* Export */}
        <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-5">
          <h2 className="text-white font-semibold mb-1">Export</h2>
          <p className="text-zinc-500 text-sm mb-4">
            Download all categories, pages, and blocks as a JSON file.
          </p>
          <button
            onClick={handleExport}
            className="bg-indigo-600 text-white px-4 py-2 rounded text-sm hover:bg-indigo-500 transition-colors"
          >
            Download Backup
          </button>
        </div>

        {/* Import */}
        <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-5">
          <h2 className="text-white font-semibold mb-1">Import</h2>
          <p className="text-zinc-500 text-sm mb-1">
            Restore from a backup file. <span className="text-red-400">This replaces all current data.</span>
          </p>
          <p className="text-zinc-600 text-xs mb-4">Only accepts files exported from this application.</p>
          <input ref={fileRef} type="file" accept=".json" onChange={handleImport} className="hidden" />
          <button
            onClick={() => fileRef.current?.click()}
            disabled={importing}
            className="bg-zinc-700 text-white px-4 py-2 rounded text-sm hover:bg-zinc-600 transition-colors disabled:opacity-50"
          >
            {importing ? 'Importing...' : 'Choose Backup File'}
          </button>
        </div>

        {/* Feedback */}
        {message && (
          <div className={`rounded-lg px-4 py-3 text-sm border ${
            message.type === 'success'
              ? 'bg-green-900/20 border-green-800 text-green-400'
              : 'bg-red-900/20 border-red-900 text-red-400'
          }`}>
            {message.text}
          </div>
        )}
      </div>
    </div>
  )
}

import type { Category, Page, Block } from '../types'

const BASE = '/api'
const TOKEN_KEY = 'dcmp_token'

export const getToken = () => sessionStorage.getItem(TOKEN_KEY)
export const setToken = (t: string) => sessionStorage.setItem(TOKEN_KEY, t)
export const clearToken = () => sessionStorage.removeItem(TOKEN_KEY)

function authHeaders(json = false): Record<string, string> {
  const headers: Record<string, string> = {}
  if (json) headers['Content-Type'] = 'application/json'
  const token = getToken()
  if (token) headers['Authorization'] = `Bearer ${token}`
  return headers
}

/** Normalises responses: clears auth + redirects on 401, surfaces server error messages, returns JSON or void. */
async function handle<T>(res: Response): Promise<T> {
  if (res.status === 401) {
    clearToken()
    sessionStorage.removeItem('dcmp_auth')
    if (!location.pathname.startsWith('/admin/login')) {
      location.href = '/admin/login'
    }
    throw new Error('Session expired — please sign in again')
  }
  if (!res.ok) {
    const body = await res.json().catch(() => null)
    throw new Error(body?.error || `Request failed (${res.status})`)
  }
  if (res.status === 204) return undefined as T
  return res.json()
}

// Categories
export const getCategories = (): Promise<Category[]> =>
  fetch(`${BASE}/categories`).then(r => handle<Category[]>(r))

export const createCategory = (name: string): Promise<Category> =>
  fetch(`${BASE}/categories`, {
    method: 'POST',
    headers: authHeaders(true),
    body: JSON.stringify({ name }),
  }).then(r => handle<Category>(r))

export const updateCategory = (id: number, name: string, slug: string): Promise<Category> =>
  fetch(`${BASE}/categories/${id}`, {
    method: 'PUT',
    headers: authHeaders(true),
    body: JSON.stringify({ name, slug }),
  }).then(r => handle<Category>(r))

export const deleteCategory = (id: number): Promise<void> =>
  fetch(`${BASE}/categories/${id}`, { method: 'DELETE', headers: authHeaders() }).then(r => handle<void>(r))

export const reorderCategories = (ids: number[]): Promise<Category[]> =>
  fetch(`${BASE}/categories/reorder`, {
    method: 'PUT',
    headers: authHeaders(true),
    body: JSON.stringify({ ids }),
  }).then(r => handle<Category[]>(r))

// Pages
export const getPagesForCategory = (categoryId: number): Promise<Page[]> =>
  fetch(`${BASE}/categories/${categoryId}/pages`, { headers: authHeaders() }).then(r => handle<Page[]>(r))

export const getPage = (id: number): Promise<Page> =>
  fetch(`${BASE}/pages/${id}?includeBlocks=true`, { headers: authHeaders() }).then(r => handle<Page>(r))

export const createPage = (categoryId: number, title: string): Promise<Page> =>
  fetch(`${BASE}/pages`, {
    method: 'POST',
    headers: authHeaders(true),
    body: JSON.stringify({ categoryId, title }),
  }).then(r => handle<Page>(r))

export const updatePage = (id: number, data: Partial<{ title: string; slug: string; status: string }>): Promise<Page> =>
  fetch(`${BASE}/pages/${id}`, {
    method: 'PUT',
    headers: authHeaders(true),
    body: JSON.stringify(data),
  }).then(r => handle<Page>(r))

export const deletePage = (id: number): Promise<void> =>
  fetch(`${BASE}/pages/${id}`, { method: 'DELETE', headers: authHeaders() }).then(r => handle<void>(r))

export const reorderPages = (ids: number[]): Promise<Page[]> =>
  fetch(`${BASE}/pages/reorder`, {
    method: 'PUT',
    headers: authHeaders(true),
    body: JSON.stringify({ ids }),
  }).then(r => handle<Page[]>(r))

// Blocks
export const createBlock = (pageId: number, type: string, content: string): Promise<Block> =>
  fetch(`${BASE}/blocks`, {
    method: 'POST',
    headers: authHeaders(true),
    body: JSON.stringify({ pageId, type, content }),
  }).then(r => handle<Block>(r))

export const updateBlock = (id: number, type: string, content: string): Promise<Block> =>
  fetch(`${BASE}/blocks/${id}`, {
    method: 'PUT',
    headers: authHeaders(true),
    body: JSON.stringify({ type, content }),
  }).then(r => handle<Block>(r))

export const deleteBlock = (id: number): Promise<void> =>
  fetch(`${BASE}/blocks/${id}`, { method: 'DELETE', headers: authHeaders() }).then(r => handle<void>(r))

export const reorderBlocks = (pageId: number, ids: number[]): Promise<Block[]> =>
  fetch(`${BASE}/blocks/reorder/${pageId}`, {
    method: 'PUT',
    headers: authHeaders(true),
    body: JSON.stringify({ ids }),
  }).then(r => handle<Block[]>(r))

// Uploads
export const uploadImage = (file: File): Promise<{ url: string; filename: string; originalName: string; originalSize: string; compressedSize: string }> => {
  const form = new FormData()
  form.append('file', file)
  return fetch(`${BASE}/uploads`, { method: 'POST', headers: authHeaders(), body: form })
    .then(r => handle(r))
}

// Export / Import
export const exportData = (): Promise<unknown> =>
  fetch(`${BASE}/admin/export`, { headers: authHeaders() }).then(r => handle<unknown>(r))

export const importData = (snapshot: unknown): Promise<void> =>
  fetch(`${BASE}/admin/import`, {
    method: 'POST',
    headers: authHeaders(true),
    body: JSON.stringify(snapshot),
  }).then(r => handle<void>(r))

// Auth
export const loginAdmin = (username: string, password: string): Promise<{ success: boolean; token?: string; error?: string }> =>
  fetch(`${BASE}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password }),
  })
    .then(async r => {
      const body = await r.json().catch(() => ({}))
      return { success: !!body.success, token: body.token, error: body.error }
    })
    .catch(() => ({ success: false, error: 'Could not reach the server' }))

export const logoutAdmin = (): Promise<void> =>
  fetch(`${BASE}/auth/logout`, { method: 'POST', headers: authHeaders() }).then(() => {}).catch(() => {})

// Public API
export const getPublicCategories = (): Promise<Category[]> =>
  fetch(`${BASE}/categories`).then(r => handle<Category[]>(r))

export const getPublicPages = (categorySlug: string): Promise<Page[]> =>
  fetch(`${BASE}/public/categories/${categorySlug}/pages`).then(r => handle<Page[]>(r))

export const getPublicPage = (slug: string): Promise<Page> =>
  fetch(`${BASE}/public/pages/${slug}`).then(r => handle<Page>(r))

export const searchPages = (q: string): Promise<Page[]> =>
  fetch(`${BASE}/public/search?q=${encodeURIComponent(q)}`)
    .then(r => r.ok ? r.json() : [])
    .catch(() => [])

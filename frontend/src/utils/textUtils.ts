import type { Block } from '../types'

export function toHeadingId(text: string): string {
  return 'h-' + text.toLowerCase()
    .replace(/[^a-z0-9\s]/g, '')
    .trim()
    .replace(/\s+/g, '-')
}

export function estimateReadingTime(blocks: Block[]): number {
  let words = 0
  for (const block of blocks) {
    try {
      const c = JSON.parse(block.content)
      if (block.type === 'paragraph') words += (c.text || '').split(/\s+/).filter(Boolean).length
      else if (block.type === 'heading') words += (c.text || '').split(/\s+/).filter(Boolean).length
      else if (block.type === 'code') words += Math.ceil(((c.code || '').match(/\n/g) || []).length)
    } catch { /* skip malformed block */ }
  }
  return Math.max(1, Math.ceil(words / 200))
}

export function formatDate(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString('en-GB', {
    day: 'numeric', month: 'short', year: 'numeric'
  })
}

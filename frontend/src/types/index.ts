export interface Category {
  id: number
  name: string
  slug: string
  orderIndex: number
  createdAt: string
  updatedAt: string
}

export interface Page {
  id: number
  categoryId: number
  categorySlug: string
  title: string
  slug: string
  status: 'draft' | 'published'
  orderIndex: number
  blocks?: Block[]
  createdAt: string
  updatedAt: string
}

export type BlockType = 'heading' | 'paragraph' | 'image' | 'code' | 'quote' | 'divider'

export interface Block {
  id: number
  pageId: number
  type: BlockType
  content: string
  orderIndex: number
}

export interface HeadingContent {
  level: number // 1-6
  text: string
}

export interface ParagraphContent {
  text: string
}

export interface ImageContent {
  url: string
  alt: string
  caption: string
}

export interface CodeContent {
  language: string
  code: string
}

export interface QuoteContent {
  text: string
  author?: string
}

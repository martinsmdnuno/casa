import { apiGet, apiDelete } from './client'

export interface Document {
  id: number
  name: string
  type: 'contract' | 'receipt' | 'insurance' | 'tax' | 'id' | 'other'
  category: string
  fileUrl: string
  fileSize: number
  mimeType: string
  uploadedAt: string
  expiresAt?: string
  notes?: string
  tags: string[]
}

export interface DocumentUploadData {
  name: string
  type: Document['type']
  category: string
  notes?: string
  tags?: string[]
  file: File
}

export function getDocuments(type?: Document['type']): Promise<Document[]> {
  const query = type ? `?type=${type}` : ''
  return apiGet<Document[]>(`/documents${query}`)
}

export function getDocument(id: number): Promise<Document> {
  return apiGet<Document>(`/documents/${id}`)
}

export async function uploadDocument(data: DocumentUploadData): Promise<Document> {
  const formData = new FormData()
  formData.append('file', data.file)
  formData.append('name', data.name)
  formData.append('type', data.type)
  formData.append('category', data.category)
  if (data.notes) formData.append('notes', data.notes)
  if (data.tags) formData.append('tags', JSON.stringify(data.tags))

  const response = await fetch('/api/documents', {
    method: 'POST',
    credentials: 'include',
    body: formData,
  })

  if (!response.ok) {
    const errorBody = await response.json().catch(() => null)
    throw new Error(errorBody?.error || 'Erro ao carregar documento.')
  }

  return response.json()
}

export function deleteDocument(id: number): Promise<void> {
  return apiDelete(`/documents/${id}`)
}

export function getDocumentsByCategory(category: string): Promise<Document[]> {
  return apiGet<Document[]>(`/documents?category=${encodeURIComponent(category)}`)
}

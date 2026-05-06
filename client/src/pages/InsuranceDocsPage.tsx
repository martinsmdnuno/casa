import { useEffect, useState, useCallback, useRef } from 'react'
import Card from '@/components/ui/Card'
import Button from '@/components/ui/Button'
import Badge from '@/components/ui/Badge'
import Icon from '@/components/ui/Icon'
import { useUIStore } from '@/stores/ui.store'
import { formatDate, formatCurrency } from '@/lib/formatters'

// ── Types (matching server) ─────────────────────────────────

interface InsurancePolicy {
  id: number
  company: string
  policy_number: string | null
  coverage_start: string
  coverage_end: string
  premium: number | null
  payment_frequency: string | null
  renewal_date: string | null
  notes: string | null
  created_at: string
}

interface DocumentRecord {
  id: number
  name: string
  file_path: string
  category: string | null
  related_policy_id: number | null
  uploaded_by_user_id: number | null
  uploaded_at: string
}

// ── Helpers ─────────────────────────────────────────────────

function isPolicyActive(policy: InsurancePolicy): boolean {
  const now = new Date()
  return new Date(policy.coverage_start) <= now && new Date(policy.coverage_end) >= now
}

function fileIcon(name: string): string {
  const lower = name.toLowerCase()
  if (lower.endsWith('.pdf')) return 'picture_as_pdf'
  if (lower.endsWith('.jpg') || lower.endsWith('.jpeg') || lower.endsWith('.png'))
    return 'image'
  if (lower.endsWith('.doc') || lower.endsWith('.docx')) return 'description'
  return 'attach_file'
}

// ── Component ───────────────────────────────────────────────

export default function InsuranceDocsPage() {
  const addToast = useUIStore((s) => s.addToast)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const [policies, setPolicies] = useState<InsurancePolicy[]>([])
  const [documents, setDocuments] = useState<DocumentRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [uploading, setUploading] = useState(false)
  const [dragOver, setDragOver] = useState(false)

  // ── Fetch ──────────────────────────────────────────────────

  const fetchData = useCallback(async () => {
    setLoading(true)
    try {
      const [insRes, docsRes] = await Promise.all([
        fetch('/api/insurance', { credentials: 'include' }),
        fetch('/api/documents', { credentials: 'include' }),
      ])

      if (insRes.ok) setPolicies(await insRes.json())
      if (docsRes.ok) setDocuments(await docsRes.json())
    } catch {
      addToast('Erro ao carregar dados', 'error')
    } finally {
      setLoading(false)
    }
  }, [addToast])

  useEffect(() => {
    fetchData()
  }, [fetchData])

  // ── Upload ─────────────────────────────────────────────────

  const handleUpload = async (file: File) => {
    // Validate size
    if (file.size > 10 * 1024 * 1024) {
      addToast('Ficheiro demasiado grande. Máximo: 10 MB.', 'error')
      return
    }

    // Validate type
    const allowedTypes = [
      'application/pdf',
      'image/jpeg',
      'image/png',
    ]
    if (!allowedTypes.includes(file.type)) {
      addToast('Tipo de ficheiro não suportado. Use PDF, JPG ou PNG.', 'error')
      return
    }

    setUploading(true)
    try {
      const formData = new FormData()
      formData.append('file', file)
      formData.append('name', file.name)

      const res = await fetch('/api/documents', {
        method: 'POST',
        credentials: 'include',
        body: formData,
      })

      if (!res.ok) {
        const body = await res.json().catch(() => null)
        throw new Error(body?.error || 'Erro ao carregar ficheiro')
      }

      addToast('Documento carregado com sucesso', 'success')
      fetchData()
    } catch (err: unknown) {
      addToast(err instanceof Error ? err.message : 'Erro ao carregar ficheiro', 'error')
    } finally {
      setUploading(false)
    }
  }

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) handleUpload(file)
    // Reset so same file can be uploaded again
    e.target.value = ''
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    setDragOver(false)
    const file = e.dataTransfer.files?.[0]
    if (file) handleUpload(file)
  }

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault()
    setDragOver(true)
  }

  const handleDragLeave = () => {
    setDragOver(false)
  }

  // Active policy (first active one)
  const activePolicy = policies.find(isPolicyActive)
  const otherPolicies = policies.filter((p) => p.id !== activePolicy?.id)

  // Loading
  if (loading) {
    return (
      <div className="flex items-center justify-center py-24">
        <Icon name="progress_activity" className="text-outline-variant animate-spin" size={36} />
      </div>
    )
  }

  return (
    <div className="space-y-8">
      {/* ── Editorial Header ── */}
      <div>
        <h1 className="font-headline text-4xl font-bold tracking-tight text-primary mb-2">
          Seguros e Documentos
        </h1>
        <p className="text-on-surface-variant max-w-lg">
          Centralize toda a documentação legal, apólices de seguro e contratos num único local
          seguro e acessível.
        </p>
      </div>

      {/* ── Active Policy Featured Card ── */}
      {activePolicy && (
        <Card className="bg-surface-container-lowest rounded-2xl p-8 relative overflow-hidden group">
          <div className="relative z-10">
            <div className="flex items-center gap-3 mb-6">
              <Badge variant="paid">
                <Icon name="verified_user" filled size={14} className="mr-1" />
                Apólice Ativa
              </Badge>
              {activePolicy.payment_frequency && (
                <Badge variant="info">
                  {activePolicy.payment_frequency === 'monthly'
                    ? 'Mensal'
                    : activePolicy.payment_frequency === 'quarterly'
                      ? 'Trimestral'
                      : 'Anual'}
                </Badge>
              )}
            </div>

            <h2 className="font-serif text-3xl font-bold text-on-surface mb-2">
              {activePolicy.company}
            </h2>

            {activePolicy.policy_number && (
              <p className="text-on-surface-variant font-mono text-sm mb-6">
                Apólice n.º {activePolicy.policy_number}
              </p>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 mb-6">
              <div>
                <p className="text-xs font-label font-medium text-on-surface-variant uppercase tracking-wider mb-1">
                  Início da Cobertura
                </p>
                <p className="text-on-surface font-semibold">
                  {formatDate(activePolicy.coverage_start)}
                </p>
              </div>
              <div>
                <p className="text-xs font-label font-medium text-on-surface-variant uppercase tracking-wider mb-1">
                  Fim da Cobertura
                </p>
                <p className="text-on-surface font-semibold">
                  {formatDate(activePolicy.coverage_end)}
                </p>
              </div>
              {activePolicy.premium != null && (
                <div>
                  <p className="text-xs font-label font-medium text-on-surface-variant uppercase tracking-wider mb-1">
                    Prémio
                  </p>
                  <p className="text-on-surface font-semibold">
                    {formatCurrency(activePolicy.premium)}
                  </p>
                </div>
              )}
            </div>

            {activePolicy.notes && (
              <p className="text-on-surface-variant text-sm mb-6">{activePolicy.notes}</p>
            )}

            <Button variant="secondary" icon="download">
              Descarregar Apólice
            </Button>
          </div>

          {/* Decorative background */}
          <div className="absolute -right-16 -bottom-16 w-56 h-56 bg-primary-fixed/20 rounded-full blur-3xl pointer-events-none transition-transform group-hover:scale-110" />
        </Card>
      )}

      {/* ── Other Policies ── */}
      {otherPolicies.length > 0 && (
        <section>
          <h3 className="text-on-surface font-semibold text-lg mb-4 px-1">Outras Apólices</h3>
          <div className="space-y-3">
            {otherPolicies.map((policy) => {
              const active = isPolicyActive(policy)
              return (
                <Card key={policy.id} className="bg-surface-container-lowest rounded-2xl p-6">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 rounded-xl bg-surface-container flex items-center justify-center">
                        <Icon
                          name={active ? 'shield' : 'shield'}
                          className={active ? 'text-primary' : 'text-outline-variant'}
                          size={24}
                        />
                      </div>
                      <div>
                        <p className="text-on-surface font-semibold">{policy.company}</p>
                        <p className="text-on-surface-variant text-sm">
                          {formatDate(policy.coverage_start)} &mdash;{' '}
                          {formatDate(policy.coverage_end)}
                        </p>
                      </div>
                    </div>
                    <Badge variant={active ? 'paid' : 'pending'}>
                      {active ? 'Ativa' : 'Expirada'}
                    </Badge>
                  </div>
                </Card>
              )
            })}
          </div>
        </section>
      )}

      {/* ── Documents List ── */}
      <section>
        <h3 className="text-on-surface font-semibold text-lg mb-4 px-1">Documentos</h3>

        {documents.length === 0 ? (
          <Card className="bg-surface-container-lowest rounded-2xl p-6">
            <div className="flex flex-col items-center justify-center py-8 text-center">
              <Icon name="folder_open" className="text-outline-variant mb-3" size={36} />
              <p className="text-on-surface-variant text-sm">
                Nenhum documento carregado. Use a zona abaixo para adicionar ficheiros.
              </p>
            </div>
          </Card>
        ) : (
          <div className="space-y-2">
            {documents.map((doc) => (
              <Card key={doc.id} className="bg-surface-container-lowest rounded-2xl p-5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-4 min-w-0">
                    <div className="w-10 h-10 rounded-lg bg-surface-container flex items-center justify-center flex-shrink-0">
                      <Icon name={fileIcon(doc.name)} className="text-primary" size={22} />
                    </div>
                    <div className="min-w-0">
                      <p className="text-on-surface font-medium truncate">{doc.name}</p>
                      <p className="text-on-surface-variant text-xs">
                        Carregado em {formatDate(doc.uploaded_at)}
                        {doc.category && <> &middot; {doc.category}</>}
                      </p>
                    </div>
                  </div>
                  <a
                    href={`/api/uploads/${doc.file_path}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex-shrink-0 p-2 rounded-lg text-primary hover:bg-surface-container transition-colors"
                  >
                    <Icon name="download" size={22} />
                  </a>
                </div>
              </Card>
            ))}
          </div>
        )}
      </section>

      {/* ── Upload Zone ── */}
      <section>
        <div
          onDrop={handleDrop}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onClick={() => fileInputRef.current?.click()}
          className={`border-2 border-dashed rounded-2xl p-8 text-center cursor-pointer transition-all duration-200 ${
            dragOver
              ? 'border-primary bg-primary-fixed/10'
              : 'border-outline-variant hover:border-primary hover:bg-surface-container-low'
          }`}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf,.jpg,.jpeg,.png"
            onChange={handleFileChange}
            className="hidden"
          />

          <div className="flex flex-col items-center gap-3">
            {uploading ? (
              <>
                <Icon
                  name="progress_activity"
                  className="text-primary animate-spin"
                  size={36}
                />
                <p className="text-on-surface font-medium">A carregar...</p>
              </>
            ) : (
              <>
                <div className="w-14 h-14 rounded-full bg-surface-container flex items-center justify-center">
                  <Icon name="cloud_upload" className="text-primary" size={28} />
                </div>
                <div>
                  <p className="text-on-surface font-medium">
                    Arraste documentos para aqui
                  </p>
                  <p className="text-on-surface-variant text-sm mt-1">
                    ou clique para selecionar ficheiros
                  </p>
                </div>
                <p className="text-outline text-xs mt-1">
                  PDF, JPG, PNG &middot; Máximo 10 MB
                </p>
              </>
            )}
          </div>
        </div>
      </section>
    </div>
  )
}

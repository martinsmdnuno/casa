import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuthStore } from '@/stores/auth.store'

export default function RegisterPage() {
  const navigate = useNavigate()
  const { setUser } = useAuthStore()

  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [error, setError] = useState('')
  const [isLoading, setIsLoading] = useState(false)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError('')

    if (!name.trim() || !email.trim() || !password) {
      setError('Todos os campos são obrigatórios')
      return
    }

    if (password.length < 8) {
      setError('A password deve ter pelo menos 8 caracteres')
      return
    }

    if (password !== confirmPassword) {
      setError('As passwords não coincidem')
      return
    }

    setIsLoading(true)

    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: name.trim(), email: email.trim(), password }),
      })

      if (!res.ok) {
        const data = await res.json().catch(() => ({}))
        throw new Error(data.error || 'Erro ao criar conta')
      }

      const data = await res.json()
      setUser(data.user)

      if (data.user.needs_pin_change) {
        navigate('/alterar-pin', { replace: true })
      } else {
        navigate('/', { replace: true })
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao criar conta')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-surface flex flex-col items-center justify-center px-6 py-12">
      <div className="w-full max-w-sm">
        {/* Branding */}
        <div className="text-center mb-10">
          <h1 className="font-headline text-5xl font-bold text-primary tracking-tight mb-2">
            Casa
          </h1>
          <p className="font-body text-on-surface-variant text-base">
            Crie a sua conta
          </p>
        </div>

        {/* Register card */}
        <div className="bg-surface-container-lowest rounded-xl p-8 shadow-[0_8px_32px_rgba(28,43,35,0.06)] border border-surface-container">
          <form onSubmit={handleSubmit} noValidate>
            <div className="space-y-4 mb-6">
              <div>
                <label className="font-label text-sm font-semibold text-on-surface-variant block mb-1">
                  Nome
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => { setName(e.target.value); setError('') }}
                  placeholder="O seu nome"
                  className="w-full px-4 py-3 rounded-lg border border-outline-variant bg-surface text-on-surface font-body text-base focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all"
                  disabled={isLoading}
                  autoFocus
                />
              </div>

              <div>
                <label className="font-label text-sm font-semibold text-on-surface-variant block mb-1">
                  Email
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => { setEmail(e.target.value); setError('') }}
                  placeholder="email@exemplo.pt"
                  className="w-full px-4 py-3 rounded-lg border border-outline-variant bg-surface text-on-surface font-body text-base focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all"
                  disabled={isLoading}
                />
              </div>

              <div>
                <label className="font-label text-sm font-semibold text-on-surface-variant block mb-1">
                  Password
                </label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => { setPassword(e.target.value); setError('') }}
                  placeholder="Mínimo 8 caracteres"
                  className="w-full px-4 py-3 rounded-lg border border-outline-variant bg-surface text-on-surface font-body text-base focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all"
                  disabled={isLoading}
                />
              </div>

              <div>
                <label className="font-label text-sm font-semibold text-on-surface-variant block mb-1">
                  Confirmar password
                </label>
                <input
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => { setConfirmPassword(e.target.value); setError('') }}
                  placeholder="Repetir password"
                  className="w-full px-4 py-3 rounded-lg border border-outline-variant bg-surface text-on-surface font-body text-base focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all"
                  disabled={isLoading}
                />
              </div>
            </div>

            {error && (
              <div className="mb-4 animate-[fadeSlideUp_0.2s_ease-out]">
                <p className="font-body text-sm text-error font-semibold text-center">{error}</p>
              </div>
            )}

            <button
              type="submit"
              disabled={isLoading}
              className="w-full bg-gradient-to-br from-primary to-primary-container text-on-primary font-label font-bold py-4 px-6 rounded-lg shadow-md hover:opacity-90 active:scale-[0.98] transition-all duration-200 flex justify-center items-center gap-2 disabled:opacity-50 disabled:pointer-events-none"
            >
              {isLoading ? (
                <span className="material-symbols-outlined text-lg animate-spin">
                  progress_activity
                </span>
              ) : (
                <>
                  Criar conta
                  <span className="material-symbols-outlined text-lg">person_add</span>
                </>
              )}
            </button>
          </form>

          <div className="mt-6 text-center">
            <Link
              to="/login"
              className="font-body text-sm text-primary hover:underline"
            >
              Já tem conta? Entrar
            </Link>
          </div>
        </div>

        {/* Footer */}
        <div className="mt-10 text-center space-y-2">
          <p className="font-body text-xs text-outline tracking-widest uppercase">
            Casa &middot; Gestão doméstica simplificada
          </p>
          <p className="font-body text-xs text-outline">
            <Link to="/termos" className="hover:underline">Termos e Condições</Link>
            {' · '}
            <Link to="/privacidade" className="hover:underline">Privacidade</Link>
          </p>
        </div>
      </div>

      <style>{`
        @keyframes fadeSlideUp {
          from {
            opacity: 0;
            transform: translateY(8px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
      `}</style>
    </div>
  )
}

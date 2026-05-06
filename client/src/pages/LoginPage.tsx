import { useState, useRef } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuthStore } from '@/stores/auth.store'

const PIN_LENGTH = 4

type Step = 'email' | 'pin'

export default function LoginPage() {
  const navigate = useNavigate()
  const { setUser } = useAuthStore()

  const [step, setStep] = useState<Step>('email')
  const [email, setEmail] = useState('')
  const [lookupUserId, setLookupUserId] = useState<number | null>(null)
  const [lookupUserName, setLookupUserName] = useState('')
  const [pin, setPin] = useState('')
  const [error, setError] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const hiddenInputRef = useRef<HTMLInputElement>(null)

  async function handleEmailContinue() {
    if (!email.trim()) return
    setIsLoading(true)
    setError('')

    try {
      const res = await fetch('/api/auth/lookup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim() }),
      })

      if (!res.ok) {
        throw new Error('Email não encontrado')
      }

      const data = await res.json()
      setLookupUserId(data.userId)
      setLookupUserName(data.name)
      setStep('pin')
      setPin('')
      setTimeout(() => hiddenInputRef.current?.focus(), 50)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Email não encontrado')
    } finally {
      setIsLoading(false)
    }
  }

  function handlePinChange(value: string) {
    const digits = value.replace(/\D/g, '').slice(0, PIN_LENGTH)
    setPin(digits)
    setError('')
    if (digits.length === PIN_LENGTH && lookupUserId) {
      handleSubmitPin(lookupUserId, digits)
    }
  }

  function handleKeyPress(digit: string) {
    if (isLoading) return
    if (digit === 'backspace') {
      setPin((prev) => prev.slice(0, -1))
      setError('')
      return
    }
    if (pin.length >= PIN_LENGTH) return

    const next = pin + digit
    setPin(next)
    setError('')
    if (next.length === PIN_LENGTH && lookupUserId) {
      setTimeout(() => handleSubmitPin(lookupUserId, next), 50)
    }
  }

  const handleSubmitPin = async (userId: number, pinCode: string) => {
    setIsLoading(true)
    setError('')

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId, pin: pinCode }),
      })

      if (!res.ok) {
        const data = await res.json().catch(() => ({}))
        throw new Error(data.error || 'PIN incorreto')
      }

      const data = await res.json()
      setUser(data.user)
      if (data.user.needs_pin_change) {
        navigate('/alterar-pin', { replace: true })
      } else {
        navigate('/', { replace: true })
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'PIN incorreto')
      setPin('')
      hiddenInputRef.current?.focus()
    } finally {
      setIsLoading(false)
    }
  }

  async function handleDemo() {
    setIsLoading(true)
    setError('')
    try {
      const res = await fetch('/api/auth/demo', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      })

      if (!res.ok) {
        throw new Error('Erro ao iniciar demonstração')
      }

      const data = await res.json()
      setUser(data.user)
      navigate('/', { replace: true })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao iniciar demonstração')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-surface flex flex-col items-center justify-center px-6 py-12">
      <div className="w-full max-w-sm">
        {/* Branding */}
        <div className="text-center mb-10">
          <img src="/logo.png" alt="Casa Limpezas" className="h-24 mx-auto mb-3 object-contain" />
          <p className="font-body text-on-surface-variant text-base">
            Bem-vindo à sua gestão inteligente
          </p>
        </div>

        {/* Login card */}
        <div className="bg-surface-container-lowest rounded-xl p-8 shadow-[0_8px_32px_rgba(28,43,35,0.06)] border border-surface-container">
          {step === 'email' && (
            <div>
              <p className="font-label text-sm font-semibold text-on-surface-variant text-center mb-6">
                Introduza o seu email
              </p>

              <div className="mb-4">
                <input
                  type="email"
                  value={email}
                  onChange={(e) => { setEmail(e.target.value); setError('') }}
                  onKeyDown={(e) => e.key === 'Enter' && handleEmailContinue()}
                  placeholder="email@exemplo.pt"
                  className="w-full px-4 py-3 rounded-lg border border-outline-variant bg-surface text-on-surface font-body text-base focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all"
                  autoFocus
                  disabled={isLoading}
                />
              </div>

              {error && (
                <div className="mb-4 animate-[fadeSlideUp_0.2s_ease-out]">
                  <p className="font-body text-sm text-error font-semibold text-center">{error}</p>
                </div>
              )}

              <button
                onClick={handleEmailContinue}
                disabled={isLoading || !email.trim()}
                className="w-full bg-gradient-to-br from-primary to-primary-container text-on-primary font-label font-bold py-4 px-6 rounded-lg shadow-md hover:opacity-90 active:scale-[0.98] transition-all duration-200 flex justify-center items-center gap-2 disabled:opacity-50 disabled:pointer-events-none mb-4"
              >
                {isLoading ? (
                  <span className="material-symbols-outlined text-lg animate-spin">
                    progress_activity
                  </span>
                ) : (
                  <>
                    Continuar
                    <span className="material-symbols-outlined text-lg">arrow_forward</span>
                  </>
                )}
              </button>

              <button
                onClick={handleDemo}
                disabled={isLoading}
                className="w-full bg-surface-container-low text-on-surface-variant font-label font-semibold py-3 px-6 rounded-lg hover:bg-surface-container-high active:scale-[0.98] transition-all duration-200 flex justify-center items-center gap-2 disabled:opacity-50"
              >
                <span className="material-symbols-outlined text-lg">play_circle</span>
                Ver demonstração
              </button>

              <div className="mt-6 text-center">
                <Link
                  to="/criar-conta"
                  className="font-body text-sm text-primary hover:underline"
                >
                  Criar conta
                </Link>
              </div>
            </div>
          )}

          {step === 'pin' && (
            <div className="animate-[fadeSlideUp_0.3s_ease-out]">
              {/* Back button + user name */}
              <div className="flex items-center gap-3 mb-6">
                <button
                  onClick={() => { setStep('email'); setError(''); setPin('') }}
                  className="text-on-surface-variant hover:text-on-surface transition-colors"
                >
                  <span className="material-symbols-outlined text-xl">arrow_back</span>
                </button>
                <div>
                  <p className="font-label text-sm font-semibold text-on-surface-variant">
                    Bem-vindo de volta
                  </p>
                  <p className="font-body text-base font-semibold text-on-surface">
                    {lookupUserName}
                  </p>
                </div>
              </div>

              {/* PIN dots */}
              <div className="mb-6">
                <p className="font-label text-sm font-semibold text-on-surface-variant text-center mb-4">
                  Introduza o PIN
                </p>
                <div
                  className="flex justify-center gap-4 cursor-text"
                  onClick={() => hiddenInputRef.current?.focus()}
                >
                  {Array.from({ length: PIN_LENGTH }).map((_, i) => (
                    <div
                      key={i}
                      className={`w-4 h-4 rounded-full transition-all duration-200 ${
                        i < pin.length
                          ? 'bg-primary scale-110'
                          : 'bg-surface-container-high border-2 border-outline-variant'
                      } ${error ? 'animate-[shake_0.4s_ease-out]' : ''}`}
                    />
                  ))}
                </div>

                {/* Hidden input for keyboard capture */}
                <input
                  ref={hiddenInputRef}
                  type="tel"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  maxLength={PIN_LENGTH}
                  value={pin}
                  onChange={(e) => handlePinChange(e.target.value)}
                  className="sr-only"
                  autoComplete="off"
                  aria-label="PIN"
                  disabled={isLoading}
                />
              </div>

              {/* Number pad */}
              <div className="grid grid-cols-3 gap-3 mb-6">
                {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((digit) => (
                  <button
                    key={digit}
                    onClick={() => handleKeyPress(String(digit))}
                    disabled={isLoading || pin.length >= PIN_LENGTH}
                    className="h-14 rounded-lg bg-surface-container-low text-on-surface font-body text-xl font-semibold hover:bg-surface-container-high active:bg-surface-container-highest active:scale-95 transition-all duration-150 disabled:opacity-40"
                  >
                    {digit}
                  </button>
                ))}
                <div /> {/* Empty cell */}
                <button
                  onClick={() => handleKeyPress('0')}
                  disabled={isLoading || pin.length >= PIN_LENGTH}
                  className="h-14 rounded-lg bg-surface-container-low text-on-surface font-body text-xl font-semibold hover:bg-surface-container-high active:bg-surface-container-highest active:scale-95 transition-all duration-150 disabled:opacity-40"
                >
                  0
                </button>
                <button
                  onClick={() => handleKeyPress('backspace')}
                  disabled={isLoading || pin.length === 0}
                  className="h-14 rounded-lg bg-surface-container-low text-on-surface-variant hover:bg-surface-container-high active:bg-surface-container-highest active:scale-95 transition-all duration-150 disabled:opacity-40 flex items-center justify-center"
                >
                  <span className="material-symbols-outlined text-xl">backspace</span>
                </button>
              </div>

              {/* Error message */}
              {error && (
                <div className="text-center mb-4 animate-[fadeSlideUp_0.2s_ease-out]">
                  <p className="font-body text-sm text-error font-semibold">{error}</p>
                </div>
              )}

              {/* Submit button */}
              <button
                onClick={() => lookupUserId && pin.length === PIN_LENGTH && handleSubmitPin(lookupUserId, pin)}
                disabled={isLoading || pin.length < PIN_LENGTH}
                className="w-full bg-gradient-to-br from-primary to-primary-container text-on-primary font-label font-bold py-4 px-6 rounded-lg shadow-md hover:opacity-90 active:scale-[0.98] transition-all duration-200 flex justify-center items-center gap-2 disabled:opacity-50 disabled:pointer-events-none"
              >
                {isLoading ? (
                  <span className="material-symbols-outlined text-lg animate-spin">
                    progress_activity
                  </span>
                ) : (
                  <>
                    Entrar
                    <span className="material-symbols-outlined text-lg">login</span>
                  </>
                )}
              </button>
            </div>
          )}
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

      {/* Keyframe animations injected via style tag */}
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
        @keyframes shake {
          0%, 100% { transform: translateX(0); }
          20% { transform: translateX(-6px); }
          40% { transform: translateX(6px); }
          60% { transform: translateX(-4px); }
          80% { transform: translateX(4px); }
        }
      `}</style>
    </div>
  )
}

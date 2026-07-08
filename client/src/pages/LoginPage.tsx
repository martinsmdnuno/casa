import { useState, useRef, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuthStore } from '@/stores/auth.store'
import { getUsers, login, type UserOption } from '@/api/auth'

const PIN_LENGTH = 4

type Step = 'user' | 'pin'

export default function LoginPage() {
  const navigate = useNavigate()
  const { setUser } = useAuthStore()

  const [step, setStep] = useState<Step>('user')
  const [users, setUsers] = useState<UserOption[]>([])
  const [selected, setSelected] = useState<UserOption | null>(null)
  const [pin, setPin] = useState('')
  const [error, setError] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const hiddenInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    getUsers()
      .then(setUsers)
      .catch(() => setError('Não foi possível carregar os utilizadores'))
  }, [])

  function pickUser(u: UserOption) {
    setSelected(u)
    setStep('pin')
    setPin('')
    setError('')
    setTimeout(() => hiddenInputRef.current?.focus(), 50)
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
    if (next.length === PIN_LENGTH && selected) {
      setTimeout(() => submitPin(selected.id, next), 50)
    }
  }

  async function submitPin(userId: number, pinCode: string) {
    setIsLoading(true)
    setError('')
    try {
      const data = await login(userId, pinCode)
      setUser(data.user)
      navigate(data.user.needs_pin_change ? '/alterar-pin' : '/', { replace: true })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'PIN incorreto')
      setPin('')
      hiddenInputRef.current?.focus()
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-surface flex flex-col items-center justify-center px-6 py-12">
      <div className="w-full max-w-sm">
        <div className="text-center mb-10">
          <img src="/logo.png" alt="Casa" className="h-24 mx-auto mb-3 object-contain" />
          <p className="font-body text-on-surface-variant text-base">Registo de visitas</p>
        </div>

        <div className="bg-surface-container-lowest rounded-xl p-8 shadow-[0_8px_32px_rgba(28,43,35,0.06)] border border-surface-container">
          {step === 'user' && (
            <div>
              <p className="font-label text-sm font-semibold text-on-surface-variant text-center mb-6">
                Quem está a entrar?
              </p>
              <div className="flex flex-col gap-3">
                {users.map((u) => (
                  <button
                    key={u.id}
                    onClick={() => pickUser(u)}
                    className="w-full flex items-center gap-3 bg-surface-container-low hover:bg-surface-container-high active:scale-[0.98] transition-all duration-200 rounded-lg px-4 py-4 text-left"
                  >
                    <span className="w-10 h-10 rounded-full bg-primary-fixed flex items-center justify-center text-on-primary-fixed font-label font-semibold">
                      {u.name.charAt(0).toUpperCase()}
                    </span>
                    <span className="font-body text-base font-semibold text-on-surface">{u.name}</span>
                    <span className="material-symbols-outlined text-on-surface-variant ml-auto">
                      chevron_right
                    </span>
                  </button>
                ))}
              </div>
              {error && (
                <p className="font-body text-sm text-error font-semibold text-center mt-4">{error}</p>
              )}
            </div>
          )}

          {step === 'pin' && selected && (
            <div className="animate-[fadeSlideUp_0.3s_ease-out]">
              <div className="flex items-center gap-3 mb-6">
                <button
                  onClick={() => {
                    setStep('user')
                    setError('')
                    setPin('')
                  }}
                  className="text-on-surface-variant hover:text-on-surface transition-colors"
                >
                  <span className="material-symbols-outlined text-xl">arrow_back</span>
                </button>
                <div>
                  <p className="font-label text-sm font-semibold text-on-surface-variant">Bem-vindo</p>
                  <p className="font-body text-base font-semibold text-on-surface">{selected.name}</p>
                </div>
              </div>

              <p className="font-label text-sm font-semibold text-on-surface-variant text-center mb-4">
                Introduza o PIN
              </p>
              <div
                className="flex justify-center gap-4 cursor-text mb-6"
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

              <input
                ref={hiddenInputRef}
                type="tel"
                inputMode="numeric"
                pattern="[0-9]*"
                maxLength={PIN_LENGTH}
                value={pin}
                onChange={(e) => {
                  const digits = e.target.value.replace(/\D/g, '').slice(0, PIN_LENGTH)
                  setPin(digits)
                  setError('')
                  if (digits.length === PIN_LENGTH && selected) submitPin(selected.id, digits)
                }}
                className="sr-only"
                autoComplete="off"
                aria-label="PIN"
                disabled={isLoading}
              />

              <div className="grid grid-cols-3 gap-3 mb-4">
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
                <div />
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

              {error && (
                <p className="font-body text-sm text-error font-semibold text-center">{error}</p>
              )}
            </div>
          )}
        </div>

        <p className="mt-10 text-center font-body text-xs text-outline tracking-widest uppercase">
          Casa &middot; Registo de visitas
        </p>
      </div>

      <style>{`
        @keyframes fadeSlideUp { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: translateY(0); } }
        @keyframes shake { 0%, 100% { transform: translateX(0); } 20% { transform: translateX(-6px); } 40% { transform: translateX(6px); } 60% { transform: translateX(-4px); } 80% { transform: translateX(4px); } }
      `}</style>
    </div>
  )
}

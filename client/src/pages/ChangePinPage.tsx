import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuthStore } from '@/stores/auth.store'

const PIN_LENGTH = 4

export default function ChangePinPage() {
  const navigate = useNavigate()
  const { user, clearPinChange } = useAuthStore()
  const [step, setStep] = useState<'new' | 'confirm'>('new')
  const [newPin, setNewPin] = useState('')
  const [confirmPin, setConfirmPin] = useState('')
  const [error, setError] = useState('')
  const [isLoading, setIsLoading] = useState(false)

  const currentPin = step === 'new' ? newPin : confirmPin
  const setCurrentPin = step === 'new' ? setNewPin : setConfirmPin

  function validatePin(pin: string): string | null {
    if (!/^\d{4}$/.test(pin)) return 'O PIN deve ter 4 dígitos'
    if (new Set(pin).size === 1) return 'O PIN não pode ter todos os dígitos iguais'
    const digits = pin.split('').map(Number)
    const diffs = [digits[1] - digits[0], digits[2] - digits[1], digits[3] - digits[2]]
    if (
      (diffs[0] === 1 && diffs[1] === 1 && diffs[2] === 1) ||
      (diffs[0] === -1 && diffs[1] === -1 && diffs[2] === -1)
    ) {
      return 'O PIN não pode ser uma sequência (ex: 1234)'
    }
    return null
  }

  function handleKeyPress(digit: string) {
    if (isLoading) return
    if (digit === 'backspace') {
      setCurrentPin((prev) => prev.slice(0, -1))
      setError('')
      return
    }
    if (currentPin.length >= PIN_LENGTH) return

    const next = currentPin + digit
    setCurrentPin(next)
    setError('')

    if (next.length === PIN_LENGTH) {
      setTimeout(() => handlePinComplete(next), 100)
    }
  }

  async function handlePinComplete(pin: string) {
    if (step === 'new') {
      const validationError = validatePin(pin)
      if (validationError) {
        setError(validationError)
        setNewPin('')
        return
      }
      setStep('confirm')
      return
    }

    // step === 'confirm'
    if (pin !== newPin) {
      setError('Os PINs não coincidem')
      setConfirmPin('')
      return
    }

    // Submit
    setIsLoading(true)
    try {
      const res = await fetch('/api/auth/pin', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ newPin: pin }),
      })

      if (!res.ok) {
        const data = await res.json().catch(() => ({}))
        throw new Error(data.error || 'Erro ao alterar PIN')
      }

      clearPinChange()
      navigate('/', { replace: true })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao alterar PIN')
      setNewPin('')
      setConfirmPin('')
      setStep('new')
    } finally {
      setIsLoading(false)
    }
  }

  function handleBack() {
    if (step === 'confirm') {
      setConfirmPin('')
      setError('')
      setStep('new')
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
            Olá, {user?.name}!
          </p>
        </div>

        {/* Card */}
        <div className="bg-surface-container-lowest rounded-xl p-8 shadow-[0_8px_32px_rgba(28,43,35,0.06)] border border-surface-container">
          {/* Icon + Title */}
          <div className="text-center mb-6">
            <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-primary-fixed flex items-center justify-center">
              <span className="material-symbols-outlined text-primary text-3xl">lock</span>
            </div>
            <h2 className="font-headline text-xl font-bold text-on-surface mb-1">
              {step === 'new' ? 'Escolha o seu novo PIN' : 'Confirme o PIN'}
            </h2>
            <p className="font-body text-sm text-on-surface-variant">
              {step === 'new'
                ? 'Introduza 4 dígitos (não sequencial, não repetido)'
                : 'Introduza o mesmo PIN novamente'}
            </p>
          </div>

          {/* Back button for confirm step */}
          {step === 'confirm' && (
            <button
              onClick={handleBack}
              className="flex items-center gap-1 text-sm text-on-surface-variant hover:text-primary mb-4 transition-colors"
            >
              <span className="material-symbols-outlined text-base">arrow_back</span>
              Voltar
            </button>
          )}

          {/* PIN dots */}
          <div className="mb-6">
            <div className="flex justify-center gap-4">
              {Array.from({ length: PIN_LENGTH }).map((_, i) => (
                <div
                  key={i}
                  className={`w-4 h-4 rounded-full transition-all duration-200 ${
                    i < currentPin.length
                      ? 'bg-primary scale-110'
                      : 'bg-surface-container-high border-2 border-outline-variant'
                  } ${error ? 'animate-[shake_0.4s_ease-out]' : ''}`}
                />
              ))}
            </div>
          </div>

          {/* Number pad */}
          <div className="grid grid-cols-3 gap-3 mb-6">
            {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((digit) => (
              <button
                key={digit}
                onClick={() => handleKeyPress(String(digit))}
                disabled={isLoading || currentPin.length >= PIN_LENGTH}
                className="h-14 rounded-lg bg-surface-container-low text-on-surface font-body text-xl font-semibold hover:bg-surface-container-high active:bg-surface-container-highest active:scale-95 transition-all duration-150 disabled:opacity-40"
              >
                {digit}
              </button>
            ))}
            <div />
            <button
              onClick={() => handleKeyPress('0')}
              disabled={isLoading || currentPin.length >= PIN_LENGTH}
              className="h-14 rounded-lg bg-surface-container-low text-on-surface font-body text-xl font-semibold hover:bg-surface-container-high active:bg-surface-container-highest active:scale-95 transition-all duration-150 disabled:opacity-40"
            >
              0
            </button>
            <button
              onClick={() => handleKeyPress('backspace')}
              disabled={isLoading || currentPin.length === 0}
              className="h-14 rounded-lg bg-surface-container-low text-on-surface-variant hover:bg-surface-container-high active:bg-surface-container-highest active:scale-95 transition-all duration-150 disabled:opacity-40 flex items-center justify-center"
            >
              <span className="material-symbols-outlined text-xl">backspace</span>
            </button>
          </div>

          {/* Error */}
          {error && (
            <div className="text-center mb-4 animate-[fadeSlideUp_0.2s_ease-out]">
              <p className="font-body text-sm text-error font-semibold">{error}</p>
            </div>
          )}

          {/* Step indicator */}
          <div className="flex justify-center gap-2">
            <div className={`w-2 h-2 rounded-full transition-colors ${step === 'new' ? 'bg-primary' : 'bg-outline-variant'}`} />
            <div className={`w-2 h-2 rounded-full transition-colors ${step === 'confirm' ? 'bg-primary' : 'bg-outline-variant'}`} />
          </div>
        </div>

        {/* Footer */}
        <div className="mt-10 text-center">
          <p className="font-body text-xs text-outline tracking-widest uppercase">
            Primeiro acesso &middot; Alterar PIN obrigatório
          </p>
        </div>
      </div>

      <style>{`
        @keyframes fadeSlideUp {
          from { opacity: 0; transform: translateY(8px); }
          to { opacity: 1; transform: translateY(0); }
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

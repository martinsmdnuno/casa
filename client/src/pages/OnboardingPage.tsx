export default function OnboardingPage() {
  return (
    <div className="min-h-screen bg-surface flex flex-col items-center justify-center px-6 py-12">
      <div className="w-full max-w-md text-center">
        <h1 className="font-headline text-3xl font-bold text-primary tracking-tight mb-4">
          Criar a sua Casa
        </h1>
        <p className="font-body text-on-surface-variant mb-8">
          Configure a sua casa em poucos passos.
        </p>

        <div className="bg-surface-container-lowest rounded-xl p-8 border border-surface-container shadow-sm">
          <div className="flex flex-col items-center justify-center py-8">
            <span className="material-symbols-outlined text-4xl text-outline-variant mb-4">
              home
            </span>
            <p className="font-body text-on-surface-variant">Onboarding em construção</p>
            <p className="font-body text-sm text-outline mt-1">
              Aqui poderá configurar os dados iniciais da sua casa.
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}

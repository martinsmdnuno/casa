import { Link } from 'react-router-dom'

export default function TermsPage() {
  return (
    <div className="min-h-screen bg-surface px-6 py-12">
      <div className="max-w-2xl mx-auto">
        {/* Header */}
        <div className="mb-10">
          <Link to="/login" className="text-primary text-sm font-medium hover:underline flex items-center gap-1 mb-6">
            <span className="material-symbols-outlined text-base">arrow_back</span>
            Voltar
          </Link>
          <h1 className="font-headline text-4xl font-bold text-primary tracking-tight mb-2">Casa</h1>
          <h2 className="font-headline text-2xl font-semibold text-on-surface mb-1">Termos e Condições</h2>
          <p className="text-on-surface-variant text-sm">Última atualização: 29 de março de 2026</p>
        </div>

        <div className="space-y-8 font-body text-on-surface leading-relaxed">

          <section>
            <h3 className="font-semibold text-lg text-on-surface mb-3">1. Aceitação dos Termos</h3>
            <p className="text-on-surface-variant">
              Ao criar uma conta e utilizar a aplicação Casa ("Serviço"), aceita ficar vinculado aos presentes
              Termos e Condições. Se não concordar com estes termos, não deverá utilizar o Serviço.
            </p>
          </section>

          <section>
            <h3 className="font-semibold text-lg text-on-surface mb-3">2. Descrição do Serviço</h3>
            <p className="text-on-surface-variant">
              A Casa é uma aplicação de gestão doméstica que permite registar horas de trabalho de empregadas
              domésticas, acompanhar pagamentos mensais, gerir documentação e calcular valores devidos.
              O Serviço destina-se exclusivamente a uso pessoal e familiar.
            </p>
          </section>

          <section>
            <h3 className="font-semibold text-lg text-on-surface mb-3">3. Conta de Utilizador</h3>
            <div className="text-on-surface-variant space-y-2">
              <p>
                Para aceder ao Serviço, deve criar uma conta com um endereço de email válido e uma password segura.
                É responsável por:
              </p>
              <ul className="list-disc list-inside ml-2 space-y-1">
                <li>Manter a confidencialidade das suas credenciais de acesso</li>
                <li>Toda a atividade realizada na sua conta</li>
                <li>Notificar imediatamente qualquer uso não autorizado da sua conta</li>
              </ul>
              <p>
                O PIN de acesso diário é definido por si após o registo e pode ser alterado a qualquer momento.
              </p>
            </div>
          </section>

          <section>
            <h3 className="font-semibold text-lg text-on-surface mb-3">4. Utilização Aceitável</h3>
            <div className="text-on-surface-variant space-y-2">
              <p>Compromete-se a utilizar o Serviço apenas para fins legítimos e de acordo com estes termos. É expressamente proibido:</p>
              <ul className="list-disc list-inside ml-2 space-y-1">
                <li>Utilizar o Serviço para fins ilegais ou fraudulentos</li>
                <li>Tentar aceder a contas de outros utilizadores</li>
                <li>Introduzir dados falsos ou enganosos</li>
                <li>Fazer uso automatizado não autorizado do Serviço</li>
                <li>Utilizar o Serviço de forma que possa prejudicar a sua disponibilidade ou funcionamento</li>
              </ul>
            </div>
          </section>

          <section>
            <h3 className="font-semibold text-lg text-on-surface mb-3">5. Dados e Privacidade</h3>
            <p className="text-on-surface-variant">
              O tratamento dos seus dados pessoais rege-se pela nossa{' '}
              <Link to="/privacidade" className="text-primary hover:underline">Política de Privacidade</Link>,
              que faz parte integrante destes Termos. Ao utilizar o Serviço, consente no tratamento dos seus
              dados conforme descrito na mesma.
            </p>
          </section>

          <section>
            <h3 className="font-semibold text-lg text-on-surface mb-3">6. Dados da Trabalhadora</h3>
            <p className="text-on-surface-variant">
              É o único responsável pelos dados pessoais da trabalhadora doméstica que introduz no Serviço
              (nome, contactos, NIF, etc.). Deve assegurar que dispõe de base legal para o tratamento desses dados
              e que cumpre as obrigações decorrentes do Regulamento Geral sobre a Proteção de Dados (RGPD),
              nomeadamente informar a trabalhadora sobre o tratamento dos seus dados.
            </p>
          </section>

          <section>
            <h3 className="font-semibold text-lg text-on-surface mb-3">7. Disponibilidade do Serviço</h3>
            <p className="text-on-surface-variant">
              O Serviço é disponibilizado "tal como está" e "conforme disponível". Não garantimos disponibilidade
              ininterrupta nem ausência de erros. Podemos suspender ou descontinuar o Serviço com aviso prévio
              razoável.
            </p>
          </section>

          <section>
            <h3 className="font-semibold text-lg text-on-surface mb-3">8. Limitação de Responsabilidade</h3>
            <p className="text-on-surface-variant">
              Na máxima extensão permitida pela lei, não somos responsáveis por quaisquer danos indiretos,
              incidentais ou consequenciais resultantes da utilização ou impossibilidade de utilização do Serviço,
              incluindo perda de dados. O Serviço não substitui aconselhamento jurídico, laboral ou contabilístico.
            </p>
          </section>

          <section>
            <h3 className="font-semibold text-lg text-on-surface mb-3">9. Cancelamento e Encerramento</h3>
            <p className="text-on-surface-variant">
              Pode encerrar a sua conta a qualquer momento contactando-nos. Após o encerramento, os seus dados
              serão eliminados de acordo com a nossa Política de Privacidade. Reservamo-nos o direito de
              suspender ou encerrar contas que violem estes Termos.
            </p>
          </section>

          <section>
            <h3 className="font-semibold text-lg text-on-surface mb-3">10. Alterações aos Termos</h3>
            <p className="text-on-surface-variant">
              Podemos atualizar estes Termos periodicamente. Notificaremos os utilizadores de alterações
              significativas. A continuação do uso do Serviço após a publicação de alterações constitui
              aceitação dos novos Termos.
            </p>
          </section>

          <section>
            <h3 className="font-semibold text-lg text-on-surface mb-3">11. Lei Aplicável</h3>
            <p className="text-on-surface-variant">
              Estes Termos são regidos pela lei portuguesa. Qualquer litígio será submetido à jurisdição
              exclusiva dos tribunais portugueses competentes.
            </p>
          </section>

          <section>
            <h3 className="font-semibold text-lg text-on-surface mb-3">12. Contacto</h3>
            <p className="text-on-surface-variant">
              Para questões relacionadas com estes Termos, contacte-nos através de:{' '}
              <a href="mailto:martins.nunomiguel@gmail.com" className="text-primary hover:underline">
                martins.nunomiguel@gmail.com
              </a>
            </p>
          </section>

        </div>

        <div className="mt-12 pt-8 border-t border-border-subtle flex gap-4 flex-wrap">
          <Link to="/privacidade" className="text-primary text-sm hover:underline">
            Política de Privacidade
          </Link>
          <Link to="/login" className="text-on-surface-variant text-sm hover:underline">
            Voltar ao início
          </Link>
        </div>
      </div>
    </div>
  )
}

import { Link } from 'react-router-dom'

export default function PrivacyPage() {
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
          <h2 className="font-headline text-2xl font-semibold text-on-surface mb-1">Política de Privacidade</h2>
          <p className="text-on-surface-variant text-sm">Última atualização: 29 de março de 2026</p>
        </div>

        <div className="space-y-8 font-body text-on-surface leading-relaxed">

          <section>
            <h3 className="font-semibold text-lg text-on-surface mb-3">1. Responsável pelo Tratamento</h3>
            <p className="text-on-surface-variant">
              O responsável pelo tratamento dos dados pessoais recolhidos através da aplicação Casa é
              Nuno Martins, contactável através do email{' '}
              <a href="mailto:martins.nunomiguel@gmail.com" className="text-primary hover:underline">
                martins.nunomiguel@gmail.com
              </a>.
            </p>
          </section>

          <section>
            <h3 className="font-semibold text-lg text-on-surface mb-3">2. Dados que Recolhemos</h3>
            <div className="text-on-surface-variant space-y-4">
              <div>
                <p className="font-medium text-on-surface mb-1">Dados da conta</p>
                <ul className="list-disc list-inside ml-2 space-y-1">
                  <li>Nome e endereço de email (usados para identificação e acesso)</li>
                  <li>Password (armazenada de forma encriptada, nunca em texto claro)</li>
                  <li>PIN de acesso (armazenado de forma encriptada)</li>
                </ul>
              </div>
              <div>
                <p className="font-medium text-on-surface mb-1">Dados introduzidos pelo utilizador</p>
                <ul className="list-disc list-inside ml-2 space-y-1">
                  <li>Perfil da trabalhadora doméstica (nome, contacto, NIF, morada, contacto de emergência)</li>
                  <li>Registos de sessões de trabalho (datas, horários, notas)</li>
                  <li>Histórico de pagamentos</li>
                  <li>Documentos de seguro (nome e ficheiro)</li>
                  <li>Configurações de horário e tarifa</li>
                </ul>
              </div>
              <div>
                <p className="font-medium text-on-surface mb-1">Dados de utilização</p>
                <ul className="list-disc list-inside ml-2 space-y-1">
                  <li>Páginas visitadas dentro da aplicação (para melhoria do serviço)</li>
                  <li>Data e hora de acesso</li>
                </ul>
              </div>
            </div>
          </section>

          <section>
            <h3 className="font-semibold text-lg text-on-surface mb-3">3. Finalidade do Tratamento</h3>
            <div className="text-on-surface-variant space-y-2">
              <p>Os seus dados são tratados para as seguintes finalidades:</p>
              <ul className="list-disc list-inside ml-2 space-y-1">
                <li>Prestação do Serviço de gestão doméstica</li>
                <li>Autenticação e segurança da conta</li>
                <li>Cálculo automático de horas e pagamentos</li>
                <li>Melhoria e desenvolvimento do Serviço</li>
                <li>Cumprimento de obrigações legais</li>
              </ul>
            </div>
          </section>

          <section>
            <h3 className="font-semibold text-lg text-on-surface mb-3">4. Base Legal</h3>
            <div className="text-on-surface-variant space-y-2">
              <p>O tratamento dos seus dados baseia-se nas seguintes bases legais (RGPD, art. 6.º):</p>
              <ul className="list-disc list-inside ml-2 space-y-1">
                <li><span className="font-medium text-on-surface">Execução de contrato</span> — para a prestação do Serviço após o registo</li>
                <li><span className="font-medium text-on-surface">Interesse legítimo</span> — para melhoria do Serviço e segurança</li>
                <li><span className="font-medium text-on-surface">Consentimento</span> — para funcionalidades opcionais</li>
              </ul>
            </div>
          </section>

          <section>
            <h3 className="font-semibold text-lg text-on-surface mb-3">5. Partilha de Dados</h3>
            <p className="text-on-surface-variant">
              Os seus dados <strong className="text-on-surface">não são vendidos, cedidos ou partilhados</strong> com
              terceiros para fins comerciais. Os dados apenas podem ser divulgados quando exigido por lei ou por
              autoridade competente.
            </p>
            <p className="text-on-surface-variant mt-2">
              O Serviço é alojado num servidor dedicado na Europa (Helsínquia, Finlândia) gerido pela
              Hetzner Online GmbH, que cumpre o RGPD enquanto subcontratante.
            </p>
          </section>

          <section>
            <h3 className="font-semibold text-lg text-on-surface mb-3">6. Conservação dos Dados</h3>
            <div className="text-on-surface-variant space-y-2">
              <p>Os seus dados são conservados pelo tempo necessário à prestação do Serviço:</p>
              <ul className="list-disc list-inside ml-2 space-y-1">
                <li>Dados de conta: enquanto a conta estiver ativa</li>
                <li>Dados de utilização (registos de sessões, pagamentos): enquanto a conta estiver ativa</li>
                <li>Após encerramento da conta: os dados são eliminados no prazo de 30 dias</li>
              </ul>
            </div>
          </section>

          <section>
            <h3 className="font-semibold text-lg text-on-surface mb-3">7. Os Seus Direitos</h3>
            <div className="text-on-surface-variant space-y-2">
              <p>Ao abrigo do RGPD, tem os seguintes direitos:</p>
              <ul className="list-disc list-inside ml-2 space-y-1">
                <li><span className="font-medium text-on-surface">Acesso</span> — obter confirmação sobre os dados que tratamos sobre si</li>
                <li><span className="font-medium text-on-surface">Retificação</span> — corrigir dados incorretos ou incompletos</li>
                <li><span className="font-medium text-on-surface">Apagamento</span> — solicitar a eliminação dos seus dados ("direito ao esquecimento")</li>
                <li><span className="font-medium text-on-surface">Portabilidade</span> — receber os seus dados num formato estruturado</li>
                <li><span className="font-medium text-on-surface">Oposição</span> — opor-se ao tratamento baseado em interesse legítimo</li>
                <li><span className="font-medium text-on-surface">Limitação</span> — solicitar a limitação do tratamento em determinadas circunstâncias</li>
              </ul>
              <p className="mt-2">
                Para exercer qualquer destes direitos, contacte-nos em{' '}
                <a href="mailto:martins.nunomiguel@gmail.com" className="text-primary hover:underline">
                  martins.nunomiguel@gmail.com
              </a>.
                Respondemos no prazo máximo de 30 dias.
              </p>
              <p className="mt-2">
                Tem também o direito de apresentar reclamação à autoridade de controlo competente em Portugal:
                a <a href="https://www.cnpd.pt" target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">
                  Comissão Nacional de Proteção de Dados (CNPD)
                </a>.
              </p>
            </div>
          </section>

          <section>
            <h3 className="font-semibold text-lg text-on-surface mb-3">8. Segurança</h3>
            <p className="text-on-surface-variant">
              Adotamos medidas técnicas e organizativas adequadas para proteger os seus dados:
              as passwords e PINs são armazenados usando algoritmos de hash seguros (bcrypt),
              as comunicações são encriptadas via HTTPS/TLS, e o acesso à base de dados é restrito.
              No entanto, nenhum sistema é 100% seguro — recomendamos que utilize uma password forte e única.
            </p>
          </section>

          <section>
            <h3 className="font-semibold text-lg text-on-surface mb-3">9. Cookies e Sessões</h3>
            <p className="text-on-surface-variant">
              Utilizamos cookies de sessão estritamente necessários para manter a sua autenticação enquanto
              utiliza a aplicação. Não utilizamos cookies de rastreamento ou publicidade. A sessão expira
              automaticamente após 30 dias de inatividade.
            </p>
          </section>

          <section>
            <h3 className="font-semibold text-lg text-on-surface mb-3">10. Modo de Demonstração</h3>
            <p className="text-on-surface-variant">
              O modo de demonstração utiliza dados fictícios pré-definidos. Nenhum dado introduzido neste
              modo é guardado. Não são recolhidos dados pessoais dos utilizadores que acedam ao modo demo.
            </p>
          </section>

          <section>
            <h3 className="font-semibold text-lg text-on-surface mb-3">11. Alterações a esta Política</h3>
            <p className="text-on-surface-variant">
              Podemos atualizar esta Política periodicamente. Publicaremos a nova versão nesta página com
              a data de atualização. Alterações significativas serão comunicadas por email.
            </p>
          </section>

        </div>

        <div className="mt-12 pt-8 border-t border-border-subtle flex gap-4 flex-wrap">
          <Link to="/termos" className="text-primary text-sm hover:underline">
            Termos e Condições
          </Link>
          <Link to="/login" className="text-on-surface-variant text-sm hover:underline">
            Voltar ao início
          </Link>
        </div>
      </div>
    </div>
  )
}

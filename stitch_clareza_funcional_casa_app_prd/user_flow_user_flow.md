# User Flow: Casa App (Fluxo de Utilizador)

Este documento descreve os caminhos que o utilizador percorre na aplicação, desde a configuração inicial até à rotina mensal de pagamentos.

## 1. Onboarding e Configuração Inicial
*Objetivo: Estabelecer a conta e os dados base para os cálculos.*

1.  **Entrar na Casa (Login):** Utilizador faz login no ecrã {{DATA:SCREEN:SCREEN_28}}.
2.  **Criar Habitação:** Primeiro acesso redireciona para {{DATA:SCREEN:SCREEN_6}}, onde o utilizador dá nome ao espaço (ex: "Apartamento Chiado").
3.  **Membros da Gestão:** No ecrã {{DATA:SCREEN:SCREEN_4}}, o utilizador adiciona o cônjuge ou outros membros da família que terão acesso à app.
4.  **Associar Trabalhadora:** No ecrã {{DATA:SCREEN:SCREEN_21}}, configuram-se os dados da trabalhadora, valor/hora e horário padrão.
5.  **Finalização:** Redirecionamento para o Dashboard Principal {{DATA:SCREEN:SCREEN_7}}.

## 2. Rotina Semanal (O Ritmo de Registo)
*Objetivo: Documentar cada visita logo após a sua conclusão.*

1.  **Ação:** No Dashboard {{DATA:SCREEN:SCREEN_7}}, o utilizador clica no botão proeminente "Registar Horas".
2.  **Registo:** Abre o ecrã {{DATA:SCREEN:SCREEN_26}}. A data já vem preenchida com o dia de hoje.
3.  **Entrada de Dados:** Utilizador insere hora de entrada e saída. O sistema calcula a duração em tempo real.
4.  **Gravação:** Ao clicar em "Guardar Registo", o utilizador vê um resumo do impacto financeiro no mês atual e regressa ao Dashboard.

## 3. Gestão de Calendário e Exceções
*Objetivo: Ajustar o planeamento e visualizar feriados.*

1.  **Consulta:** Utilizador acede ao separador "Calendário" {{DATA:SCREEN:SCREEN_2}}.
2.  **Visualização:** Dias com registo aparecem com ponto verde; dias planeados com contorno; feriados nacionais são sinalizados.
3.  **Ajuste:** Ao clicar num dia futuro, o utilizador pode "Marcar Falta" ou "Adicionar Extra".
4.  **Destaque:** O utilizador visualiza o "Dia de Pagamento" (último dia útil) marcado no calendário.

## 4. Fecho Mensal e Pagamento (O Ritmo de Liquidação)
*Objetivo: Validar o valor total do mês e registar a transferência.*

1.  **Ação:** No último dia útil ou no início do mês seguinte, o utilizador acede a "Pagamentos" {{DATA:SCREEN:SCREEN_12}}.
2.  **Validação:** O sistema apresenta o total acumulado do mês civil (ex: Maio 2024).
3.  **Detalhe:** O utilizador pode expandir o mês para rever todas as visitas individuais (provenientes do ecrã {{DATA:SCREEN:SCREEN_26}}).
4.  **Liquidação:** Clica em "Marcar como Pago". O estado muda de Pendente para Pago, com registo da data.

## 5. Administração Permanente
- **Perfil:** Consulta de dados rápidos no ecrã {{DATA:SCREEN:SCREEN_25}}.
- **Documentos:** Gestão de apólices de seguro em {{DATA:SCREEN:SCREEN_13}}.
- **Definições:** Atualização de valor/hora ou membros em {{DATA:SCREEN:SCREEN_18}}.
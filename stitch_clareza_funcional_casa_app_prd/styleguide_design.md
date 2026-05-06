# Styleguide: Casa App (Clareza Funcional)

Este documento define as diretrizes visuais e técnicas para a implementação da aplicação "Casa", focada na gestão de trabalho doméstico em Portugal (PT-PT).

## 1. Identidade Visual e Temática
**Nome do Sistema:** Clareza Funcional
**Estética:** Mobile-first, limpa, estruturada e acolhedora. Foco em alta legibilidade e facilidade de interação em dispositivos móveis.

## 2. Paleta de Cores
- **Primary (Sage Green):** `#69997A`
  - Utilização: Botões de ação principal, ícones ativos, estados de sucesso e destaques de navegação.
- **Secondary (Terracotta):** `#C28B70`
  - Utilização: Alertas, faltas, cancelamentos e elementos que requerem atenção imediata.
- **Background:** `#FFFFFF` (Branco Puro)
  - Utilização: Fundo geral de todos os ecrãs.
- **Surface:** `#F9FAF9` (Cinza Esverdeado Ultra-leve)
  - Utilização: Fundos de cartões (cards), inputs de formulários e separação de secções.
- **Text (Slate Green):** `#1C2B23`
  - Utilização: Títulos (Headings) e corpo de texto principal.
- **Muted:** `#84948A`
  - Utilização: Texto secundário, placeholders, bordas suaves e estados desativados.

## 3. Tipografia
- **Títulos (Headings):** `Fraunces`, Serif, Semi-bold (600).
  - Notas: Utilizar para títulos de ecrã e números de grande destaque (ex: valores monetários no Dashboard).
- **Corpo e UI:** `Satoshi` (ou Inter como fallback), Sans-serif.
  - Notas: Utilizar para labels, botões, parágrafos e micro-copy.

## 4. Componentes UI e Estilo
- **Border Radius:** `8px` em todos os cartões, botões e inputs.
- **Bordas:** `1px solid #E8EBE9` (subtis).
- **Sombras:** `0 4px 12px rgba(28, 43, 35, 0.04)` (apenas para dar profundidade leve).
- **Inputs:** Fundo `#F9FAF9`, padding generoso, labels sempre visíveis.
- **Botões:** Altura mínima de 48px para facilitar o toque (touch target).

## 5. Localização e Formatação (PT-PT)
**CRÍTICO:** Nunca utilizar convenções brasileiras ou americanas.
- **Moeda:** Euro (€) com símbolo após o valor e espaço (ex: `120,50 €`).
- **Separador Decimal:** Vírgula (`,`).
- **Datas:** Formato `dd/mm/yyyy` (ex: `31/05/2024`).
- **Horas:** Formato 24h `HH:mm` (ex: `09:00`, `13:30`).
- **Nomes de Dias/Meses:** Iniciar com maiúscula em PT-PT (Janeiro, Segunda-feira).

## 6. Regras de Negócio Visualizadas
- **Último Dia Útil:** Deve ser marcado no calendário com um ícone de Euro (€) ou badge distintivo.
- **Estados de Pagamento:** `Pendente` (Fundo Terracotta suave) vs `Pago` (Fundo Sage Green suave).
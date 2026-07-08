# Casa — Registo de visitas

App doméstica (só eu e a minha mulher, a partir do iPhone) para registar as
**visitas das empregadas de limpeza** — check-in / check-out — e calcular as
horas e o valor a pagar ao fim do mês. As empregadas não usam a app; o registo
é feito manualmente por nós.

Interface em português europeu, fuso `Europe/Lisbon`, instalável como PWA no
iPhone. Corre em Docker (Mac mini, atrás de Tailscale).

## Como funciona

- **Início** — se não há visita em curso, botão grande **"Chegaram"** com
  seletor do nº de pessoas (1 / 2 / 3 / +). Se há visita aberta, mostra a
  entrada, o nº de pessoas, a duração a correr e o botão **"Saíram"**. As horas
  de entrada/saída vêm pré-preenchidas com a hora atual mas são editáveis.
- **Histórico** — visitas do mês; editar, apagar ou criar um registo retroativo
  (quando nos esquecemos de marcar).
- **Resumo** — total de horas-pessoa e valor a pagar por mês, com navegação
  entre meses.
- **Definições** — valor por hora-pessoa.

### Cálculo

```
duração          = arredondar(check_out − check_in, 5 min)
horas-pessoa     = (duração em horas) × nº de pessoas
valor da visita  = horas-pessoa × valor/hora-pessoa
total do mês     = soma das visitas do mês (por hora de Lisboa)
```

O modo de cálculo está preparado para admitir no futuro outros modos (ex.:
valor fixo por visita); por agora existe apenas o modo hora-pessoa.

## Stack

- **Cliente:** React 19, TypeScript, Vite, Zustand, React Router, Tailwind v4
- **Servidor:** Node, Express, SQLite (better-sqlite3), sessão por cookie
- **Infra:** Docker / docker-compose, workspaces npm

## Arranque

### Desenvolvimento

```bash
npm install
cp .env.example .env      # ajustar se necessário
npm run dev
```

Cliente em `http://localhost:5173`, servidor em `http://localhost:3001`.

Na primeira execução são criados **dois utilizadores** (por omissão `Nuno` e
`Mulher`, configurável com `CASA_USERS`) com **PIN inicial `0000`**. No primeiro
acesso a app obriga a definir um PIN novo (4 dígitos, não repetido nem
sequencial).

### Produção (Docker)

```bash
export SESSION_SECRET=$(openssl rand -hex 32)
export CASA_USERS="Nuno,Ana"          # opcional
docker compose -f docker-compose.prod.yml up -d --build
```

A app fica em `http://<host>:3001`. Os dados persistem no volume `casa-data`
(`/data/casa.db` + sessões). Integrável no docker-compose existente do Mac mini,
atrás de Caddy/Tailscale.

## Migração / limpeza dos dados antigos

Esta versão substitui por completo a app anterior (calendário/pagamentos): o
esquema da base de dados é novo e **não há migração dos dados antigos**. Para
arrancar de raiz basta apagar a BD:

```bash
# Local
rm -f data/casa.db data/casa.db-wal data/casa.db-shm data/sessions.db

# Docker (apaga o volume — remove TODOS os dados)
docker compose -f docker-compose.prod.yml down
docker volume rm casa_casa-data
```

Ao arrancar sem BD, o esquema e os dois utilizadores são recriados
automaticamente.

## Estrutura

```
casa/
├── client/                # React + Vite (PWA)
│   └── src/
│       ├── pages/         # Principal, Histórico, Resumo, Definições
│       ├── components/    # UI + SessionFormModal, PeopleSelector, MonthNav
│       ├── lib/           # calc, time, formatters
│       ├── api/           # cliente HTTP
│       └── stores/        # Zustand (auth, ui)
└── server/                # Express + SQLite
    └── src/
        ├── routes/        # auth, sessions, settings, summary
        ├── lib/           # calc, settings
        ├── db/            # schema.sql + connection
        └── middleware/    # requireAuth
```

## Licença

Projeto pessoal — todos os direitos reservados.

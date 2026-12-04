# Bot Controle de Gastos WPP + Plataforma Web

Assistente pessoal de controle financeiro via **WhatsApp** integrado a uma **plataforma web** com dashboard, gestão de gastos, cartões de crédito/faturas, limites mensais e alertas automáticos.

---

## Problema e Solução

**Problema:** Registrar gastos do dia a dia em planilhas ou aplicativos complexos gera atrito — e, sem registro imediato, o controle mensal falha até o fim do mês.

**Solução:** Unir a praticidade do **WhatsApp** (onde o usuário lança despesas em segundos usando linguagem natural, como `gastei 50 no mercado` ou `uber 35`) com uma **plataforma web** para visualização consolidada, projeção de faturas de cartão de crédito e alertas automáticos de limites globais e por categoria.

---

## Stack e Arquitetura

### Tecnologias
- **Backend & Bot:** Node.js, `whatsapp-web.js`, API HTTP REST, `node:test`
- **Frontend Web:** React, TypeScript, Vite, Tailwind CSS
- **Banco de Dados & Autenticação:** PostgreSQL (Supabase) e Firebase Authentication (Google + E-mail/Senha)
- **Organização:** Monorepo com `npm workspaces`

### Arquitetura Hexagonal (Ports & Adapters)
O backend isola completamente as regras de negócio (`domain/` e `application/`) dos detalhes de infraestrutura (`infra/`), permitindo testar toda a lógica crítica em memória sem depender de WhatsApp ou banco externo.

```text
bot-wpp-finance/
├── apps/
│   ├── backend/              # Bot WhatsApp + API HTTP (Arquitetura Hexagonal)
│   │   ├── src/
│   │   │   ├── domain/       # Entidades (Gasto, CartaoCredito, LimiteGasto), Value Objects e Services
│   │   │   ├── application/  # Casos de uso e Portas (in/out)
│   │   │   ├── infra/        # Adaptadores Supabase, InMemory, Firebase Auth, HTTP e WhatsApp
│   │   │   ├── config/       # Carregamento e validação de variáveis de ambiente
│   │   │   └── entrypoints/  # Composition Roots (container.js, bot.js, api.js)
│   │   ├── tests/            # 106 testes automatizados (node:test)
│   │   └── scripts/          # Migração de dados legados (migrate-db-json.js)
│   └── web/                  # Plataforma Web (React + TypeScript + Vite + Tailwind)
├── supabase/                 # Schema inicial e migrations PostgreSQL
└── package.json              # Workspaces e scripts unificados
```

### Fluxo Principal
1. **WhatsApp:** Mensagem recebida → `CommandRouter` interpreta linguagem natural ou comando → `ClassificadorDeCategoria` identifica a categoria → `RegistrarGastoUseCase` valida domínio, persiste no Supabase e avalia limites → retorna confirmação e eventual alerta.
2. **Web:** Usuário autentica via Firebase → vincula o WhatsApp com código temporário de uso único (`!vincular <código>`) → acompanha KPIs, faturas parceladas e limites em tempo real.

---

## Funcionalidades

### WhatsApp
- Registro em linguagem natural (`gastei 50 no mercado`, `uber 35`) ou estruturado (`gasto: comida fora 50,00`)
- Classificação automática em 10 categorias (`alimentação`, `moradia`, `transporte`, `saúde`, `lazer`, `educação`, `vestuário`, `cuidados pessoais`, `pets`, `contas e serviços`)
- Resumos por período respeitando o fuso horário de São Paulo: `!dia`, `!semana`, `!mes`
- Gestão de cartões e parcelamentos: `!cartao`, `!parcelado`, `!fatura`
- Vinculação segura com a plataforma web: `!vincular <código>`
- Alertas automáticos ao atingir o percentual de aviso ou ultrapassar o limite mensal
- Menu interativo: `!ajuda` / `!menu`

### Plataforma Web (`apps/web/`)
- Login com **Firebase Authentication** (Google e E-mail/Senha)
- **Dashboard** com KPIs (hoje, semana, mês, limite global), gráfico por categoria e barras de progresso
- **Gastos:** filtros por período/categoria, criação, edição e exclusão de lançamentos
- **Cartões de Crédito:** cadastro de cartões, compras parceladas com divisão exata em centavos e projeção de faturas
- **Limites:** limite mensal global e por categoria com percentual de alerta configurável
- **Integração WhatsApp:** geração de código temporário (validade de 10 minutos)

---

## Como Rodar Localmente

### Pré-requisitos
- Node.js 20+
- Projeto configurado no [Supabase](https://supabase.com/) (PostgreSQL)
- Projeto configurado no [Firebase](https://firebase.google.com/) (Authentication)

### 1. Instalar dependências
```bash
git clone https://github.com/Guirn13/bot-wpp-finance.git
cd bot-wpp-finance
npm install
```

### 2. Configurar banco de dados (Supabase)
- **Banco novo:** execute [`supabase/schema.sql`](supabase/schema.sql) no SQL Editor do Supabase.
- **Banco existente:** aplique as migrations em [`supabase/migrations/`](supabase/migrations/).

### 3. Configurar variáveis de ambiente
- **Backend:** copie [`apps/backend/.env.example`](apps/backend/.env.example) para `apps/backend/.env` e preencha `SUPABASE_URL`, `SUPABASE_SECRET_KEY` e as credenciais do Firebase Admin (`FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, `FIREBASE_PRIVATE_KEY`).
- **Frontend:** copie [`apps/web/.env.example`](apps/web/.env.example) para `apps/web/.env` e preencha as variáveis `VITE_FIREBASE_*` e `VITE_API_URL`.

### 4. Executar os serviços (a partir da raiz)
```bash
# Bot WhatsApp (exibirá o QR Code no terminal)
npm run dev:bot

# API HTTP
npm run dev:api

# Plataforma Web
npm run dev:web
```

### 5. Build de produção (Web)
```bash
npm run build:web
```

---

## Testes Automatizados

A suíte conta com **106 testes automatizados** usando `node:test`, cobrindo entidades de domínio, classificação de categorias, regras de período/fuso horário, parcelamento de cartão em centavos, limites/alertas, roteamento de comandos do WhatsApp e isolamento de usuários na API HTTP:

```bash
npm test
```

---

## Demonstração

Exemplo de interação via WhatsApp:

```text
Usuário: gastei 48,50 no mercado
Bot:     ✅ Gasto registrado!
         📂 Categoria: Alimentação
         💰 Valor: R$ 48,50

Usuário: !mes
Bot:     📊 Resumo do mês
         🍽️ Alimentação: R$ 342,50
         🚗 Transporte: R$ 118,00
         Total: R$ 460,50
```

> Em breve: prints da plataforma web e fluxo completo em GIF.

---

## Migração de `db.json` legado

```bash
npm run migrate:db-json -- --dry-run
npm run migrate:db-json
```

---

## Autor

**Guilherme Neves** — [GitHub](https://github.com/Guirn13) • [Portfólio](https://guirn.com.br) • [LinkedIn](https://www.linkedin.com/in/guilherme-neves-868090231/)

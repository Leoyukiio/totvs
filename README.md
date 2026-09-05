# TOTVS Atende

Plataforma web de **atendimento comercial via WhatsApp** (estilo Blip) com **análise de sentimento por IA**, construída com identidade visual inspirada na TOTVS.

> Projeto demonstrativo. As mensagens de WhatsApp são **simuladas** (dados fictícios) e a análise de sentimento usa uma camada **mock baseada em regras**, já estruturada para receber um modelo de IA real no futuro.

## ✨ Funcionalidades

- **Login do colaborador** (NextAuth, e-mail/senha com bcrypt)
- **Caixa de atendimento (inbox)** — lista de conversas + chat em tempo real, filtros por status e busca
- **Dashboard** — KPIs, volume de atendimentos, distribuição de sentimento e ranking da equipe
- **Central de IA** — fila de clientes que precisam de atenção, medidor de sentimento e sugestões de resposta
- **Análise de sentimento** por mensagem e por conversa (positivo / neutro / negativo)

## 🧱 Stack

- [Next.js 14](https://nextjs.org) (App Router) + TypeScript
- [Tailwind CSS](https://tailwindcss.com) (design tokens TOTVS: magenta + azul-marinho, fonte Lato)
- [Prisma](https://www.prisma.io) + **PostgreSQL**
- [NextAuth.js](https://next-auth.js.org) (autenticação)
- [Recharts](https://recharts.org) (gráficos) · [lucide-react](https://lucide.dev) (ícones)

## 🚀 Como rodar

> Este projeto usa **PostgreSQL embutido** (via `embedded-postgres`) — **não precisa de Docker nem instalar Postgres**. O banco roda localmente em `./.pgdata` na porta 5432. (O `docker-compose.yml` continua disponível caso prefira Docker.)

### 1. Instale as dependências

```bash
npm install
```

### 2. Suba o banco (deixe rodando em um terminal)

```bash
npm run db:local
```

Na primeira execução ele inicializa o cluster e cria o banco `totvs_atende`. Mantenha esse terminal aberto (Ctrl+C para parar).

### 3. Em outro terminal, crie as tabelas e popule os dados

```bash
npm run setup
```

Roda `prisma generate`, `prisma db push` e o seed com colaboradores e conversas fictícias. (Só precisa na primeira vez; use `npm run db:reset` para recomeçar do zero.)

### 4. Inicie a aplicação

```bash
npm run dev
```

Acesse [http://localhost:3000](http://localhost:3000).

> **Alternativa com Docker:** em vez do passo 2, rode `docker compose up -d`. O `.env` já aponta para essa configuração.

## 🔑 Acessos de demonstração

Senha para todos: **`totvs123`**

| E-mail              | Perfil    |
| ------------------- | --------- |
| `admin@totvs.com`   | Gestor    |
| `carlos@totvs.com`  | Atendente |
| `juliana@totvs.com` | Atendente |

## 🧪 Testando a análise de sentimento

Abra uma conversa no **Atendimento** e clique em **"Simular resposta do cliente (demo)"**. Uma mensagem aleatória (positiva/negativa/neutra) é criada e a IA reclassifica o sentimento da conversa em tempo real, atualizando o medidor e as sugestões de resposta no painel lateral.

## 🔌 Integração futura com IA real

Toda a análise passa por um único ponto: `src/lib/sentiment.ts` (`analyzeSentiment`). Para conectar um modelo real (ex.: Claude), basta substituir a implementação dessa função por uma chamada à API — a UI e o banco de dados consomem apenas o resultado tipado e não precisam mudar.

## 📁 Estrutura

```
prisma/          schema + seed
src/
  app/
    login/           página de login
    (app)/           área autenticada (dashboard, inbox, ia)
    api/             rotas de API (auth, conversations, messages, metrics)
  components/        UI (sidebar, badges, inbox/*)
  lib/               prisma, auth, sentiment, utils
  types/             tipagens compartilhadas
```

## 📜 Scripts

| Script            | Descrição                                    |
| ----------------- | -------------------------------------------- |
| `npm run dev`     | Ambiente de desenvolvimento                  |
| `npm run db:local`| Sobe o PostgreSQL embutido (sem Docker)      |
| `npm run build`   | Build de produção                            |
| `npm run setup`   | generate + db push + seed                    |
| `npm run db:seed` | Repopula os dados de exemplo                 |
| `npm run db:studio` | Abre o Prisma Studio                       |
| `npm run db:reset`  | Reseta o banco e roda o seed               |

# Marca Aí 💬💸

Assistente financeiro por IA no WhatsApp — clone funcional do modelo Fala Regis, com identidade e
código próprios. O usuário registra ganhos e despesas conversando (texto ou áudio), a IA categoriza,
lembra dos vencimentos e mostra tudo em um painel com gráficos.

**Plano único: R$ 19,90/mês · 7 dias de teste grátis · pagamento via Kiwify**
**Domínio: https://marcai.appsrapidos.com.br**

> ⚠️ Não confundir com `Documents/marca-ai` (projeto Python/FastAPI anterior, intacto).
> Este projeto (`marcaai-saas`) é o SaaS completo: landing + painel + webhooks, tudo em TypeScript.

## Stack

- **Frontend:** TanStack Start v1 · React 19 · Vite 7 · Tailwind v4 (tokens oklch) · framer-motion · recharts
- **Backend:** Supabase (Postgres + RLS + Auth) · server functions do TanStack Start
- **Pagamento:** Kiwify (webhook com HMAC-SHA1)
- **WhatsApp:** Evolution API (webhook + envio)
- **IA:** Claude (interpretação) · Whisper opcional (áudio)

## Identidade visual

- Acento: **verde-grana** `oklch(0.72 0.16 163)` (≈ #12c98e) — dinheiro, crescimento, WhatsApp
- Neutros grafite-petróleo, dark mode por padrão (toggle no painel)
- Fontes: **Sora** (títulos) + **Inter** (texto)
- Logo: balão de conversa com check (`public/logo.svg`)

## Rodando local

```bash
npm install
cp .env.example .env   # preencha as variáveis
npm run dev            # http://localhost:3000
```

A landing funciona sem `.env`. Login/painel exigem Supabase configurado.

## Setup de produção (ordem recomendada)

### 1. Supabase
1. Crie um projeto em [supabase.com](https://supabase.com).
2. SQL Editor → cole e rode `supabase/schema.sql` inteiro.
3. Depois de criar SUA conta no app, rode o insert de admin comentado no fim do schema.
4. Authentication → Providers: habilite Email e (opcional) Google.
5. Settings → API: copie URL e chaves pro `.env`.

### 2. Kiwify
1. Crie o produto "Marca Aí" — assinatura mensal R$ 19,90 **com 7 dias de trial**.
2. Copie o link do checkout → `VITE_KIWIFY_CHECKOUT_URL`.
3. Apps → Webhooks → nova automação apontando para
   `https://marcai.appsrapidos.com.br/api/public/kiwify-webhook`
   com os eventos: compra aprovada, assinatura renovada, assinatura atrasada,
   assinatura cancelada, reembolso, chargeback.
4. Copie o token do webhook → `KIWIFY_WEBHOOK_SECRET`.
5. **Importante:** a ativação casa pelo e-mail — o comprador precisa usar na Kiwify o mesmo e-mail da conta no app.

### 3. Evolution API (WhatsApp)
1. Suba uma instância da [Evolution API](https://doc.evolution-api.com/) (VPS + Docker).
2. Crie a instância `marcaai` e conecte um número dedicado (QR Code).
3. Configure o webhook da instância para
   `https://marcai.appsrapidos.com.br/api/public/whatsapp-webhook?secret=SEU_WHATSAPP_WEBHOOK_SECRET`
   com o evento `MESSAGES_UPSERT`.
4. Preencha `EVOLUTION_API_URL`, `EVOLUTION_API_KEY`, `EVOLUTION_INSTANCE` no `.env`.

### 4. IA
- `ANTHROPIC_API_KEY` em [console.anthropic.com](https://console.anthropic.com) — interpreta as mensagens.
- `OPENAI_API_KEY` (opcional) — transcrição de áudio via Whisper. Sem ela, áudios recebem um pedido educado de texto.

### 5. Cron (lembretes + resumo semanal)
Agende em [cron-job.org](https://cron-job.org) (grátis) uma chamada **diária às 09:00 (America/Sao_Paulo)**:
`GET https://marcai.appsrapidos.com.br/api/public/cron?secret=SEU_CRON_SECRET`
- Todo dia: lembretes de contas que vencem em até 2 dias (WhatsApp + sino)
- Domingo: fechamento da semana no WhatsApp de cada usuário

### 6. Deploy (Vercel)
```bash
npm run build   # nitro detecta a Vercel automaticamente
```
Suba o repositório na Vercel, configure as variáveis do `.env` no dashboard e aponte o
subdomínio `marcai.appsrapidos.com.br` (CNAME → cname.vercel-dns.com).

## Mapa do código

```
src/
├── routes/
│   ├── index.tsx                     # Landing page de vendas
│   ├── auth.tsx                      # Login / cadastro (email + Google)
│   ├── politica-de-privacidade.tsx   # LGPD
│   ├── termos-de-uso.tsx
│   ├── _authenticated/
│   │   ├── route.tsx                 # Layout + gate trial/assinatura + sino + tema
│   │   ├── dashboard/                # Gráficos: entradas x saídas, pizza, cenário
│   │   ├── lancamentos/              # CRUD de ganhos/despesas
│   │   ├── contas-fixas/             # Contas recorrentes + marcar paga
│   │   ├── metas/                    # Meta mensal com progresso
│   │   ├── relatorios/               # Relatório mensal imprimível (PDF)
│   │   ├── whatsapp/                 # Conectar número
│   │   ├── planos/                   # Status, checkout, cancelamento
│   │   └── admin/                    # Gestão de usuários/assinaturas
│   └── api/public/
│       ├── whatsapp-webhook.ts       # Evolution → IA → resposta
│       ├── kiwify-webhook.ts         # HMAC + ativação de assinatura
│       └── cron.ts                   # Lembretes diários + resumo semanal
├── lib/
│   ├── api/*.functions.ts            # Server functions (auth em todas)
│   ├── server/ia.server.ts           # Claude: interpretar + responder
│   ├── server/whatsapp.server.ts     # Evolution: enviar + transcrever
│   ├── planos.ts                     # Regra de acesso (trial/ativa/expirada)
│   └── categorias.ts                 # Categorias fixas compartilhadas com a IA
├── integrations/supabase/            # Clients + middlewares de auth
└── supabase/schema.sql               # Schema completo com RLS + GRANTs
```

## Segurança

- RLS em todas as tabelas, com `GRANT` explícito para `authenticated` e `service_role`
- Roles em `user_roles` + `has_role()` SECURITY DEFINER (nunca no perfil)
- `requireSupabaseAuth` em toda server function; bearer token anexado globalmente
- Cliente service-role só é importado dinamicamente em código de servidor
- Webhook Kiwify valida HMAC-SHA1 (timing-safe) antes de processar
- Webhooks com limite de payload de 100KB e validação Zod

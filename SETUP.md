# Setup Marca Aí — Checklist

**Status:** 7 de 9 itens concluídos ✅

## ✅ Concluído

- [x] Landing page + Auth (email + Google OAuth)
- [x] Dashboard autenticado (7 módulos)
- [x] WhatsApp integration (Evolution API ready)
- [x] IA interpretation (Claude)
- [x] Kiwify webhook (R$ 19,90/mês, 7 dias trial)
- [x] Supabase RLS schema
- [x] Git init + first commit

## ⏳ Faltando (preencha estas 4 chaves)

### 1. Supabase — Service Role Key

1. Abra [dashboard.supabase.com](https://supabase.com/dashboard)
2. Projeto **marcaai** → Settings → API
3. Copie a chave **service_role** (a longa que começa com `eyJ...`)
4. Cole em `.env` na linha:
   ```
   SUPABASE_SERVICE_ROLE_KEY=<cola-aqui>
   ```

### 2. Claude (Anthropic) — API Key

1. Vá em [console.anthropic.com/account/keys](https://console.anthropic.com/account/keys)
2. Create a new API key
3. Cole em `.env`:
   ```
   ANTHROPIC_API_KEY=sk-ant-...
   ```

### 3. OpenAI — API Key (OPCIONAL)

Só necessário se quiser transcrição de áudio (Whisper).

1. Vá em [platform.openai.com/account/api-keys](https://platform.openai.com/account/api-keys)
2. Create a new API key
3. Cole em `.env`:
   ```
   OPENAI_API_KEY=sk-proj-...
   ```

### 4. Evolution API — Provisionar WhatsApp

1. Suba uma instância da [Evolution API](https://doc.evolution-api.com/) (VPS + Docker)
2. Crie a instância `marcaai` e conecte um número via QR Code
3. Configure o webhook da instância para:
   ```
   https://marcai.appsrapidos.com.br/api/public/whatsapp-webhook?secret=ac20920a4658f4516c9d2fddc4d4aafa382952b2faaf1df36236ab5aa3e58d30
   ```
4. Preencha em `.env`:
   ```
   EVOLUTION_API_URL=https://seu-evolution-api.com
   EVOLUTION_API_KEY=<sua-chave-de-admin>
   ```

---

## Próximo: Deploy

Após preencher as 4 chaves acima:

```bash
npm run build
# Suba pra Vercel apontando marcai.appsrapidos.com.br
```

## Secrets já gerados

- `WHATSAPP_WEBHOOK_SECRET`: `ac20920a4658...` ✅
- `CRON_SECRET`: `049f6009...` ✅
- `KIWIFY_WEBHOOK_SECRET`: `dq8hb21yr3b` ✅
- `VITE_KIWIFY_CHECKOUT_URL`: `https://pay.kiwify.com.br/IUzqHOF` ✅

---

**Status final:** Awaiting Supabase service_role_key + Claude API key + Evolution API provisioning.

À quando tiver tudo preenchido, faça:

```bash
git add .env
git commit -m "Configure: add API keys"
npm run dev  # http://localhost:3000
```

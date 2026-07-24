import * as Accordion from "@radix-ui/react-accordion";
import { Link, createFileRoute } from "@tanstack/react-router";
import { motion } from "framer-motion";
import {
  AlarmClock,
  ArrowRight,
  AudioLines,
  BarChart3,
  Bell,
  Check,
  ChevronDown,
  FileText,
  Flame,
  Fuel,
  LineChart,
  MessageCircle,
  PiggyBank,
  Sparkles,
  Target,
  TrendingUp,
  Wallet,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { PLANO, checkoutUrl } from "@/lib/planos";

export const Route = createFileRoute("/")({
  component: LandingPage,
});

const fadeUp = {
  initial: { opacity: 0, y: 24 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: "-80px" },
  transition: { duration: 0.5 },
};

function Logo({ className = "h-9 w-9" }: { className?: string }) {
  return <img src="/logo.svg" alt="Marca Aí" className={className} />;
}

function CtaButton({ children = "Quero organizar meu dinheiro" }: { children?: string }) {
  return (
    <Button size="lg" asChild className="group text-base font-semibold shadow-lg shadow-primary/25">
      <a href={checkoutUrl()}>
        {children}
        <ArrowRight className="transition-transform group-hover:translate-x-1" />
      </a>
    </Button>
  );
}

function LandingPage() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* ── Navbar ── */}
      <header className="sticky top-0 z-40 border-b border-border/60 bg-background/80 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4">
          <a href="#" className="flex items-center gap-2.5">
            <Logo />
            <span className="font-display text-lg font-bold">
              marca <span className="text-primary">aí</span>
            </span>
          </a>
          <nav className="hidden items-center gap-6 text-sm text-muted-foreground md:flex">
            <a href="#como-funciona" className="transition-colors hover:text-foreground">
              Como funciona
            </a>
            <a href="#beneficios" className="transition-colors hover:text-foreground">
              Benefícios
            </a>
            <a href="#duvidas" className="transition-colors hover:text-foreground">
              Dúvidas
            </a>
          </nav>
          <Button variant="outline" size="sm" asChild>
            <Link to="/auth">Entrar</Link>
          </Button>
        </div>
      </header>

      {/* ── Hero ── */}
      <section className="relative overflow-hidden">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(60%_50%_at_50%_0%,oklch(0.75_0.16_163/0.14),transparent)]"
        />
        <div className="mx-auto grid max-w-6xl gap-12 px-4 pb-20 pt-16 md:grid-cols-2 md:items-center md:pt-24">
          <motion.div {...fadeUp}>
            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-primary/30 bg-primary/10 px-3 py-1 text-xs font-medium text-primary">
              <Sparkles className="h-3.5 w-3.5" />
              Inteligência artificial no seu WhatsApp
            </div>
            <h1 className="font-display text-4xl font-extrabold leading-[1.1] md:text-5xl">
              Tire suas finanças do escuro. <span className="text-primary">Marca aí</span> e pronto.
            </h1>
            <p className="mt-5 max-w-lg text-lg text-muted-foreground">
              Descubra quanto você realmente lucra e organize seu dinheiro em 2 minutos por dia,
              conversando no WhatsApp. O Marca Aí registra ganhos, despesas e contas fixas, lembra do
              que vai vencer e mostra seu mês em gráficos simples — como um painel de corrida.
            </p>
            <div className="mt-8 flex flex-col items-start gap-4">
              <CtaButton />
              <div className="flex flex-wrap gap-2 text-xs text-muted-foreground">
                {["7 dias grátis", "Acesso imediato", "Sem planilhas", "Cancele quando quiser"].map(
                  (chip) => (
                    <span
                      key={chip}
                      className="inline-flex items-center gap-1 rounded-full border border-border bg-card px-3 py-1"
                    >
                      <Check className="h-3 w-3 text-primary" /> {chip}
                    </span>
                  ),
                )}
              </div>
            </div>
          </motion.div>

          {/* mockup de conversa */}
          <motion.div
            initial={{ opacity: 0, y: 32 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.15 }}
            className="mx-auto w-full max-w-sm"
          >
            <div className="rounded-3xl border border-border bg-card p-4 shadow-2xl shadow-black/20">
              <div className="mb-3 flex items-center gap-3 border-b border-border pb-3">
                <Logo className="h-10 w-10" />
                <div>
                  <p className="text-sm font-semibold">Marca Aí</p>
                  <p className="text-xs text-primary">online agora</p>
                </div>
              </div>
              <div className="space-y-2.5 text-sm">
                <ChatBubble me>ganhei 250 hoje</ChatBubble>
                <ChatBubble>
                  ✅ Marcado! <b>Ganho de R$ 250,00</b> em corridas/entregas. Hoje você já fez R$
                  250,00. 🏁
                </ChatBubble>
                <ChatBubble me>gastei 40 de gasolina</ChatBubble>
                <ChatBubble>
                  ⛽ Anotado: <b>R$ 40,00</b> em combustível. Seu <b>lucro real de hoje: R$ 210,00</b>.
                </ChatBubble>
                <ChatBubble me>quanto gastei com gasolina esse mês?</ChatBubble>
                <ChatBubble>
                  📊 Esse mês foram <b>R$ 486,00</b> em combustível — 31% das suas despesas. Quer umas
                  dicas pra baixar isso?
                </ChatBubble>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* ── Dor ── */}
      <section className="border-t border-border/60 bg-card/40">
        <div className="mx-auto max-w-3xl px-4 py-20 text-center">
          <motion.div {...fadeUp}>
            <h2 className="font-display text-3xl font-bold">Encontre seu dinheiro</h2>
            <p className="mt-4 text-lg text-muted-foreground">
              Você trabalha, trabalha… e no fim do mês fica aquela dúvida:
            </p>
            <p className="mt-3 font-display text-2xl font-semibold text-primary">
              “Pra onde foi meu dinheiro?”
            </p>
            <p className="mt-4 text-muted-foreground">
              O problema quase nunca é falta de esforço. É falta de dados pra decidir. Quando você não
              registra, você vive no achismo:
            </p>
          </motion.div>
          <motion.ul {...fadeUp} className="mx-auto mt-8 max-w-xl space-y-3 text-left">
            {[
              "Não sabe quanto realmente gasta (nem em quais categorias o dinheiro vaza)",
              "Não enxerga o saldo real do mês — só vê “entrou” e “saiu”",
              "Esquece vencimentos, paga atrasado e toma juros por falta de lembrete",
              "Não consegue planejar porque não tem histórico confiável",
              "Até tenta se organizar, mas app complicado e planilha não viram hábito",
            ].map((dor) => (
              <li key={dor} className="flex items-start gap-3 rounded-xl border border-border bg-card p-4 text-sm">
                <Flame className="mt-0.5 h-4 w-4 shrink-0 text-destructive" />
                <span>{dor}</span>
              </li>
            ))}
          </motion.ul>
          <motion.p {...fadeUp} className="mx-auto mt-10 max-w-xl text-lg">
            O Marca Aí <b>não é mais um app financeiro</b>. É uma inteligência artificial que organiza
            as finanças da sua vida e do seu corre <b>conversando com você no WhatsApp</b>.
          </motion.p>
        </div>
      </section>

      {/* ── Benefícios ── */}
      <section id="beneficios" className="mx-auto max-w-6xl scroll-mt-20 px-4 py-20">
        <motion.div {...fadeUp} className="text-center">
          <h2 className="font-display text-3xl font-bold">
            Perfeito pra você que<span className="text-primary">…</span>
          </h2>
        </motion.div>
        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            {
              icon: Fuel,
              texto:
                "É motorista ou entregador de app e quer saber seu lucro real, não só “se entrou dinheiro”",
            },
            {
              icon: Wallet,
              texto: "É CLT, MEI, autônomo ou freelancer e quer enxergar pra onde o dinheiro vai",
            },
            { icon: MessageCircle, texto: "Odeia planilha e não tem paciência pra app cheio de menu" },
            { icon: AlarmClock, texto: "Quer lembretes de contas e vencimentos pra nunca mais pagar juros" },
            { icon: BarChart3, texto: "Quer ver o mês em gráficos simples, sem complicação" },
            { icon: AudioLines, texto: "Prefere mandar um áudio a digitar — a IA entende do mesmo jeito" },
            { icon: PiggyBank, texto: "Quer sair do achismo e decidir com dados: saldo real, categorias, histórico" },
            { icon: Sparkles, texto: "Quer um assistente gente como a gente, com energia humana e acolhimento" },
          ].map(({ icon: Icon, texto }) => (
            <motion.div
              key={texto}
              {...fadeUp}
              className="rounded-2xl border border-border bg-card p-5 transition-colors hover:border-primary/40"
            >
              <Icon className="h-6 w-6 text-primary" />
              <p className="mt-3 text-sm text-muted-foreground">{texto}</p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* ── Como funciona ── */}
      <section id="como-funciona" className="scroll-mt-20 border-t border-border/60 bg-card/40">
        <div className="mx-auto max-w-6xl px-4 py-20">
          <motion.div {...fadeUp} className="text-center">
            <h2 className="font-display text-3xl font-bold">Como funciona</h2>
            <p className="mt-3 text-muted-foreground">Quatro passos e seu dinheiro sai do escuro.</p>
          </motion.div>
          <div className="mt-12 grid gap-6 md:grid-cols-4">
            {[
              { n: "1", titulo: "Assine e ganhe 7 dias grátis", texto: "Cadastro em 2 minutos. Se não for pra você, cancela dentro do prazo e não paga nada." },
              { n: "2", titulo: "Chama o Marca Aí no zap", texto: "Você conecta seu número e conversa com a IA como fala com um amigo." },
              { n: "3", titulo: "Manda o que ganhou e gastou", texto: "“ganhei 250 hoje”, “gastei 40 gasolina” — por texto ou áudio. A IA categoriza sozinha." },
              { n: "4", titulo: "Vê o mês no painel", texto: "Gráficos de entradas x saídas, onde mais gasta, lucro real e evolução semanal." },
            ].map((passo) => (
              <motion.div key={passo.n} {...fadeUp} className="relative rounded-2xl border border-border bg-card p-6">
                <span className="font-display text-4xl font-extrabold text-primary/25">{passo.n}</span>
                <h3 className="mt-2 font-display font-semibold">{passo.titulo}</h3>
                <p className="mt-2 text-sm text-muted-foreground">{passo.texto}</p>
              </motion.div>
            ))}
          </div>

          <motion.div {...fadeUp} className="mx-auto mt-14 max-w-2xl rounded-2xl border border-primary/30 bg-primary/5 p-8 text-center">
            <h3 className="font-display text-xl font-bold">Por que isso funciona (e planilha não)</h3>
            <p className="mt-3 text-muted-foreground">
              Planilha exige tempo, disciplina e tela. O WhatsApp você já usa todo dia. Quando registrar
              fica fácil, registrar acontece. E quando registrar acontece, <b>o controle aparece</b>.
            </p>
            <div className="mt-6 flex justify-center">
              <CtaButton>Testar 7 dias grátis</CtaButton>
            </div>
          </motion.div>
        </div>
      </section>

      {/* ── O que você recebe ── */}
      <section className="mx-auto max-w-6xl px-4 py-20">
        <motion.div {...fadeUp} className="text-center">
          <h2 className="font-display text-3xl font-bold">O que você recebe no Marca Aí</h2>
        </motion.div>
        <div className="mt-10 grid gap-4 md:grid-cols-2">
          {[
            {
              icon: MessageCircle,
              titulo: "Registro rápido no WhatsApp (sem planilhas)",
              itens: [
                "Lançar ganhos por dia ou semana (“ganhei 250 hoje”)",
                "Lançar despesas (“gastei 40 gasolina”, “troca de óleo 120”)",
                "Registro por áudio — fala que a IA entende",
                "Categorias automáticas (combustível, alimentação, manutenção, contas…)",
                "Histórico organizado pra consultar quando quiser",
              ],
            },
            {
              icon: Bell,
              titulo: "Contas fixas e lembretes (adeus juros)",
              itens: [
                "Cadastre contas recorrentes: internet, aluguel, financiamento…",
                "Lembretes automáticos antes do vencimento",
                "Visão clara do que já foi pago e do que está pendente",
              ],
            },
            {
              icon: LineChart,
              titulo: "Painel simples com gráficos (clareza total)",
              itens: [
                "Resumo do mês: entradas x saídas",
                "“Onde mais gasto” — descubra os vazamentos",
                "Evolução semanal e cenário do mês",
                "Lucro real do dia e da semana (ganhos – custos)",
                "Relatório mensal em PDF pro seu contador",
              ],
            },
            {
              icon: Target,
              titulo: "Sugestões e apoio (assistente de verdade)",
              itens: [
                "Meta mensal com barra de progresso",
                "Resumo automático da semana todo domingo",
                "Dicas práticas pra reduzir gastos",
                "Sugestões do que fazer com o dinheiro (reserva, metas, prioridades)",
                "Respostas na hora: “quanto gastei com gasolina esse mês?”",
              ],
            },
          ].map(({ icon: Icon, titulo, itens }) => (
            <motion.div key={titulo} {...fadeUp} className="rounded-2xl border border-border bg-card p-6">
              <div className="flex items-center gap-3">
                <div className="rounded-xl bg-primary/10 p-2.5">
                  <Icon className="h-5 w-5 text-primary" />
                </div>
                <h3 className="font-display font-semibold">{titulo}</h3>
              </div>
              <ul className="mt-4 space-y-2.5">
                {itens.map((item) => (
                  <li key={item} className="flex items-start gap-2 text-sm text-muted-foreground">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </motion.div>
          ))}
        </div>
      </section>

      {/* ── Preço ── */}
      <section className="border-t border-border/60 bg-card/40">
        <div className="mx-auto max-w-lg px-4 py-20 text-center">
          <motion.div {...fadeUp} className="rounded-3xl border border-primary/40 bg-card p-10 shadow-xl shadow-primary/10">
            <TrendingUp className="mx-auto h-8 w-8 text-primary" />
            <h2 className="mt-4 font-display text-2xl font-bold">Tudo isso por</h2>
            <p className="mt-2 font-display text-5xl font-extrabold text-primary">
              {PLANO.precoFormatado}
              <span className="text-lg font-medium text-muted-foreground">/mês</span>
            </p>
            <p className="mt-3 text-sm text-muted-foreground">
              Teste por {PLANO.trialDias} dias grátis. Se não for pra você, cancele dentro do prazo sem
              pagar nada.
            </p>
            <div className="mt-6 flex justify-center">
              <CtaButton>Quero assinar agora</CtaButton>
            </div>
            <p className="mt-4 text-xs text-muted-foreground">
              Pagamento seguro via Kiwify · Sem fidelidade
            </p>
          </motion.div>
        </div>
      </section>

      {/* ── FAQ ── */}
      <section id="duvidas" className="mx-auto max-w-2xl scroll-mt-20 px-4 py-20">
        <motion.div {...fadeUp} className="text-center">
          <h2 className="font-display text-3xl font-bold">Ainda tem dúvidas?</h2>
          <p className="mt-3 text-muted-foreground">Vamos esclarecer!</p>
        </motion.div>
        <motion.div {...fadeUp}>
          <Accordion.Root type="single" collapsible className="mt-8 space-y-3">
            {[
              {
                q: "Preciso entender de finanças?",
                a: "Não. O Marca Aí foi feito pra ser simples: você fala como fala com um amigo, e a IA cuida da parte chata — categorizar, somar e organizar.",
              },
              {
                q: "Isso substitui o contador?",
                a: "Não substitui. O Marca Aí organiza seu dia a dia e ainda gera um relatório mensal que facilita (muito) a vida do seu contador.",
              },
              {
                q: "Dá trabalho usar?",
                a: "O registro leva segundos: uma mensagem ou um áudio no WhatsApp. Sem abrir app, sem planilha, sem menu escondido.",
              },
              {
                q: "Funciona para qualquer pessoa?",
                a: "Sim. Foi pensado para motoristas e entregadores de app, MEI, autônomos e freelancers, mas funciona pra qualquer pessoa que queira clareza no dinheiro.",
              },
              {
                q: "E meus dados, ficam seguros?",
                a: "Sim. Seus dados ficam criptografados no Supabase (PostgreSQL) com isolamento por usuário (RLS): só você acessa os seus lançamentos.",
              },
              {
                q: "Como cancelo?",
                a: "Direto na página de planos, em um clique, ou pelo e-mail de compra da Kiwify. Cancelou dentro dos 7 dias de teste, não paga nada.",
              },
            ].map(({ q, a }) => (
              <Accordion.Item
                key={q}
                value={q}
                className="overflow-hidden rounded-xl border border-border bg-card"
              >
                <Accordion.Header>
                  <Accordion.Trigger className="group flex w-full items-center justify-between px-5 py-4 text-left text-sm font-medium">
                    {q}
                    <ChevronDown className="h-4 w-4 text-muted-foreground transition-transform group-data-[state=open]:rotate-180" />
                  </Accordion.Trigger>
                </Accordion.Header>
                <Accordion.Content className="px-5 pb-4 text-sm text-muted-foreground">
                  {a}
                </Accordion.Content>
              </Accordion.Item>
            ))}
          </Accordion.Root>
        </motion.div>
      </section>

      {/* ── Footer ── */}
      <footer className="border-t border-border/60">
        <div className="mx-auto flex max-w-6xl flex-col items-center gap-4 px-4 py-10 text-center text-xs text-muted-foreground">
          <div className="flex items-center gap-2">
            <Logo className="h-6 w-6" />
            <span className="font-display text-sm font-bold text-foreground">
              marca <span className="text-primary">aí</span>
            </span>
          </div>
          <div className="flex flex-wrap justify-center gap-4">
            <Link to="/politica-de-privacidade" className="hover:text-foreground">
              Política de Privacidade
            </Link>
            <Link to="/termos-de-uso" className="hover:text-foreground">
              Termos de Uso
            </Link>
            <FileText className="hidden" />
          </div>
          <p>© {new Date().getFullYear()} Marca Aí — Todos os direitos reservados.</p>
        </div>
      </footer>
    </div>
  );
}

function ChatBubble({ children, me = false }: { children: React.ReactNode; me?: boolean }) {
  return (
    <div className={me ? "flex justify-end" : "flex justify-start"}>
      <div
        className={
          me
            ? "max-w-[85%] rounded-2xl rounded-br-sm bg-primary/15 px-3.5 py-2 text-foreground"
            : "max-w-[85%] rounded-2xl rounded-bl-sm bg-secondary px-3.5 py-2 text-secondary-foreground"
        }
      >
        {children}
      </div>
    </div>
  );
}

import { useQuery } from "@tanstack/react-query";
import {
  Link,
  Outlet,
  createFileRoute,
  useNavigate,
  useRouterState,
} from "@tanstack/react-router";
import {
  CalendarClock,
  CreditCard,
  FileText,
  LayoutDashboard,
  ListPlus,
  LogOut,
  Menu,
  MessageCircle,
  Moon,
  Shield,
  Sun,
  Target,
  X,
} from "lucide-react";
import { useEffect, useState } from "react";

import { NotificationsBell } from "@/components/NotificationsBell";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { obterContexto } from "@/lib/api/perfil.functions";
import { PLANO, checkoutUrl, statusAcesso } from "@/lib/planos";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated")({
  component: AuthenticatedLayout,
});

const NAV = [
  { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { to: "/lancamentos", label: "Lançamentos", icon: ListPlus },
  { to: "/contas-fixas", label: "Contas fixas", icon: CalendarClock },
  { to: "/metas", label: "Metas", icon: Target },
  { to: "/relatorios", label: "Relatórios", icon: FileText },
  { to: "/whatsapp", label: "WhatsApp", icon: MessageCircle },
  { to: "/planos", label: "Planos", icon: CreditCard },
] as const;

function AuthenticatedLayout() {
  const navigate = useNavigate();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const [sessaoOk, setSessaoOk] = useState<boolean | null>(null);
  const [menuAberto, setMenuAberto] = useState(false);

  useEffect(() => {
    let mounted = true;
    void supabase.auth.getSession().then(({ data }) => {
      if (!mounted) return;
      if (!data.session) {
        void navigate({ to: "/auth" });
      } else {
        setSessaoOk(true);
      }
    });
    return () => {
      mounted = false;
    };
  }, [navigate]);

  const { data: contexto } = useQuery({
    queryKey: ["contexto"],
    queryFn: () => obterContexto(),
    enabled: sessaoOk === true,
    staleTime: 60_000,
  });

  useEffect(() => {
    setMenuAberto(false);
  }, [pathname]);

  if (sessaoOk === null) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <img src="/logo.svg" alt="" className="h-12 w-12 animate-pulse" />
      </div>
    );
  }

  const acesso = contexto ? statusAcesso(contexto.profile, contexto.assinatura) : null;
  const bloqueado = acesso?.tipo === "expirada" && pathname !== "/planos";

  async function sair() {
    await supabase.auth.signOut();
    void navigate({ to: "/" });
  }

  function alternarTema() {
    const html = document.documentElement;
    const escuro = html.classList.toggle("dark");
    try {
      localStorage.setItem("marcaai-theme", escuro ? "dark" : "light");
    } catch {
      /* sem localStorage, segue o baile */
    }
  }

  const navLinks = (
    <>
      {NAV.map(({ to, label, icon: Icon }) => (
        <Link
          key={to}
          to={to}
          className={cn(
            "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors",
            pathname.startsWith(to)
              ? "bg-primary/10 text-primary"
              : "text-muted-foreground hover:bg-accent hover:text-foreground",
          )}
        >
          <Icon className="h-4.5 w-4.5" />
          {label}
        </Link>
      ))}
      {contexto?.isAdmin && (
        <Link
          to="/admin"
          className={cn(
            "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors",
            pathname.startsWith("/admin")
              ? "bg-primary/10 text-primary"
              : "text-muted-foreground hover:bg-accent hover:text-foreground",
          )}
        >
          <Shield className="h-4.5 w-4.5" />
          Admin
        </Link>
      )}
    </>
  );

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="sticky top-0 z-40 border-b border-border/60 bg-background/85 backdrop-blur print:hidden">
        <div className="flex h-14 items-center justify-between gap-2 px-4">
          <div className="flex items-center gap-2">
            <button
              className="rounded-lg p-2 text-muted-foreground hover:bg-accent md:hidden"
              onClick={() => setMenuAberto((v) => !v)}
              aria-label="Menu"
            >
              {menuAberto ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
            <Link to="/dashboard" className="flex items-center gap-2">
              <img src="/logo.svg" alt="Marca Aí" className="h-7 w-7" />
              <span className="font-display text-sm font-bold">
                marca <span className="text-primary">aí</span>
              </span>
            </Link>
            {acesso?.tipo === "trial" && (
              <Link
                to="/planos"
                className="ml-2 hidden rounded-full border border-warning/40 bg-warning/10 px-2.5 py-0.5 text-[11px] font-medium text-warning sm:block"
              >
                Teste grátis: {acesso.diasRestantes} {acesso.diasRestantes === 1 ? "dia" : "dias"}{" "}
                restantes
              </Link>
            )}
          </div>
          <div className="flex items-center gap-1">
            <button
              onClick={alternarTema}
              className="rounded-lg p-2 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
              aria-label="Alternar tema"
            >
              <Sun className="hidden h-5 w-5 dark:block" />
              <Moon className="block h-5 w-5 dark:hidden" />
            </button>
            <NotificationsBell />
            <button
              onClick={() => void sair()}
              className="rounded-lg p-2 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
              aria-label="Sair"
            >
              <LogOut className="h-5 w-5" />
            </button>
          </div>
        </div>
        {menuAberto && (
          <nav className="space-y-1 border-t border-border/60 p-3 md:hidden">{navLinks}</nav>
        )}
      </header>

      <div className="mx-auto flex max-w-6xl">
        {/* Sidebar desktop */}
        <aside className="sticky top-14 hidden h-[calc(100vh-3.5rem)] w-56 shrink-0 flex-col gap-1 overflow-y-auto p-4 md:flex print:hidden">
          {navLinks}
        </aside>

        {/* Conteúdo */}
        <main className="min-w-0 flex-1 p-4 pb-16 md:p-6">
          {bloqueado ? <Paywall /> : <Outlet />}
        </main>
      </div>
    </div>
  );
}

function Paywall() {
  return (
    <div className="mx-auto mt-10 max-w-md rounded-3xl border border-border bg-card p-8 text-center">
      <img src="/logo.svg" alt="" className="mx-auto h-14 w-14" />
      <h2 className="mt-4 font-display text-xl font-bold">Seu teste grátis acabou 😢</h2>
      <p className="mt-2 text-sm text-muted-foreground">
        Curtiu a organização? Continue de onde parou por apenas {PLANO.precoFormatado}/mês. Seus dados
        estão guardados te esperando.
      </p>
      <div className="mt-6 flex flex-col gap-2">
        <Button size="lg" asChild>
          <a href={checkoutUrl()}>Assinar por {PLANO.precoFormatado}/mês</a>
        </Button>
        <Button variant="ghost" asChild>
          <Link to="/planos">Ver detalhes do plano</Link>
        </Button>
      </div>
    </div>
  );
}

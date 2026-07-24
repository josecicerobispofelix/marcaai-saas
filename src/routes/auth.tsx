import { Link, createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/auth")({
  component: AuthPage,
});

function AuthPage() {
  const navigate = useNavigate();
  const [modo, setModo] = useState<"entrar" | "cadastrar">("entrar");
  const [nome, setNome] = useState("");
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [carregando, setCarregando] = useState(false);

  async function entrar() {
    setCarregando(true);
    const { error } = await supabase.auth.signInWithPassword({ email, password: senha });
    setCarregando(false);
    if (error) {
      toast.error("Não foi possível entrar", { description: traduzErro(error.message) });
      return;
    }
    void navigate({ to: "/dashboard" });
  }

  async function cadastrar() {
    if (!nome.trim()) {
      toast.error("Conta pra gente seu nome primeiro 🙂");
      return;
    }
    setCarregando(true);
    const { error } = await supabase.auth.signUp({
      email,
      password: senha,
      options: { data: { nome: nome.trim() } },
    });
    setCarregando(false);
    if (error) {
      toast.error("Não foi possível criar sua conta", { description: traduzErro(error.message) });
      return;
    }
    toast.success("Conta criada! Seus 7 dias grátis começaram agora. 🎉");
    void navigate({ to: "/dashboard" });
  }

  async function entrarComGoogle() {
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: `${window.location.origin}/dashboard` },
    });
    if (error) toast.error("Não foi possível entrar com Google", { description: error.message });
  }

  async function esqueciSenha() {
    if (!email) {
      toast.error("Digite seu e-mail no campo acima antes 🙂");
      return;
    }
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/auth`,
    });
    if (error) toast.error("Não foi possível enviar o e-mail", { description: error.message });
    else toast.success("Enviamos um link de recuperação pro seu e-mail.");
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4 py-10">
      <div className="w-full max-w-md">
        <Link to="/" className="mb-8 flex items-center justify-center gap-2.5">
          <img src="/logo.svg" alt="Marca Aí" className="h-10 w-10" />
          <span className="font-display text-xl font-bold text-foreground">
            marca <span className="text-primary">aí</span>
          </span>
        </Link>

        <div className="rounded-3xl border border-border bg-card p-8 shadow-xl">
          <div className="mb-6 grid grid-cols-2 rounded-xl bg-secondary p-1 text-sm font-medium">
            <button
              onClick={() => setModo("entrar")}
              className={`rounded-lg py-2 transition-colors ${modo === "entrar" ? "bg-card text-foreground shadow" : "text-muted-foreground"}`}
            >
              Entrar
            </button>
            <button
              onClick={() => setModo("cadastrar")}
              className={`rounded-lg py-2 transition-colors ${modo === "cadastrar" ? "bg-card text-foreground shadow" : "text-muted-foreground"}`}
            >
              Criar conta
            </button>
          </div>

          <form
            className="space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              void (modo === "entrar" ? entrar() : cadastrar());
            }}
          >
            {modo === "cadastrar" && (
              <div className="space-y-1.5">
                <Label htmlFor="nome">Seu nome</Label>
                <Input
                  id="nome"
                  value={nome}
                  onChange={(e) => setNome(e.target.value)}
                  placeholder="Como a gente te chama?"
                  autoComplete="name"
                />
                <p className="text-xs text-muted-foreground">
                  É assim que o assistente vai falar com você. Ex.: João, Maria.
                </p>
              </div>
            )}

            <div className="space-y-1.5">
              <Label htmlFor="email">E-mail</Label>
              <Input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="voce@exemplo.com"
                autoComplete="email"
                required
              />
              <p className="text-xs text-muted-foreground">
                Use o mesmo e-mail da compra na Kiwify pra assinatura ativar sozinha.
              </p>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="senha">Senha</Label>
              <Input
                id="senha"
                type="password"
                value={senha}
                onChange={(e) => setSenha(e.target.value)}
                placeholder="Mínimo de 6 caracteres"
                autoComplete={modo === "entrar" ? "current-password" : "new-password"}
                minLength={6}
                required
              />
              {modo === "entrar" && (
                <button
                  type="button"
                  onClick={() => void esqueciSenha()}
                  className="text-xs text-primary hover:underline"
                >
                  Esqueci minha senha
                </button>
              )}
            </div>

            <Button type="submit" className="w-full" size="lg" disabled={carregando}>
              {carregando ? "Aguarde…" : modo === "entrar" ? "Entrar" : "Começar meus 7 dias grátis"}
            </Button>
          </form>

          <div className="my-5 flex items-center gap-3 text-xs text-muted-foreground">
            <span className="h-px flex-1 bg-border" />
            ou
            <span className="h-px flex-1 bg-border" />
          </div>

          <Button variant="outline" className="w-full" onClick={() => void entrarComGoogle()}>
            <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden>
              <path
                fill="currentColor"
                d="M21.35 11.1H12v2.9h5.35c-.5 2.5-2.6 4.3-5.35 4.3a5.8 5.8 0 1 1 0-11.6c1.5 0 2.85.55 3.9 1.45l2.15-2.15A8.8 8.8 0 1 0 12 20.8c5.05 0 8.75-3.55 8.75-8.55 0-.4-.05-.8-.1-1.15Z"
              />
            </svg>
            Continuar com Google
          </Button>
        </div>

        <p className="mt-6 text-center text-xs text-muted-foreground">
          Ao continuar você concorda com os{" "}
          <Link to="/termos-de-uso" className="text-primary hover:underline">
            Termos de Uso
          </Link>{" "}
          e a{" "}
          <Link to="/politica-de-privacidade" className="text-primary hover:underline">
            Política de Privacidade
          </Link>
          .
        </p>
      </div>
    </div>
  );
}

function traduzErro(mensagem: string): string {
  if (mensagem.includes("Invalid login credentials")) return "E-mail ou senha incorretos.";
  if (mensagem.includes("already registered")) return "Esse e-mail já tem conta. Tente entrar.";
  if (mensagem.includes("Password should be")) return "A senha precisa ter pelo menos 6 caracteres.";
  if (mensagem.includes("rate limit")) return "Muitas tentativas. Aguarde um pouco e tente de novo.";
  return mensagem;
}

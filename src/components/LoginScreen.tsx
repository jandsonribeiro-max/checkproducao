import { useState, type FormEvent } from "react";
import { ClipboardCheck } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";

export function LoginScreen() {
  const [modo, setModo] = useState<"login" | "cadastro">("login");
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [erro, setErro] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const [carregando, setCarregando] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const emailNorm = email.trim().toLowerCase();
    if (!emailNorm || !senha) return;

    setErro(null);
    setAviso(null);
    setCarregando(true);

    try {
      if (modo === "login") {
        const { error } = await supabase.auth.signInWithPassword({
          email: emailNorm,
          password: senha,
        });
        if (error) {
          setErro(
            error.message.toLowerCase().includes("email not confirmed")
              ? "Confirme seu e-mail antes de entrar no sistema."
              : "E-mail ou senha inválidos.",
          );
        }
      } else {
        if (senha.length < 6) {
          setErro("A senha deve ter pelo menos 6 caracteres.");
          return;
        }
        const { data, error } = await supabase.auth.signUp({
          email: emailNorm,
          password: senha,
          options: { emailRedirectTo: window.location.origin },
        });
        if (error) {
          setErro(error.message || "Não foi possível criar a conta.");
        } else if (!data.session) {
          setAviso("Conta criada! Verifique sua caixa de entrada para confirmar o e-mail e depois faça login.");
          setModo("login");
          setSenha("");
        }
      }
    } finally {
      setCarregando(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-background p-4">
      <div className="w-full max-w-md rounded-2xl border border-border bg-card p-8 shadow-2xl">
        <div className="mb-6 flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary text-primary-foreground">
            <ClipboardCheck className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight">
              CHECK<span className="text-primary">produção</span>
            </h1>
            <p className="text-xs text-muted-foreground">Controle de Produção Diária & Equipe</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="login-email" className="mb-1 block text-xs font-semibold text-foreground/85">
              E-mail institucional
            </label>
            <input
              id="login-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="seu.email@unidade.com.br"
              className="cp-input py-2.5"
            />
          </div>

          <div>
            <label htmlFor="login-password" className="mb-1 block text-xs font-semibold text-foreground/85">
              Senha
            </label>
            <input
              id="login-password"
              type="password"
              required
              value={senha}
              onChange={(e) => setSenha(e.target.value)}
              placeholder="••••••••"
              className="cp-input py-2.5"
            />
          </div>

          {erro && <p className="text-xs text-danger-text">{erro}</p>}
          {aviso && (
            <p className="rounded-lg border border-primary/30 bg-accent px-3 py-2 text-xs text-accent-foreground">
              {aviso}
            </p>
          )}

          <button type="submit" disabled={carregando} className="cp-btn-primary w-full">
            {carregando
              ? "Processando..."
              : modo === "login"
                ? "Entrar no Sistema"
                : "Criar Conta"}
          </button>
        </form>

        <div className="mt-5 border-t border-border pt-4 text-center">
          <button
            type="button"
            onClick={() => {
              setModo(modo === "login" ? "cadastro" : "login");
              setErro(null);
              setAviso(null);
            }}
            className="text-xs text-muted-foreground transition hover:text-primary cursor-pointer"
          >
            {modo === "login"
              ? "Primeiro acesso? Criar conta com e-mail institucional"
              : "Já possui conta? Voltar para o login"}
          </button>
        </div>
      </div>
    </div>
  );
}
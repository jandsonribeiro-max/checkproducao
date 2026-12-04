import { useState, type FormEvent } from "react";
import { ClipboardCheck } from "lucide-react";
import { signInWithEmailAndPassword } from "firebase/auth";
import { getFirebaseAuth } from "@/lib/firebase";

export function LoginScreen() {
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [erro, setErro] = useState<string | null>(null);
  const [carregando, setCarregando] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const emailNorm = email.trim().toLowerCase();
    if (!emailNorm || !senha) return;

    setErro(null);
    setCarregando(true);

    try {
      await signInWithEmailAndPassword(getFirebaseAuth(), emailNorm, senha);
    } catch {
      setErro("E-mail ou senha inválidos.");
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

          <button type="submit" disabled={carregando} className="cp-btn-primary w-full">
            {carregando ? "Entrando..." : "Entrar no Sistema"}
          </button>
        </form>
      </div>
    </div>
  );
}
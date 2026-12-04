import { useState, type FormEvent } from "react";
import { ClipboardCheck, KeyRound, LogOut } from "lucide-react";
import { toast } from "sonner";
import { alterarSenhaUsuarioAtual, marcarPrimeiroLoginConcluido } from "@/lib/api";
import {
  resolverPrimeiroNome,
  validarNovaSenha,
  type Profissional,
} from "@/lib/checkproducao";

interface AlterarSenhaPrimeiroLoginProps {
  perfil: Profissional;
  onConcluir: () => Promise<void>;
  onSair: () => Promise<void>;
}

export function AlterarSenhaPrimeiroLogin({
  perfil,
  onConcluir,
  onSair,
}: AlterarSenhaPrimeiroLoginProps) {
  const [novaSenha, setNovaSenha] = useState("");
  const [confirmacao, setConfirmacao] = useState("");
  const [senhaAtual, setSenhaAtual] = useState("");
  const [pedirSenhaAtual, setPedirSenhaAtual] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [salvando, setSalvando] = useState(false);

  async function handleAlterarSenha(e: FormEvent) {
    e.preventDefault();
    const erroValidacao = validarNovaSenha(novaSenha, confirmacao);
    if (erroValidacao) {
      setErro(erroValidacao);
      return;
    }
    if (pedirSenhaAtual && !senhaAtual) {
      setErro("Informe sua senha atual para confirmar a alteração.");
      return;
    }

    setErro(null);
    setSalvando(true);
    try {
      await alterarSenhaUsuarioAtual(novaSenha, pedirSenhaAtual ? senhaAtual : undefined);
      await marcarPrimeiroLoginConcluido(perfil.id);
      toast.success("Senha alterada com sucesso.");
      await onConcluir();
    } catch (err) {
      const code = typeof err === "object" && err && "code" in err ? String(err.code) : "";
      if (code === "auth/requires-recent-login") {
        setPedirSenhaAtual(true);
        setErro("Por segurança, informe sua senha atual para concluir a troca.");
      } else if (code === "auth/wrong-password" || code === "auth/invalid-credential") {
        setErro("Senha atual incorreta.");
      } else if (code === "auth/weak-password") {
        setErro("A nova senha deve ter pelo menos 6 caracteres.");
      } else {
        setErro(err instanceof Error ? err.message : "Não foi possível alterar a senha.");
      }
    } finally {
      setSalvando(false);
    }
  }

  async function handleManterAtual() {
    setErro(null);
    setSalvando(true);
    try {
      await marcarPrimeiroLoginConcluido(perfil.id);
      await onConcluir();
    } catch (err) {
      setErro(err instanceof Error ? err.message : "Não foi possível continuar.");
    } finally {
      setSalvando(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-background p-4">
      <div className="w-full max-w-md rounded-2xl border border-border bg-card p-8 shadow-2xl">
        <div className="mb-5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary text-primary-foreground">
              <ClipboardCheck className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-lg font-bold tracking-tight">
                Olá, {resolverPrimeiroNome(perfil.nome, perfil.email)}
              </h1>
              <p className="text-xs text-muted-foreground">Primeiro acesso ao CHECKprodução</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => void onSair()}
            className="inline-flex items-center gap-1 rounded-lg border border-input bg-secondary px-2.5 py-1.5 text-xs text-secondary-foreground hover:opacity-90 cursor-pointer"
          >
            <LogOut className="h-3.5 w-3.5" />
            Sair
          </button>
        </div>

        <div className="mb-5 flex items-start gap-2.5 rounded-xl border border-border bg-secondary/40 p-3 text-xs text-foreground/85">
          <KeyRound className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
          <p>
            No primeiro login, recomendamos alterar sua senha inicial por uma senha pessoal de pelo
            menos 6 caracteres.
          </p>
        </div>

        <form onSubmit={handleAlterarSenha} className="space-y-3.5">
          {pedirSenhaAtual && (
            <div>
              <label htmlFor="senha-atual" className="mb-1 block text-xs font-semibold text-foreground/85">
                Senha atual
              </label>
              <input
                id="senha-atual"
                type="password"
                required
                value={senhaAtual}
                onChange={(e) => setSenhaAtual(e.target.value)}
                placeholder="Digite sua senha atual"
                className="cp-input py-2.5"
              />
            </div>
          )}

          <div>
            <label htmlFor="nova-senha" className="mb-1 block text-xs font-semibold text-foreground/85">
              Nova senha
            </label>
            <input
              id="nova-senha"
              type="password"
              required
              minLength={6}
              value={novaSenha}
              onChange={(e) => setNovaSenha(e.target.value)}
              placeholder="Mínimo de 6 caracteres"
              className="cp-input py-2.5"
            />
          </div>

          <div>
            <label htmlFor="confirmar-senha" className="mb-1 block text-xs font-semibold text-foreground/85">
              Confirmar nova senha
            </label>
            <input
              id="confirmar-senha"
              type="password"
              required
              minLength={6}
              value={confirmacao}
              onChange={(e) => setConfirmacao(e.target.value)}
              placeholder="Repita a nova senha"
              className="cp-input py-2.5"
            />
          </div>

          {erro && <p className="text-xs text-danger-text">{erro}</p>}

          <button type="submit" disabled={salvando} className="cp-btn-primary w-full">
            {salvando ? "Salvando..." : "Alterar senha e entrar"}
          </button>
          <button
            type="button"
            disabled={salvando}
            onClick={() => void handleManterAtual()}
            className="w-full rounded-lg border border-input bg-secondary py-2 text-xs font-semibold text-secondary-foreground transition hover:opacity-90 disabled:opacity-50 cursor-pointer"
          >
            Manter senha atual e entrar
          </button>
        </form>
      </div>
    </div>
  );
}
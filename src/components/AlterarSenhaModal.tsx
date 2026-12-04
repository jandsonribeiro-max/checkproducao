import { useEffect, useState, type FormEvent } from "react";
import { KeyRound, X } from "lucide-react";
import { toast } from "sonner";
import { alterarSenhaUsuarioAtual } from "@/lib/api";
import { validarAlteracaoSenha } from "@/lib/checkproducao";

interface AlterarSenhaModalProps {
  onClose: () => void;
}

export function AlterarSenhaModal({ onClose }: AlterarSenhaModalProps) {
  const [senhaAtual, setSenhaAtual] = useState("");
  const [novaSenha, setNovaSenha] = useState("");
  const [confirmacao, setConfirmacao] = useState("");
  const [erro, setErro] = useState<string | null>(null);
  const [salvando, setSalvando] = useState(false);

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape" && !salvando) onClose();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose, salvando]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const erroValidacao = validarAlteracaoSenha(senhaAtual, novaSenha, confirmacao);
    if (erroValidacao) {
      setErro(erroValidacao);
      return;
    }

    setErro(null);
    setSalvando(true);
    try {
      await alterarSenhaUsuarioAtual(novaSenha, senhaAtual);
      toast.success("Senha alterada com sucesso.");
      onClose();
    } catch (err) {
      const code = typeof err === "object" && err && "code" in err ? String(err.code) : "";
      if (code === "auth/wrong-password" || code === "auth/invalid-credential") {
        setErro("Senha atual incorreta.");
      } else if (code === "auth/weak-password") {
        setErro("A nova senha deve ter pelo menos 6 caracteres.");
      } else if (code === "auth/too-many-requests") {
        setErro("Muitas tentativas seguidas. Aguarde alguns minutos e tente novamente.");
      } else {
        setErro(err instanceof Error ? err.message : "Não foi possível alterar a senha.");
      }
    } finally {
      setSalvando(false);
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-alterar-senha-titulo"
      className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 p-4 backdrop-blur-xs"
      onClick={(e) => {
        if (e.target === e.currentTarget && !salvando) onClose();
      }}
    >
      <div className="w-full max-w-md rounded-2xl border border-border bg-card p-6 shadow-2xl">
        <div className="mb-4 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <KeyRound className="h-4 w-4 text-primary" />
            <h2 id="modal-alterar-senha-titulo" className="text-base font-bold">
              Alterar senha
            </h2>
          </div>
          <button
            type="button"
            disabled={salvando}
            onClick={onClose}
            aria-label="Fechar"
            className="rounded-md p-1 text-muted-foreground transition hover:text-foreground cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div>
            <label htmlFor="modal-senha-atual" className="mb-1 block text-xs font-semibold text-foreground/85">
              Senha atual
            </label>
            <input
              id="modal-senha-atual"
              type="password"
              required
              value={senhaAtual}
              onChange={(e) => setSenhaAtual(e.target.value)}
              placeholder="Digite sua senha atual"
              className="cp-input py-2"
            />
          </div>

          <div>
            <label htmlFor="modal-nova-senha" className="mb-1 block text-xs font-semibold text-foreground/85">
              Nova senha
            </label>
            <input
              id="modal-nova-senha"
              type="password"
              required
              minLength={6}
              value={novaSenha}
              onChange={(e) => setNovaSenha(e.target.value)}
              placeholder="Mínimo de 6 caracteres"
              className="cp-input py-2"
            />
          </div>

          <div>
            <label htmlFor="modal-confirmar-senha" className="mb-1 block text-xs font-semibold text-foreground/85">
              Confirmar nova senha
            </label>
            <input
              id="modal-confirmar-senha"
              type="password"
              required
              minLength={6}
              value={confirmacao}
              onChange={(e) => setConfirmacao(e.target.value)}
              placeholder="Repita a nova senha"
              className="cp-input py-2"
            />
          </div>

          {erro && <p className="text-xs text-danger-text">{erro}</p>}

          <div className="flex items-center justify-end gap-2 pt-1">
            <button
              type="button"
              disabled={salvando}
              onClick={onClose}
              className="rounded-lg border border-input bg-secondary px-3 py-2 text-xs font-semibold text-secondary-foreground transition hover:opacity-90 cursor-pointer"
            >
              Cancelar
            </button>
            <button type="submit" disabled={salvando} className="cp-btn-primary px-4 py-2 text-xs">
              {salvando ? "Salvando..." : "Salvar nova senha"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
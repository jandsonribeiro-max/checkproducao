import { useRef, useState, type FormEvent } from "react";
import { Ban, KeyRound, Pencil, ShieldCheck, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import {
  encontrarDuplicidadeProfissional,
  podeExcluirProfissional,
  podeGerenciarAcessoProfissional,
  type AppRole,
  type Procedimento,
  type Profissional,
} from "@/lib/checkproducao";
import { ProcedimentosCadastrosPanel } from "./ProcedimentosCadastrosPanel";

interface CadastrosTabProps {
  roleAtual: AppRole;
  emailAtual: string;
  profissionais: Profissional[];
  procedimentos: Procedimento[];
  onSalvarProfissional: (dados: {
    nome: string;
    categoria: string;
    email: string;
    role: AppRole;
    cobrarDiario: boolean;
    editandoEmail?: string;
  }) => Promise<void>;
  onAlterarRole: (email: string, role: AppRole) => Promise<void>;
  onResetarSenha: (email: string) => Promise<void>;
  onAlternarBloqueio: (prof: Profissional, bloqueado: boolean) => Promise<void>;
  onExcluirProfissional: (prof: Profissional) => Promise<void>;
  onSalvarProcedimento: (dados: {
    id?: string;
    nome: string;
    todasCategorias: boolean;
    categorias: string[];
  }) => Promise<void>;
  onExcluirProcedimento: (id: string) => Promise<void>;
}

export function CadastrosTab({
  roleAtual,
  emailAtual,
  profissionais,
  procedimentos,
  onSalvarProfissional,
  onAlterarRole,
  onResetarSenha,
  onAlternarBloqueio,
  onExcluirProfissional,
  onSalvarProcedimento,
  onExcluirProcedimento,
}: CadastrosTabProps) {
  const [editandoEmail, setEditandoEmail] = useState<string | null>(null);
  const [nome, setNome] = useState("");
  const [categoria, setCategoria] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<AppRole>("tecnico");
  const [cobrarDiario, setCobrarDiario] = useState(true);
  const [salvandoProf, setSalvandoProf] = useState(false);
  const [acaoEmAndamento, setAcaoEmAndamento] = useState<string | null>(null);
  const nomeProfRef = useRef<HTMLInputElement>(null);

  const isGerencial = roleAtual === "gerencial";

  function resetFormProf() {
    setEditandoEmail(null);
    setNome("");
    setCategoria("");
    setEmail("");
    setRole("tecnico");
    setCobrarDiario(true);
  }

  function iniciarEdicaoProf(prof: Profissional) {
    setEditandoEmail(prof.email);
    setNome(prof.nome);
    setCategoria(prof.categoria);
    setEmail(prof.email);
    setRole(prof.role);
    setCobrarDiario(prof.cobrar_diario);
    nomeProfRef.current?.focus();
  }

  async function handleSalvarProf(e: FormEvent) {
    e.preventDefault();
    if (!nome.trim() || !categoria.trim() || !email.trim()) return;

    const duplicado = encontrarDuplicidadeProfissional(
      profissionais,
      { email, nome },
      editandoEmail ?? undefined,
    );
    if (duplicado === "email") {
      toast.error("Já existe um profissional cadastrado com este e-mail.");
      return;
    }
    if (duplicado === "nome") {
      toast.error("Já existe um profissional cadastrado com este nome.");
      return;
    }

    const roleFinal: AppRole = role === "gerencial" && !isGerencial ? "tecnico" : role;
    setSalvandoProf(true);
    try {
      await onSalvarProfissional({
        nome: nome.trim(),
        categoria: categoria.trim(),
        email: email.trim().toLowerCase(),
        role: roleFinal,
        cobrarDiario,
        ...(editandoEmail ? { editandoEmail } : {}),
      });
      toast.success(editandoEmail ? "Profissional atualizado com sucesso." : "Profissional salvo com sucesso.");
      resetFormProf();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erro ao salvar profissional.");
    } finally {
      setSalvandoProf(false);
    }
  }

  async function handleRoleChange(profEmail: string, novoRole: AppRole) {
    if (!isGerencial && novoRole === "gerencial") return;
    try {
      await onAlterarRole(profEmail, novoRole);
      toast.success("Permissão atualizada.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erro ao alterar permissão.");
    }
  }

  async function handleResetarSenha(prof: Profissional) {
    if (!isGerencial) return;
    if (!window.confirm(`Enviar e-mail de redefinição de senha para ${prof.nome} (${prof.email})?`)) {
      return;
    }
    setAcaoEmAndamento(`reset:${prof.id}`);
    try {
      await onResetarSenha(prof.email);
      toast.success(`E-mail de redefinição enviado para ${prof.email}.`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erro ao enviar redefinição de senha.");
    } finally {
      setAcaoEmAndamento(null);
    }
  }

  async function handleAlternarBloqueio(prof: Profissional) {
    const { podeAlterarBloqueio } = podeGerenciarAcessoProfissional(roleAtual, prof.email, emailAtual);
    if (!podeAlterarBloqueio) return;
    const proximoStatus = !prof.bloqueado;
    const texto = proximoStatus
      ? `Bloquear o acesso de ${prof.nome} ao sistema?`
      : `Desbloquear o acesso de ${prof.nome} ao sistema?`;
    if (!window.confirm(texto)) return;

    setAcaoEmAndamento(`bloqueio:${prof.id}`);
    try {
      await onAlternarBloqueio(prof, proximoStatus);
      toast.success(
        proximoStatus ? `${prof.nome} foi bloqueado.` : `${prof.nome} foi desbloqueado.`,
      );
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erro ao atualizar bloqueio.");
    } finally {
      setAcaoEmAndamento(null);
    }
  }

  async function handleExcluirProf(prof: Profissional) {
    if (!podeExcluirProfissional(roleAtual, prof.role, prof.email, emailAtual)) return;
    if (!window.confirm(`Excluir o cadastro de ${prof.nome} (${prof.email}) da lista?`)) return;

    setAcaoEmAndamento(`excluir:${prof.id}`);
    try {
      await onExcluirProfissional(prof);
      if (editandoEmail === prof.email) resetFormProf();
      toast.success(`${prof.nome} foi excluído do cadastro.`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erro ao excluir profissional.");
    } finally {
      setAcaoEmAndamento(null);
    }
  }

  return (
    <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
      <div className="cp-panel space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-base font-bold">Profissionais & Permissões</h2>
          {editandoEmail && (
            <button
              type="button"
              onClick={resetFormProf}
              className="inline-flex items-center gap-1 rounded-md border border-input bg-secondary px-2 py-1 text-[11px] font-semibold text-secondary-foreground hover:opacity-90 cursor-pointer"
            >
              <X className="h-3 w-3" />
              Cancelar edição
            </button>
          )}
        </div>
        <form onSubmit={handleSalvarProf} className="space-y-3">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <input
              ref={nomeProfRef}
              type="text"
              required
              value={nome}
              onChange={(e) => setNome(e.target.value)}
              placeholder="Nome completo do profissional"
              className="cp-input text-xs"
            />
            <input
              type="text"
              required
              value={categoria}
              onChange={(e) => setCategoria(e.target.value)}
              placeholder="Categoria (Ex: Enfermeiro, Psicólogo)"
              className="cp-input text-xs"
            />
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <input
              type="email"
              required
              disabled={Boolean(editandoEmail)}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="E-mail de acesso (igual ao Auth)"
              className="cp-input text-xs disabled:opacity-60"
            />
            <select
              value={role}
              onChange={(e) => setRole(e.target.value as AppRole)}
              className="cp-input text-xs"
            >
              <option value="tecnico">Perfil: Técnico (Lançamento)</option>
              <option value="adm">Perfil: Administrativo (Conferência/Cadastros)</option>
              <option value="gerencial" disabled={!isGerencial}>
                Perfil: Gerencial (Apenas Gerente)
              </option>
            </select>
          </div>
          <label className="flex cursor-pointer items-center gap-2 text-xs text-foreground/85">
            <input
              type="checkbox"
              checked={cobrarDiario}
              onChange={(e) => setCobrarDiario(e.target.checked)}
              className="accent-primary"
            />
            <span>Cobrar lançamento diário em dias úteis na Matriz de Pendências</span>
          </label>
          <button type="submit" disabled={salvandoProf} className="cp-btn-primary w-full py-2 text-xs">
            {salvandoProf
              ? "Salvando..."
              : editandoEmail
                ? "Salvar alterações"
                : "Salvar Profissional"}
          </button>
        </form>

        <div className="max-h-72 divide-y divide-border overflow-y-auto pt-2">
          {profissionais.map((p) => {
            const permissoes = podeGerenciarAcessoProfissional(roleAtual, p.email, emailAtual);
            const podeExcluir = podeExcluirProfissional(roleAtual, p.role, p.email, emailAtual);
            const ocupado =
              acaoEmAndamento === `reset:${p.id}` ||
              acaoEmAndamento === `bloqueio:${p.id}` ||
              acaoEmAndamento === `excluir:${p.id}`;
            return (
              <div
                key={p.id}
                className={`flex flex-wrap items-center justify-between gap-2 py-2.5 text-xs ${
                  editandoEmail === p.email ? "rounded-lg bg-accent/40 px-2" : ""
                }`}
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5 font-bold">
                    <span className={p.bloqueado ? "line-through opacity-60" : ""}>{p.nome}</span>
                    {p.bloqueado && (
                      <span className="rounded border border-danger-border bg-danger-surface px-1.5 py-0.5 text-[10px] font-semibold text-danger-text">
                        Bloqueado
                      </span>
                    )}
                  </div>
                  <div className="text-[11px] text-muted-foreground">
                    {p.categoria} • {p.email}
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => iniciarEdicaoProf(p)}
                    disabled={p.role === "gerencial" && !isGerencial}
                    aria-label={`Editar profissional ${p.nome}`}
                    title="Editar cadastro"
                    className="rounded border border-input p-1 text-muted-foreground transition hover:text-primary disabled:opacity-40 cursor-pointer"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                  {permissoes.podeResetarSenha && (
                    <button
                      type="button"
                      disabled={ocupado}
                      onClick={() => void handleResetarSenha(p)}
                      aria-label={`Resetar senha de ${p.nome}`}
                      title="Enviar e-mail de redefinição de senha"
                      className="inline-flex items-center gap-1 rounded border border-input bg-secondary px-2 py-1 text-[11px] font-semibold text-secondary-foreground transition hover:border-primary hover:text-primary disabled:opacity-50 cursor-pointer"
                    >
                      <KeyRound className="h-3 w-3" />
                      Resetar senha
                    </button>
                  )}
                  {permissoes.podeAlterarBloqueio && (
                    <button
                      type="button"
                      disabled={ocupado}
                      onClick={() => void handleAlternarBloqueio(p)}
                      aria-label={`${p.bloqueado ? "Desbloquear" : "Bloquear"} ${p.nome}`}
                      title={p.bloqueado ? "Desbloquear profissional" : "Bloquear profissional"}
                      className={`inline-flex items-center gap-1 rounded border px-2 py-1 text-[11px] font-semibold transition disabled:opacity-50 cursor-pointer ${
                        p.bloqueado
                          ? "border-primary/40 bg-primary/10 text-primary hover:opacity-90"
                          : "border-danger-border bg-danger-surface text-danger-text hover:opacity-90"
                      }`}
                    >
                      {p.bloqueado ? (
                        <>
                          <ShieldCheck className="h-3 w-3" />
                          Desbloquear
                        </>
                      ) : (
                        <>
                          <Ban className="h-3 w-3" />
                          Bloquear
                        </>
                      )}
                    </button>
                  )}
                  <select
                    aria-label={`Perfil de ${p.nome}`}
                    value={p.role}
                    disabled={p.role === "gerencial" && !isGerencial}
                    onChange={(e) => handleRoleChange(p.email, e.target.value as AppRole)}
                    className="rounded border border-input bg-background px-2 py-1 text-[11px] text-foreground disabled:opacity-50"
                  >
                    <option value="tecnico">Técnico</option>
                    <option value="adm">Administrativo</option>
                    <option value="gerencial" disabled={!isGerencial}>
                      Gerencial
                    </option>
                  </select>
                  {podeExcluir && (
                    <button
                      type="button"
                      disabled={ocupado}
                      onClick={() => void handleExcluirProf(p)}
                      aria-label={`Excluir profissional ${p.nome}`}
                      title="Excluir profissional da lista"
                      className="rounded border border-danger-border bg-danger-surface p-1 text-danger-text transition hover:opacity-90 disabled:opacity-50 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <ProcedimentosCadastrosPanel
        profissionais={profissionais}
        procedimentos={procedimentos}
        onSalvarProcedimento={onSalvarProcedimento}
        onExcluirProcedimento={onExcluirProcedimento}
      />
    </section>
  );
}
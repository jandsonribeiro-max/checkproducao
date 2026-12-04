import { useRef, useState, type FormEvent } from "react";
import { Pencil, X } from "lucide-react";
import { toast } from "sonner";
import {
  encontrarDuplicidadeProfissional,
  type AppRole,
  type Procedimento,
  type Profissional,
} from "@/lib/checkproducao";
import { ProcedimentosCadastrosPanel } from "./ProcedimentosCadastrosPanel";

interface CadastrosTabProps {
  roleAtual: AppRole;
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
  profissionais,
  procedimentos,
  onSalvarProfissional,
  onAlterarRole,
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
          {profissionais.map((p) => (
            <div
              key={p.id}
              className={`flex flex-wrap items-center justify-between gap-2 py-2.5 text-xs ${
                editandoEmail === p.email ? "rounded-lg bg-accent/40 px-2" : ""
              }`}
            >
              <div>
                <div className="font-bold">{p.nome}</div>
                <div className="text-[11px] text-muted-foreground">
                  {p.categoria} • {p.email}
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => iniciarEdicaoProf(p)}
                  disabled={p.role === "gerencial" && !isGerencial}
                  aria-label={`Editar profissional ${p.nome}`}
                  title="Editar cadastro"
                  className="text-muted-foreground transition hover:text-primary disabled:opacity-40 cursor-pointer"
                >
                  <Pencil className="h-3.5 w-3.5" />
                </button>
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
              </div>
            </div>
          ))}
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
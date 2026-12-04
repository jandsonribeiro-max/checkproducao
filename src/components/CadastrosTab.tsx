import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import type { AppRole, Procedimento, Profissional } from "@/lib/checkproducao";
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
  const [nome, setNome] = useState("");
  const [categoria, setCategoria] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<AppRole>("tecnico");
  const [cobrarDiario, setCobrarDiario] = useState(true);
  const [salvandoProf, setSalvandoProf] = useState(false);

  const isGerencial = roleAtual === "gerencial";

  async function handleSalvarProf(e: FormEvent) {
    e.preventDefault();
    if (!nome.trim() || !categoria.trim() || !email.trim()) return;
    const roleFinal: AppRole = role === "gerencial" && !isGerencial ? "tecnico" : role;
    setSalvandoProf(true);
    try {
      await onSalvarProfissional({
        nome: nome.trim(),
        categoria: categoria.trim(),
        email: email.trim().toLowerCase(),
        role: roleFinal,
        cobrarDiario,
      });
      setNome("");
      setCategoria("");
      setEmail("");
      setRole("tecnico");
      setCobrarDiario(true);
      toast.success("Profissional salvo com sucesso.");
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
        <h2 className="text-base font-bold">Profissionais & Permissões</h2>
        <form onSubmit={handleSalvarProf} className="space-y-3">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <input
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
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="E-mail de acesso (igual ao Auth)"
              className="cp-input text-xs"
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
            {salvandoProf ? "Salvando..." : "Salvar Profissional"}
          </button>
        </form>

        <div className="max-h-72 divide-y divide-border overflow-y-auto pt-2">
          {profissionais.map((p) => (
            <div
              key={p.id}
              className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-xs"
            >
              <div>
                <div className="font-bold">{p.nome}</div>
                <div className="text-[11px] text-muted-foreground">
                  {p.categoria} • {p.email}
                </div>
              </div>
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
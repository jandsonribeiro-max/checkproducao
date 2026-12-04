import { useMemo, useState } from "react";
import { FileSpreadsheet, Trash2 } from "lucide-react";
import { toast } from "sonner";
import {
  filtrarLancamentos,
  formatarDataBR,
  gerarCSVCompilado,
  type AppRole,
  type FiltrosCompilado,
  type Lancamento,
  type Procedimento,
  type Profissional,
} from "@/lib/checkproducao";

interface CompiladoTabProps {
  role: AppRole;
  mesRef: string;
  lancamentosMes: Lancamento[];
  profissionais: Profissional[];
  procedimentos: Procedimento[];
  onExcluir: (id: string) => Promise<void>;
}

export function CompiladoTab({
  role,
  mesRef,
  lancamentosMes,
  profissionais,
  procedimentos,
  onExcluir,
}: CompiladoTabProps) {
  const [filtros, setFiltros] = useState<FiltrosCompilado>({
    data: "",
    turno: "",
    profissionalEmail: "",
    procedimento: "",
    usuario: "",
  });
  const [excluindoId, setExcluindoId] = useState<string | null>(null);

  const filtrados = useMemo(
    () => filtrarLancamentos(lancamentosMes, filtros),
    [lancamentosMes, filtros],
  );

  const resumo = useMemo(() => {
    const profsUnicos = new Set(filtrados.map((l) => l.profissional_email));
    const usersUnicos = new Set(filtrados.map((l) => l.usuario.trim().toLowerCase()));
    return {
      total: filtrados.length,
      profsAtivos: profsUnicos.size,
      usuariosUnicos: usersUnicos.size,
    };
  }, [filtrados]);

  const isGerencial = role === "gerencial";

  function exportarCSV() {
    if (filtrados.length === 0) {
      toast.error("Não há registros filtrados para exportar.");
      return;
    }
    const csv = gerarCSVCompilado(filtrados);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `CHECKproducao_${mesRef}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("CSV exportado com sucesso.");
  }

  async function handleExcluir(id: string) {
    if (!isGerencial) return;
    if (!window.confirm("Deseja realmente excluir este lançamento?")) return;
    setExcluindoId(id);
    try {
      await onExcluir(id);
      toast.success("Lançamento excluído.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erro ao excluir lançamento.");
    } finally {
      setExcluindoId(null);
    }
  }

  return (
    <section className="space-y-6">
      <div className="cp-panel space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold">Compilado Mensal & Conferência</h2>
            <p className="text-xs text-muted-foreground">
              Filtre por data, turno, profissional, procedimento ou prontuário e exporte para CSV.
            </p>
          </div>
          <button
            type="button"
            onClick={exportarCSV}
            className="inline-flex items-center gap-1.5 rounded-lg bg-success px-4 py-2.5 text-xs font-bold text-success-foreground transition hover:opacity-90 cursor-pointer"
          >
            <FileSpreadsheet className="h-4 w-4" />
            Exportar Filtrado (CSV)
          </button>
        </div>

        <div className="grid grid-cols-1 gap-3 rounded-xl border border-border bg-muted p-4 sm:grid-cols-2 md:grid-cols-5">
          <div>
            <label htmlFor="filtro-data" className="mb-1 block text-[11px] text-muted-foreground">
              Data Específica
            </label>
            <input
              id="filtro-data"
              type="date"
              value={filtros.data}
              onChange={(e) => setFiltros((f) => ({ ...f, data: e.target.value }))}
              className="cp-input-sm"
            />
          </div>
          <div>
            <label htmlFor="filtro-turno" className="mb-1 block text-[11px] text-muted-foreground">
              Turno
            </label>
            <select
              id="filtro-turno"
              value={filtros.turno}
              onChange={(e) => setFiltros((f) => ({ ...f, turno: e.target.value }))}
              className="cp-input-sm"
            >
              <option value="">Todos os turnos</option>
              <option value="Diurno">Diurno</option>
              <option value="Noturno">Noturno</option>
            </select>
          </div>
          <div>
            <label htmlFor="filtro-prof" className="mb-1 block text-[11px] text-muted-foreground">
              Profissional
            </label>
            <select
              id="filtro-prof"
              value={filtros.profissionalEmail}
              onChange={(e) => setFiltros((f) => ({ ...f, profissionalEmail: e.target.value }))}
              className="cp-input-sm"
            >
              <option value="">Todos os profissionais</option>
              {profissionais.map((p) => (
                <option key={p.id} value={p.email}>
                  {p.nome} ({p.categoria})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="filtro-proc" className="mb-1 block text-[11px] text-muted-foreground">
              Procedimento
            </label>
            <select
              id="filtro-proc"
              value={filtros.procedimento}
              onChange={(e) => setFiltros((f) => ({ ...f, procedimento: e.target.value }))}
              className="cp-input-sm"
            >
              <option value="">Todos os procedimentos</option>
              {procedimentos.map((p) => (
                <option key={p.id} value={p.nome}>
                  {p.nome}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="filtro-usuario" className="mb-1 block text-[11px] text-muted-foreground">
              Usuário / Prontuário
            </label>
            <input
              id="filtro-usuario"
              type="text"
              value={filtros.usuario}
              onChange={(e) => setFiltros((f) => ({ ...f, usuario: e.target.value }))}
              placeholder="Buscar prontuário ou nome..."
              className="cp-input-sm"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-xl border border-border bg-background p-4">
            <div className="text-xs text-muted-foreground">Total Filtrado no Mês</div>
            <div className="mt-1 text-2xl font-bold text-primary">{resumo.total}</div>
          </div>
          <div className="rounded-xl border border-border bg-background p-4">
            <div className="text-xs text-muted-foreground">Profissionais Ativos no Recorte</div>
            <div className="mt-1 text-2xl font-bold text-info-text">{resumo.profsAtivos}</div>
          </div>
          <div className="rounded-xl border border-border bg-background p-4">
            <div className="text-xs text-muted-foreground">Usuários / Prontuários Únicos</div>
            <div className="mt-1 text-2xl font-bold text-warning-text">{resumo.usuariosUnicos}</div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-border bg-background uppercase text-muted-foreground">
              <tr>
                <th className="p-3">Data</th>
                <th className="p-3">Turno</th>
                <th className="p-3">Usuário / Prontuário</th>
                <th className="p-3">Procedimento</th>
                <th className="p-3">Profissional</th>
                <th className="p-3">Categoria</th>
                {isGerencial && <th className="p-3 text-right">Ação</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {filtrados.length === 0 ? (
                <tr>
                  <td colSpan={isGerencial ? 7 : 6} className="p-4 text-center text-muted-foreground">
                    Nenhum registro para os filtros selecionados.
                  </td>
                </tr>
              ) : (
                filtrados.map((l) => (
                  <tr key={l.id} className="hover:bg-secondary/40">
                    <td className="p-3">{formatarDataBR(l.data)}</td>
                    <td className="p-3">{l.turno}</td>
                    <td className="p-3 font-medium">{l.usuario}</td>
                    <td className="p-3 text-accent-foreground">{l.procedimento}</td>
                    <td className="p-3">{l.profissional_nome || l.profissional_email}</td>
                    <td className="p-3 text-muted-foreground">{l.categoria}</td>
                    {isGerencial && (
                      <td className="p-3 text-right">
                        <button
                          type="button"
                          disabled={excluindoId === l.id}
                          onClick={() => handleExcluir(l.id)}
                          title="Excluir registro"
                          aria-label={`Excluir lançamento de ${l.usuario}`}
                          className="text-danger-text transition hover:opacity-80 disabled:opacity-40 cursor-pointer"
                        >
                          <Trash2 className="inline h-4 w-4" />
                        </button>
                      </td>
                    )}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
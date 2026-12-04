import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { AlertTriangle, Check } from "lucide-react";
import { toast } from "sonner";
import {
  filtrarProcedimentosPorCategoria,
  formatarDataBR,
  hojeISO,
  resolverPrimeiroNome,
  type Lancamento,
  type Procedimento,
  type Profissional,
  type Turno,
} from "@/lib/checkproducao";

interface LancamentoTabProps {
  perfil: Profissional;
  procedimentos: Procedimento[];
  meusLancamentos: Lancamento[];
  onSalvar: (dados: {
    data: string;
    turno: Turno;
    usuario: string;
    procedimento: string;
  }) => Promise<void>;
}

export function LancamentoTab({
  perfil,
  procedimentos,
  meusLancamentos,
  onSalvar,
}: LancamentoTabProps) {
  const [data, setData] = useState(() => hojeISO());
  const [turno, setTurno] = useState<Turno>("Diurno");
  const [usuario, setUsuario] = useState("");
  const [buscaProc, setBuscaProc] = useState("");
  const [procedimento, setProcedimento] = useState("");
  const [exibirTodos, setExibirTodos] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const usuarioRef = useRef<HTMLInputElement>(null);

  const podeExibirTodos = perfil.role === "gerencial" || perfil.role === "adm";
  const procedimentosAutorizados = useMemo(
    () =>
      filtrarProcedimentosPorCategoria(
        procedimentos,
        perfil.categoria,
        podeExibirTodos && exibirTodos,
      ),
    [procedimentos, perfil.categoria, podeExibirTodos, exibirTodos],
  );
  const semProcedimentosAutorizados = procedimentosAutorizados.length === 0;

  useEffect(() => {
    if (procedimento && !procedimentosAutorizados.some((p) => p.nome === procedimento)) {
      setProcedimento("");
    }
  }, [procedimento, procedimentosAutorizados]);

  const termo = buscaProc.trim().toLowerCase();
  const procedimentosFiltrados = procedimentosAutorizados.filter((p) =>
    p.nome.toLowerCase().includes(termo),
  );

  function selecionarAtalho(nomeProc: string) {
    if (!procedimentosFiltrados.some((p) => p.nome === nomeProc)) {
      setBuscaProc("");
    }
    setProcedimento(nomeProc);
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (semProcedimentosAutorizados) {
      toast.error(
        `Não há procedimentos autorizados para a categoria "${perfil.categoria}". Configure o vínculo em Equipe & Procedimentos.`,
      );
      return;
    }
    if (!data || !turno || !usuario.trim() || !procedimento) {
      toast.error("Preencha todos os campos do lançamento.");
      return;
    }
    if (!procedimentosAutorizados.some((p) => p.nome === procedimento)) {
      toast.error("Selecione um procedimento autorizado para a sua categoria.");
      return;
    }
    setSalvando(true);
    try {
      await onSalvar({ data, turno, usuario: usuario.trim(), procedimento });
      setUsuario("");
      usuarioRef.current?.focus();
      toast.success("Lançamento registrado com sucesso.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erro ao salvar lançamento.");
    } finally {
      setSalvando(false);
    }
  }

  return (
    <section className="space-y-6">
      <div className="cp-panel">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-bold">Novo Lançamento de Produção</h2>
            <p className="text-xs text-muted-foreground">
              Registro diário vinculado automaticamente ao profissional logado.
            </p>
          </div>
          <span className="rounded-full border border-primary/30 bg-accent px-3 py-1 text-xs font-semibold text-accent-foreground">
            Profissional: {resolverPrimeiroNome(perfil.nome, perfil.email)} ({perfil.categoria})
          </span>
        </div>

        {semProcedimentosAutorizados && (
          <div
            role="alert"
            className="mb-4 flex items-start gap-2 rounded-xl border border-danger-border bg-danger-surface p-3 text-xs text-danger-text"
          >
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
            <div>
              <strong>Nenhum procedimento autorizado para a categoria "{perfil.categoria}".</strong>{" "}
              Não é possível enviar lançamentos até que um procedimento seja vinculado a esta
              categoria em <strong>Equipe &amp; Procedimentos</strong>.
              {podeExibirTodos && " Para exceções, ative \"Exibir todos os procedimentos\" abaixo."}
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-4 md:grid-cols-4">
          <div>
            <label htmlFor="lanc-data" className="mb-1 block text-xs font-semibold text-foreground/85">
              Data do Atendimento
            </label>
            <input
              id="lanc-data"
              type="date"
              required
              value={data}
              onChange={(e) => setData(e.target.value)}
              className="cp-input"
            />
          </div>

          <div>
            <label htmlFor="lanc-turno" className="mb-1 block text-xs font-semibold text-foreground/85">
              Turno
            </label>
            <select
              id="lanc-turno"
              required
              value={turno}
              onChange={(e) => setTurno(e.target.value as Turno)}
              className="cp-input"
            >
              <option value="Diurno">Diurno</option>
              <option value="Noturno">Noturno</option>
            </select>
          </div>

          <div className="md:col-span-2">
            <label htmlFor="lanc-usuario" className="mb-1 block text-xs font-semibold text-foreground/85">
              Usuário / Nº de Prontuário
            </label>
            <input
              ref={usuarioRef}
              id="lanc-usuario"
              type="text"
              required
              value={usuario}
              onChange={(e) => setUsuario(e.target.value)}
              placeholder="Ex: Prontuário 104829 ou Nome do Usuário"
              className="cp-input"
            />
          </div>

          <div className="md:col-span-3">
            <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
              <label htmlFor="lanc-procedimento" className="text-xs font-semibold text-foreground/85">
                Procedimento (Busca Rápida)
              </label>
              {podeExibirTodos && (
                <label className="inline-flex cursor-pointer items-center gap-1.5 text-[11px] text-muted-foreground hover:text-foreground">
                  <input
                    type="checkbox"
                    checked={exibirTodos}
                    onChange={(e) => setExibirTodos(e.target.checked)}
                    className="accent-primary"
                  />
                  <span>Exibir todos os procedimentos</span>
                </label>
              )}
            </div>
            <input
              id="lanc-busca-proc"
              type="text"
              value={buscaProc}
              disabled={semProcedimentosAutorizados}
              onChange={(e) => setBuscaProc(e.target.value)}
              placeholder="Digite para filtrar o procedimento..."
              className="cp-input mb-2 py-1.5 text-xs disabled:opacity-50"
            />
            <select
              id="lanc-procedimento"
              required
              disabled={semProcedimentosAutorizados}
              value={procedimento}
              onChange={(e) => setProcedimento(e.target.value)}
              className="cp-input disabled:opacity-50"
            >
              <option value="">
                {semProcedimentosAutorizados
                  ? "Nenhum procedimento autorizado para sua categoria"
                  : "Selecione um procedimento..."}
              </option>
              {procedimentosFiltrados.map((p) => (
                <option key={p.id} value={p.nome}>
                  {p.nome}
                </option>
              ))}
            </select>
            {procedimentosAutorizados.length > 0 && (
              <div className="mt-2 flex flex-wrap gap-1.5">
                {procedimentosAutorizados.slice(0, 5).map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => selecionarAtalho(p.nome)}
                    className="rounded-full border border-input bg-secondary px-2.5 py-1 text-[11px] text-secondary-foreground transition hover:border-primary/40 hover:bg-accent hover:text-accent-foreground cursor-pointer"
                  >
                    {p.nome}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="flex items-end">
            <button
              type="submit"
              disabled={salvando || semProcedimentosAutorizados}
              className="cp-btn-primary w-full"
            >
              <Check className="h-4 w-4" />
              {salvando ? "Salvando..." : "Salvar Lançamento"}
            </button>
          </div>
        </form>
      </div>

      <div className="cp-panel">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-base font-bold">Meus Lançamentos no Mês</h3>
          <span className="text-xs text-muted-foreground">
            {meusLancamentos.length} registro(s)
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-border bg-background uppercase text-muted-foreground">
              <tr>
                <th className="p-3">Data</th>
                <th className="p-3">Turno</th>
                <th className="p-3">Usuário / Prontuário</th>
                <th className="p-3">Procedimento</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {meusLancamentos.length === 0 ? (
                <tr>
                  <td colSpan={4} className="p-4 text-center text-muted-foreground">
                    Nenhum lançamento encontrado no mês.
                  </td>
                </tr>
              ) : (
                meusLancamentos.map((l) => (
                  <tr key={l.id} className="hover:bg-secondary/40">
                    <td className="p-3 font-medium">{formatarDataBR(l.data)}</td>
                    <td className="p-3">{l.turno}</td>
                    <td className="p-3">{l.usuario}</td>
                    <td className="p-3 font-medium text-accent-foreground">{l.procedimento}</td>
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
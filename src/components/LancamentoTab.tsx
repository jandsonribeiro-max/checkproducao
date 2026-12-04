import { useRef, useState, type FormEvent } from "react";
import { Check } from "lucide-react";
import { toast } from "sonner";
import {
  formatarDataBR,
  hojeISO,
  resolverNomeProfissional,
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
  const [salvando, setSalvando] = useState(false);
  const usuarioRef = useRef<HTMLInputElement>(null);

  const termo = buscaProc.trim().toLowerCase();
  const procedimentosFiltrados = procedimentos.filter((p) =>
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
    if (!data || !turno || !usuario.trim() || !procedimento) {
      toast.error("Preencha todos os campos do lançamento.");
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
            Profissional: {resolverNomeProfissional(perfil.nome, perfil.email)} ({perfil.categoria})
          </span>
        </div>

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
            <label htmlFor="lanc-procedimento" className="mb-1 block text-xs font-semibold text-foreground/85">
              Procedimento (Busca Rápida)
            </label>
            <input
              id="lanc-busca-proc"
              type="text"
              value={buscaProc}
              onChange={(e) => setBuscaProc(e.target.value)}
              placeholder="Digite para filtrar o procedimento..."
              className="cp-input mb-2 py-1.5 text-xs"
            />
            <select
              id="lanc-procedimento"
              required
              value={procedimento}
              onChange={(e) => setProcedimento(e.target.value)}
              className="cp-input"
            >
              <option value="">Selecione um procedimento...</option>
              {procedimentosFiltrados.map((p) => (
                <option key={p.id} value={p.nome}>
                  {p.nome}
                </option>
              ))}
            </select>
            {procedimentos.length > 0 && (
              <div className="mt-2 flex flex-wrap gap-1.5">
                {procedimentos.slice(0, 5).map((p) => (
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
            <button type="submit" disabled={salvando} className="cp-btn-primary w-full">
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
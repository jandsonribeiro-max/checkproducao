import { useMemo, useState } from "react";
import { AlertTriangle } from "lucide-react";
import {
  calcularMatrizPendencias,
  formatarDataBR,
  hojeISO,
  type Lancamento,
  type Profissional,
} from "@/lib/checkproducao";

interface MatrizTabProps {
  mesRef: string;
  profissionais: Profissional[];
  lancamentosMes: Lancamento[];
}

export function MatrizTab({ mesRef, profissionais, lancamentosMes }: MatrizTabProps) {
  const [apenasPendentes, setApenasPendentes] = useState(false);
  const hojeStr = hojeISO();

  const { diasUteis, linhas, alertasHoje } = useMemo(
    () =>
      calcularMatrizPendencias(
        profissionais,
        lancamentosMes,
        mesRef,
        hojeStr,
        apenasPendentes,
      ),
    [profissionais, lancamentosMes, mesRef, hojeStr, apenasPendentes],
  );

  return (
    <section className="space-y-6">
      <div className="cp-panel space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold">Calendário Matriz de Pendências</h2>
            <p className="text-xs text-muted-foreground">
              Monitora dias úteis (Seg–Sex) até hoje no mês selecionado para identificar quem não lançou.
            </p>
          </div>
          <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-input bg-background px-3 py-2 text-xs">
            <input
              type="checkbox"
              checked={apenasPendentes}
              onChange={(e) => setApenasPendentes(e.target.checked)}
              className="accent-destructive"
            />
            <span>Mostrar apenas profissionais com pendência</span>
          </label>
        </div>

        {alertasHoje.length > 0 && (
          <div className="flex items-start gap-2 rounded-xl border border-danger-border bg-danger-surface p-3 text-xs text-danger-text">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
            <div>
              <strong>Pendência hoje ({formatarDataBR(hojeStr)}):</strong>{" "}
              {alertasHoje.join(", ")} ainda não realizaram lançamentos.
            </div>
          </div>
        )}

        <div className="overflow-x-auto rounded-xl border border-border">
          {linhas.length === 0 ? (
            <div className="p-4 text-center text-xs text-muted-foreground">
              Nenhum profissional com pendência no filtro atual.
            </div>
          ) : (
            <table className="w-full border-collapse text-left text-[11px]">
              <thead className="bg-background text-foreground/85">
                <tr>
                  <th className="sticky left-0 z-10 min-w-[180px] border border-border bg-background p-2.5">
                    Profissional
                  </th>
                  <th className="border border-border p-2.5 text-center">Pend.</th>
                  {diasUteis.map((d) => (
                    <th key={d.iso} className="min-w-[34px] border border-border p-2 text-center">
                      {String(d.dia).padStart(2, "0")}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {linhas.map((item) => (
                  <tr key={item.prof.id} className="hover:bg-secondary/30">
                    <td className="sticky left-0 z-10 border border-border bg-card p-2.5 font-semibold">
                      <div>{item.prof.nome}</div>
                      <div className="text-[10px] font-normal text-muted-foreground">
                        {item.prof.categoria}
                      </div>
                    </td>
                    <td
                      className={`border border-border p-2.5 text-center font-bold ${
                        item.diasPendentes > 0 ? "text-danger-text" : "text-success-text"
                      }`}
                    >
                      {item.diasPendentes}
                    </td>
                    {item.celulas.map((c) => (
                      <td
                        key={c.iso}
                        title={
                          c.qtd === 0
                            ? `${c.iso}: Sem lançamento`
                            : `${c.iso}: ${c.qtd} lançamento(s)`
                        }
                        className={`border border-border p-2 text-center ${
                          c.qtd === 0
                            ? "bg-danger-surface font-bold text-danger-text"
                            : "bg-success-surface font-semibold text-success-text"
                        }`}
                      >
                        {c.qtd}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </section>
  );
}
import { useMemo, useRef, useState, type FormEvent } from "react";
import { Pencil, Plus, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import {
  existeProcedimentoDuplicado,
  limparListaCategorias,
  normalizarCategoria,
  type Procedimento,
  type Profissional,
} from "@/lib/checkproducao";

interface ProcedimentosCadastrosPanelProps {
  profissionais: Profissional[];
  procedimentos: Procedimento[];
  onSalvarProcedimento: (dados: {
    id?: string;
    nome: string;
    todasCategorias: boolean;
    categorias: string[];
  }) => Promise<void>;
  onExcluirProcedimento: (id: string) => Promise<void>;
}

export function ProcedimentosCadastrosPanel({
  profissionais,
  procedimentos,
  onSalvarProcedimento,
  onExcluirProcedimento,
}: ProcedimentosCadastrosPanelProps) {
  const [editandoId, setEditandoId] = useState<string | null>(null);
  const [procNome, setProcNome] = useState("");
  const [todasCategorias, setTodasCategorias] = useState(true);
  const [categoriasSelecionadas, setCategoriasSelecionadas] = useState<string[]>([]);
  const [novaCategoria, setNovaCategoria] = useState("");
  const [salvandoProc, setSalvandoProc] = useState(false);
  const nomeInputRef = useRef<HTMLInputElement>(null);

  const categoriasDisponiveis = useMemo(() => {
    const todas = [
      ...profissionais.map((p) => p.categoria),
      ...procedimentos.flatMap((p) => p.categorias),
      ...categoriasSelecionadas,
    ];
    return limparListaCategorias(todas).sort((a, b) => a.localeCompare(b, "pt-BR"));
  }, [profissionais, procedimentos, categoriasSelecionadas]);

  function resetForm() {
    setEditandoId(null);
    setProcNome("");
    setTodasCategorias(true);
    setCategoriasSelecionadas([]);
    setNovaCategoria("");
  }

  function toggleCategoria(categoria: string) {
    const alvo = normalizarCategoria(categoria);
    setCategoriasSelecionadas((prev) =>
      prev.some((c) => normalizarCategoria(c) === alvo)
        ? prev.filter((c) => normalizarCategoria(c) !== alvo)
        : limparListaCategorias([...prev, categoria]),
    );
  }

  function incluirNovaCategoria() {
    const entradas = limparListaCategorias(novaCategoria.split(","));
    if (entradas.length === 0) return;
    setTodasCategorias(false);
    setCategoriasSelecionadas((prev) => limparListaCategorias([...prev, ...entradas]));
    setNovaCategoria("");
  }

  function iniciarEdicao(proc: Procedimento) {
    setEditandoId(proc.id);
    setProcNome(proc.nome);
    setTodasCategorias(proc.todas_categorias);
    setCategoriasSelecionadas(proc.todas_categorias ? [] : proc.categorias);
    setNovaCategoria("");
    nomeInputRef.current?.focus();
  }

  async function handleSalvarProc(e: FormEvent) {
    e.preventDefault();
    if (!procNome.trim()) return;

    if (existeProcedimentoDuplicado(procedimentos, procNome, editandoId ?? undefined)) {
      toast.error("Já existe um procedimento cadastrado com este nome.");
      return;
    }

    const extras = limparListaCategorias(novaCategoria.split(","));
    const catsFinais = todasCategorias
      ? []
      : limparListaCategorias([...categoriasSelecionadas, ...extras]);

    if (!todasCategorias && catsFinais.length === 0) {
      toast.error("Selecione ao menos uma categoria ou marque 'Todas as categorias'.");
      return;
    }

    setSalvandoProc(true);
    try {
      await onSalvarProcedimento({
        ...(editandoId ? { id: editandoId } : {}),
        nome: procNome.trim(),
        todasCategorias,
        categorias: catsFinais,
      });
      toast.success(editandoId ? "Procedimento atualizado." : "Procedimento adicionado.");
      resetForm();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erro ao salvar procedimento.");
    } finally {
      setSalvandoProc(false);
    }
  }

  async function handleExcluirProc(id: string) {
    try {
      await onExcluirProcedimento(id);
      if (editandoId === id) resetForm();
      toast.success("Procedimento removido.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erro ao excluir procedimento.");
    }
  }

  return (
    <div className="cp-panel space-y-4">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-base font-bold">Procedimentos Monitorados</h2>
        {editandoId && (
          <button
            type="button"
            onClick={resetForm}
            className="inline-flex items-center gap-1 rounded-md border border-input bg-secondary px-2 py-1 text-[11px] font-semibold text-secondary-foreground hover:opacity-90 cursor-pointer"
          >
            <X className="h-3 w-3" />
            Cancelar edição
          </button>
        )}
      </div>

      <form onSubmit={handleSalvarProc} className="space-y-3 rounded-xl border border-border bg-background/60 p-3">
        <input
          ref={nomeInputRef}
          type="text"
          required
          value={procNome}
          onChange={(e) => setProcNome(e.target.value)}
          placeholder="Nome ou código do procedimento..."
          className="cp-input text-xs"
        />

        <div className="space-y-2">
          <label className="flex cursor-pointer items-center gap-2 text-xs font-semibold text-foreground/90">
            <input
              type="checkbox"
              checked={todasCategorias}
              onChange={(e) => setTodasCategorias(e.target.checked)}
              className="accent-primary"
            />
            <span>Todas as categorias</span>
          </label>

          {!todasCategorias && (
            <div className="space-y-2.5 rounded-lg border border-border bg-card p-2.5">
              <div className="text-[11px] font-semibold text-muted-foreground">
                Categorias autorizadas:
              </div>
              {categoriasDisponiveis.length === 0 ? (
                <p className="text-[11px] text-muted-foreground">
                  Nenhuma categoria cadastrada ainda — adicione abaixo.
                </p>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {categoriasDisponiveis.map((cat) => {
                    const checked = categoriasSelecionadas.some(
                      (c) => normalizarCategoria(c) === normalizarCategoria(cat),
                    );
                    return (
                      <label
                        key={cat}
                        className={`inline-flex cursor-pointer items-center gap-1.5 rounded-md border px-2 py-1 text-[11px] transition ${
                          checked
                            ? "border-primary/50 bg-accent font-semibold text-accent-foreground"
                            : "border-input bg-background text-foreground/80"
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleCategoria(cat)}
                          className="accent-primary"
                        />
                        <span>{cat}</span>
                      </label>
                    );
                  })}
                </div>
              )}

              <div className="flex gap-2">
                <input
                  type="text"
                  value={novaCategoria}
                  onChange={(e) => setNovaCategoria(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      incluirNovaCategoria();
                    }
                  }}
                  placeholder="Nova categoria (separe por vírgula se houver mais de uma)"
                  className="cp-input flex-1 py-1.5 text-xs"
                />
                <button
                  type="button"
                  onClick={incluirNovaCategoria}
                  className="inline-flex items-center gap-1 rounded-lg border border-input bg-secondary px-3 py-1.5 text-xs font-semibold text-secondary-foreground hover:opacity-90 cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Incluir
                </button>
              </div>
            </div>
          )}
        </div>

        <button
          type="submit"
          disabled={salvandoProc}
          className="w-full rounded-lg bg-info px-4 py-2 text-xs font-bold text-info-foreground transition hover:opacity-90 disabled:opacity-50 cursor-pointer"
        >
          {salvandoProc
            ? "Salvando..."
            : editandoId
              ? "Salvar alterações"
              : "Adicionar procedimento"}
        </button>
      </form>

      <div className="max-h-80 divide-y divide-border overflow-y-auto pt-1">
        {procedimentos.length === 0 ? (
          <p className="py-2 text-xs text-muted-foreground">
            Nenhum procedimento cadastrado ainda.
          </p>
        ) : (
          procedimentos.map((p) => (
            <div
              key={p.id}
              className={`flex items-start justify-between gap-3 py-2.5 text-xs ${
                editandoId === p.id ? "rounded-lg bg-accent/40 px-2" : ""
              }`}
            >
              <div className="min-w-0 space-y-1">
                <div className="font-semibold">{p.nome}</div>
                <div className="flex flex-wrap gap-1">
                  {p.todas_categorias ? (
                    <span className="rounded-full border border-primary/30 bg-accent px-2 py-0.5 text-[10px] font-semibold text-accent-foreground">
                      Todas as categorias
                    </span>
                  ) : p.categorias.length > 0 ? (
                    p.categorias.map((cat) => (
                      <span
                        key={cat}
                        className="rounded-full border border-input bg-secondary px-2 py-0.5 text-[10px] text-secondary-foreground"
                      >
                        {cat}
                      </span>
                    ))
                  ) : (
                    <span className="rounded-full border border-danger-border bg-danger-surface px-2 py-0.5 text-[10px] font-semibold text-danger-text">
                      Sem categoria vinculada
                    </span>
                  )}
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-2 pt-0.5">
                <button
                  type="button"
                  onClick={() => iniciarEdicao(p)}
                  aria-label={`Editar procedimento ${p.nome}`}
                  title="Editar categorias e nome"
                  className="text-muted-foreground transition hover:text-primary cursor-pointer"
                >
                  <Pencil className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => handleExcluirProc(p.id)}
                  aria-label={`Excluir procedimento ${p.nome}`}
                  title="Excluir procedimento"
                  className="text-danger-text transition hover:opacity-80 cursor-pointer"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
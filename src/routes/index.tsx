import { useEffect, useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { onAuthStateChanged, signOut, type User } from "firebase/auth";
import {
  Ban,
  Calendar,
  CalendarDays,
  ClipboardCheck,
  KeyRound,
  LogOut,
  PlusCircle,
  TableProperties,
  Users,
} from "lucide-react";
import { getFirebaseAuth } from "@/lib/firebase";
import {
  atualizarBloqueioProfissional,
  createLancamento,
  createProcedimento,
  deleteLancamento,
  deleteProcedimento,
  deleteProfissional,
  ensureUserProfile,
  enviarResetSenhaProfissional,
  fetchLancamentosMes,
  fetchProcedimentos,
  fetchProfissionais,
  updateProcedimento,
  updateProfissionalRole,
  upsertProfissional,
} from "@/lib/api";
import {
  mesAtualISO,
  resolverPrimeiroNome,
  type Profissional,
  type TabId,
} from "@/lib/checkproducao";
import { LoginScreen } from "@/components/LoginScreen";
import { AlterarSenhaPrimeiroLogin } from "@/components/AlterarSenhaPrimeiroLogin";
import { AlterarSenhaModal } from "@/components/AlterarSenhaModal";
import { LancamentoTab } from "@/components/LancamentoTab";
import { CompiladoTab } from "@/components/CompiladoTab";
import { MatrizTab } from "@/components/MatrizTab";
import { CadastrosTab } from "@/components/CadastrosTab";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "CHECKprodução | Produção Diária & Monitoramento" },
      {
        name: "description",
        content: "Sistema de lançamento diário de produção, compilado mensal, exportação CSV e matriz de pendências.",
      },
      { property: "og:title", content: "CHECKprodução | Produção Diária & Monitoramento" },
      {
        property: "og:description",
        content: "Sistema de lançamento diário de produção, compilado mensal, exportação CSV e matriz de pendências.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: CheckProducaoApp,
});

function CheckProducaoApp() {
  const queryClient = useQueryClient();
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [mesRef, setMesRef] = useState(() => mesAtualISO());
  const [activeTab, setActiveTab] = useState<TabId>("lancamento");
  const [modalSenhaAberto, setModalSenhaAberto] = useState(false);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(getFirebaseAuth(), (firebaseUser) => {
      setUser(firebaseUser);
      setAuthReady(true);
    });
    return () => unsubscribe();
  }, []);

  const perfilQuery = useQuery({
    queryKey: ["my-profile", user?.uid],
    queryFn: () => ensureUserProfile(user!),
    enabled: Boolean(user),
  });

  const perfil = perfilQuery.data ?? null;
  const isGestao = perfil?.role === "adm" || perfil?.role === "gerencial";
  const acessoLiberado = Boolean(perfil && !perfil.bloqueado && !perfil.deve_alterar_senha);

  const procedimentosQuery = useQuery({
    queryKey: ["procedimentos"],
    queryFn: fetchProcedimentos,
    enabled: acessoLiberado,
  });

  const lancamentosQuery = useQuery({
    queryKey: ["lancamentos", mesRef],
    queryFn: () => fetchLancamentosMes(mesRef),
    enabled: acessoLiberado,
  });

  const profissionaisQuery = useQuery({
    queryKey: ["profissionais"],
    queryFn: fetchProfissionais,
    enabled: Boolean(acessoLiberado && isGestao),
  });

  const lancamentosMes = lancamentosQuery.data ?? [];
  const meusLancamentos = useMemo(
    () =>
      perfil
        ? lancamentosMes.filter((l) => l.profissional_email === perfil.email)
        : [],
    [lancamentosMes, perfil],
  );

  async function handleLogout() {
    await queryClient.cancelQueries();
    queryClient.clear();
    await signOut(getFirebaseAuth());
    setActiveTab("lancamento");
  }

  if (!authReady) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background text-xs text-muted-foreground">
        Carregando CHECKprodução...
      </div>
    );
  }

  if (!user) {
    return <LoginScreen />;
  }

  if (perfilQuery.isError) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-background p-4 text-center">
        <p className="text-sm text-danger-text">
          Não foi possível carregar o perfil no Firestore. Verifique as regras de acesso e tente novamente.
        </p>
        <div className="flex gap-2">
          <button type="button" onClick={() => void perfilQuery.refetch()} className="cp-btn-primary">
            Tentar novamente
          </button>
          <button
            type="button"
            onClick={handleLogout}
            className="rounded-lg border border-input bg-secondary px-4 py-2 text-xs font-semibold cursor-pointer"
          >
            Sair
          </button>
        </div>
      </div>
    );
  }

  if (perfilQuery.isLoading || !perfil) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background text-xs text-muted-foreground">
        Carregando perfil...
      </div>
    );
  }

  if (perfil.bloqueado) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background p-4">
        <div className="w-full max-w-md space-y-4 rounded-2xl border border-danger-border bg-card p-8 text-center shadow-2xl">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-danger-surface text-danger-text">
            <Ban className="h-6 w-6" />
          </div>
          <h1 className="text-lg font-bold">Acesso bloqueado</h1>
          <p className="text-xs text-muted-foreground">
            Seu acesso ao CHECKprodução foi bloqueado pela gestão. Entre em contato com o perfil
            gerencial para reativação.
          </p>
          <button type="button" onClick={handleLogout} className="cp-btn-primary w-full">
            Sair
          </button>
        </div>
      </div>
    );
  }

  if (perfil.deve_alterar_senha) {
    return (
      <AlterarSenhaPrimeiroLogin
        perfil={perfil}
        onConcluir={async () => {
          queryClient.setQueryData<Profissional>(["my-profile", user.uid], (prev) =>
            prev ? { ...prev, deve_alterar_senha: false } : prev,
          );
          await queryClient.invalidateQueries({ queryKey: ["my-profile", user.uid] });
        }}
        onSair={handleLogout}
      />
    );
  }

  const tabs: { id: TabId; label: string; icon: typeof PlusCircle; gestaoOnly?: boolean }[] = [
    { id: "lancamento", label: "Lançamento Diário", icon: PlusCircle },
    { id: "compilado", label: "Compilado Mensal & Exportação", icon: TableProperties, gestaoOnly: true },
    { id: "matriz", label: "Matriz de Pendências", icon: CalendarDays, gestaoOnly: true },
    { id: "cadastros", label: "Equipe & Procedimentos", icon: Users, gestaoOnly: true },
  ];

  const visibleTabs = tabs.filter((t) => !t.gestaoOnly || isGestao);
  const currentTab: TabId = visibleTabs.some((t) => t.id === activeTab) ? activeTab : "lancamento";

  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <header className="sticky top-0 z-40 border-b border-border bg-card">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary text-primary-foreground">
              <ClipboardCheck className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-lg font-bold leading-tight">
                CHECK<span className="text-primary">produção</span>
              </h1>
              <p className="text-xs text-muted-foreground">
                {resolverPrimeiroNome(perfil.nome, perfil.email)} • {perfil.categoria} (
                {perfil.role.toUpperCase()})
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <label className="flex items-center gap-2 rounded-lg border border-input bg-background px-2.5 py-1.5">
              <Calendar className="h-3.5 w-3.5 text-primary" />
              <span className="text-xs text-muted-foreground">Mês Ref.:</span>
              <input
                type="month"
                aria-label="Mês de Referência"
                value={mesRef}
                onChange={(e) => setMesRef(e.target.value)}
                className="bg-transparent text-xs font-bold text-foreground focus:outline-none"
              />
            </label>
            <button
              type="button"
              onClick={() => setModalSenhaAberto(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-input bg-secondary px-3 py-2 text-xs transition hover:border-primary hover:text-primary cursor-pointer"
            >
              <KeyRound className="h-3.5 w-3.5" />
              Alterar senha
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded-lg border border-input bg-secondary px-3 py-2 text-xs transition hover:border-danger-border hover:bg-danger-surface hover:text-danger-text cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" />
              Sair
            </button>
          </div>
        </div>

        <nav className="mx-auto flex max-w-7xl gap-6 overflow-x-auto border-t border-border/70 px-4">
          {visibleTabs.map((tab) => {
            const Icon = tab.icon;
            const active = currentTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-1.5 whitespace-nowrap border-b-2 py-3 text-xs transition cursor-pointer ${
                  active
                    ? "border-primary font-bold text-primary"
                    : "border-transparent font-semibold text-muted-foreground hover:text-foreground"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {tab.label}
              </button>
            );
          })}
        </nav>
      </header>

      <main className="mx-auto w-full max-w-7xl flex-1 space-y-6 px-4 py-6">
        {currentTab === "lancamento" && (
          <LancamentoTab
            perfil={perfil}
            procedimentos={procedimentosQuery.data ?? []}
            meusLancamentos={meusLancamentos}
            onSalvar={async (dados) => {
              await createLancamento({ ...dados, perfil, userId: user.uid });
              if (dados.data.slice(0, 7) === mesRef) {
                await queryClient.invalidateQueries({ queryKey: ["lancamentos", mesRef] });
              }
            }}
          />
        )}

        {currentTab === "compilado" && isGestao && (
          <CompiladoTab
            role={perfil.role}
            mesRef={mesRef}
            lancamentosMes={lancamentosMes}
            profissionais={profissionaisQuery.data ?? []}
            procedimentos={procedimentosQuery.data ?? []}
            onExcluir={async (id) => {
              await deleteLancamento(id);
              await queryClient.invalidateQueries({ queryKey: ["lancamentos", mesRef] });
            }}
          />
        )}

        {currentTab === "matriz" && isGestao && (
          <MatrizTab
            mesRef={mesRef}
            profissionais={profissionaisQuery.data ?? []}
            lancamentosMes={lancamentosMes}
          />
        )}

        {currentTab === "cadastros" && isGestao && (
          <CadastrosTab
            roleAtual={perfil.role}
            emailAtual={perfil.email}
            profissionais={profissionaisQuery.data ?? []}
            procedimentos={procedimentosQuery.data ?? []}
            onSalvarProfissional={async (dados) => {
              const atualizado = await upsertProfissional(dados);
              if (atualizado.email === perfil.email) {
                queryClient.setQueryData<Profissional>(["my-profile", user.uid], (prev) => ({
                  ...(prev ?? atualizado),
                  ...atualizado,
                  user_id: prev?.user_id ?? user.uid,
                }));
              }
              await Promise.all([
                queryClient.invalidateQueries({ queryKey: ["profissionais"] }),
                queryClient.invalidateQueries({ queryKey: ["my-profile", user.uid] }),
              ]);
            }}
            onAlterarRole={async (email, role) => {
              await updateProfissionalRole(email, role);
              if (email.trim().toLowerCase() === perfil.email) {
                queryClient.setQueryData<Profissional>(["my-profile", user.uid], (prev) =>
                  prev ? { ...prev, role } : prev,
                );
              }
              await Promise.all([
                queryClient.invalidateQueries({ queryKey: ["profissionais"] }),
                queryClient.invalidateQueries({ queryKey: ["my-profile", user.uid] }),
              ]);
            }}
            onResetarSenha={async (email) => {
              await enviarResetSenhaProfissional(email);
            }}
            onAlternarBloqueio={async (prof, bloqueado) => {
              await atualizarBloqueioProfissional(prof.id, bloqueado);
              await queryClient.invalidateQueries({ queryKey: ["profissionais"] });
            }}
            onExcluirProfissional={async (prof) => {
              await deleteProfissional(prof.id);
              await queryClient.invalidateQueries({ queryKey: ["profissionais"] });
            }}
            onSalvarProcedimento={async ({ id, nome, todasCategorias, categorias }) => {
              if (id) {
                await updateProcedimento(id, { nome, todasCategorias, categorias });
              } else {
                await createProcedimento({ nome, todasCategorias, categorias });
              }
              await queryClient.invalidateQueries({ queryKey: ["procedimentos"] });
            }}
            onExcluirProcedimento={async (id) => {
              await deleteProcedimento(id);
              await queryClient.invalidateQueries({ queryKey: ["procedimentos"] });
            }}
          />
        )}
      </main>

      {modalSenhaAberto && (
        <AlterarSenhaModal onClose={() => setModalSenhaAberto(false)} />
      )}
    </div>
  );
}

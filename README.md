# Checkproducao

<!DOCTYPE html>
<html lang="pt-BR">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>CHECKprodução | Produção Diária & Monitoramento</title>
    <script src="https://cdn.tailwindcss.com"></script>
    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css">
</head>
<body class="bg-slate-950 text-slate-100 min-h-screen font-sans">

    <!-- TELA DE LOGIN -->
    <div id="login-screen" class="min-h-screen flex items-center justify-center p-4">
        <div class="w-full max-w-md bg-slate-900 border border-slate-800 rounded-2xl p-8 shadow-2xl">
            <div class="flex items-center space-x-3 mb-6">
                <div class="bg-teal-500 text-slate-950 p-3 rounded-xl text-xl font-bold">
                    <i class="fa-solid fa-clipboard-check"></i>
                </div>
                <div>
                    <h1 class="text-2xl font-bold tracking-tight">CHECK<span class="text-teal-400">produção</span></h1>
                    <p class="text-xs text-slate-400">Controle de Produção Diária & Equipe</p>
                </div>
            </div>

            <form id="login-form" class="space-y-4">
                <div>
                    <label class="block text-xs font-semibold text-slate-300 mb-1">E-mail institucional</label>
                    <input type="email" id="login-email" required placeholder="seu.email@unidade.com.br"
                        class="w-full bg-slate-950 border border-slate-700 rounded-lg px-3.5 py-2.5 text-sm focus:outline-none focus:border-teal-500">
                </div>
                <div>
                    <label class="block text-xs font-semibold text-slate-300 mb-1">Senha</label>
                    <input type="password" id="login-password" required placeholder="••••••••"
                        class="w-full bg-slate-950 border border-slate-700 rounded-lg px-3.5 py-2.5 text-sm focus:outline-none focus:border-teal-500">
                </div>
                <p id="login-error" class="text-xs text-rose-400 hidden"></p>
                <button type="submit" id="btn-login"
                    class="w-full bg-teal-500 hover:bg-teal-400 text-slate-950 font-bold py-2.5 rounded-lg text-sm transition cursor-pointer">
                    Entrar no Sistema
                </button>
            </form>
        </div>
    </div>

    <!-- APLICAÇÃO PRINCIPAL -->
    <div id="app-screen" class="hidden min-h-screen flex flex-col">
        <!-- Header -->
        <header class="bg-slate-900 border-b border-slate-800 sticky top-0 z-40">
            <div class="max-w-7xl mx-auto px-4 py-3 flex flex-wrap gap-3 justify-between items-center">
                <div class="flex items-center space-x-3">
                    <div class="bg-teal-500 text-slate-950 p-2 rounded-xl font-bold text-lg">
                        <i class="fa-solid fa-clipboard-check"></i>
                    </div>
                    <div>
                        <h1 class="text-lg font-bold leading-tight">CHECK<span class="text-teal-400">produção</span></h1>
                        <p id="user-info-bar" class="text-xs text-slate-400">Carregando perfil...</p>
                    </div>
                </div>

                <div class="flex items-center space-x-3">
                    <div class="flex items-center space-x-2 bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5">
                        <i class="fa-regular fa-calendar text-teal-400 text-xs"></i>
                        <span class="text-xs text-slate-400">Mês Ref.:</span>
                        <input type="month" id="mes-referencia" class="bg-transparent text-xs font-bold text-slate-100 focus:outline-none">
                    </div>
                    <button onclick="fazerLogout()" class="bg-slate-800 hover:bg-rose-950 hover:text-rose-300 hover:border-rose-800 border border-slate-700 text-xs px-3 py-2 rounded-lg transition cursor-pointer">
                        <i class="fa-solid fa-right-from-bracket mr-1"></i> Sair
                    </button>
                </div>
            </div>

            <!-- Navegação por Abas -->
            <div class="max-w-7xl mx-auto px-4 flex space-x-6 overflow-x-auto border-t border-slate-800/70">
                <button onclick="switchTab('lancamento')" id="tab-btn-lancamento"
                    class="py-3 text-xs font-bold border-b-2 border-teal-400 text-teal-400 whitespace-nowrap cursor-pointer">
                    <i class="fa-solid fa-plus-circle mr-1"></i> Lançamento Diário
                </button>
                <button onclick="switchTab('compilado')" id="tab-btn-compilado" data-role="adm,gerencial"
                    class="hidden py-3 text-xs font-semibold border-b-2 border-transparent text-slate-400 hover:text-slate-200 whitespace-nowrap cursor-pointer">
                    <i class="fa-solid fa-table-list mr-1"></i> Compilado Mensal & Exportação
                </button>
                <button onclick="switchTab('matriz')" id="tab-btn-matriz" data-role="adm,gerencial"
                    class="hidden py-3 text-xs font-semibold border-b-2 border-transparent text-slate-400 hover:text-slate-200 whitespace-nowrap cursor-pointer">
                    <i class="fa-solid fa-calendar-days mr-1"></i> Matriz de Pendências
                </button>
                <button onclick="switchTab('cadastros')" id="tab-btn-cadastros" data-role="adm,gerencial"
                    class="hidden py-3 text-xs font-semibold border-b-2 border-transparent text-slate-400 hover:text-slate-200 whitespace-nowrap cursor-pointer">
                    <i class="fa-solid fa-users-gear mr-1"></i> Equipe & Procedimentos
                </button>
            </div>
        </header>

        <!-- Conteúdo -->
        <main class="max-w-7xl w-full mx-auto px-4 py-6 space-y-6 flex-1">

            <!-- ABA 1: LANÇAMENTO DIÁRIO -->
            <section id="sec-lancamento" class="space-y-6">
                <div class="bg-slate-900 border border-slate-800 rounded-2xl p-6">
                    <div class="flex flex-wrap justify-between items-center gap-2 mb-5">
                        <div>
                            <h2 class="text-lg font-bold">Novo Lançamento de Produção</h2>
                            <p class="text-xs text-slate-400">Registro diário vinculado automaticamente ao profissional logado.</p>
                        </div>
                        <span id="badge-profissional-logado" class="text-xs bg-teal-500/10 text-teal-300 border border-teal-500/30 px-3 py-1 rounded-full font-semibold">
                            Profissional: —
                        </span>
                    </div>

                    <form id="form-lancamento" class="grid grid-cols-1 md:grid-cols-4 gap-4">
                        <div>
                            <label class="block text-xs font-semibold text-slate-300 mb-1">Data do Atendimento</label>
                            <input type="date" id="lanc-data" required
                                class="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-teal-500">
                        </div>

                        <div>
                            <label class="block text-xs font-semibold text-slate-300 mb-1">Turno</label>
                            <select id="lanc-turno" required
                                class="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-teal-500">
                                <option value="Diurno">Diurno</option>
                                <option value="Noturno">Noturno</option>
                            </select>
                        </div>

                        <div class="md:col-span-2">
                            <label class="block text-xs font-semibold text-slate-300 mb-1">Usuário / Nº de Prontuário</label>
                            <input type="text" id="lanc-usuario" required placeholder="Ex: Prontuário 104829 ou Nome do Usuário"
                                class="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-teal-500">
                        </div>

                        <div class="md:col-span-3">
                            <label class="block text-xs font-semibold text-slate-300 mb-1">Procedimento (Busca Rápida)</label>
                            <input type="text" id="lanc-busca-proc" placeholder="Digite para filtrar o procedimento..."
                                class="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-1.5 text-xs mb-2 focus:outline-none focus:border-teal-500">
                            <select id="lanc-procedimento" required
                                class="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-teal-500">
                                <option value="">Selecione um procedimento...</option>
                            </select>
                            <div id="atalhos-procedimentos" class="flex flex-wrap gap-1.5 mt-2"></div>
                        </div>

                        <div class="flex items-end">
                            <button type="submit" id="btn-salvar-lancamento"
                                class="w-full bg-teal-500 hover:bg-teal-400 text-slate-950 font-bold py-2.5 px-4 rounded-lg text-sm transition cursor-pointer">
                                <i class="fa-solid fa-check mr-1"></i> Salvar Lançamento
                            </button>
                        </div>
                    </form>
                </div>

                <!-- Meus Lançamentos no Mês Selecionado -->
                <div class="bg-slate-900 border border-slate-800 rounded-2xl p-6">
                    <div class="flex justify-between items-center mb-4">
                        <h3 class="text-base font-bold">Meus Lançamentos no Mês</h3>
                        <span id="contador-meus-lancamentos" class="text-xs text-slate-400">0 registros</span>
                    </div>
                    <div class="overflow-x-auto">
                        <table class="w-full text-left text-xs">
                            <thead class="bg-slate-950 text-slate-400 uppercase border-b border-slate-800">
                                <tr>
                                    <th class="p-3">Data</th>
                                    <th class="p-3">Turno</th>
                                    <th class="p-3">Usuário / Prontuário</th>
                                    <th class="p-3">Procedimento</th>
                                </tr>
                            </thead>
                            <tbody id="tbody-meus-lancamentos" class="divide-y divide-slate-800">
                                <tr><td colspan="4" class="p-4 text-center text-slate-500">Nenhum lançamento encontrado no mês.</td></tr>
                            </tbody>
                        </table>
                    </div>
                </div>
            </section>

            <!-- ABA 2: COMPILADO MENSAL & EXPORTAÇÃO (ADM / GERENCIAL) -->
            <section id="sec-compilado" class="hidden space-y-6">
                <div class="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4">
                    <div class="flex flex-wrap justify-between items-center gap-3">
                        <div>
                            <h2 class="text-lg font-bold">Compilado Mensal & Conferência</h2>
                            <p class="text-xs text-slate-400">Filtre por data, turno, profissional, procedimento ou prontuário e exporte para CSV.</p>
                        </div>
                        <button onclick="exportarCSV()"
                            class="bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs px-4 py-2.5 rounded-lg transition cursor-pointer">
                            <i class="fa-solid fa-file-csv mr-1"></i> Exportar Filtrado (CSV)
                        </button>
                    </div>

                    <!-- Filtros -->
                    <div class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-3 bg-slate-950/70 p-4 rounded-xl border border-slate-800">
                        <div>
                            <label class="block text-[11px] text-slate-400 mb-1">Data Específica</label>
                            <input type="date" id="filtro-data" onchange="renderCompilado()"
                                class="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs">
                        </div>
                        <div>
                            <label class="block text-[11px] text-slate-400 mb-1">Turno</label>
                            <select id="filtro-turno" onchange="renderCompilado()"
                                class="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs">
                                <option value="">Todos os turnos</option>
                                <option value="Diurno">Diurno</option>
                                <option value="Noturno">Noturno</option>
                            </select>
                        </div>
                        <div>
                            <label class="block text-[11px] text-slate-400 mb-1">Profissional</label>
                            <select id="filtro-profissional" onchange="renderCompilado()"
                                class="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs">
                                <option value="">Todos os profissionais</option>
                            </select>
                        </div>
                        <div>
                            <label class="block text-[11px] text-slate-400 mb-1">Procedimento</label>
                            <select id="filtro-procedimento" onchange="renderCompilado()"
                                class="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs">
                                <option value="">Todos os procedimentos</option>
                            </select>
                        </div>
                        <div>
                            <label class="block text-[11px] text-slate-400 mb-1">Usuário / Prontuário</label>
                            <input type="text" id="filtro-usuario" oninput="renderCompilado()" placeholder="Buscar prontuário ou nome..."
                                class="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs">
                        </div>
                    </div>

                    <!-- Resumo -->
                    <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
                        <div class="bg-slate-950 border border-slate-800 rounded-xl p-4">
                            <div class="text-xs text-slate-400">Total Filtrado no Mês</div>
                            <div id="resumo-total-filtrado" class="text-2xl font-bold text-teal-400 mt-1">0</div>
                        </div>
                        <div class="bg-slate-950 border border-slate-800 rounded-xl p-4">
                            <div class="text-xs text-slate-400">Profissionais Ativos no Recorte</div>
                            <div id="resumo-prof-ativos" class="text-2xl font-bold text-sky-400 mt-1">0</div>
                        </div>
                        <div class="bg-slate-950 border border-slate-800 rounded-xl p-4">
                            <div class="text-xs text-slate-400">Usuários / Prontuários Únicos</div>
                            <div id="resumo-usuarios-unicos" class="text-2xl font-bold text-amber-400 mt-1">0</div>
                        </div>
                    </div>

                    <!-- Tabela Compilada -->
                    <div class="overflow-x-auto">
                        <table class="w-full text-left text-xs">
                            <thead class="bg-slate-950 text-slate-400 uppercase border-b border-slate-800">
                                <tr>
                                    <th class="p-3">Data</th>
                                    <th class="p-3">Turno</th>
                                    <th class="p-3">Usuário / Prontuário</th>
                                    <th class="p-3">Procedimento</th>
                                    <th class="p-3">Profissional</th>
                                    <th class="p-3">Categoria</th>
                                    <th id="th-acoes-compilado" class="p-3 text-right hidden">Ação</th>
                                </tr>
                            </thead>
                            <tbody id="tbody-compilado" class="divide-y divide-slate-800"></tbody>
                        </table>
                    </div>
                </div>
            </section>

            <!-- ABA 3: CALENDÁRIO MATRIZ DE PENDÊNCIAS (ADM / GERENCIAL) -->
            <section id="sec-matriz" class="hidden space-y-6">
                <div class="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4">
                    <div class="flex flex-wrap justify-between items-center gap-3">
                        <div>
                            <h2 class="text-lg font-bold">Calendário Matriz de Pendências</h2>
                            <p class="text-xs text-slate-400">Monitora dias úteis (Seg–Sex) até hoje no mês selecionado para identificar quem não lançou.</p>
                        </div>
                        <label class="flex items-center space-x-2 text-xs bg-slate-950 border border-slate-700 px-3 py-2 rounded-lg cursor-pointer">
                            <input type="checkbox" id="filtro-apenas-pendentes" onchange="renderMatrizPendencias()" class="accent-rose-500">
                            <span>Mostrar apenas profissionais com pendência</span>
                        </label>
                    </div>

                    <div id="alertas-pendencia-topo" class="space-y-2"></div>

                    <div class="overflow-x-auto border border-slate-800 rounded-xl">
                        <table id="tabela-matriz" class="w-full text-left text-[11px] border-collapse"></table>
                    </div>
                </div>
            </section>

            <!-- ABA 4: EQUIPE & PROCEDIMENTOS (ADM / GERENCIAL) -->
            <section id="sec-cadastros" class="hidden space-y-6">
                <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    <!-- Cadastro de Profissionais -->
                    <div class="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4">
                        <h2 class="text-base font-bold">Profissionais & Permissões</h2>
                        <form id="form-profissional" class="space-y-3">
                            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                <input type="text" id="prof-nome" required placeholder="Nome completo do profissional"
                                    class="bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs">
                                <input type="text" id="prof-categoria" required placeholder="Categoria (Ex: Enfermeiro, Psicólogo)"
                                    class="bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs">
                            </div>
                            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                <input type="email" id="prof-email" required placeholder="E-mail de acesso (igual ao Auth)"
                                    class="bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs">
                                <select id="prof-role" class="bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs">
                                    <option value="tecnico">Perfil: Técnico (Lançamento)</option>
                                    <option value="adm">Perfil: Administrativo (Conferência/Cadastros)</option>
                                    <option value="gerencial" id="opt-role-gerencial" disabled>Perfil: Gerencial (Apenas Gerente)</option>
                                </select>
                            </div>
                            <label class="flex items-center space-x-2 text-xs text-slate-300 cursor-pointer">
                                <input type="checkbox" id="prof-cobrar-diario" checked class="accent-teal-500">
                                <span>Cobrar lançamento diário em dias úteis na Matriz de Pendências</span>
                            </label>
                            <button type="submit" class="w-full bg-teal-500 hover:bg-teal-400 text-slate-950 font-bold py-2 rounded-lg text-xs transition cursor-pointer">
                                Salvar Profissional
                            </button>
                        </form>

                        <div class="divide-y divide-slate-800 max-h-72 overflow-y-auto pt-2" id="lista-profissionais"></div>
                    </div>

                    <!-- Cadastro de Procedimentos -->
                    <div class="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4">
                        <h2 class="text-base font-bold">Procedimentos Monitorados</h2>
                        <form id="form-procedimento" class="flex gap-2">
                            <input type="text" id="proc-nome" required placeholder="Nome ou código do procedimento..."
                                class="flex-1 bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs">
                            <button type="submit" class="bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold px-4 py-2 rounded-lg text-xs transition cursor-pointer">
                                Adicionar
                            </button>
                        </form>

                        <div class="divide-y divide-slate-800 max-h-80 overflow-y-auto pt-2" id="lista-procedimentos"></div>
                    </div>
                </div>
            </section>

        </main>
    </div>

    <script type="module">
        import { initializeApp } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-app.js";
        import { getAuth, signInWithEmailAndPassword, signOut, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-auth.js";
        import { getFirestore, collection, doc, setDoc, getDoc, getDocs, addDoc, deleteDoc, query, where } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js";

        const firebaseConfig = {
            apiKey: "AIzaSyAyc4yg7vJINZWEjxBe5DyRK8mjfiI8ZI4",
            authDomain: "checkproducao-63b89.firebaseapp.com",
            projectId: "checkproducao-63b89",
            storageBucket: "checkproducao-63b89.firebasestorage.app",
            messagingSenderId: "679042739595",
            appId: "1:679042739595:web:2d9129e92182110449138e"
        };

        const EMAIL_GERENCIAL_PADRAO = "j_rsilva@hotmail.com";

        const app = initializeApp(firebaseConfig);
        const auth = getAuth(app);
        const db = getFirestore(app);

        let usuarioAuth = null;
        let perfilAtual = null;
        let profissionais = [];
        let procedimentos = [];
        let lancamentosMes = [];
        let ultimosLancamentosFiltrados = [];

        function hojeISO() {
            const d = new Date();
            const offset = d.getTimezoneOffset() * 60000;
            return new Date(d.getTime() - offset).toISOString().split("T")[0];
        }

        function mesAtualISO() {
            return hojeISO().slice(0, 7);
        }

        document.getElementById("lanc-data").value = hojeISO();
        document.getElementById("mes-referencia").value = mesAtualISO();

        // Login
        document.getElementById("login-form").addEventListener("submit", async (e) => {
            e.preventDefault();
            const email = document.getElementById("login-email").value.trim().toLowerCase();
            const senha = document.getElementById("login-password").value;
            const errEl = document.getElementById("login-error");
            errEl.classList.add("hidden");

            try {
                await signInWithEmailAndPassword(auth, email, senha);
            } catch (err) {
                errEl.textContent = "E-mail ou senha inválidos.";
                errEl.classList.remove("hidden");
            }
        });

        window.fazerLogout = async function () {
            await signOut(auth);
        };

        onAuthStateChanged(auth, async (user) => {
            if (!user) {
                usuarioAuth = null;
                perfilAtual = null;
                document.getElementById("app-screen").classList.add("hidden");
                document.getElementById("login-screen").classList.remove("hidden");
                return;
            }

            usuarioAuth = user;
            const emailNorm = (user.email || "").toLowerCase();

            // Busca ou cria perfil do usuário na coleção 'profissionais'
            const profRef = doc(db, "profissionais", emailNorm);
            const profSnap = await getDoc(profRef);

            if (profSnap.exists()) {
                perfilAtual = { id: profSnap.id, ...profSnap.data() };
            } else {
                const roleInicial = emailNorm === EMAIL_GERENCIAL_PADRAO ? "gerencial" : "tecnico";
                perfilAtual = {
                    id: emailNorm,
                    nome: emailNorm.split("@")[0],
                    categoria: roleInicial === "gerencial" ? "Gestão" : "Equipe Técnica",
                    email: emailNorm,
                    role: roleInicial,
                    cobrarDiario: roleInicial === "tecnico"
                };
                await setDoc(profRef, perfilAtual);
            }

            aplicarPermissoesUI();
            document.getElementById("login-screen").classList.add("hidden");
            document.getElementById("app-screen").classList.remove("hidden");
            await carregarDadosGerais();
        });

        function aplicarPermissoesUI() {
            const role = perfilAtual.role;
            document.getElementById("user-info-bar").textContent =
                `${perfilAtual.nome} • ${perfilAtual.categoria} (${role.toUpperCase()})`;
            document.getElementById("badge-profissional-logado").textContent =
                `Profissional: ${perfilAtual.nome} (${perfilAtual.categoria})`;

            document.querySelectorAll("[data-role]").forEach((el) => {
                const permitidos = el.getAttribute("data-role").split(",");
                if (permitidos.includes(role)) {
                    el.classList.remove("hidden");
                } else {
                    el.classList.add("hidden");
                }
            });

            // Somente Gerencial pode atribuir nível Gerencial ou excluir lançamentos consolidados
            document.getElementById("opt-role-gerencial").disabled = (role !== "gerencial");
            if (role === "gerencial") {
                document.getElementById("th-acoes-compilado").classList.remove("hidden");
            } else {
                document.getElementById("th-acoes-compilado").classList.add("hidden");
            }
        }

        document.getElementById("mes-referencia").addEventListener("change", async () => {
            await carregarLancamentosMes();
            renderMeusLancamentos();
            if (perfilAtual.role === "adm" || perfilAtual.role === "gerencial") {
                renderCompilado();
                renderMatrizPendencias();
            }
        });

        async function carregarDadosGerais() {
            const profSnap = await getDocs(collection(db, "profissionais"));
            profissionais = profSnap.docs.map(d => ({ id: d.id, ...d.data() }))
                .sort((a, b) => (a.nome || "").localeCompare(b.nome || "", "pt-BR"));

            const procSnap = await getDocs(collection(db, "procedimentos"));
            procedimentos = procSnap.docs.map(d => ({ id: d.id, ...d.data() }))
                .sort((a, b) => (a.nome || "").localeCompare(b.nome || "", "pt-BR"));

            preencherSelectsProcedimentos();
            preencherFiltroProfissionais();
            renderCadastros();

            await carregarLancamentosMes();
            renderMeusLancamentos();

            if (perfilAtual.role === "adm" || perfilAtual.role === "gerencial") {
                renderCompilado();
                renderMatrizPendencias();
            }
        }

        function preencherSelectsProcedimentos(filtroTexto = "") {
            const selectLanc = document.getElementById("lanc-procedimento");
            const filtroProc = document.getElementById("filtro-procedimento");
            const termo = filtroTexto.trim().toLowerCase();

            const listaFiltrada = procedimentos.filter(p => (p.nome || "").toLowerCase().includes(termo));
            const valorAnterior = selectLanc.value;

            selectLanc.innerHTML = '<option value="">Selecione um procedimento...</option>' +
                listaFiltrada.map(p => `<option value="${p.nome}">${p.nome}</option>`).join("");

            if (listaFiltrada.some(p => p.nome === valorAnterior)) {
                selectLanc.value = valorAnterior;
            }

            const procFiltroAtual = filtroProc.value;
            filtroProc.innerHTML = '<option value="">Todos os procedimentos</option>' +
                procedimentos.map(p => `<option value="${p.nome}">${p.nome}</option>`).join("");
            filtroProc.value = procFiltroAtual;

            // Atalhos rápidos
            const atalhosEl = document.getElementById("atalhos-procedimentos");
            atalhosEl.innerHTML = procedimentos.slice(0, 5).map(p =>
                `<button type="button" onclick="selecionarProcedimentoAtalho('${p.nome.replace(/'/g, "\\'")}')"
                    class="text-[11px] bg-slate-800 hover:bg-teal-900/60 hover:text-teal-300 border border-slate-700 px-2.5 py-1 rounded-full transition cursor-pointer">
                    ${p.nome}
                </button>`
            ).join("");
        }

        document.getElementById("lanc-busca-proc").addEventListener("input", (e) => {
            preencherSelectsProcedimentos(e.target.value);
        });

        window.selecionarProcedimentoAtalho = function (nomeProc) {
            const selectLanc = document.getElementById("lanc-procedimento");
            if (!Array.from(selectLanc.options).some(o => o.value === nomeProc)) {
                document.getElementById("lanc-busca-proc").value = "";
                preencherSelectsProcedimentos("");
            }
            selectLanc.value = nomeProc;
        };

        function preencherFiltroProfissionais() {
            const sel = document.getElementById("filtro-profissional");
            const atual = sel.value;
            sel.innerHTML = '<option value="">Todos os profissionais</option>' +
                profissionais.map(p => `<option value="${p.email}">${p.nome} (${p.categoria})</option>`).join("");
            sel.value = atual;
        }

        // Salvar Lançamento
        document.getElementById("form-lancamento").addEventListener("submit", async (e) => {
            e.preventDefault();
            const data = document.getElementById("lanc-data").value;
            const turno = document.getElementById("lanc-turno").value;
            const usuario = document.getElementById("lanc-usuario").value.trim();
            const procedimento = document.getElementById("lanc-procedimento").value;

            if (!data || !turno || !usuario || !procedimento) return;

            const btn = document.getElementById("btn-salvar-lancamento");
            btn.disabled = true;

            try {
                await addDoc(collection(db, "lancamentos"), {
                    data,
                    mesRef: data.slice(0, 7),
                    turno,
                    usuario,
                    procedimento,
                    profissionalEmail: perfilAtual.email,
                    profissionalNome: perfilAtual.nome,
                    categoria: perfilAtual.categoria,
                    criadoEm: new Date().toISOString()
                });

                document.getElementById("lanc-usuario").value = "";
                document.getElementById("lanc-usuario").focus();

                if (data.slice(0, 7) === document.getElementById("mes-referencia").value) {
                    await carregarLancamentosMes();
                    renderMeusLancamentos();
                    if (perfilAtual.role === "adm" || perfilAtual.role === "gerencial") {
                        renderCompilado();
                        renderMatrizPendencias();
                    }
                }
            } finally {
                btn.disabled = false;
            }
        });

        async function carregarLancamentosMes() {
            const mesRef = document.getElementById("mes-referencia").value || mesAtualISO();
            const q = query(collection(db, "lancamentos"), where("mesRef", "==", mesRef));
            const snap = await getDocs(q);
            lancamentosMes = snap.docs.map(d => ({ id: d.id, ...d.data() }))
                .sort((a, b) => (b.data || "").localeCompare(a.data || "") || (b.criadoEm || "").localeCompare(a.criadoEm || ""));
        }

        function renderMeusLancamentos() {
            const meus = lancamentosMes.filter(l => l.profissionalEmail === perfilAtual.email);
            document.getElementById("contador-meus-lancamentos").textContent = `${meus.length} registro(s)`;
            const tbody = document.getElementById("tbody-meus-lancamentos");

            if (!meus.length) {
                tbody.innerHTML = `<tr><td colspan="4" class="p-4 text-center text-slate-500">Nenhum lançamento encontrado no mês.</td></tr>`;
                return;
            }

            tbody.innerHTML = meus.map(l => `
                <tr class="hover:bg-slate-800/40">
                    <td class="p-3 font-medium">${formatarDataBR(l.data)}</td>
                    <td class="p-3">${l.turno}</td>
                    <td class="p-3 text-slate-200">${escapeHTML(l.usuario)}</td>
                    <td class="p-3 text-teal-300 font-medium">${escapeHTML(l.procedimento)}</td>
                </tr>
            `).join("");
        }

        function renderCompilado() {
            const fData = document.getElementById("filtro-data").value;
            const fTurno = document.getElementById("filtro-turno").value;
            const fProf = document.getElementById("filtro-profissional").value;
            const fProc = document.getElementById("filtro-procedimento").value;
            const fUser = document.getElementById("filtro-usuario").value.trim().toLowerCase();

            ultimosLancamentosFiltrados = lancamentosMes.filter(l => {
                if (fData && l.data !== fData) return false;
                if (fTurno && l.turno !== fTurno) return false;
                if (fProf && l.profissionalEmail !== fProf) return false;
                if (fProc && l.procedimento !== fProc) return false;
                if (fUser && !(l.usuario || "").toLowerCase().includes(fUser)) return false;
                return true;
            });

            const profsUnicos = new Set(ultimosLancamentosFiltrados.map(l => l.profissionalEmail));
            const usersUnicos = new Set(ultimosLancamentosFiltrados.map(l => (l.usuario || "").trim().toLowerCase()));

            document.getElementById("resumo-total-filtrado").textContent = ultimosLancamentosFiltrados.length;
            document.getElementById("resumo-prof-ativos").textContent = profsUnicos.size;
            document.getElementById("resumo-usuarios-unicos").textContent = usersUnicos.size;

            const tbody = document.getElementById("tbody-compilado");
            const isGerencial = perfilAtual.role === "gerencial";

            if (!ultimosLancamentosFiltrados.length) {
                tbody.innerHTML = `<tr><td colspan="${isGerencial ? 7 : 6}" class="p-4 text-center text-slate-500">Nenhum registro para os filtros selecionados.</td></tr>`;
                return;
            }

            tbody.innerHTML = ultimosLancamentosFiltrados.map(l => `
                <tr class="hover:bg-slate-800/40">
                    <td class="p-3">${formatarDataBR(l.data)}</td>
                    <td class="p-3">${l.turno}</td>
                    <td class="p-3 font-medium text-slate-200">${escapeHTML(l.usuario)}</td>
                    <td class="p-3 text-teal-300">${escapeHTML(l.procedimento)}</td>
                    <td class="p-3">${escapeHTML(l.profissionalNome || l.profissionalEmail)}</td>
                    <td class="p-3 text-slate-400">${escapeHTML(l.categoria || "")}</td>
                    ${isGerencial ? `<td class="p-3 text-right">
                        <button onclick="excluirLancamento('${l.id}')" class="text-rose-400 hover:text-rose-300 cursor-pointer" title="Excluir registro">
                            <i class="fa-solid fa-trash"></i>
                        </button>
                    </td>` : ""}
                </tr>
            `).join("");
        }

        window.excluirLancamento = async function (id) {
            if (perfilAtual.role !== "gerencial") return;
            if (!confirm("Deseja realmente excluir este lançamento?")) return;
            await deleteDoc(doc(db, "lancamentos", id));
            await carregarLancamentosMes();
            renderMeusLancamentos();
            renderCompilado();
            renderMatrizPendencias();
        };

        window.exportarCSV = function () {
            if (!ultimosLancamentosFiltrados.length) {
                alert("Não há registros filtrados para exportar.");
                return;
            }
            const mesRef = document.getElementById("mes-referencia").value;
            const cabecalho = ["Data", "Turno", "Usuario_Prontuario", "Procedimento", "Profissional", "Categoria"];
            const linhas = ultimosLancamentosFiltrados.map(l => [
                formatarDataBR(l.data),
                l.turno,
                l.usuario,
                l.procedimento,
                l.profissionalNome || l.profissionalEmail,
                l.categoria || ""
            ].map(v => `"${String(v ?? "").replace(/"/g, '""')}"`).join(";"));

            const csvContent = "\uFEFF" + [cabecalho.join(";"), ...linhas].join("\n");
            const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
            const url = URL.createObjectURL(blob);
            const a = document.createElement("a");
            a.href = url;
            a.download = `CHECKproducao_${mesRef}.csv`;
            a.click();
            URL.revokeObjectURL(url);
        };

        function renderMatrizPendencias() {
            const mesRef = document.getElementById("mes-referencia").value || mesAtualISO();
            const [anoStr, mesStr] = mesRef.split("-");
            const ano = parseInt(anoStr, 10);
            const mesIdx = parseInt(mesStr, 10) - 1;
            const totalDiasMes = new Date(ano, mesIdx + 1, 0).getDate();
            const hojeStr = hojeISO();
            const apenasPendentes = document.getElementById("filtro-apenas-pendentes").checked;

            const diasUteis = [];
            for (let dia = 1; dia <= totalDiasMes; dia++) {
                const dt = new Date(ano, mesIdx, dia);
                const dow = dt.getDay();
                const iso = `${anoStr}-${mesStr}-${String(dia).padStart(2, "0")}`;
                if (dow >= 1 && dow <= 5 && iso <= hojeStr) {
                    diasUteis.push({ dia, iso });
                }
            }

            const profsMonitorados = profissionais.filter(p => p.cobrarDiario !== false);
            const linhasMatriz = [];
            const alertasHoje = [];

            profsMonitorados.forEach(prof => {
                let diasPendentes = 0;
                const celulas = diasUteis.map(d => {
                    const qtd = lancamentosMes.filter(l => l.profissionalEmail === prof.email && l.data === d.iso).length;
                    if (qtd === 0) {
                        diasPendentes++;
                        if (d.iso === hojeStr) alertasHoje.push(prof.nome);
                        return `<td class="p-2 text-center bg-rose-950/60 text-rose-300 font-bold border border-slate-800" title="${d.iso}: Sem lançamento">0</td>`;
                    }
                    return `<td class="p-2 text-center bg-emerald-950/40 text-emerald-300 font-semibold border border-slate-800" title="${d.iso}: ${qtd} lançamento(s)">${qtd}</td>`;
                });

                if (!apenasPendentes || diasPendentes > 0) {
                    linhasMatriz.push({ prof, diasPendentes, celulas });
                }
            });

            const alertaTopoEl = document.getElementById("alertas-pendencia-topo");
            if (alertasHoje.length > 0) {
                alertaTopoEl.innerHTML = `
                    <div class="bg-rose-950/60 border border-rose-700/60 text-rose-200 rounded-xl p-3 text-xs">
                        <i class="fa-solid fa-triangle-exclamation text-rose-400 mr-1.5"></i>
                        <strong>Pendência hoje (${formatarDataBR(hojeStr)}):</strong> ${alertasHoje.join(", ")} ainda não realizaram lançamentos.
                    </div>`;
            } else {
                alertaTopoEl.innerHTML = "";
            }

            const tabela = document.getElementById("tabela-matriz");
            if (!linhasMatriz.length) {
                tabela.innerHTML = `<tr><td class="p-4 text-center text-slate-400">Nenhum profissional com pendência no filtro atual.</td></tr>`;
                return;
            }

            const headerHtml = `
                <thead class="bg-slate-950 text-slate-300">
                    <tr>
                        <th class="p-2.5 border border-slate-800 sticky left-0 bg-slate-950 z-10 min-w-[180px]">Profissional</th>
                        <th class="p-2.5 border border-slate-800 text-center">Pend.</th>
                        ${diasUteis.map(d => `<th class="p-2 border border-slate-800 text-center min-w-[34px]">${String(d.dia).padStart(2, "0")}</th>`).join("")}
                    </tr>
                </thead>`;

            const bodyHtml = `
                <tbody>
                    ${linhasMatriz.map(item => `
                        <tr class="hover:bg-slate-800/30">
                            <td class="p-2.5 border border-slate-800 sticky left-0 bg-slate-900 z-10 font-semibold">
                                <div>${escapeHTML(item.prof.nome)}</div>
                                <div class="text-[10px] text-slate-400 font-normal">${escapeHTML(item.prof.categoria || "")}</div>
                            </td>
                            <td class="p-2.5 border border-slate-800 text-center font-bold ${item.diasPendentes > 0 ? "text-rose-400" : "text-emerald-400"}">
                                ${item.diasPendentes}
                            </td>
                            ${item.celulas.join("")}
                        </tr>
                    `).join("")}
                </tbody>`;

            tabela.innerHTML = headerHtml + bodyHtml;
        }

        // Cadastros (Equipe & Procedimentos)
        document.getElementById("form-profissional").addEventListener("submit", async (e) => {
            e.preventDefault();
            const nome = document.getElementById("prof-nome").value.trim();
            const categoria = document.getElementById("prof-categoria").value.trim();
            const email = document.getElementById("prof-email").value.trim().toLowerCase();
            let role = document.getElementById("prof-role").value;
            if (role === "gerencial" && perfilAtual.role !== "gerencial") role = "tecnico";
            const cobrarDiario = document.getElementById("prof-cobrar-diario").checked;

            await setDoc(doc(db, "profissionais", email), {
                nome, categoria, email, role, cobrarDiario
            }, { merge: true });

            e.target.reset();
            document.getElementById("prof-cobrar-diario").checked = true;
            await carregarDadosGerais();
        });

        document.getElementById("form-procedimento").addEventListener("submit", async (e) => {
            e.preventDefault();
            const nome = document.getElementById("proc-nome").value.trim();
            if (!nome) return;
            await addDoc(collection(db, "procedimentos"), { nome });
            document.getElementById("proc-nome").value = "";
            await carregarDadosGerais();
        });

        window.alterarRoleProfissional = async function (email, novoRole) {
            if (perfilAtual.role !== "gerencial" && novoRole === "gerencial") return;
            await setDoc(doc(db, "profissionais", email), { role: novoRole }, { merge: true });
            await carregarDadosGerais();
        };

        window.excluirProcedimento = async function (id) {
            await deleteDoc(doc(db, "procedimentos", id));
            await carregarDadosGerais();
        };

        function renderCadastros() {
            const listaProfs = document.getElementById("lista-profissionais");
            listaProfs.innerHTML = profissionais.map(p => `
                <div class="py-2.5 flex flex-wrap justify-between items-center gap-2 text-xs">
                    <div>
                        <div class="font-bold text-slate-100">${escapeHTML(p.nome)}</div>
                        <div class="text-[11px] text-slate-400">${escapeHTML(p.categoria || "")} • ${escapeHTML(p.email)}</div>
                    </div>
                    <select onchange="alterarRoleProfissional('${p.email}', this.value)"
                        class="bg-slate-950 border border-slate-700 rounded px-2 py-1 text-[11px]"
                        ${(p.role === "gerencial" && perfilAtual.role !== "gerencial") ? "disabled" : ""}>
                        <option value="tecnico" ${p.role === "tecnico" ? "selected" : ""}>Técnico</option>
                        <option value="adm" ${p.role === "adm" ? "selected" : ""}>Administrativo</option>
                        <option value="gerencial" ${p.role === "gerencial" ? "selected" : ""} ${perfilAtual.role !== "gerencial" ? "disabled" : ""}>Gerencial</option>
                    </select>
                </div>
            `).join("");

            const listaProcs = document.getElementById("lista-procedimentos");
            listaProcs.innerHTML = procedimentos.length ? procedimentos.map(p => `
                <div class="py-2 flex justify-between items-center text-xs">
                    <span>${escapeHTML(p.nome)}</span>
                    <button onclick="excluirProcedimento('${p.id}')" class="text-rose-400 hover:text-rose-300 cursor-pointer">
                        <i class="fa-solid fa-trash"></i>
                    </button>
                </div>
            `).join("") : `<p class="text-xs text-slate-500 py-2">Nenhum procedimento cadastrado ainda.</p>`;
        }

        window.switchTab = function (tab) {
            const sections = ["lancamento", "compilado", "matriz", "cadastros"];
            sections.forEach(s => {
                document.getElementById(`sec-${s}`).classList.toggle("hidden", s !== tab);
                const btn = document.getElementById(`tab-btn-${s}`);
                if (s === tab) {
                    btn.className = "py-3 text-xs font-bold border-b-2 border-teal-400 text-teal-400 whitespace-nowrap cursor-pointer";
                } else {
                    btn.className = "py-3 text-xs font-semibold border-b-2 border-transparent text-slate-400 hover:text-slate-200 whitespace-nowrap cursor-pointer";
                }
            });
        };

        function formatarDataBR(iso) {
            if (!iso || !iso.includes("-")) return iso || "";
            const [y, m, d] = iso.split("-");
            return `${d}/${m}/${y}`;
        }

        function escapeHTML(str) {
            return String(str ?? "")
                .replace(/&/g, "&amp;")
                .replace(/</g, "&lt;")
                .replace(/>/g, "&gt;")
                .replace(/"/g, "&quot;");
        }
    </script>
</body>
</html>

This project was built with [Lovable](https://lovable.dev).

**Live app**: https://checkproducao.lovable.app

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/c097c13d-6b00-57f4-9daa-c384608a611e).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```

export type AppRole = "tecnico" | "adm" | "gerencial";
export type Turno = "Diurno" | "Noturno";
export type TabId = "lancamento" | "compilado" | "matriz" | "cadastros";

export interface Profissional {
  id: string;
  user_id: string | null;
  email: string;
  nome: string;
  categoria: string;
  cobrar_diario: boolean;
  role: AppRole;
  bloqueado: boolean;
  deve_alterar_senha: boolean;
}

export interface Procedimento {
  id: string;
  nome: string;
  todas_categorias: boolean;
  categorias: string[];
}

export interface Lancamento {
  id: string;
  data: string;
  mes_ref: string;
  turno: string;
  usuario: string;
  procedimento: string;
  profissional_user_id: string;
  profissional_email: string;
  profissional_nome: string;
  categoria: string;
  criado_em: string;
}

export interface FiltrosCompilado {
  data: string;
  turno: string;
  profissionalEmail: string;
  procedimento: string;
  usuario: string;
}

export interface DiaUtil {
  dia: number;
  iso: string;
}

export interface LinhaMatriz {
  prof: Profissional;
  diasPendentes: number;
  celulas: { iso: string; qtd: number }[];
}

export function hojeISO(now: Date = new Date()): string {
  const offset = now.getTimezoneOffset() * 60000;
  return new Date(now.getTime() - offset).toISOString().split("T")[0] ?? "";
}

export function mesAtualISO(now: Date = new Date()): string {
  return hojeISO(now).slice(0, 7);
}

export function formatarDataBR(iso: string): string {
  if (!iso || !iso.includes("-")) return iso || "";
  const [y, m, d] = iso.split("-");
  return `${d ?? ""}/${m ?? ""}/${y ?? ""}`;
}

export function resolverNomeProfissional(nome: unknown, email: string): string {
  const nomeLimpo = typeof nome === "string" ? nome.trim() : "";
  if (nomeLimpo) return nomeLimpo;
  return email.trim().toLowerCase();
}

export function ehNomeDerivadoDeEmail(nome: unknown, email: string): boolean {
  const n = typeof nome === "string" ? nome.trim().toLowerCase() : "";
  const e = email.trim().toLowerCase();
  if (!n || n === e || n.includes("@")) return true;
  const prefixo = e.split("@")[0] ?? "";
  return Boolean(prefixo && n === prefixo);
}

function capitalizar(texto: string): string {
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}

function derivarNomeDoEmail(email: string): string {
  const prefixo = email.trim().toLowerCase().split("+")[0]?.split("@")[0] ?? "";
  const partes = prefixo.split(/[^a-z\u00e0-\u00ff]+/).filter((p) => p.length >= 2);
  const primeira = partes[0];
  return primeira ? capitalizar(primeira) : capitalizar(prefixo);
}

// Exibe apenas o primeiro nome do profissional; nunca mostra o e-mail.
export function resolverPrimeiroNome(nome: unknown, email: string): string {
  const nomeLimpo = typeof nome === "string" ? nome.trim() : "";
  if (nomeLimpo && !ehNomeDerivadoDeEmail(nomeLimpo, email)) {
    const [primeiro] = nomeLimpo.split(/\s+/);
    return capitalizar(primeiro ?? nomeLimpo);
  }
  return derivarNomeDoEmail(email);
}

export function normalizarCategoria(valor: string): string {
  return valor.trim().replace(/\s+/g, " ").toLowerCase();
}

export function normalizarChaveTexto(valor: string): string {
  return valor
    .trim()
    .replace(/\s+/g, " ")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

export function existeProcedimentoDuplicado(
  procedimentos: Pick<Procedimento, "id" | "nome">[],
  nome: string,
  ignorarId?: string,
): boolean {
  const alvo = normalizarChaveTexto(nome);
  if (!alvo) return false;
  return procedimentos.some(
    (p) => p.id !== ignorarId && normalizarChaveTexto(p.nome) === alvo,
  );
}

export function encontrarDuplicidadeProfissional(
  profissionais: Pick<Profissional, "id" | "email" | "nome">[],
  dados: { email: string; nome: string },
  ignorarEmail?: string,
): "email" | "nome" | null {
  const emailAlvo = dados.email.trim().toLowerCase();
  const nomeAlvo = normalizarChaveTexto(dados.nome);
  const ignorarNorm = ignorarEmail?.trim().toLowerCase();

  for (const p of profissionais) {
    const profEmail = p.email.trim().toLowerCase();
    if (ignorarNorm && profEmail === ignorarNorm) continue;
    if (emailAlvo && profEmail === emailAlvo) return "email";
    if (nomeAlvo && normalizarChaveTexto(p.nome) === nomeAlvo) return "nome";
  }
  return null;
}

export function validarNovaSenha(novaSenha: string, confirmacao: string): string | null {
  if (!novaSenha || novaSenha.trim().length < 6) {
    return "A nova senha deve ter pelo menos 6 caracteres.";
  }
  if (novaSenha !== confirmacao) {
    return "A confirmação da senha não coincide.";
  }
  return null;
}

export function validarAlteracaoSenha(
  senhaAtual: string,
  novaSenha: string,
  confirmacao: string,
): string | null {
  if (!senhaAtual) {
    return "Informe sua senha atual.";
  }
  const erroNova = validarNovaSenha(novaSenha, confirmacao);
  if (erroNova) return erroNova;
  if (novaSenha === senhaAtual) {
    return "A nova senha deve ser diferente da senha atual.";
  }
  return null;
}

export function podeGerenciarAcessoProfissional(
  roleAtual: AppRole,
  emailAlvo: string,
  emailAtual: string,
): { podeResetarSenha: boolean; podeAlterarBloqueio: boolean } {
  const isGerencial = roleAtual === "gerencial";
  const ehProprioUsuario =
    emailAlvo.trim().toLowerCase() === emailAtual.trim().toLowerCase();
  return {
    podeResetarSenha: isGerencial,
    podeAlterarBloqueio: isGerencial && !ehProprioUsuario,
  };
}

export function podeExcluirProfissional(
  roleAtual: AppRole,
  roleAlvo: AppRole,
  emailAlvo: string,
  emailAtual: string,
): boolean {
  if (emailAlvo.trim().toLowerCase() === emailAtual.trim().toLowerCase()) return false;
  if (roleAtual === "gerencial") return true;
  if (roleAtual === "adm") return roleAlvo !== "gerencial";
  return false;
}

export function limparListaCategorias(categorias: string[]): string[] {
  const vistos = new Set<string>();
  const resultado: string[] = [];
  for (const item of categorias) {
    const limpo = item.trim().replace(/\s+/g, " ");
    const chave = limpo.toLowerCase();
    if (!limpo || vistos.has(chave)) continue;
    vistos.add(chave);
    resultado.push(limpo);
  }
  return resultado;
}

export function filtrarProcedimentosPorCategoria(
  procedimentos: Procedimento[],
  categoriaProfissional: string,
  exibirTodos = false,
): Procedimento[] {
  if (exibirTodos) return procedimentos;
  const catNorm = normalizarCategoria(categoriaProfissional);
  return procedimentos.filter((p) => {
    if (p.todas_categorias) return true;
    if (!catNorm) return false;
    return p.categorias.some((c) => normalizarCategoria(c) === catNorm);
  });
}

export function filtrarLancamentos(
  lancamentos: Lancamento[],
  filtros: FiltrosCompilado,
): Lancamento[] {
  const termoUser = filtros.usuario.trim().toLowerCase();
  return lancamentos.filter((l) => {
    if (filtros.data && l.data !== filtros.data) return false;
    if (filtros.turno && l.turno !== filtros.turno) return false;
    if (filtros.profissionalEmail && l.profissional_email !== filtros.profissionalEmail) return false;
    if (filtros.procedimento && l.procedimento !== filtros.procedimento) return false;
    if (termoUser && !l.usuario.toLowerCase().includes(termoUser)) return false;
    return true;
  });
}

export function calcularDiasUteisAteHoje(mesRef: string, hojeStr: string): DiaUtil[] {
  const [anoStr, mesStr] = mesRef.split("-");
  if (!anoStr || !mesStr) return [];
  const ano = parseInt(anoStr, 10);
  const mesIdx = parseInt(mesStr, 10) - 1;
  if (Number.isNaN(ano) || Number.isNaN(mesIdx)) return [];

  const totalDiasMes = new Date(ano, mesIdx + 1, 0).getDate();
  const diasUteis: DiaUtil[] = [];

  for (let dia = 1; dia <= totalDiasMes; dia++) {
    const dow = new Date(ano, mesIdx, dia).getDay();
    const iso = `${anoStr}-${mesStr}-${String(dia).padStart(2, "0")}`;
    if (dow >= 1 && dow <= 5 && iso <= hojeStr) {
      diasUteis.push({ dia, iso });
    }
  }
  return diasUteis;
}

export function calcularMatrizPendencias(
  profissionais: Profissional[],
  lancamentosMes: Lancamento[],
  mesRef: string,
  hojeStr: string,
  apenasPendentes: boolean,
): { diasUteis: DiaUtil[]; linhas: LinhaMatriz[]; alertasHoje: string[] } {
  const diasUteis = calcularDiasUteisAteHoje(mesRef, hojeStr);
  const profsMonitorados = profissionais.filter(
    (p) => p.cobrar_diario !== false && !p.bloqueado,
  );
  const linhas: LinhaMatriz[] = [];
  const alertasHoje: string[] = [];

  for (const prof of profsMonitorados) {
    let diasPendentes = 0;
    const celulas = diasUteis.map((d) => {
      const qtd = lancamentosMes.filter(
        (l) => l.profissional_email === prof.email && l.data === d.iso,
      ).length;
      if (qtd === 0) {
        diasPendentes++;
        if (d.iso === hojeStr) alertasHoje.push(prof.nome);
      }
      return { iso: d.iso, qtd };
    });

    if (!apenasPendentes || diasPendentes > 0) {
      linhas.push({ prof, diasPendentes, celulas });
    }
  }

  return { diasUteis, linhas, alertasHoje };
}

export function gerarCSVCompilado(lancamentos: Lancamento[]): string {
  const cabecalho = [
    "Data",
    "Turno",
    "Usuario_Prontuario",
    "Procedimento",
    "Profissional",
    "Categoria",
  ];
  const linhas = lancamentos.map((l) =>
    [
      formatarDataBR(l.data),
      l.turno,
      l.usuario,
      l.procedimento,
      l.profissional_nome || l.profissional_email,
      l.categoria || "",
    ]
      .map((v) => `"${String(v ?? "").replace(/"/g, '""')}"`)
      .join(";"),
  );
  return "\uFEFF" + [cabecalho.join(";"), ...linhas].join("\n");
}
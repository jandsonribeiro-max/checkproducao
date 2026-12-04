import { describe, expect, it } from "vitest";
import {
  calcularDiasUteisAteHoje,
  calcularMatrizPendencias,
  ehNomeDerivadoDeEmail,
  encontrarDuplicidadeProfissional,
  existeProcedimentoDuplicado,
  filtrarLancamentos,
  filtrarProcedimentosPorCategoria,
  formatarDataBR,
  gerarCSVCompilado,
  limparListaCategorias,
  podeExcluirProfissional,
  podeGerenciarAcessoProfissional,
  resolverNomeProfissional,
  resolverPrimeiroNome,
  validarAlteracaoSenha,
  validarNovaSenha,
  type Lancamento,
  type Procedimento,
  type Profissional,
} from "@/lib/checkproducao";

const profAna: Profissional = {
  id: "p1",
  user_id: "u1",
  email: "ana@unidade.com.br",
  nome: "Ana Silva",
  categoria: "Enfermeiro",
  cobrar_diario: true,
  role: "tecnico",
  bloqueado: false,
  deve_alterar_senha: false,
};

const profGestor: Profissional = {
  id: "p2",
  user_id: "u2",
  email: "j_rsilva@hotmail.com",
  nome: "Gestor",
  categoria: "Gestão",
  cobrar_diario: false,
  role: "gerencial",
  bloqueado: false,
  deve_alterar_senha: false,
};

const lancamentos: Lancamento[] = [
  {
    id: "l1",
    data: "2026-12-01",
    mes_ref: "2026-12",
    turno: "Diurno",
    usuario: 'Prontuário "104829"',
    procedimento: "Consulta de Enfermagem",
    profissional_user_id: "u1",
    profissional_email: "ana@unidade.com.br",
    profissional_nome: "Ana Silva",
    categoria: "Enfermeiro",
    criado_em: "2026-12-01T10:00:00Z",
  },
  {
    id: "l2",
    data: "2026-12-02",
    mes_ref: "2026-12",
    turno: "Noturno",
    usuario: "Maria Souza",
    procedimento: "Acolhimento",
    profissional_user_id: "u1",
    profissional_email: "ana@unidade.com.br",
    profissional_nome: "Ana Silva",
    categoria: "Enfermeiro",
    criado_em: "2026-12-02T22:00:00Z",
  },
];

describe("CHECKprodução regras de negócio", () => {
  it("calcula apenas dias úteis (Seg-Sex) até a data de hoje", () => {
    // Dezembro 2026: 1=Ter, 2=Qua, 3=Qui, 4=Sex, 5=Sab, 6=Dom, 7=Seg
    const dias = calcularDiasUteisAteHoje("2026-12", "2026-12-07");
    expect(dias.map((d) => d.iso)).toEqual([
      "2026-12-01",
      "2026-12-02",
      "2026-12-03",
      "2026-12-04",
      "2026-12-07",
    ]);
  });

  it("identifica pendências diárias, alerta de hoje e ignora quem não tem cobrança diária", () => {
    const res = calcularMatrizPendencias(
      [profAna, profGestor],
      lancamentos,
      "2026-12",
      "2026-12-03",
      false,
    );
    expect(res.linhas).toHaveLength(1);
    expect(res.linhas[0]?.prof.email).toBe("ana@unidade.com.br");
    expect(res.linhas[0]?.diasPendentes).toBe(1);
    expect(res.alertasHoje).toEqual(["Ana Silva"]);
  });

  it("filtra compilado por turno e trecho de prontuário/usuário", () => {
    const filtrados = filtrarLancamentos(lancamentos, {
      data: "",
      turno: "Noturno",
      profissionalEmail: "",
      procedimento: "",
      usuario: "maria",
    });
    expect(filtrados).toHaveLength(1);
    expect(filtrados[0]?.id).toBe("l2");
  });

  it("gera CSV com BOM UTF-8, separador ponto-e-vírgula e datas no padrão BR", () => {
    const csv = gerarCSVCompilado([lancamentos[0]!]);
    expect(csv.startsWith("\uFEFFData;Turno;Usuario_Prontuario;Procedimento;Profissional;Categoria\n")).toBe(true);
    expect(csv).toContain('"01/12/2026";"Diurno";"Prontuário ""104829""";"Consulta de Enfermagem";"Ana Silva";"Enfermeiro"');
    expect(formatarDataBR("2026-12-04")).toBe("04/12/2026");
  });

  it("usa o nome do Firestore e usa o e-mail completo (nunca o prefixo) como fallback provisório", () => {
    expect(resolverNomeProfissional("  Jan Ribeiro  ", "j_rsilva@hotmail.com")).toBe("Jan Ribeiro");
    expect(resolverNomeProfissional("", "j_rsilva@hotmail.com")).toBe("j_rsilva@hotmail.com");
    expect(resolverNomeProfissional(undefined, "J_RSilva@Hotmail.com")).toBe("j_rsilva@hotmail.com");
  });

  it("mostra só o primeiro nome no topo e nunca o endereço de e-mail", () => {
    expect(resolverPrimeiroNome("Jan Ribeiro", "j_rsilva@hotmail.com")).toBe("Jan");
    expect(resolverPrimeiroNome("  ana silva da costa  ", "ana@unidade.com.br")).toBe("Ana");
    // nome ainda vazio, salvo como e-mail ou prefixo do e-mail: deriva sem exibir o endereço/prefixo bruto
    expect(resolverPrimeiroNome("", "ana.silva@unidade.com.br")).toBe("Ana");
    expect(resolverPrimeiroNome("ana.silva", "ana.silva@unidade.com.br")).toBe("Ana");
    expect(resolverPrimeiroNome("j_rsilva@hotmail.com", "j_rsilva@hotmail.com")).toBe("Rsilva");
    expect(resolverPrimeiroNome("j_rsilva@hotmail.com", "j_rsilva@hotmail.com")).not.toContain("@");
    expect(ehNomeDerivadoDeEmail("j_rsilva", "j_rsilva@hotmail.com")).toBe(true);
    expect(ehNomeDerivadoDeEmail("J_rsilva", "j_rsilva@hotmail.com")).toBe(true);
    expect(ehNomeDerivadoDeEmail("Jan Ribeiro", "j_rsilva@hotmail.com")).toBe(false);
  });

  it("filtra procedimentos pela categoria do profissional ignorando caixa e espaços extras", () => {
    const procs: Procedimento[] = [
      { id: "1", nome: "Acolhimento", todas_categorias: true, categorias: [] },
      { id: "2", nome: "Consulta de Enfermagem", todas_categorias: false, categorias: ["Enfermeiro"] },
      { id: "3", nome: "Psicoterapia", todas_categorias: false, categorias: ["Psicólogo", "Terapeuta Ocupacional"] },
    ];

    const paraEnfermeiro = filtrarProcedimentosPorCategoria(procs, "  enfermeiro  ");
    expect(paraEnfermeiro.map((p) => p.nome)).toEqual(["Acolhimento", "Consulta de Enfermagem"]);

    const paraTo = filtrarProcedimentosPorCategoria(procs, "terapeuta   ocupacional");
    expect(paraTo.map((p) => p.nome)).toEqual(["Acolhimento", "Psicoterapia"]);

    const semVinculo = filtrarProcedimentosPorCategoria(
      procs.filter((p) => !p.todas_categorias),
      "Assistente Social",
    );
    expect(semVinculo).toEqual([]);

    const excecaoGestao = filtrarProcedimentosPorCategoria(procs, "Gestão", true);
    expect(excecaoGestao).toHaveLength(3);
  });

  it("limpa e remove duplicidades de categorias ignorando caixa e espaços", () => {
    expect(limparListaCategorias(["  Enfermeiro ", "enfermeiro", "", "Psicólogo", "  Psicólogo  "])).toEqual([
      "Enfermeiro",
      "Psicólogo",
    ]);
  });

  it("impede duplicidade de procedimentos ignorando caixa, acentos e espaços", () => {
    const procs: Procedimento[] = [
      { id: "p1", nome: "Avaliação Psicológica", todas_categorias: true, categorias: [] },
      { id: "p2", nome: "Acolhimento", todas_categorias: true, categorias: [] },
    ];

    expect(existeProcedimentoDuplicado(procs, "avaliacao   psicologica")).toBe(true);
    expect(existeProcedimentoDuplicado(procs, "Avaliação Psicológica", "p1")).toBe(false);
    expect(existeProcedimentoDuplicado(procs, "Acolhimento", "p1")).toBe(true);
    expect(existeProcedimentoDuplicado(procs, "Visita Domiciliar")).toBe(false);
  });

  it("impede duplicidade de profissionais por e-mail ou nome e permite editar o próprio cadastro", () => {
    const equipe = [profAna, profGestor];

    expect(
      encontrarDuplicidadeProfissional(equipe, { email: "ANA@unidade.com.br", nome: "Outro Nome" }),
    ).toBe("email");
    expect(
      encontrarDuplicidadeProfissional(equipe, { email: "nova@unidade.com.br", nome: "  ana   silva " }),
    ).toBe("nome");
    // editar o próprio cadastro não acusa duplicidade consigo mesmo
    expect(
      encontrarDuplicidadeProfissional(
        equipe,
        { email: "ana@unidade.com.br", nome: "Ana Silva" },
        "ana@unidade.com.br",
      ),
    ).toBeNull();
    // editar tentando usar o nome de outro profissional é bloqueado
    expect(
      encontrarDuplicidadeProfissional(
        equipe,
        { email: "ana@unidade.com.br", nome: "Gestor" },
        "ana@unidade.com.br",
      ),
    ).toBe("nome");
  });

  it("valida nova senha do primeiro login exigindo mínimo de 6 caracteres e confirmação igual", () => {
    expect(validarNovaSenha("12345", "12345")).toContain("6 caracteres");
    expect(validarNovaSenha("123456", "654321")).toContain("não coincide");
    expect(validarNovaSenha("segura123", "segura123")).toBeNull();
  });

  it("valida alteração de senha exigindo senha atual, mínimo de 6 caracteres e senha diferente da atual", () => {
    expect(validarAlteracaoSenha("", "nova123", "nova123")).toContain("senha atual");
    expect(validarAlteracaoSenha("atual123", "atual123", "atual123")).toContain("diferente");
    expect(validarAlteracaoSenha("atual123", "12345", "12345")).toContain("6 caracteres");
    expect(validarAlteracaoSenha("atual123", "nova123", "outra123")).toContain("não coincide");
    expect(validarAlteracaoSenha("atual123", "nova123", "nova123")).toBeNull();
  });

  it("restringe reset de senha e bloqueio ao perfil gerencial e impede auto-bloqueio", () => {
    expect(
      podeGerenciarAcessoProfissional("gerencial", "ana@unidade.com.br", "j_rsilva@hotmail.com"),
    ).toEqual({ podeResetarSenha: true, podeAlterarBloqueio: true });

    expect(
      podeGerenciarAcessoProfissional("gerencial", "J_RSilva@hotmail.com", "j_rsilva@hotmail.com"),
    ).toEqual({ podeResetarSenha: true, podeAlterarBloqueio: false });

    expect(
      podeGerenciarAcessoProfissional("adm", "ana@unidade.com.br", "adm@unidade.com.br"),
    ).toEqual({ podeResetarSenha: false, podeAlterarBloqueio: false });
  });

  it("exclui profissionais bloqueados da Matriz de Pendências", () => {
    const profBloqueado: Profissional = {
      ...profAna,
      id: "p3",
      email: "bloqueado@unidade.com.br",
      nome: "Carlos Bloqueado",
      bloqueado: true,
    };
    const res = calcularMatrizPendencias(
      [profAna, profBloqueado],
      lancamentos,
      "2026-12",
      "2026-12-03",
      false,
    );
    expect(res.linhas.map((l) => l.prof.email)).toEqual(["ana@unidade.com.br"]);
  });

  it("impede auto-exclusão e impede administrativo de excluir gerencial", () => {
    expect(
      podeExcluirProfissional("gerencial", "tecnico", "ana@unidade.com.br", "j_rsilva@hotmail.com"),
    ).toBe(true);
    expect(
      podeExcluirProfissional("gerencial", "gerencial", "j_rsilva@hotmail.com", "j_rsilva@hotmail.com"),
    ).toBe(false);
    expect(
      podeExcluirProfissional("adm", "tecnico", "ana@unidade.com.br", "adm@unidade.com.br"),
    ).toBe(true);
    expect(
      podeExcluirProfissional("adm", "gerencial", "j_rsilva@hotmail.com", "adm@unidade.com.br"),
    ).toBe(false);
    expect(
      podeExcluirProfissional("tecnico", "tecnico", "outro@unidade.com.br", "ana@unidade.com.br"),
    ).toBe(false);
  });
});
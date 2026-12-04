import {
  EmailAuthProvider,
  reauthenticateWithCredential,
  sendPasswordResetEmail,
  updatePassword,
  type User,
} from "firebase/auth";
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  query,
  setDoc,
  where,
} from "firebase/firestore";
import {
  EMAIL_GERENCIAL_PADRAO,
  NOME_GERENCIAL_PADRAO,
  getFirebaseAuth,
  getFirebaseDb,
} from "./firebase";
import {
  ehNomeDerivadoDeEmail,
  encontrarDuplicidadeProfissional,
  existeProcedimentoDuplicado,
  limparListaCategorias,
  resolverNomeProfissional,
  type AppRole,
  type Lancamento,
  type Procedimento,
  type Profissional,
  type Turno,
} from "./checkproducao";

function parseRole(value: unknown): AppRole {
  if (value === "gerencial" || value === "adm" || value === "tecnico") return value;
  return "tecnico";
}

function mapProfissional(id: string, raw: Record<string, unknown>): Profissional {
  const email = String(raw["email"] ?? id).trim().toLowerCase();
  const cobrar = raw["cobrarDiario"] ?? raw["cobrar_diario"];
  const deveAlterar = raw["deveAlterarSenha"] ?? raw["deve_alterar_senha"];
  return {
    id,
    user_id: typeof raw["userId"] === "string" ? raw["userId"] : null,
    email,
    nome: resolverNomeProfissional(raw["nome"], email),
    categoria: String(raw["categoria"] ?? "Equipe Técnica"),
    cobrar_diario: cobrar !== false,
    role: parseRole(raw["role"]),
    bloqueado: raw["bloqueado"] === true,
    deve_alterar_senha: deveAlterar !== false,
  };
}

// Nome real a gravar quando o documento ainda não tem um nome de verdade
// (vazio, o próprio e-mail ou o prefixo do e-mail salvo como nome).
function nomeSalvoDisponivel(
  rawNome: unknown,
  email: string,
  user: User,
  isGerencialPadrao: boolean,
): string {
  const raw = typeof rawNome === "string" ? rawNome.trim() : "";
  if (raw && !ehNomeDerivadoDeEmail(raw, email)) return raw;
  const displayName = user.displayName?.trim() ?? "";
  if (displayName && !ehNomeDerivadoDeEmail(displayName, email)) return displayName;
  if (isGerencialPadrao) return NOME_GERENCIAL_PADRAO;
  return "";
}

export async function ensureUserProfile(user: User): Promise<Profissional> {
  const db = getFirebaseDb();
  const emailNorm = (user.email ?? "").trim().toLowerCase();
  if (!emailNorm) throw new Error("Usuário autenticado sem e-mail válido.");

  const profRef = doc(db, "profissionais", emailNorm);
  const profSnap = await getDoc(profRef);
  const isGerencialPadrao = emailNorm === EMAIL_GERENCIAL_PADRAO;

  if (profSnap.exists()) {
    const data = profSnap.data() as Record<string, unknown>;
    const rawAtual = typeof data["nome"] === "string" ? data["nome"].trim() : "";
    const patch: Record<string, unknown> = {};
    if (isGerencialPadrao && parseRole(data["role"]) !== "gerencial") patch["role"] = "gerencial";
    const nomeSalvo = nomeSalvoDisponivel(data["nome"], emailNorm, user, isGerencialPadrao);
    if (nomeSalvo && nomeSalvo !== rawAtual) patch["nome"] = nomeSalvo;
    if (Object.keys(patch).length > 0) {
      await setDoc(profRef, { ...patch, email: emailNorm }, { merge: true });
      return mapProfissional(profSnap.id, { ...data, ...patch, email: emailNorm });
    }
    return mapProfissional(profSnap.id, data);
  }

  const matchSnap = await getDocs(
    query(collection(db, "profissionais"), where("email", "==", emailNorm)),
  );
  const existingDoc = matchSnap.docs[0];
  if (existingDoc) {
    const data = existingDoc.data() as Record<string, unknown>;
    const rawAtual = typeof data["nome"] === "string" ? data["nome"].trim() : "";
    const patch: Record<string, unknown> = {};
    if (isGerencialPadrao && parseRole(data["role"]) !== "gerencial") patch["role"] = "gerencial";
    const nomeSalvo = nomeSalvoDisponivel(data["nome"], emailNorm, user, isGerencialPadrao);
    if (nomeSalvo && nomeSalvo !== rawAtual) patch["nome"] = nomeSalvo;
    if (Object.keys(patch).length > 0) {
      await setDoc(existingDoc.ref, { ...patch, email: emailNorm }, { merge: true });
      return mapProfissional(existingDoc.id, { ...data, ...patch, email: emailNorm });
    }
    return mapProfissional(existingDoc.id, data);
  }

  const roleInicial: AppRole = isGerencialPadrao ? "gerencial" : "tecnico";
  const nomeInicial = nomeSalvoDisponivel(undefined, emailNorm, user, isGerencialPadrao);
  const novoPerfil = {
    ...(nomeInicial ? { nome: nomeInicial } : {}),
    categoria: roleInicial === "gerencial" ? "Gestão" : "Equipe Técnica",
    email: emailNorm,
    role: roleInicial,
    cobrarDiario: roleInicial === "tecnico",
    bloqueado: false,
    deveAlterarSenha: true,
  };
  await setDoc(profRef, novoPerfil);
  return mapProfissional(emailNorm, novoPerfil);
}

export async function fetchProcedimentos(): Promise<Procedimento[]> {
  const db = getFirebaseDb();
  const snap = await getDocs(collection(db, "procedimentos"));
  return snap.docs
    .map((d) => {
      const raw = d.data() as Record<string, unknown>;
      const rawCats = Array.isArray(raw["categorias"])
        ? raw["categorias"].filter((c): c is string => typeof c === "string")
        : [];
      const categorias = limparListaCategorias(rawCats);
      const todasRaw = raw["todasCategorias"] ?? raw["todas_categorias"];
      const todas_categorias =
        typeof todasRaw === "boolean" ? todasRaw : categorias.length === 0;
      return {
        id: d.id,
        nome: String(raw["nome"] ?? "").trim(),
        todas_categorias,
        categorias: todas_categorias ? [] : categorias,
      };
    })
    .filter((p) => p.nome.length > 0)
    .sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));
}

export async function fetchLancamentosMes(mesRef: string): Promise<Lancamento[]> {
  const db = getFirebaseDb();
  const q = query(collection(db, "lancamentos"), where("mesRef", "==", mesRef));
  const snap = await getDocs(q);
  return snap.docs
    .map((d) => {
      const raw = d.data() as Record<string, unknown>;
      return {
        id: d.id,
        data: String(raw["data"] ?? ""),
        mes_ref: String(raw["mesRef"] ?? raw["mes_ref"] ?? mesRef),
        turno: String(raw["turno"] ?? ""),
        usuario: String(raw["usuario"] ?? ""),
        procedimento: String(raw["procedimento"] ?? ""),
        profissional_user_id: String(raw["profissionalUserId"] ?? raw["profissional_user_id"] ?? ""),
        profissional_email: String(raw["profissionalEmail"] ?? raw["profissional_email"] ?? "").toLowerCase(),
        profissional_nome: String(raw["profissionalNome"] ?? raw["profissional_nome"] ?? ""),
        categoria: String(raw["categoria"] ?? ""),
        criado_em: String(raw["criadoEm"] ?? raw["criado_em"] ?? ""),
      };
    })
    .sort((a, b) => b.data.localeCompare(a.data) || b.criado_em.localeCompare(a.criado_em));
}

export async function fetchProfissionais(): Promise<Profissional[]> {
  const db = getFirebaseDb();
  const snap = await getDocs(collection(db, "profissionais"));
  return snap.docs
    .map((d) => mapProfissional(d.id, d.data() as Record<string, unknown>))
    .sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));
}

export async function createLancamento(input: {
  data: string;
  turno: Turno;
  usuario: string;
  procedimento: string;
  perfil: Profissional;
  userId: string;
}): Promise<void> {
  const db = getFirebaseDb();
  await addDoc(collection(db, "lancamentos"), {
    data: input.data,
    mesRef: input.data.slice(0, 7),
    turno: input.turno,
    usuario: input.usuario.trim(),
    procedimento: input.procedimento,
    profissionalUserId: input.userId,
    profissionalEmail: input.perfil.email,
    profissionalNome: input.perfil.nome,
    categoria: input.perfil.categoria,
    criadoEm: new Date().toISOString(),
  });
}

export async function deleteLancamento(id: string): Promise<void> {
  const db = getFirebaseDb();
  await deleteDoc(doc(db, "lancamentos", id));
}

export async function upsertProfissional(input: {
  email: string;
  nome: string;
  categoria: string;
  role: AppRole;
  cobrarDiario: boolean;
  editandoEmail?: string;
}): Promise<Profissional> {
  const db = getFirebaseDb();
  const emailNorm = input.email.trim().toLowerCase();
  const existentes = await fetchProfissionais();
  const duplicado = encontrarDuplicidadeProfissional(
    existentes,
    { email: emailNorm, nome: input.nome },
    input.editandoEmail,
  );
  if (duplicado === "email") {
    throw new Error("Já existe um profissional cadastrado com este e-mail.");
  }
  if (duplicado === "nome") {
    throw new Error("Já existe um profissional cadastrado com este nome.");
  }

  const existente = existentes.find((p) => p.email === emailNorm);
  const payload: Record<string, unknown> = {
    nome: input.nome.trim(),
    categoria: input.categoria.trim(),
    email: emailNorm,
    role: input.role,
    cobrarDiario: input.cobrarDiario,
    ...(input.editandoEmail ? {} : { bloqueado: false, deveAlterarSenha: true }),
  };
  await setDoc(doc(db, "profissionais", emailNorm), payload, { merge: true });
  return mapProfissional(emailNorm, {
    ...payload,
    bloqueado: input.editandoEmail ? (existente?.bloqueado ?? false) : false,
    deveAlterarSenha: input.editandoEmail ? (existente?.deve_alterar_senha ?? false) : true,
  });
}

export async function updateProfissionalRole(email: string, role: AppRole): Promise<void> {
  const db = getFirebaseDb();
  const emailNorm = email.trim().toLowerCase();
  await setDoc(doc(db, "profissionais", emailNorm), { role }, { merge: true });
}

export async function marcarPrimeiroLoginConcluido(docId: string): Promise<void> {
  const db = getFirebaseDb();
  await setDoc(doc(db, "profissionais", docId), { deveAlterarSenha: false }, { merge: true });
}

export async function alterarSenhaUsuarioAtual(
  novaSenha: string,
  senhaAtual?: string,
): Promise<void> {
  const auth = getFirebaseAuth();
  const user = auth.currentUser;
  if (!user || !user.email) {
    throw new Error("Sessão inválida. Faça login novamente.");
  }
  if (senhaAtual) {
    const cred = EmailAuthProvider.credential(user.email, senhaAtual);
    await reauthenticateWithCredential(user, cred);
  }
  await updatePassword(user, novaSenha);
}

export async function enviarResetSenhaProfissional(email: string): Promise<void> {
  const auth = getFirebaseAuth();
  await sendPasswordResetEmail(auth, email.trim().toLowerCase());
}

export async function atualizarBloqueioProfissional(
  docId: string,
  bloqueado: boolean,
): Promise<void> {
  const db = getFirebaseDb();
  await setDoc(doc(db, "profissionais", docId), { bloqueado }, { merge: true });
}

export async function deleteProfissional(docId: string): Promise<void> {
  const db = getFirebaseDb();
  await deleteDoc(doc(db, "profissionais", docId));
}

export async function createProcedimento(input: {
  nome: string;
  todasCategorias: boolean;
  categorias: string[];
}): Promise<void> {
  const db = getFirebaseDb();
  const existentes = await fetchProcedimentos();
  if (existeProcedimentoDuplicado(existentes, input.nome)) {
    throw new Error("Já existe um procedimento cadastrado com este nome.");
  }
  const categorias = input.todasCategorias ? [] : limparListaCategorias(input.categorias);
  await addDoc(collection(db, "procedimentos"), {
    nome: input.nome.trim(),
    todasCategorias: input.todasCategorias,
    categorias,
  });
}

export async function updateProcedimento(
  id: string,
  input: {
    nome: string;
    todasCategorias: boolean;
    categorias: string[];
  },
): Promise<void> {
  const db = getFirebaseDb();
  const existentes = await fetchProcedimentos();
  if (existeProcedimentoDuplicado(existentes, input.nome, id)) {
    throw new Error("Já existe outro procedimento cadastrado com este nome.");
  }
  const categorias = input.todasCategorias ? [] : limparListaCategorias(input.categorias);
  await setDoc(
    doc(db, "procedimentos", id),
    {
      nome: input.nome.trim(),
      todasCategorias: input.todasCategorias,
      categorias,
    },
    { merge: true },
  );
}

export async function deleteProcedimento(id: string): Promise<void> {
  const db = getFirebaseDb();
  await deleteDoc(doc(db, "procedimentos", id));
}
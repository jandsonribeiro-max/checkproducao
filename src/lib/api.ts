import { supabase } from "@/integrations/supabase/client";
import type { AppRole, Lancamento, Procedimento, Profissional, Turno } from "./checkproducao";

export async function fetchMyProfile(): Promise<Profissional> {
  const { data, error } = await supabase.rpc("get_my_profile");
  if (error) throw error;
  const row = data?.[0];
  if (!row) throw new Error("Perfil profissional não encontrado.");
  return row;
}

export async function fetchProcedimentos(): Promise<Procedimento[]> {
  const { data, error } = await supabase
    .from("procedimentos")
    .select("id, nome")
    .order("nome", { ascending: true });
  if (error) throw error;
  return data ?? [];
}

export async function fetchLancamentosMes(mesRef: string): Promise<Lancamento[]> {
  const { data, error } = await supabase
    .from("lancamentos")
    .select("*")
    .eq("mes_ref", mesRef)
    .order("data", { ascending: false })
    .order("criado_em", { ascending: false });
  if (error) throw error;
  return data ?? [];
}

export async function fetchProfissionais(): Promise<Profissional[]> {
  const { data, error } = await supabase.rpc("list_profissionais_with_roles");
  if (error) throw error;
  return (data ?? []).sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));
}

export async function createLancamento(input: {
  data: string;
  turno: Turno;
  usuario: string;
  procedimento: string;
  perfil: Profissional;
  userId: string;
}): Promise<void> {
  const { error } = await supabase.from("lancamentos").insert({
    data: input.data,
    mes_ref: input.data.slice(0, 7),
    turno: input.turno,
    usuario: input.usuario.trim(),
    procedimento: input.procedimento,
    profissional_user_id: input.userId,
    profissional_email: input.perfil.email,
    profissional_nome: input.perfil.nome,
    categoria: input.perfil.categoria,
  });
  if (error) throw error;
}

export async function deleteLancamento(id: string): Promise<void> {
  const { error } = await supabase.from("lancamentos").delete().eq("id", id);
  if (error) throw error;
}

export async function upsertProfissional(input: {
  email: string;
  nome: string;
  categoria: string;
  role: AppRole;
  cobrarDiario: boolean;
}): Promise<void> {
  const { error } = await supabase.rpc("upsert_profissional", {
    p_email: input.email.trim().toLowerCase(),
    p_nome: input.nome.trim(),
    p_categoria: input.categoria.trim(),
    p_role: input.role,
    p_cobrar_diario: input.cobrarDiario,
  });
  if (error) throw error;
}

export async function updateProfissionalRole(email: string, role: AppRole): Promise<void> {
  const { error } = await supabase.rpc("update_profissional_role", {
    p_email: email,
    p_role: role,
  });
  if (error) throw error;
}

export async function createProcedimento(nome: string): Promise<void> {
  const { error } = await supabase.from("procedimentos").insert({ nome: nome.trim() });
  if (error) throw error;
}

export async function deleteProcedimento(id: string): Promise<void> {
  const { error } = await supabase.from("procedimentos").delete().eq("id", id);
  if (error) throw error;
}
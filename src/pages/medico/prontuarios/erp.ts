import { DEMO_MODE } from "@/config/demo";

export const prontuarioErpHabilitado = !DEMO_MODE && import.meta.env.VITE_PRONTUARIO_ERP === "true";

export interface Paciente {
  paciente_id: string;
  nome: string;
  data_nascimento: string | null;
}

export interface ResumoPaciente {
  versao_contrato: "resumo.v1";
  paciente_id: string;
  dados_ate: string | null;
  consultas: {
    ultima: { data: string } | null;
    proxima: { data: string } | null;
  };
  diagnosticos: { referencia: { id: string }; cid: string; descricao: string }[];
  medicoes: {
    chave: string;
    rotulo: string;
    unidade: string;
    recente: { od: { valor: number; data: string } | null; oe: { valor: number; data: string } | null };
  }[];
  lacunas: { codigo: string; descricao: string }[];
}

export interface Prontuario {
  escopo: "completo";
  total: number;
  offset: number;
  limite: number;
  itens: {
    id: string;
    data: string;
    pagina: string;
    origem: "easydoctor" | "erp";
    texto: string | null;
    valores: Record<string, { t?: string | null; v?: string | null; n?: number | null }> | null;
  }[];
}

async function solicitar<T>(rota: string, token: string, signal: AbortSignal, corpo?: object): Promise<T> {
  const resposta = await fetch(`/resumo-api/v1/${rota}`, {
    method: corpo ? "POST" : "GET",
    headers: {
      Authorization: `Bearer ${token}`,
      ...(corpo ? { "Content-Type": "application/json" } : {}),
    },
    body: corpo ? JSON.stringify(corpo) : undefined,
    cache: "no-store",
    redirect: "error",
    signal,
  });
  if (resposta.status === 401) throw new Error("Entre com sua conta do ERP para consultar o prontuário.");
  if (resposta.status === 403) throw new Error("Sua conta não tem acesso a esta consulta do ERP.");
  if (!resposta.ok) throw new Error("O ERP não conseguiu concluir a consulta.");
  return resposta.json() as Promise<T>;
}

export async function buscarPacientes(texto: string, token: string, signal: AbortSignal): Promise<Paciente[]> {
  const pagina = await solicitar<{ itens: Paciente[] }>("pacientes/busca", token, signal, { texto, limite: 20 });
  return pagina.itens;
}

export async function carregarResumo(id: string, token: string, signal: AbortSignal): Promise<ResumoPaciente> {
  const resumo = await solicitar<ResumoPaciente>(`pacientes/${encodeURIComponent(id)}/resumo`, token, signal);
  if (resumo.versao_contrato !== "resumo.v1" || resumo.paciente_id !== id) {
    throw new Error("O resumo recebido é incompatível com esta ficha.");
  }
  return resumo;
}

export async function carregarProntuario(id: string, offset: number, token: string, signal: AbortSignal): Promise<Prontuario> {
  const pagina = await solicitar<Prontuario>(`pacientes/${encodeURIComponent(id)}/prontuario?offset=${offset}`, token, signal);
  if (pagina.escopo !== "completo" || pagina.offset !== offset) throw new Error("Resposta do prontuário incompatível.");
  return pagina;
}

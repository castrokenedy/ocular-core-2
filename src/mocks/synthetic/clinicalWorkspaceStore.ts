import { useSyncExternalStore } from "react";
import { DEMO_PHYSICIANS, getDemoIdentity } from "@/config/demoSession";
import { listDemoPatients, getDemoPatient } from "@/mocks/synthetic/dataset";
import {
  isoDia,
  somarDias,
  type AgendamentoClinico,
  type BloqueioAgenda,
  type OperationalStatus,
} from "@/lib/agendaEngine";
import type { RegistroProntuario, ValorCampo } from "@/lib/easydoctorEngine";
import type { Patient } from "@/types/clinical";

export interface SalaClinica {
  id: string;
  nome: string;
  tipo: string;
}

export interface EquipamentoAgenda {
  id: string;
  nome: string;
  modalidade: string;
}

export interface DocumentoClinicoEmitido {
  id: string;
  pacienteId: string;
  pacienteNome: string;
  modeloCodigo: string | null;
  descricao: string;
  categoria: "Receita" | "Óculos" | "Atestado" | "Exames" | "Encaminhamento" | "Relatório" | "Orientações";
  texto: string;
  emitidoEm: string;
  autorNome: string;
  autorCrm: string | null;
  origem: "easydoctor" | "ocular-erp";
  imutavel: boolean;
}

export interface CidPaciente {
  id: string;
  pacienteId: string;
  cid: string;
  descricao: string;
  olho?: "OD" | "OE" | "AO";
  registradoEm: string;
  autorNome: string;
  origem: "easydoctor" | "ocular-erp";
}

export interface ChamadaPainel {
  agendamentoId: string;
  pacienteNome: string;
  salaNome: string;
  medicoNome: string;
  chamadoEm: string;
}

export const SALAS_CLINICAS: SalaClinica[] = [
  { id: "sala-1", nome: "Consultório 01", tipo: "Retina & Geral" },
  { id: "sala-2", nome: "Consultório 02", tipo: "Glaucoma" },
  { id: "sala-3", nome: "Consultório 03", tipo: "Catarata & Córnea" },
  { id: "sala-4", nome: "Consultório 04", tipo: "Triagem & Refração" },
  { id: "sala-5", nome: "Sala Diagnóstica A", tipo: "OCT / Retinografia" },
  { id: "sala-6", nome: "Sala Diagnóstica B", tipo: "Campimetria / Pentacam" },
];

export const EQUIPAMENTOS_AGENDA: EquipamentoAgenda[] = [
  { id: "eq-cirrus", nome: "ZEISS CIRRUS 6000", modalidade: "OCT" },
  { id: "eq-spectralis", nome: "Heidelberg SPECTRALIS", modalidade: "OCT / Angio" },
  { id: "eq-hfa3", nome: "ZEISS HFA3", modalidade: "Campimetria" },
  { id: "eq-pentacam", nome: "Oculus Pentacam", modalidade: "Topografia / Paquimetria" },
];

export const CONVENIOS_SINTETICOS = [
  "Particular",
  "Unimed",
  "Bradesco Saúde",
  "SulAmérica",
  "Amil",
  "Prevent Senior",
  "CassI",
];

export const PROCEDIMENTOS_SINTETICOS = [
  { nome: "Consulta Oftalmológica", duracao: 20, eq: null },
  { nome: "Retorno Clínico", duracao: 15, eq: null },
  { nome: "Mapeamento de Retina + OCT", duracao: 30, eq: "ZEISS CIRRUS 6000" },
  { nome: "Avaliação Glaucoma", duracao: 25, eq: "ZEISS HFA3" },
  { nome: "OCT Macular Bilateral", duracao: 20, eq: "Heidelberg SPECTRALIS" },
  { nome: "Pré-Operatório Catarata", duracao: 30, eq: "Oculus Pentacam" },
  { nome: "Topografia + Paquimetria", duracao: 20, eq: "Oculus Pentacam" },
  { nome: "Campimetria Visual 24-2", duracao: 25, eq: "ZEISS HFA3" },
];

export const CATALOGO_CID10: { cid: string; descricao: string }[] = [
  { cid: "H40.1", descricao: "Glaucoma primário de ângulo aberto" },
  { cid: "H35.3", descricao: "Degeneração macular relacionada à idade (DMRI)" },
  { cid: "H36.0", descricao: "Retinopatia diabética" },
  { cid: "H25.1", descricao: "Catarata nuclear senil" },
  { cid: "H52.1", descricao: "Miopia" },
  { cid: "H52.2", descricao: "Astigmatismo" },
  { cid: "H52.4", descricao: "Presbiopia" },
  { cid: "H04.1", descricao: "Síndrome do olho seco / Outros transtornos da glândula lacrimal" },
  { cid: "H18.6", descricao: "Ceratocone" },
  { cid: "H43.1", descricao: "Hemorragia vítrea" },
  { cid: "H33.0", descricao: "Descolamento da retina com defeito retiniano" },
  { cid: "H20.0", descricao: "Iridociclite aguda e subaguda (Uveíte anterior)" },
];

export interface ClinicalWorkspaceState {
  agendamentos: AgendamentoClinico[];
  bloqueios: BloqueioAgenda[];
  registros: RegistroProntuario[];
  documentos: DocumentoClinicoEmitido[];
  cids: CidPaciente[];
  extraPatients: Patient[];
  chamadaAtual: ChamadaPainel | null;
  consultaAtivaId: string | null;
}

const STORAGE_KEY = "ocular_clinical_workspace_v3_state";

function nowIso(): string {
  return new Date().toISOString();
}

function buildInitialState(): ClinicalWorkspaceState {
  const hoje = isoDia(new Date());
  const ontem = somarDias(hoje, -1);
  const amanha = somarDias(hoje, 1);
  const plus2 = somarDias(hoje, 2);
  const plus4 = somarDias(hoje, 4);

  const demoList = listDemoPatients({ page: 0, pageSize: 40 }).items;
  const pickP = (idx: number) => {
    const p = demoList[idx % demoList.length];
    return {
      id: p?.id ?? `SYN-00000${idx + 1}`,
      nome: p?.name ?? `Paciente Sintético ${idx + 1}`,
      mrn: p?.medical_record_number ?? `0029${3821 + idx}`,
      tel: p?.phone ?? "(11) 99812-0000",
    };
  };

  const pMichael = getDemoPatient("SYN-000001") ?? demoList[0];
  const pSarah = getDemoPatient("SYN-000002") ?? demoList[1];
  const pRobert = getDemoPatient("SYN-000003") ?? demoList[2];

  const todayMs = Date.now();
  const minAgo = (m: number) => new Date(todayMs - m * 60_000).toISOString();

  const agendamentos: AgendamentoClinico[] = [
    // Dr. Robert Chen (Consultório 01) — dia atual rico para fluxo do Médico
    {
      id: "AG-001",
      data: hoje,
      hora: "08:00",
      duracaoMin: 20,
      pacienteId: pickP(4).id,
      pacienteNome: pickP(4).nome,
      pacienteMrn: pickP(4).mrn,
      pacienteTelefone: pickP(4).tel,
      medicoNome: DEMO_PHYSICIANS[0].name,
      salaId: "sala-1",
      salaNome: "Consultório 01",
      equipamentoId: null,
      equipamentoNome: null,
      procedimento: "Retorno Clínico",
      convenio: "Unimed",
      status: "atendido",
      confirmadoEm: ontem + "T14:10:00Z",
      checkInEm: minAgo(115),
      iniciadoEm: minAgo(100),
      finalizadoEm: minAgo(82),
      legacySituacao: "3",
    },
    {
      id: "AG-002",
      data: hoje,
      hora: "08:30",
      duracaoMin: 25,
      pacienteId: pRobert.id,
      pacienteNome: pRobert.name,
      pacienteMrn: pRobert.medical_record_number ?? "00372210",
      pacienteTelefone: pRobert.phone ?? "(11) 99120-4410",
      medicoNome: DEMO_PHYSICIANS[0].name,
      salaId: "sala-1",
      salaNome: "Consultório 01",
      equipamentoId: "eq-cirrus",
      equipamentoNome: "ZEISS CIRRUS 6000",
      procedimento: "Mapeamento de Retina + OCT",
      convenio: "Bradesco Saúde",
      status: "atendido",
      confirmadoEm: ontem + "T16:00:00Z",
      checkInEm: minAgo(78),
      iniciadoEm: minAgo(64),
      finalizadoEm: minAgo(41),
      legacySituacao: "3",
    },
    {
      id: "AG-003",
      data: hoje,
      hora: "09:00",
      duracaoMin: 30,
      pacienteId: pMichael.id,
      pacienteNome: pMichael.name,
      pacienteMrn: pMichael.medical_record_number ?? "00293821",
      pacienteTelefone: pMichael.phone ?? "(11) 99552-9918",
      medicoNome: DEMO_PHYSICIANS[0].name,
      salaId: "sala-1",
      salaNome: "Consultório 01",
      equipamentoId: "eq-cirrus",
      equipamentoNome: "ZEISS CIRRUS 6000",
      procedimento: "Mapeamento de Retina + OCT",
      convenio: "Unimed",
      status: "aguardando",
      confirmadoEm: ontem + "T11:20:00Z",
      checkInEm: minAgo(18),
      observacao: "Acompanhamento longitudinal de mácula e nervo óptico (OCT prévio em 2025).",
    },
    {
      id: "AG-004",
      data: hoje,
      hora: "09:30",
      duracaoMin: 20,
      pacienteId: pSarah.id,
      pacienteNome: pSarah.name,
      pacienteMrn: pSarah.medical_record_number ?? "00310457",
      pacienteTelefone: pSarah.phone ?? "(11) 99310-0457",
      medicoNome: DEMO_PHYSICIANS[0].name,
      salaId: "sala-1",
      salaNome: "Consultório 01",
      equipamentoId: "eq-spectralis",
      equipamentoNome: "Heidelberg SPECTRALIS",
      procedimento: "OCT Macular Bilateral",
      convenio: "SulAmérica",
      status: "aguardando",
      confirmadoEm: ontem + "T15:40:00Z",
      checkInEm: minAgo(9),
      observacao: "Exame OCT recente pendente de correlação clínica.",
    },
    {
      id: "AG-005",
      data: hoje,
      hora: "10:00",
      duracaoMin: 20,
      pacienteId: pickP(6).id,
      pacienteNome: pickP(6).nome,
      pacienteMrn: pickP(6).mrn,
      pacienteTelefone: pickP(6).tel,
      medicoNome: DEMO_PHYSICIANS[0].name,
      salaId: "sala-1",
      salaNome: "Consultório 01",
      equipamentoId: null,
      equipamentoNome: null,
      procedimento: "Consulta Oftalmológica",
      convenio: "Particular",
      status: "confirmado",
      encaixe: true,
      confirmadoEm: minAgo(45),
      observacao: "Encaixe por queixa de moscas volantes há 3 dias.",
    },
    {
      id: "AG-006",
      data: hoje,
      hora: "10:30",
      duracaoMin: 20,
      pacienteId: pickP(7).id,
      pacienteNome: pickP(7).nome,
      pacienteMrn: pickP(7).mrn,
      pacienteTelefone: pickP(7).tel,
      medicoNome: DEMO_PHYSICIANS[0].name,
      salaId: "sala-1",
      salaNome: "Consultório 01",
      equipamentoId: null,
      equipamentoNome: null,
      procedimento: "Retorno Clínico",
      convenio: "Amil",
      status: "agendado",
    },
    {
      id: "AG-007",
      data: hoje,
      hora: "14:00",
      duracaoMin: 25,
      pacienteId: pickP(8).id,
      pacienteNome: pickP(8).nome,
      pacienteMrn: pickP(8).mrn,
      pacienteTelefone: pickP(8).tel,
      medicoNome: DEMO_PHYSICIANS[0].name,
      salaId: "sala-1",
      salaNome: "Consultório 01",
      equipamentoId: "eq-cirrus",
      equipamentoNome: "ZEISS CIRRUS 6000",
      procedimento: "Mapeamento de Retina + OCT",
      convenio: "Prevent Senior",
      status: "confirmado",
      confirmadoEm: ontem + "T17:15:00Z",
    },
    {
      id: "AG-008",
      data: hoje,
      hora: "14:40",
      duracaoMin: 20,
      pacienteId: pickP(9).id,
      pacienteNome: pickP(9).nome,
      pacienteMrn: pickP(9).mrn,
      pacienteTelefone: pickP(9).tel,
      medicoNome: DEMO_PHYSICIANS[0].name,
      salaId: "sala-1",
      salaNome: "Consultório 01",
      equipamentoId: null,
      equipamentoNome: null,
      procedimento: "Consulta Oftalmológica",
      convenio: "Unimed",
      status: "agendado",
    },

    // Dra. Helena Vasconcelos (Glaucoma · Consultório 02)
    {
      id: "AG-010",
      data: hoje,
      hora: "08:30",
      duracaoMin: 25,
      pacienteId: pickP(10).id,
      pacienteNome: pickP(10).nome,
      pacienteMrn: pickP(10).mrn,
      pacienteTelefone: pickP(10).tel,
      medicoNome: DEMO_PHYSICIANS[1].name,
      salaId: "sala-2",
      salaNome: "Consultório 02",
      equipamentoId: "eq-hfa3",
      equipamentoNome: "ZEISS HFA3",
      procedimento: "Avaliação Glaucoma",
      convenio: "Unimed",
      status: "em_atendimento",
      confirmadoEm: ontem + "T10:00:00Z",
      checkInEm: minAgo(28),
      iniciadoEm: minAgo(6),
    },
    {
      id: "AG-011",
      data: hoje,
      hora: "09:00",
      duracaoMin: 25,
      pacienteId: pickP(11).id,
      pacienteNome: pickP(11).nome,
      pacienteMrn: pickP(11).mrn,
      pacienteTelefone: pickP(11).tel,
      medicoNome: DEMO_PHYSICIANS[1].name,
      salaId: "sala-2",
      salaNome: "Consultório 02",
      equipamentoId: "eq-hfa3",
      equipamentoNome: "ZEISS HFA3",
      procedimento: "Campimetria Visual 24-2",
      convenio: "Bradesco Saúde",
      status: "aguardando",
      confirmadoEm: ontem + "T11:30:00Z",
      checkInEm: minAgo(14),
    },
    {
      id: "AG-012",
      data: hoje,
      hora: "09:40",
      duracaoMin: 20,
      pacienteId: pickP(12).id,
      pacienteNome: pickP(12).nome,
      pacienteMrn: pickP(12).mrn,
      pacienteTelefone: pickP(12).tel,
      medicoNome: DEMO_PHYSICIANS[1].name,
      salaId: "sala-2",
      salaNome: "Consultório 02",
      equipamentoId: null,
      equipamentoNome: null,
      procedimento: "Retorno Clínico",
      convenio: "Particular",
      status: "confirmado",
      confirmadoEm: ontem + "T18:00:00Z",
    },

    // Dr. David Williams (Catarata e Córnea · Consultório 03)
    {
      id: "AG-020",
      data: hoje,
      hora: "09:00",
      duracaoMin: 30,
      pacienteId: pickP(13).id,
      pacienteNome: pickP(13).nome,
      pacienteMrn: pickP(13).mrn,
      pacienteTelefone: pickP(13).tel,
      medicoNome: DEMO_PHYSICIANS[2].name,
      salaId: "sala-3",
      salaNome: "Consultório 03",
      equipamentoId: "eq-pentacam",
      equipamentoNome: "Oculus Pentacam",
      procedimento: "Pré-Operatório Catarata",
      convenio: "SulAmérica",
      status: "aguardando",
      confirmadoEm: ontem + "T16:40:00Z",
      checkInEm: minAgo(22),
    },
    {
      id: "AG-021",
      data: hoje,
      hora: "10:00",
      duracaoMin: 20,
      pacienteId: pickP(14).id,
      pacienteNome: pickP(14).nome,
      pacienteMrn: pickP(14).mrn,
      pacienteTelefone: pickP(14).tel,
      medicoNome: DEMO_PHYSICIANS[2].name,
      salaId: "sala-3",
      salaNome: "Consultório 03",
      equipamentoId: "eq-pentacam",
      equipamentoNome: "Oculus Pentacam",
      procedimento: "Topografia + Paquimetria",
      convenio: "Unimed",
      status: "agendado",
    },

    // Dra. Emily Carter (Consultório 04)
    {
      id: "AG-030",
      data: hoje,
      hora: "08:45",
      duracaoMin: 20,
      pacienteId: pickP(15).id,
      pacienteNome: pickP(15).nome,
      pacienteMrn: pickP(15).mrn,
      pacienteTelefone: pickP(15).tel,
      medicoNome: DEMO_PHYSICIANS[3].name,
      salaId: "sala-4",
      salaNome: "Consultório 04",
      equipamentoId: null,
      equipamentoNome: null,
      procedimento: "Consulta Oftalmológica",
      convenio: "Amil",
      status: "atendido",
      legacySituacao: "3",
    },
    {
      id: "AG-031",
      data: hoje,
      hora: "10:15",
      duracaoMin: 20,
      pacienteId: pickP(16).id,
      pacienteNome: pickP(16).nome,
      pacienteMrn: pickP(16).mrn,
      pacienteTelefone: pickP(16).tel,
      medicoNome: DEMO_PHYSICIANS[3].name,
      salaId: "sala-4",
      salaNome: "Consultório 04",
      equipamentoId: null,
      equipamentoNome: null,
      procedimento: "Consulta Oftalmológica",
      convenio: "Unimed",
      status: "confirmado",
    },

    // Outros dias da semana / mês para visões Semanal e Mensal
    {
      id: "AG-101",
      data: ontem,
      hora: "09:00",
      duracaoMin: 20,
      pacienteId: pickP(17).id,
      pacienteNome: pickP(17).nome,
      pacienteMrn: pickP(17).mrn,
      medicoNome: DEMO_PHYSICIANS[0].name,
      salaId: "sala-1",
      salaNome: "Consultório 01",
      procedimento: "Consulta Oftalmológica",
      convenio: "Unimed",
      status: "atendido",
      legacySituacao: "3",
    },
    {
      id: "AG-102",
      data: amanha,
      hora: "08:30",
      duracaoMin: 25,
      pacienteId: pickP(18).id,
      pacienteNome: pickP(18).nome,
      pacienteMrn: pickP(18).mrn,
      medicoNome: DEMO_PHYSICIANS[0].name,
      salaId: "sala-1",
      salaNome: "Consultório 01",
      equipamentoId: "eq-cirrus",
      equipamentoNome: "ZEISS CIRRUS 6000",
      procedimento: "Mapeamento de Retina + OCT",
      convenio: "Bradesco Saúde",
      status: "confirmado",
    },
    {
      id: "AG-103",
      data: amanha,
      hora: "09:30",
      duracaoMin: 20,
      pacienteId: pickP(19).id,
      pacienteNome: pickP(19).nome,
      pacienteMrn: pickP(19).mrn,
      medicoNome: DEMO_PHYSICIANS[0].name,
      salaId: "sala-1",
      salaNome: "Consultório 01",
      procedimento: "Retorno Clínico",
      convenio: "Particular",
      status: "agendado",
    },
    {
      id: "AG-104",
      data: plus2,
      hora: "10:00",
      duracaoMin: 30,
      pacienteId: pickP(20).id,
      pacienteNome: pickP(20).nome,
      pacienteMrn: pickP(20).mrn,
      medicoNome: DEMO_PHYSICIANS[0].name,
      salaId: "sala-1",
      salaNome: "Consultório 01",
      equipamentoId: "eq-spectralis",
      equipamentoNome: "Heidelberg SPECTRALIS",
      procedimento: "OCT Macular Bilateral",
      convenio: "SulAmérica",
      status: "confirmado",
    },
    {
      id: "AG-105",
      data: plus4,
      hora: "15:00",
      duracaoMin: 25,
      pacienteId: pickP(21).id,
      pacienteNome: pickP(21).nome,
      pacienteMrn: pickP(21).mrn,
      medicoNome: DEMO_PHYSICIANS[0].name,
      salaId: "sala-1",
      salaNome: "Consultório 01",
      procedimento: "Avaliação Glaucoma",
      convenio: "Unimed",
      status: "agendado",
    },
  ];

  const bloqueios: BloqueioAgenda[] = [
    {
      id: "BLK-001",
      data: hoje,
      horaInicio: "12:00",
      horaFim: "13:30",
      escopo: "medico",
      recursoNome: DEMO_PHYSICIANS[0].name,
      motivo: "Intervalo / Discussão de Casos Retina",
      criadoPor: "Ana Paula Mendes",
    },
    {
      id: "BLK-002",
      data: amanha,
      horaInicio: "13:00",
      horaFim: "15:00",
      escopo: "equipamento",
      recursoNome: "ZEISS HFA3",
      motivo: "Calibração periódica programada",
      criadoPor: "Engenharia Clínica",
    },
  ];

  // Registros clínicos longitudinais sintéticos para Michael Thompson (SYN-000001), Sarah Williams e Robert Miller
  const registros: RegistroProntuario[] = [
    // Michael Thompson - 2024-06-12 (Baseline EasyDoctor imutável)
    {
      id: "REG-MT-2024-30",
      pacienteId: "SYN-000001",
      pagina: "oft30",
      data: "2024-06-12",
      valores: {
        o3001: { t: "BAV pp e l;Rev" },
        o3002: { t: "Ambos" },
        o3003: { t: "Gradual" },
        o3008: { t: "Paciente refere embaçamento progressivo para leitura e acompanhamento de pressão intraocular." },
        o3017: { t: "Anti-HAS" },
        o3019: { t: "Betoptic" },
      },
      texto: null,
      origem: "easydoctor",
      status: "assinado",
      autorNome: "Dr. Robert Chen",
      autorCrm: "CRM-SP 118420",
      criadoEm: "2024-06-12T10:15:00Z",
      atualizadoEm: "2024-06-12T10:25:00Z",
      finalizadoEm: "2024-06-12T10:25:00Z",
      imutavel: true,
    },
    {
      id: "REG-MT-2024-60",
      pacienteId: "SYN-000001",
      pagina: "oft60",
      data: "2024-06-12",
      valores: {
        o6001: { t: "20-40" },
        o6002: { t: "20-50" },
        o6003: { t: "20-25" },
        o6004: { t: "20-25" },
        o6007: { t: "-1,25" },
        o6008: { t: "-0,50" },
        o6009: { t: "180" },
        o6010: { t: "-1,50" },
        o6011: { t: "-0,75" },
        o6012: { t: "175" },
        o6015: { t: "2,00" },
      },
      texto: null,
      origem: "easydoctor",
      status: "assinado",
      autorNome: "Dr. Robert Chen",
      autorCrm: "CRM-SP 118420",
      criadoEm: "2024-06-12T10:18:00Z",
      atualizadoEm: "2024-06-12T10:25:00Z",
      finalizadoEm: "2024-06-12T10:25:00Z",
      imutavel: true,
    },
    {
      id: "REG-MT-2024-40",
      pacienteId: "SYN-000001",
      pagina: "oft40",
      data: "2024-06-12",
      valores: {
        o4001: { t: "NDN" },
        o4003: { t: "NDN" },
        o4005: { t: "NDN" },
        o4007: { t: "Prof." },
        o4011: { t: "NDN" },
        o4013: { t: "Cat. Nuclear" },
        o4016: { t: "Escavação Suspeita" },
        o4020: { t: "Drusas duras" },
        o4002: { t: "NDN" },
        o4004: { t: "NDN" },
        o4006: { t: "NDN" },
        o4009: { t: "Prof." },
        o4012: { t: "NDN" },
        o4014: { t: "Cat. Nuclear" },
        o4017: { t: "Escavação Suspeita" },
        o4021: { t: "Drusas duras" },
        o4100: { n: 18 },
        o4110: { n: 19 },
      },
      texto: null,
      origem: "easydoctor",
      status: "assinado",
      autorNome: "Dr. Robert Chen",
      autorCrm: "CRM-SP 118420",
      criadoEm: "2024-06-12T10:20:00Z",
      atualizadoEm: "2024-06-12T10:25:00Z",
      finalizadoEm: "2024-06-12T10:25:00Z",
      imutavel: true,
    },
    {
      id: "REG-MT-2024-70",
      pacienteId: "SYN-000001",
      pagina: "oft70",
      data: "2024-06-12",
      valores: {
        o7001: { n: 18 },
        o7005: { t: "Aberto" },
        o7006: { t: "Aberto" },
        o7007: { t: "0,5" },
        o7008: { t: "Boa" },
        o7012: { n: 19 },
        o7029: { t: "Aberto" },
        o7015: { t: "Aberto" },
        o7016: { t: "0,6" },
        o7031: { t: "Estreita Temporalmente" },
      },
      texto: null,
      origem: "easydoctor",
      status: "assinado",
      autorNome: "Dr. Robert Chen",
      autorCrm: "CRM-SP 118420",
      criadoEm: "2024-06-12T10:22:00Z",
      atualizadoEm: "2024-06-12T10:25:00Z",
      finalizadoEm: "2024-06-12T10:25:00Z",
      imutavel: true,
    },
    {
      id: "REG-MT-2024-OCT",
      pacienteId: "SYN-000001",
      pagina: "oct01",
      data: "2024-06-12",
      valores: {
        oct025: { t: "Cirrus" },
        oct0550: { n: 84 },
        oct0560: { n: 102 },
        oct0580: { n: 108 },
        oct0650: { n: 79 },
        oct0660: { n: 96 },
        oct0680: { n: 98 },
        oct0800: { t: "Drusas duras maculares discretas AO; leve afilamento temporal inferior OE." },
      },
      texto: null,
      origem: "easydoctor",
      status: "assinado",
      autorNome: "Dr. Robert Chen",
      autorCrm: "CRM-SP 118420",
      criadoEm: "2024-06-12T10:24:00Z",
      atualizadoEm: "2024-06-12T10:25:00Z",
      finalizadoEm: "2024-06-12T10:25:00Z",
      imutavel: true,
    },
    {
      id: "REG-MT-2024-PAQ",
      pacienteId: "SYN-000001",
      pagina: "paq010",
      data: "2024-06-12",
      valores: {
        paq0040: { n: 538 },
        paq0540: { n: 534 },
      },
      texto: null,
      origem: "easydoctor",
      status: "assinado",
      autorNome: "Dr. Robert Chen",
      autorCrm: "CRM-SP 118420",
      criadoEm: "2024-06-12T10:24:00Z",
      atualizadoEm: "2024-06-12T10:25:00Z",
      finalizadoEm: "2024-06-12T10:25:00Z",
      imutavel: true,
    },

    // Michael Thompson - 2025-11-22 (Follow-up anterior — fonte de sugestões!)
    {
      id: "REG-MT-2025-60",
      pacienteId: "SYN-000001",
      pagina: "oft60",
      data: "2025-11-22",
      valores: {
        o6001: { t: "20-40" },
        o6002: { t: "20-50" },
        o6003: { t: "20-20" },
        o6004: { t: "20-25" },
        o6007: { t: "-1,25" },
        o6008: { t: "-0,50" },
        o6009: { t: "180" },
        o6010: { t: "-1,50" },
        o6011: { t: "-0,75" },
        o6012: { t: "175" },
        o6015: { t: "2,25" },
      },
      texto: null,
      origem: "easydoctor",
      status: "assinado",
      autorNome: "Dr. Robert Chen",
      autorCrm: "CRM-SP 118420",
      criadoEm: "2025-11-22T14:10:00Z",
      atualizadoEm: "2025-11-22T14:25:00Z",
      finalizadoEm: "2025-11-22T14:25:00Z",
      imutavel: true,
    },
    {
      id: "REG-MT-2025-40",
      pacienteId: "SYN-000001",
      pagina: "oft40",
      data: "2025-11-22",
      valores: {
        o4001: { t: "NDN" },
        o4003: { t: "NDN" },
        o4005: { t: "NDN" },
        o4007: { t: "Prof." },
        o4011: { t: "NDN" },
        o4013: { t: "Cat. Nuclear" },
        o4016: { t: "Escavação Suspeita" },
        o4020: { t: "Drusas duras" },
        o4002: { t: "NDN" },
        o4004: { t: "NDN" },
        o4006: { t: "NDN" },
        o4009: { t: "Prof." },
        o4012: { t: "NDN" },
        o4014: { t: "Cat. Nuclear" },
        o4017: { t: "Escavação Suspeita" },
        o4021: { t: "Drusas duras" },
        o4100: { n: 15 },
        o4110: { n: 16 },
      },
      texto: null,
      origem: "easydoctor",
      status: "assinado",
      autorNome: "Dr. Robert Chen",
      autorCrm: "CRM-SP 118420",
      criadoEm: "2025-11-22T14:15:00Z",
      atualizadoEm: "2025-11-22T14:25:00Z",
      finalizadoEm: "2025-11-22T14:25:00Z",
      imutavel: true,
    },
    {
      id: "REG-MT-2025-70",
      pacienteId: "SYN-000001",
      pagina: "oft70",
      data: "2025-11-22",
      valores: {
        o7001: { n: 15 },
        o7005: { t: "Aberto" },
        o7006: { t: "Aberto" },
        o7007: { t: "0,5" },
        o7008: { t: "Boa" },
        o7009: { t: "Xalatan" },
        o7012: { n: 16 },
        o7029: { t: "Aberto" },
        o7015: { t: "Aberto" },
        o7016: { t: "0,6" },
        o7031: { t: "Estreita Temporalmente" },
        o7018: { t: "Xalatan" },
      },
      texto: null,
      origem: "easydoctor",
      status: "assinado",
      autorNome: "Dr. Robert Chen",
      autorCrm: "CRM-SP 118420",
      criadoEm: "2025-11-22T14:18:00Z",
      atualizadoEm: "2025-11-22T14:25:00Z",
      finalizadoEm: "2025-11-22T14:25:00Z",
      imutavel: true,
    },
    {
      id: "REG-MT-2025-OCT",
      pacienteId: "SYN-000001",
      pagina: "oct01",
      data: "2025-11-22",
      valores: {
        oct025: { t: "Cirrus" },
        oct0550: { n: 83 },
        oct0560: { n: 101 },
        oct0580: { n: 106 },
        oct0650: { n: 78 },
        oct0660: { n: 95 },
        oct0680: { n: 96 },
        oct0800: { t: "Estabilidade da CFNR média em relação a 06/2024. Drusas maculares estáveis sem líquido sub-retiniano." },
      },
      texto: null,
      origem: "easydoctor",
      status: "assinado",
      autorNome: "Dr. Robert Chen",
      autorCrm: "CRM-SP 118420",
      criadoEm: "2025-11-22T14:20:00Z",
      atualizadoEm: "2025-11-22T14:25:00Z",
      finalizadoEm: "2025-11-22T14:25:00Z",
      imutavel: true,
    },
    {
      id: "REG-MT-2025-90",
      pacienteId: "SYN-000001",
      pagina: "oft90",
      data: "2025-11-22",
      valores: {
        x0010: { t: "GPAA" },
        x0012: { t: "DMRI seca" },
        x0080: { t: "Oculos pp e l" },
        x0030: { t: "Manter Latanoprosta 1 gt à noite AO. Luteína + zeaxantina VO." },
        x0060: { t: "HD OCT;CV autom." },
        x0090: { t: "180" },
      },
      texto: null,
      origem: "easydoctor",
      status: "assinado",
      autorNome: "Dr. Robert Chen",
      autorCrm: "CRM-SP 118420",
      criadoEm: "2025-11-22T14:22:00Z",
      atualizadoEm: "2025-11-22T14:25:00Z",
      finalizadoEm: "2025-11-22T14:25:00Z",
      imutavel: true,
    },
    {
      id: "REG-MT-2025-97",
      pacienteId: "SYN-000001",
      pagina: "oft97",
      data: "2025-11-22",
      valores: null,
      texto:
        "Paciente em uso regular de Latanoprosta 0,005% 1x à noite AO sem queixas de hiperemia ou desconforto. PIO controlada em 15/16 mmHg (paquimetria 538/534 µm). OCT de disco e mácula estáveis frente ao baseline de 2024. Mantida conduta e programado retorno semestral com novo OCT e Campimetria.",
      origem: "easydoctor",
      status: "assinado",
      autorNome: "Dr. Robert Chen",
      autorCrm: "CRM-SP 118420",
      criadoEm: "2025-11-22T14:24:00Z",
      atualizadoEm: "2025-11-22T14:25:00Z",
      finalizadoEm: "2025-11-22T14:25:00Z",
      imutavel: true,
    },

    // Michael Thompson - 2026-10-05 (Consulta anterior recente no Core)
    {
      id: "REG-MT-2026-40",
      pacienteId: "SYN-000001",
      pagina: "oft40",
      data: "2026-10-05",
      valores: {
        o4100: { n: 14 },
        o4110: { n: 15 },
        o4013: { t: "Cat. Nuclear" },
        o4014: { t: "Cat. Nuclear" },
      },
      texto: null,
      origem: "ocular-erp",
      status: "assinado",
      autorNome: "Dr. Robert Chen",
      autorCrm: "CRM-SP 118420",
      criadoEm: "2026-10-05T11:10:00Z",
      atualizadoEm: "2026-10-05T11:22:00Z",
      finalizadoEm: "2026-10-05T11:22:00Z",
      imutavel: true,
    },
    {
      id: "REG-MT-2026-OCT",
      pacienteId: "SYN-000001",
      pagina: "oct01",
      data: "2026-10-05",
      valores: {
        oct025: { t: "Cirrus" },
        oct0550: { n: 82 },
        oct0650: { n: 77 },
      },
      texto: null,
      origem: "ocular-erp",
      status: "assinado",
      autorNome: "Dr. Robert Chen",
      autorCrm: "CRM-SP 118420",
      criadoEm: "2026-10-05T11:15:00Z",
      atualizadoEm: "2026-10-05T11:22:00Z",
      finalizadoEm: "2026-10-05T11:22:00Z",
      imutavel: true,
    },

    // Sarah Williams (SYN-000002)
    {
      id: "REG-SW-2025-60",
      pacienteId: "SYN-000002",
      pagina: "oft60",
      data: "2025-10-14",
      valores: {
        o6003: { t: "20-30" },
        o6004: { t: "20-25" },
        o6007: { t: "+0,75" },
        o6010: { t: "+0,50" },
      },
      texto: null,
      origem: "easydoctor",
      status: "assinado",
      autorNome: "Dr. Robert Chen",
      autorCrm: "CRM-SP 118420",
      criadoEm: "2025-10-14T15:00:00Z",
      atualizadoEm: "2025-10-14T15:10:00Z",
      finalizadoEm: "2025-10-14T15:10:00Z",
      imutavel: true,
    },
    {
      id: "REG-SW-2025-40",
      pacienteId: "SYN-000002",
      pagina: "oft40",
      data: "2025-10-14",
      valores: {
        o4100: { n: 13 },
        o4110: { n: 14 },
        o4020: { t: "Drusas moles" },
        o4021: { t: "Reflexo dim." },
      },
      texto: null,
      origem: "easydoctor",
      status: "assinado",
      autorNome: "Dr. Robert Chen",
      autorCrm: "CRM-SP 118420",
      criadoEm: "2025-10-14T15:05:00Z",
      atualizadoEm: "2025-10-14T15:10:00Z",
      finalizadoEm: "2025-10-14T15:10:00Z",
      imutavel: true,
    },

    // Robert Miller (SYN-000003)
    {
      id: "REG-RM-2026-40",
      pacienteId: "SYN-000003",
      pagina: "oft40",
      data: "2026-09-18",
      valores: {
        o4100: { n: 16 },
        o4110: { n: 16 },
      },
      texto: null,
      origem: "easydoctor",
      status: "assinado",
      autorNome: "Dr. Robert Chen",
      autorCrm: "CRM-SP 118420",
      criadoEm: "2026-09-18T09:15:00Z",
      atualizadoEm: "2026-09-18T09:20:00Z",
      finalizadoEm: "2026-09-18T09:20:00Z",
      imutavel: true,
    },
  ];

  const cids: CidPaciente[] = [
    {
      id: "CID-MT-1",
      pacienteId: "SYN-000001",
      cid: "H40.1",
      descricao: "Glaucoma primário de ângulo aberto",
      olho: "AO",
      registradoEm: "2024-06-12",
      autorNome: "Dr. Robert Chen",
      origem: "easydoctor",
    },
    {
      id: "CID-MT-2",
      pacienteId: "SYN-000001",
      cid: "H35.3",
      descricao: "Degeneração macular relacionada à idade (drusas secas)",
      olho: "AO",
      registradoEm: "2024-06-12",
      autorNome: "Dr. Robert Chen",
      origem: "easydoctor",
    },
    {
      id: "CID-MT-3",
      pacienteId: "SYN-000001",
      cid: "H52.4",
      descricao: "Presbiopia",
      olho: "AO",
      registradoEm: "2025-11-22",
      autorNome: "Dr. Robert Chen",
      origem: "easydoctor",
    },
    {
      id: "CID-SW-1",
      pacienteId: "SYN-000002",
      cid: "H35.3",
      descricao: "Degeneração macular relacionada à idade (DMRI)",
      olho: "OD",
      registradoEm: "2025-10-14",
      autorNome: "Dr. Robert Chen",
      origem: "easydoctor",
    },
  ];

  const documentos: DocumentoClinicoEmitido[] = [
    {
      id: "DOC-MT-1",
      pacienteId: "SYN-000001",
      pacienteNome: pMichael.name,
      modeloCodigo: "OFT041",
      descricao: "Receita de Óculos (Prescrição anterior)",
      categoria: "Óculos",
      texto: `Lentes Corretoras — Para Longe e Perto (Multifocal)\n\nO.D.: Esf -1,25  Cil -0,50  Eixo 180°\nO.E.: Esf -1,50  Cil -0,75  Eixo 175°\nAdição para perto: +2,25 AO\n\nRetornar com os óculos para conferência se necessário.`,
      emitidoEm: "2025-11-22T14:24:00Z",
      autorNome: "Dr. Robert Chen",
      autorCrm: "CRM-SP 118420",
      origem: "easydoctor",
      imutavel: true,
    },
    {
      id: "DOC-MT-2",
      pacienteId: "SYN-000001",
      pacienteNome: pMichael.name,
      modeloCodigo: "OFT02",
      descricao: "Receita Medicação Tópica — Latanoprosta",
      categoria: "Receita",
      texto: `Uso Tópico Ocular — Ambos os Olhos\n\nLatanoprosta 0,005% colírio .......... 01 frasco\nInstilar 01 gota em cada olho à noite (22h). Uso contínuo.`,
      emitidoEm: "2025-11-22T14:25:00Z",
      autorNome: "Dr. Robert Chen",
      autorCrm: "CRM-SP 118420",
      origem: "easydoctor",
      imutavel: true,
    },
  ];

  return {
    agendamentos,
    bloqueios,
    registros,
    documentos,
    cids,
    extraPatients: [],
    chamadaAtual: null,
    consultaAtivaId: null,
  };
}

function loadState(): ClinicalWorkspaceState {
  if (typeof window === "undefined") return buildInitialState();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return buildInitialState();
    const parsed = JSON.parse(raw) as ClinicalWorkspaceState;
    if (!parsed || !Array.isArray(parsed.agendamentos)) return buildInitialState();
    return parsed;
  } catch {
    return buildInitialState();
  }
}

let state: ClinicalWorkspaceState = loadState();
const listeners = new Set<() => void>();

function saveAndEmit(next: ClinicalWorkspaceState) {
  state = next;
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore storage quota errors
    }
  }
  listeners.forEach((l) => l());
}

export function useClinicalWorkspaceStore(): ClinicalWorkspaceState {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => state
  );
}

export function resetDemoWorkspace() {
  if (typeof window !== "undefined") {
    window.localStorage.removeItem(STORAGE_KEY);
  }
  saveAndEmit(buildInitialState());
}

export function getAllSyntheticPatients(): Patient[] {
  const base = listDemoPatients({ page: 0, pageSize: 500 }).items;
  return [...state.extraPatients, ...base];
}

export function findSyntheticPatient(id: string): Patient | null {
  return state.extraPatients.find((p) => p.id === id) ?? getDemoPatient(id);
}

export function quickCreatePatient(input: {
  name: string;
  dob?: string;
  sex?: "M" | "F";
  phone?: string;
  email?: string;
  notes?: string;
}): Patient {
  const idx = state.extraPatients.length + 1;
  const id = `SYN-NEW-${String(idx).padStart(4, "0")}`;
  const mrn = `99${String(100000 + Math.floor(Math.random() * 899999)).slice(0, 6)}`;
  const now = nowIso();
  const patient: Patient = {
    id,
    organization_id: "00000000-0000-0000-0000-000000000001",
    name: input.name.trim(),
    dob: input.dob || null,
    sex: input.sex || null,
    status: "Novo",
    email: input.email || null,
    phone: input.phone || null,
    notes: input.notes || null,
    medical_record_number: mrn,
    exam_count: 0,
    last_exam: null,
    created_at: now,
    updated_at: now,
    provenance: "synthetic",
  };
  saveAndEmit({ ...state, extraPatients: [patient, ...state.extraPatients] });
  return patient;
}

export function confirmAppointment(id: string) {
  const now = nowIso();
  saveAndEmit({
    ...state,
    agendamentos: state.agendamentos.map((a) =>
      a.id === id ? { ...a, status: "confirmado", confirmadoEm: now } : a
    ),
  });
}

export function checkInAppointment(id: string) {
  const now = nowIso();
  saveAndEmit({
    ...state,
    agendamentos: state.agendamentos.map((a) =>
      a.id === id ? { ...a, status: "aguardando", checkInEm: a.checkInEm ?? now } : a
    ),
  });
}

export function callPatient(id: string) {
  const ag = state.agendamentos.find((a) => a.id === id);
  if (!ag) return;
  const now = nowIso();
  saveAndEmit({
    ...state,
    agendamentos: state.agendamentos.map((a) =>
      a.id === id ? { ...a, chamadoEm: now } : a
    ),
    chamadaAtual: {
      agendamentoId: ag.id,
      pacienteNome: ag.pacienteNome,
      salaNome: ag.salaNome,
      medicoNome: ag.medicoNome,
      chamadoEm: now,
    },
  });
}

export function clearCallBanner() {
  saveAndEmit({ ...state, chamadaAtual: null });
}

export function startConsultation(id: string) {
  const ag = state.agendamentos.find((a) => a.id === id);
  if (!ag) return;
  const now = nowIso();
  saveAndEmit({
    ...state,
    agendamentos: state.agendamentos.map((a) =>
      a.id === id
        ? {
            ...a,
            status: "em_atendimento",
            checkInEm: a.checkInEm ?? now,
            chamadoEm: a.chamadoEm ?? now,
            iniciadoEm: a.iniciadoEm ?? now,
          }
        : a
    ),
    consultaAtivaId: id,
  });
}

export function finishConsultation(id: string) {
  const now = nowIso();
  saveAndEmit({
    ...state,
    agendamentos: state.agendamentos.map((a) =>
      a.id === id
        ? { ...a, status: "atendido", finalizadoEm: now, legacySituacao: "3" }
        : a
    ),
    consultaAtivaId: state.consultaAtivaId === id ? null : state.consultaAtivaId,
  });
}

export function updateAppointmentStatus(id: string, status: OperationalStatus, motivo?: string) {
  const now = nowIso();
  saveAndEmit({
    ...state,
    agendamentos: state.agendamentos.map((a) =>
      a.id === id
        ? {
            ...a,
            status,
            motivoCancelamento: motivo ?? a.motivoCancelamento,
            finalizadoEm: status === "atendido" ? now : a.finalizadoEm,
            legacySituacao: status === "atendido" ? "3" : a.legacySituacao,
          }
        : a
    ),
  });
}

export function createAppointment(
  payload: Omit<AgendamentoClinico, "id" | "status"> & { status?: OperationalStatus }
): AgendamentoClinico {
  const id = `AG-${Date.now().toString().slice(-6)}`;
  const novo: AgendamentoClinico = {
    ...payload,
    id,
    status: payload.status ?? "agendado",
  };
  saveAndEmit({ ...state, agendamentos: [...state.agendamentos, novo] });
  return novo;
}

export function rescheduleAppointment(
  id: string,
  patch: Partial<Pick<AgendamentoClinico, "data" | "hora" | "duracaoMin" | "medicoNome" | "salaId" | "salaNome" | "equipamentoId" | "equipamentoNome" | "observacao">>
) {
  saveAndEmit({
    ...state,
    agendamentos: state.agendamentos.map((a) => (a.id === id ? { ...a, ...patch } : a)),
  });
}

export function createBlock(payload: Omit<BloqueioAgenda, "id" | "criadoPor">): BloqueioAgenda {
  const id = `BLK-${Date.now().toString().slice(-6)}`;
  const identity = getDemoIdentity();
  const block: BloqueioAgenda = {
    ...payload,
    id,
    criadoPor: identity.role === "recepcao" ? identity.receptionistName : identity.physicianName,
  };
  saveAndEmit({ ...state, bloqueios: [...state.bloqueios, block] });
  return block;
}

export function removeBlock(id: string) {
  saveAndEmit({
    ...state,
    bloqueios: state.bloqueios.filter((b) => b.id !== id),
  });
}

export function saveEhrDraft(params: {
  pacienteId: string;
  pagina: string;
  data: string;
  valores: Record<string, ValorCampo> | null;
  texto: string | null;
  confirmadosDeAnterior?: string[];
}): RegistroProntuario {
  const identity = getDemoIdentity();
  const now = nowIso();
  const existing = state.registros.find(
    (r) =>
      r.pacienteId === params.pacienteId &&
      r.pagina === params.pagina &&
      r.data === params.data &&
      !r.imutavel
  );

  if (existing) {
    const updated: RegistroProntuario = {
      ...existing,
      valores: params.valores,
      texto: params.texto,
      atualizadoEm: now,
      confirmadosDeAnterior: params.confirmadosDeAnterior ?? existing.confirmadosDeAnterior,
    };
    saveAndEmit({
      ...state,
      registros: state.registros.map((r) => (r.id === existing.id ? updated : r)),
    });
    return updated;
  }

  const created: RegistroProntuario = {
    id: `REG-${Date.now().toString().slice(-7)}`,
    pacienteId: params.pacienteId,
    pagina: params.pagina,
    data: params.data,
    valores: params.valores,
    texto: params.texto,
    origem: "ocular-erp",
    status: "rascunho",
    autorNome: identity.physicianName,
    autorCrm: identity.physicianCrm,
    criadoEm: now,
    atualizadoEm: now,
    finalizadoEm: null,
    imutavel: false,
    confirmadosDeAnterior: params.confirmadosDeAnterior,
  };
  saveAndEmit({ ...state, registros: [created, ...state.registros] });
  return created;
}

export function finalizeEhrRecord(params: {
  pacienteId: string;
  pagina: string;
  data: string;
  valores: Record<string, ValorCampo> | null;
  texto: string | null;
  confirmadosDeAnterior?: string[];
}): RegistroProntuario {
  const identity = getDemoIdentity();
  const now = nowIso();
  const draft = state.registros.find(
    (r) =>
      r.pacienteId === params.pacienteId &&
      r.pagina === params.pagina &&
      r.data === params.data &&
      !r.imutavel
  );

  const finalized: RegistroProntuario = {
    id: draft?.id ?? `REG-${Date.now().toString().slice(-7)}`,
    pacienteId: params.pacienteId,
    pagina: params.pagina,
    data: params.data,
    valores: params.valores,
    texto: params.texto,
    origem: "ocular-erp",
    status: "assinado",
    autorNome: identity.physicianName,
    autorCrm: identity.physicianCrm,
    criadoEm: draft?.criadoEm ?? now,
    atualizadoEm: now,
    finalizadoEm: now,
    imutavel: true,
    confirmadosDeAnterior: params.confirmadosDeAnterior,
  };

  const nextRegistros = draft
    ? state.registros.map((r) => (r.id === draft.id ? finalized : r))
    : [finalized, ...state.registros];

  saveAndEmit({ ...state, registros: nextRegistros });
  return finalized;
}

export function emitClinicalDocument(params: {
  pacienteId: string;
  pacienteNome: string;
  modeloCodigo: string | null;
  descricao: string;
  categoria: DocumentoClinicoEmitido["categoria"];
  texto: string;
}): DocumentoClinicoEmitido {
  const identity = getDemoIdentity();
  const doc: DocumentoClinicoEmitido = {
    id: `DOC-${Date.now().toString().slice(-7)}`,
    pacienteId: params.pacienteId,
    pacienteNome: params.pacienteNome,
    modeloCodigo: params.modeloCodigo,
    descricao: params.descricao,
    categoria: params.categoria,
    texto: params.texto,
    emitidoEm: nowIso(),
    autorNome: identity.physicianName,
    autorCrm: identity.physicianCrm,
    origem: "ocular-erp",
    imutavel: true,
  };
  saveAndEmit({ ...state, documentos: [doc, ...state.documentos] });
  return doc;
}

export function addPatientCid(params: {
  pacienteId: string;
  cid: string;
  descricao: string;
  olho?: "OD" | "OE" | "AO";
}): CidPaciente {
  const identity = getDemoIdentity();
  const entry: CidPaciente = {
    id: `CID-${Date.now().toString().slice(-7)}`,
    pacienteId: params.pacienteId,
    cid: params.cid,
    descricao: params.descricao,
    olho: params.olho ?? "AO",
    registradoEm: isoDia(new Date()),
    autorNome: identity.physicianName,
    origem: "ocular-erp",
  };
  saveAndEmit({ ...state, cids: [entry, ...state.cids] });
  return entry;
}

// ---------------------------------------------------------------------------
// Extração de séries OD / OE para gráficos de progressão na Ficha do Paciente
// ---------------------------------------------------------------------------
export type ClinicalMetricKey = "pio" | "av" | "cfnr" | "escavacao" | "paquimetria" | "cmt";

export interface ClinicalMetricDef {
  key: ClinicalMetricKey;
  label: string;
  fullName: string;
  unit: string;
  normalRange?: string;
  sources: { pagina: string; od: string; oe: string }[];
  tipo: "num" | "av";
}

export const CLINICAL_METRICS: ClinicalMetricDef[] = [
  {
    key: "pio",
    label: "PIO",
    fullName: "Pressão Intraocular (mmHg)",
    unit: "mmHg",
    normalRange: "10–21 mmHg",
    tipo: "num",
    sources: [
      { pagina: "oft40", od: "o4100", oe: "o4110" },
      { pagina: "oft70", od: "o7001", oe: "o7012" },
    ],
  },
  {
    key: "av",
    label: "AV c/c",
    fullName: "Acuidade Visual com Correção",
    unit: "",
    normalRange: "20/20 = 1,00",
    tipo: "av",
    sources: [{ pagina: "oft60", od: "o6003", oe: "o6004" }],
  },
  {
    key: "cfnr",
    label: "CFNR (OCT)",
    fullName: "Camada de Fibras Nervosas da Retina (µm)",
    unit: "µm",
    normalRange: "80–110 µm",
    tipo: "num",
    sources: [{ pagina: "oct01", od: "oct0550", oe: "oct0650" }],
  },
  {
    key: "escavacao",
    label: "Escavação",
    fullName: "Escavação do Nervo Óptico (E/D)",
    unit: "",
    tipo: "num",
    sources: [{ pagina: "oft70", od: "o7007", oe: "o7016" }],
  },
  {
    key: "paquimetria",
    label: "Paquimetria",
    fullName: "Espessura Corneana Central (µm)",
    unit: "µm",
    normalRange: "520–560 µm",
    tipo: "num",
    sources: [{ pagina: "paq010", od: "paq0040", oe: "paq0540" }],
  },
];

function parseNumericClinical(v: ValorCampo | undefined, tipo: "num" | "av"): number | null {
  if (!v) return null;
  if (typeof v.n === "number" && Number.isFinite(v.n)) return v.n;
  const s = String(v.t ?? v.v ?? "").trim();
  if (!s) return null;
  if (tipo === "av") {
    const snellen = /^20\s*[-/]\s*(\d{2,3})\b/.exec(s);
    if (snellen) return Math.round((20 / Number(snellen[1])) * 100) / 100;
  }
  const m = /^-?\d+(?:[.,]\d+)?/.exec(s.replace(/\s+/g, " "));
  if (!m) return null;
  const n = Number(m[0].replace(",", "."));
  return Number.isFinite(n) ? n : null;
}

export interface EyeProgressionPoint {
  date: string;
  od: number | null;
  oe: number | null;
}

export function extractPatientMetricSeries(
  registros: RegistroProntuario[],
  metric: ClinicalMetricDef
): EyeProgressionPoint[] {
  const byDate = new Map<string, EyeProgressionPoint>();
  for (const src of metric.sources) {
    for (const r of registros) {
      if (r.pagina !== src.pagina || !r.valores) continue;
      const od = parseNumericClinical(r.valores[src.od], metric.tipo);
      const oe = parseNumericClinical(r.valores[src.oe], metric.tipo);
      if (od == null && oe == null) continue;
      const prev = byDate.get(r.data) ?? { date: r.data, od: null, oe: null };
      if (prev.od == null) prev.od = od;
      if (prev.oe == null) prev.oe = oe;
      byDate.set(r.data, prev);
    }
  }
  return Array.from(byDate.values()).sort((a, b) => a.date.localeCompare(b.date));
}

/**
 * OCULAR — Second Opinion mock dataset (frontend only).
 *
 * Dados sintéticos de demonstração. Os pedidos referenciam pacientes reais do
 * dataset sintético (SYN-*) e os estudos enviados por tipo/lateralidade, de modo
 * que o detalhe consiga reconstruir os mesmos Clinical Media Objects do browser
 * clínico — sem inventar exames e sem tocar no backend.
 */

export type SecondOpinionStatus =
  | "Aguardando Consentimento"
  | "Aguardando Especialista"
  | "Em Análise"
  | "Parecer Emitido"
  | "Concluído";

export type SecondOpinionPriority = "routine" | "urgent";
export type SecondOpinionConsent = "obtained" | "pending";

/** Referência a um estudo enviado (tipo técnico + lateralidade). */
export interface SentStudyRef {
  examType: string;
  eye: string;
}

export interface SecondOpinionRequest {
  id: string;
  patientId: string;
  patient: string;
  specialty: string;
  specialistId: string;
  specialist: string;
  requestingPhysician: string;
  status: SecondOpinionStatus;
  priority: SecondOpinionPriority;
  reason: string;
  clinicalQuestion: string;
  history?: string;
  consent: SecondOpinionConsent;
  sentStudies: SentStudyRef[];
  value: number;
  /** Data de criação (ISO-8601). */
  createdAt: string;
  platformFeePct: number;
  parecer?: string;
  parecerDate?: string;
  consentExpiry?: string;
}

export const CURRENT_SPECIALIST = "Dr. Eduardo Vasconcelos";
export const CURRENT_PHYSICIAN = "Dra. Laura Costa";

export const secondOpinions: SecondOpinionRequest[] = [
  {
    id: "SO-2041",
    patientId: "SYN-000001",
    patient: "Michael Thompson",
    specialty: "Retina e Vítreo",
    specialistId: "SP-01",
    specialist: "Dr. Eduardo Vasconcelos",
    requestingPhysician: "Dra. Laura Costa",
    status: "Em Análise",
    priority: "urgent",
    reason: "Suspeita de progressão de degeneração macular em acompanhamento longitudinal.",
    clinicalQuestion:
      "Há sinais de conversão para forma neovascular que justifiquem anti-VEGF imediato?",
    history: "Acompanhamento há 2 anos. Comparativo de OCT entre nov/2025 e out/2026 disponível.",
    consent: "obtained",
    sentStudies: [
      { examType: "Macular OCT", eye: "OU" },
      { examType: "Fundus Photography", eye: "OU" },
    ],
    value: 850,
    createdAt: "2026-08-20T14:20:00.000Z",
    platformFeePct: 20,
    consentExpiry: "20/09/2026",
  },
  {
    id: "SO-2040",
    patientId: "SYN-000002",
    patient: "Sarah Williams",
    specialty: "Retina e Vítreo",
    specialistId: "SP-02",
    specialist: "Dra. Beatriz Montenegro",
    requestingPhysician: "Dr. Rafael Nunes",
    status: "Aguardando Especialista",
    priority: "routine",
    reason: "Edema macular persistente refratário ao tratamento atual.",
    clinicalQuestion: "Existe alternativa terapêutica diante da resposta parcial?",
    consent: "obtained",
    sentStudies: [
      { examType: "Macular OCT", eye: "OD" },
      { examType: "Fundus Photography", eye: "OS" },
    ],
    value: 1100,
    createdAt: "2026-08-19T10:05:00.000Z",
    platformFeePct: 20,
    consentExpiry: "19/09/2026",
  },
  {
    id: "SO-2039",
    patientId: "SYN-000003",
    patient: "Robert Miller",
    specialty: "Glaucoma",
    specialistId: "SP-03",
    specialist: "Dr. Henrique Tavares",
    requestingPhysician: "Dra. Laura Costa",
    status: "Parecer Emitido",
    priority: "routine",
    reason: "Defeito campimétrico com perda de camada de fibras nervosas em progressão.",
    clinicalQuestion: "Confirmar progressão glaucomatosa e ajustar a meta pressórica?",
    consent: "obtained",
    sentStudies: [
      { examType: "Optic Nerve OCT", eye: "OU" },
      { examType: "Visual Field", eye: "OU" },
    ],
    value: 900,
    createdAt: "2026-08-15T09:30:00.000Z",
    platformFeePct: 20,
    parecer:
      "O padrão de perda da camada de fibras nervosas e o defeito campimétrico são compatíveis com glaucoma primário de ângulo aberto em fase inicial. Sugiro manutenção da terapia hipotensora atual e reavaliação em 4 meses.",
    parecerDate: "2026-08-18T16:40:00.000Z",
    consentExpiry: "15/09/2026",
  },
  {
    id: "SO-2038",
    patientId: "SYN-000001",
    patient: "Michael Thompson",
    specialty: "Retina e Vítreo",
    specialistId: "SP-01",
    specialist: "Dr. Eduardo Vasconcelos",
    requestingPhysician: "Dr. Rafael Nunes",
    status: "Concluído",
    priority: "routine",
    reason: "Retinografia de acompanhamento — avaliação de estabilidade.",
    clinicalQuestion: "O quadro permanece estável em relação ao exame anterior?",
    consent: "obtained",
    sentStudies: [{ examType: "Fundus Photography", eye: "OU" }],
    value: 600,
    createdAt: "2026-08-08T11:15:00.000Z",
    platformFeePct: 20,
    parecer:
      "Sem sinais de retinopatia em atividade. Quadro hipertensivo leve controlado. Conduta conservadora mantida.",
    parecerDate: "2026-08-11T08:50:00.000Z",
    consentExpiry: "08/09/2026",
  },
  {
    id: "SO-2037",
    patientId: "SYN-000002",
    patient: "Sarah Williams",
    specialty: "Retina e Vítreo",
    specialistId: "SP-02",
    specialist: "Dra. Beatriz Montenegro",
    requestingPhysician: "Dra. Laura Costa",
    status: "Aguardando Consentimento",
    priority: "routine",
    reason: "Dúvida diagnóstica em lesão macular de aspecto atípico.",
    clinicalQuestion: "Correlacionar achados de OCT com a impressão clínica inicial.",
    consent: "pending",
    sentStudies: [{ examType: "Macular OCT", eye: "OD" }],
    value: 950,
    createdAt: "2026-08-21T15:00:00.000Z",
    platformFeePct: 20,
  },
];

// ─────────────────────────────────────────────────────────────
// Timeline de acompanhamento (derivada do status — nunca inventa backend)
// ─────────────────────────────────────────────────────────────
export type SecondOpinionStepKey =
  | "created"
  | "consent"
  | "sentToSpecialist"
  | "inReview"
  | "opinionIssued"
  | "completed";

export const SECOND_OPINION_STEPS: SecondOpinionStepKey[] = [
  "created",
  "consent",
  "sentToSpecialist",
  "inReview",
  "opinionIssued",
  "completed",
];

const STEP_PROGRESS: Record<SecondOpinionStatus, number> = {
  "Aguardando Consentimento": 1,
  "Aguardando Especialista": 2,
  "Em Análise": 3,
  "Parecer Emitido": 4,
  Concluído: 5,
};

export interface SecondOpinionStep {
  key: SecondOpinionStepKey;
  state: "done" | "current" | "pending";
}

/** Deriva o estado de cada etapa a partir do status atual. */
export function buildStatusTimeline(status: SecondOpinionStatus): SecondOpinionStep[] {
  const progress = STEP_PROGRESS[status];
  const lastIndex = SECOND_OPINION_STEPS.length - 1;
  return SECOND_OPINION_STEPS.map((key, index) => {
    if (progress >= lastIndex) return { key, state: "done" };
    if (index < progress) return { key, state: "done" };
    if (index === progress) return { key, state: "current" };
    return { key, state: "pending" };
  });
}

// ─────────────────────────────────────────────────────────────
// Specialists (dados demonstrativos — nenhum CRM real)
// ─────────────────────────────────────────────────────────────
export interface Specialist {
  id: string;
  name: string;
  crm: string;
  specialty: string;
  subspecialty: string;
  /** Instituição de referência (dado demonstrativo). */
  institution: string;
  rating: number;
  avgResponseTime: string;
  value: number;
}

export const specialists: Specialist[] = [
  {
    id: "SP-01",
    name: "Dr. Eduardo Vasconcelos",
    crm: "CRM-SP 112456",
    specialty: "Retina e Vítreo",
    subspecialty: "DMRI e doenças maculares",
    institution: "Instituto de Retina OCULAR",
    rating: 4.9,
    avgResponseTime: "36 h",
    value: 850,
  },
  {
    id: "SP-02",
    name: "Dra. Beatriz Montenegro",
    crm: "CRM-SP 137820",
    specialty: "Retina e Vítreo",
    subspecialty: "Doenças vasculares da retina",
    institution: "Clínica VitreoCentral",
    rating: 4.8,
    avgResponseTime: "48 h",
    value: 1100,
  },
  {
    id: "SP-03",
    name: "Dr. Henrique Tavares",
    crm: "CRM-MG 74521",
    specialty: "Glaucoma",
    subspecialty: "Neuropatia óptica glaucomatosa",
    institution: "Centro Ocular Glaucoma",
    rating: 4.7,
    avgResponseTime: "24 h",
    value: 700,
  },
  {
    id: "SP-04",
    name: "Dra. Patrícia Nogueira",
    crm: "CRM-RJ 98712",
    specialty: "Uveítes",
    subspecialty: "Doenças inflamatórias oculares",
    institution: "Instituto de Uveítes OCULAR",
    rating: 4.6,
    avgResponseTime: "72 h",
    value: 900,
  },
];
export type OperationalStatus =
  | "agendado"
  | "confirmado"
  | "aguardando"
  | "em_atendimento"
  | "atendido"
  | "cancelado"
  | "falta";

export interface AgendamentoClinico {
  id: string;
  data: string; // YYYY-MM-DD
  hora: string; // HH:MM
  duracaoMin: number;
  pacienteId: string;
  pacienteNome: string;
  pacienteMrn: string;
  pacienteTelefone?: string;
  medicoNome: string;
  salaId: string;
  salaNome: string;
  equipamentoId?: string | null;
  equipamentoNome?: string | null;
  procedimento: string;
  convenio: string;
  status: OperationalStatus;
  encaixe?: boolean;
  confirmadoEm?: string | null;
  checkInEm?: string | null;
  chamadoEm?: string | null;
  iniciadoEm?: string | null;
  finalizadoEm?: string | null;
  motivoCancelamento?: string | null;
  observacao?: string | null;
  /** Referência opcional de código legado EasyDoctor (apenas '3' possui significado confirmado). */
  legacySituacao?: "3" | null;
}

export interface BloqueioAgenda {
  id: string;
  data: string; // YYYY-MM-DD
  horaInicio: string; // HH:MM
  horaFim: string; // HH:MM
  escopo: "medico" | "sala" | "equipamento";
  recursoNome: string;
  motivo: string;
  criadoPor: string;
}

export const STATUS_OPERACIONAL: Record<
  OperationalStatus,
  { rotulo: string; curto: string; classe: string; badge: string; ponto: string; ordemFila: number }
> = {
  em_atendimento: {
    rotulo: "Em atendimento",
    curto: "Atendendo",
    classe: "bg-accent-50 border-accent-400 text-accent-900",
    badge: "bg-accent-100 text-accent-800",
    ponto: "bg-accent-500",
    ordemFila: 0,
  },
  aguardando: {
    rotulo: "Check-in · Aguardando",
    curto: "Aguardando",
    classe: "bg-amber-50 border-amber-400 text-amber-950 dark:bg-amber-950/60 dark:border-amber-500/50 dark:text-amber-100",
    badge: "bg-amber-100 text-amber-800 dark:bg-amber-900/60 dark:text-amber-200",
    ponto: "bg-amber-500",
    ordemFila: 1,
  },
  confirmado: {
    rotulo: "Confirmado",
    curto: "Confirmado",
    classe: "bg-primary-50 border-primary-300 text-primary-900",
    badge: "bg-primary-100 text-primary-800",
    ponto: "bg-primary-500",
    ordemFila: 2,
  },
  agendado: {
    rotulo: "Agendado",
    curto: "Agendado",
    classe: "bg-background-50 border-background-300 text-foreground-800",
    badge: "bg-background-200 text-foreground-700",
    ponto: "bg-foreground-400",
    ordemFila: 3,
  },
  atendido: {
    rotulo: "Atendido",
    curto: "Atendido",
    classe: "bg-emerald-50 border-emerald-300 text-emerald-900 dark:bg-emerald-950/40 dark:border-emerald-500/50 dark:text-emerald-100",
    badge: "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/50 dark:text-emerald-200",
    ponto: "bg-emerald-500",
    ordemFila: 4,
  },
  cancelado: {
    rotulo: "Cancelado",
    curto: "Cancelado",
    classe: "bg-background-100 border-background-200 text-foreground-400 line-through opacity-65",
    badge: "bg-background-200 text-foreground-500",
    ponto: "bg-foreground-300",
    ordemFila: 5,
  },
  falta: {
    rotulo: "Falta",
    curto: "Falta",
    classe: "bg-rose-50/70 border-rose-200 text-rose-700 opacity-75 dark:bg-rose-950/30 dark:border-rose-700/40 dark:text-rose-200",
    badge: "bg-rose-100 text-rose-800 dark:bg-rose-900/50 dark:text-rose-200",
    ponto: "bg-rose-500",
    ordemFila: 6,
  },
};

const pad = (n: number) => String(n).padStart(2, "0");

export function isoDia(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function deIso(iso: string): Date {
  const [a, m, d] = iso.split("-").map(Number);
  return new Date(a, m - 1, d);
}

export function somarDias(iso: string, n: number): string {
  const d = deIso(iso);
  d.setDate(d.getDate() + n);
  return isoDia(d);
}

export function inicioSemana(iso: string): string {
  const d = deIso(iso);
  const dow = (d.getDay() + 6) % 7;
  return somarDias(iso, -dow);
}

export function gradeMes(iso: string): string[] {
  const d = deIso(iso);
  const first = new Date(d.getFullYear(), d.getMonth(), 1);
  const start = inicioSemana(isoDia(first));
  return Array.from({ length: 42 }, (_, i) => somarDias(start, i));
}

const MESES = [
  "janeiro", "fevereiro", "março", "abril", "maio", "junho",
  "julho", "agosto", "setembro", "outubro", "novembro", "dezembro",
];
const DIAS = ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"];

export const nomeDiaSemana = (iso: string) => DIAS[deIso(iso).getDay()];

export function rotuloPeriodo(dias: string[], modo?: "dia" | "semana" | "mes"): string {
  if (modo === "mes" && dias.length > 0) {
    const mid = deIso(dias[Math.min(15, dias.length - 1)]);
    return `${MESES[mid.getMonth()][0].toUpperCase()}${MESES[mid.getMonth()].slice(1)} de ${mid.getFullYear()}`;
  }
  const a = deIso(dias[0]);
  const b = deIso(dias[dias.length - 1]);
  if (dias.length === 1) return `${a.getDate()} de ${MESES[a.getMonth()]} de ${a.getFullYear()}`;
  if (a.getMonth() === b.getMonth()) return `${a.getDate()} – ${b.getDate()} de ${MESES[a.getMonth()]} de ${a.getFullYear()}`;
  return `${a.getDate()} de ${MESES[a.getMonth()].slice(0, 3)}. – ${b.getDate()} de ${MESES[b.getMonth()].slice(0, 3)}. de ${b.getFullYear()}`;
}

export function minutosDeHora(hora: string | null | undefined): number | null {
  const m = /^(\d{1,2}):(\d{2})/.exec(hora ?? "");
  return m ? Number(m[1]) * 60 + Number(m[2]) : null;
}

export function horaDeMinutos(min: number): string {
  const h = Math.floor(min / 60);
  const m = min % 60;
  return `${pad(h)}:${pad(m)}`;
}

export function faixaHorasAgenda(itens: AgendamentoClinico[]): { inicio: number; fim: number } {
  let inicio = 7;
  let fim = 19;
  for (const i of itens) {
    const m = minutosDeHora(i.hora);
    if (m == null) continue;
    inicio = Math.min(inicio, Math.floor(m / 60));
    fim = Math.max(fim, Math.floor((m + i.duracaoMin) / 60) + 1);
  }
  return { inicio, fim: Math.min(22, fim) };
}

export function layoutDia(
  itens: AgendamentoClinico[]
): { item: AgendamentoClinico; inicio: number; duracao: number; coluna: number; colunas: number }[] {
  const comHora = itens
    .map((item) => ({ item, inicio: minutosDeHora(item.hora), duracao: Math.max(15, item.duracaoMin || 20) }))
    .filter((x): x is { item: AgendamentoClinico; inicio: number; duracao: number } => x.inicio != null)
    .sort((a, b) => a.inicio - b.inicio || a.item.pacienteNome.localeCompare(b.item.pacienteNome));

  const out: { item: AgendamentoClinico; inicio: number; duracao: number; coluna: number; colunas: number }[] = [];
  let grupo: typeof out = [];
  let fimGrupo = -1;

  const fechar = () => {
    const n = Math.max(1, ...grupo.map((g) => g.coluna + 1));
    grupo.forEach((g) => { g.colunas = n; });
    out.push(...grupo);
    grupo = [];
  };

  for (const x of comHora) {
    if (grupo.length && x.inicio >= fimGrupo) {
      fechar();
      fimGrupo = -1;
    }
    const ocupadas = new Set(grupo.filter((g) => g.inicio + g.duracao > x.inicio).map((g) => g.coluna));
    let c = 0;
    while (ocupadas.has(c)) c++;
    grupo.push({ item: x.item, inicio: x.inicio, duracao: x.duracao, coluna: c, colunas: 1 });
    fimGrupo = Math.max(fimGrupo, x.inicio + x.duracao);
  }
  if (grupo.length) fechar();
  return out;
}

export interface ConflitoAgenda {
  tipo: "medico" | "sala" | "equipamento" | "paciente" | "bloqueio";
  mensagem: string;
}

export function detectarConflitos(
  candidato: {
    id?: string;
    data: string;
    hora: string;
    duracaoMin: number;
    medicoNome: string;
    salaNome: string;
    equipamentoNome?: string | null;
    pacienteId: string;
  },
  agendamentos: AgendamentoClinico[],
  bloqueios: BloqueioAgenda[]
): ConflitoAgenda[] {
  const conflitos: ConflitoAgenda[] = [];
  const ini = minutosDeHora(candidato.hora);
  if (ini == null) return conflitos;
  const fim = ini + Math.max(10, candidato.duracaoMin);

  const sobrepoe = (aIni: number, aFim: number) => ini < aFim && fim > aIni;

  for (const b of bloqueios) {
    if (b.data !== candidato.data) continue;
    const bIni = minutosDeHora(b.horaInicio);
    const bFim = minutosDeHora(b.horaFim);
    if (bIni == null || bFim == null || !sobrepoe(bIni, bFim)) continue;
    if (
      (b.escopo === "medico" && b.recursoNome === candidato.medicoNome) ||
      (b.escopo === "sala" && b.recursoNome === candidato.salaNome) ||
      (b.escopo === "equipamento" && candidato.equipamentoNome && b.recursoNome === candidato.equipamentoNome)
    ) {
      conflitos.push({
        tipo: "bloqueio",
        mensagem: `Bloqueio (${b.recursoNome}, ${b.horaInicio}–${b.horaFim}): ${b.motivo}`,
      });
    }
  }

  for (const a of agendamentos) {
    if (a.id === candidato.id) continue;
    if (a.data !== candidato.data) continue;
    if (a.status === "cancelado" || a.status === "falta") continue;
    const aIni = minutosDeHora(a.hora);
    if (aIni == null) continue;
    const aFim = aIni + Math.max(10, a.duracaoMin);
    if (!sobrepoe(aIni, aFim)) continue;

    if (a.medicoNome === candidato.medicoNome) {
      conflitos.push({
        tipo: "medico",
        mensagem: `${a.medicoNome} já possui "${a.pacienteNome}" às ${a.hora}`,
      });
    }
    if (a.salaNome === candidato.salaNome) {
      conflitos.push({
        tipo: "sala",
        mensagem: `${a.salaNome} ocupada por ${a.pacienteNome} às ${a.hora}`,
      });
    }
    if (candidato.equipamentoNome && a.equipamentoNome === candidato.equipamentoNome) {
      conflitos.push({
        tipo: "equipamento",
        mensagem: `${a.equipamentoNome} reservado para ${a.pacienteNome} às ${a.hora}`,
      });
    }
    if (a.pacienteId === candidato.pacienteId) {
      conflitos.push({
        tipo: "paciente",
        mensagem: `Paciente já agendado no mesmo horário (${a.hora} · ${a.procedimento})`,
      });
    }
  }

  return conflitos;
}

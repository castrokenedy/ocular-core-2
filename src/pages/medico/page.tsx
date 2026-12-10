import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import PageHeader from "@/components/feature/PageHeader";
import Card, { CardHeader } from "@/components/base/Card";
import { DEMO_PHYSICIANS, useDemoSession } from "@/config/demoSession";
import {
  STATUS_OPERACIONAL,
  gradeMes,
  inicioSemana,
  isoDia,
  minutosDeHora,
  rotuloPeriodo,
  somarDias,
  type AgendamentoClinico,
} from "@/lib/agendaEngine";
import {
  callPatient,
  clearCallBanner,
  finishConsultation,
  startConsultation,
  updateAppointmentStatus,
  useClinicalWorkspaceStore,
} from "@/mocks/synthetic/clinicalWorkspaceStore";
import AgendaCalendarGrid, { type AgendaViewMode } from "./components/AgendaCalendarGrid";
import { prontuarioErpHabilitado } from "./prontuarios/erp";

function elapsedMinutes(iso: string | null | undefined, nowMs: number): number {
  if (!iso) return 0;
  const ms = new Date(iso).getTime();
  if (!Number.isFinite(ms)) return 0;
  return Math.max(0, Math.floor((nowMs - ms) / 60_000));
}

function initials(name: string): string {
  const parts = name.trim().split(/\s+/);
  return ((parts[0]?.[0] ?? "") + (parts.length > 1 ? parts[parts.length - 1][0] : "")).toUpperCase() || "P";
}

export default function MedicalPortalPage() {
  const navigate = useNavigate();
  const demo = useDemoSession();
  const store = useClinicalWorkspaceStore();

  const hoje = isoDia(new Date());
  const [anchorDate, setAnchorDate] = useState(hoje);
  const [viewMode, setViewMode] = useState<AgendaViewMode>("lista");
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [selectedAg, setSelectedAg] = useState<AgendamentoClinico | null>(null);

  // Atualiza contadores de espera e consulta em tempo real simulado a cada 15s
  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 15_000);
    return () => window.clearInterval(id);
  }, []);

  const activePhysician = demo.physicianName;

  const doctorAppointments = useMemo(
    () => store.agendamentos.filter((a) => a.medicoNome === activePhysician),
    [store.agendamentos, activePhysician]
  );

  const doctorBlocks = useMemo(
    () =>
      store.bloqueios.filter(
        (b) => b.escopo === "medico" && b.recursoNome === activePhysician
      ),
    [store.bloqueios, activePhysician]
  );

  const dayQueue = useMemo(() => {
    return doctorAppointments
      .filter((a) => a.data === anchorDate)
      .sort((a, b) => {
        const oa = STATUS_OPERACIONAL[a.status].ordemFila;
        const ob = STATUS_OPERACIONAL[b.status].ordemFila;
        if (oa !== ob && (a.status === "em_atendimento" || b.status === "em_atendimento")) return oa - ob;
        return (minutosDeHora(a.hora) ?? 9999) - (minutosDeHora(b.hora) ?? 9999);
      });
  }, [doctorAppointments, anchorDate]);

  // Fila ativa priorizada: Em atendimento -> Check-in (ordem de chegada) -> Confirmado/Agendado
  const activeQueue = useMemo(() => {
    return doctorAppointments
      .filter((a) => a.data === hoje && a.status !== "cancelado" && a.status !== "falta")
      .sort((a, b) => {
        const oa = STATUS_OPERACIONAL[a.status].ordemFila;
        const ob = STATUS_OPERACIONAL[b.status].ordemFila;
        if (oa !== ob) return oa - ob;
        if (a.status === "aguardando" && b.status === "aguardando") {
          return (a.checkInEm ?? a.hora).localeCompare(b.checkInEm ?? b.hora);
        }
        return (minutosDeHora(a.hora) ?? 9999) - (minutosDeHora(b.hora) ?? 9999);
      });
  }, [doctorAppointments, hoje]);

  const inConsultation = activeQueue.find((a) => a.status === "em_atendimento") ?? null;
  const waitingList = activeQueue.filter((a) => a.status === "aguardando");
  const nextPatient =
    waitingList[0] ??
    activeQueue.find((a) => a.status === "confirmado" || a.status === "agendado") ??
    null;

  const stats = useMemo(() => {
    const todayAll = doctorAppointments.filter((a) => a.data === hoje && a.status !== "cancelado");
    return {
      aguardando: todayAll.filter((a) => a.status === "aguardando").length,
      emAtendimento: todayAll.filter((a) => a.status === "em_atendimento").length,
      atendidos: todayAll.filter((a) => a.status === "atendido").length,
      total: todayAll.length,
    };
  }, [doctorAppointments, hoje]);

  const periodDays = useMemo(() => {
    if (viewMode === "mes") return gradeMes(anchorDate);
    if (viewMode === "semana") {
      const start = inicioSemana(anchorDate);
      return Array.from({ length: 6 }, (_, i) => somarDias(start, i));
    }
    return [anchorDate];
  }, [anchorDate, viewMode]);

  const stepDays = viewMode === "mes" ? 30 : viewMode === "semana" ? 7 : 1;

  const openEhr = (ag: AgendamentoClinico, startNow = false) => {
    if (startNow && ag.status !== "em_atendimento" && ag.status !== "atendido") {
      startConsultation(ag.id);
    }
    navigate(`/patients/${ag.pacienteId}?tab=ehr&ag=${ag.id}`);
  };

  const openRecord = (ag: AgendamentoClinico) => {
    navigate(`/patients/${ag.pacienteId}`);
  };

  const callAndStart = (ag: AgendamentoClinico) => {
    callPatient(ag.id);
    startConsultation(ag.id);
    navigate(`/patients/${ag.pacienteId}?tab=ehr&ag=${ag.id}`);
  };

  return (
    <div className="mx-auto max-w-[1600px]">
      <PageHeader
        crumbs={[{ label: "Clínico" }, { label: "Portal Médico" }]}
        title="Portal Médico"
        subtitle={`${activePhysician} · ${demo.physicianCrm} · ${rotuloPeriodo(periodDays, viewMode === "mes" ? "mes" : undefined)}`}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {prontuarioErpHabilitado && (
              <Link to="/medico/prontuarios" className="rounded-md bg-primary-600 px-3 py-2 text-xs font-semibold text-white hover:bg-primary-700">
                Prontuários do ERP
              </Link>
            )}
            <select
              aria-label="Médico em atendimento"
              value={activePhysician}
              onChange={(e) => demo.setPhysician(e.target.value)}
              className="rounded-md border border-background-200 bg-background-50 px-3 py-2 text-xs font-semibold text-foreground-800 focus:border-primary-400 focus:outline-none"
            >
              {DEMO_PHYSICIANS.map((p) => (
                <option key={p.name} value={p.name}>
                  {p.name} ({p.specialty})
                </option>
              ))}
            </select>
            <Link
              to="/recepcao"
              className="inline-flex items-center gap-1.5 rounded-md border border-background-200 bg-background-50 px-3 py-2 text-xs font-semibold text-foreground-700 hover:bg-background-100"
            >
              <i className="ri-calendar-schedule-line text-primary-600" />
              Ir para Recepção
            </Link>
          </div>
        }
      />

      {/* Painel de Chamada Ativa */}
      {store.chamadaAtual && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-primary-300 bg-primary-50 px-4 py-2.5 text-sm">
          <div className="flex items-center gap-2.5">
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-primary-500 text-white">
              <i className="ri-volume-up-line text-sm" />
            </span>
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-primary-700">
                Chamada em painel ·{" "}
              </span>
              <span className="font-semibold text-foreground-950">{store.chamadaAtual.pacienteNome}</span>
              <span className="ml-2 text-xs text-foreground-600">
                → {store.chamadaAtual.salaNome} ({store.chamadaAtual.medicoNome})
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={clearCallBanner}
            className="rounded px-2 py-1 text-xs font-medium text-foreground-500 hover:bg-background-100"
          >
            Dispensar
          </button>
        </div>
      )}

      {/* Cockpit Superior: Atendimento Atual / Próximo Paciente + KPIs compactos */}
      <div className="mb-4 grid grid-cols-1 gap-3 xl:grid-cols-12">
        {/* Em atendimento ou Próximo */}
        <div className="xl:col-span-7">
          {inConsultation ? (
            <div className="flex h-full flex-col justify-between gap-3 rounded-lg border border-accent-300 bg-background-50 p-4 sm:flex-row sm:items-center">
              <div className="flex min-w-0 items-center gap-3.5">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-accent-500 font-heading text-sm font-bold text-white">
                  {initials(inConsultation.pacienteNome)}
                </span>
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="inline-flex items-center gap-1 rounded-full bg-accent-100 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-accent-800">
                      <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-accent-600" />
                      Em atendimento · {elapsedMinutes(inConsultation.iniciadoEm, nowMs)} min
                    </span>
                    <span className="text-xs font-mono text-foreground-400">
                      {inConsultation.hora} · {inConsultation.salaNome}
                    </span>
                  </div>
                  <p className="mt-1 truncate font-heading text-base font-bold text-foreground-950">
                    {inConsultation.pacienteNome}
                  </p>
                  <p className="truncate text-xs text-foreground-500">
                    MRN {inConsultation.pacienteMrn} · {inConsultation.procedimento} · {inConsultation.convenio}
                  </p>
                </div>
              </div>
              <div className="flex shrink-0 flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => openEhr(inConsultation, false)}
                  className="inline-flex items-center gap-1.5 rounded-md bg-primary-500 px-3.5 py-2 text-xs font-semibold text-white hover:bg-primary-600"
                >
                  <i className="ri-file-edit-line" /> Prontuário
                </button>
                <button
                  type="button"
                  onClick={() => finishConsultation(inConsultation.id)}
                  className="inline-flex items-center gap-1.5 rounded-md border border-emerald-300 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-800 hover:bg-emerald-100"
                >
                  <i className="ri-check-double-line" /> Concluir
                </button>
              </div>
            </div>
          ) : nextPatient ? (
            <div className="flex h-full flex-col justify-between gap-3 rounded-lg border border-primary-300 bg-background-50 p-4 sm:flex-row sm:items-center">
              <div className="flex min-w-0 items-center gap-3.5">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-primary-500 font-heading text-sm font-bold text-white">
                  {initials(nextPatient.pacienteNome)}
                </span>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-amber-800">
                      {nextPatient.status === "aguardando"
                        ? `Próximo · ${elapsedMinutes(nextPatient.checkInEm, nowMs)} min em espera`
                        : "Próximo agendado"}
                    </span>
                    <span className="text-xs font-mono text-foreground-500">
                      {nextPatient.hora} · {nextPatient.salaNome}
                    </span>
                  </div>
                  <p className="mt-1 truncate font-heading text-base font-bold text-foreground-950">
                    {nextPatient.pacienteNome}
                  </p>
                  <p className="truncate text-xs text-foreground-500">
                    MRN {nextPatient.pacienteMrn} · {nextPatient.procedimento} · {nextPatient.convenio}
                  </p>
                </div>
              </div>
              <div className="flex shrink-0 flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => callPatient(nextPatient.id)}
                  className="inline-flex items-center gap-1.5 rounded-md border border-background-200 bg-background-50 px-3 py-2 text-xs font-semibold text-foreground-700 hover:bg-background-100"
                >
                  <i className="ri-volume-up-line text-primary-600" /> Chamar
                </button>
                <button
                  type="button"
                  onClick={() => callAndStart(nextPatient)}
                  className="inline-flex items-center gap-1.5 rounded-md bg-primary-500 px-3.5 py-2 text-xs font-semibold text-white hover:bg-primary-600"
                >
                  <i className="ri-play-circle-line" /> Iniciar Atendimento
                </button>
              </div>
            </div>
          ) : (
            <div className="flex h-full items-center gap-3 rounded-lg border border-background-200 bg-background-50 p-4">
              <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-100 text-emerald-700">
                <i className="ri-checkbox-circle-line text-lg" />
              </span>
              <div>
                <p className="text-sm font-semibold text-foreground-900">Fila de hoje concluída</p>
                <p className="text-xs text-foreground-500">Nenhum paciente aguardando no momento.</p>
              </div>
            </div>
          )}
        </div>

        {/* 4 indicadores operacionais compactos (2x2 em xl para evitar truncamento) */}
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 xl:col-span-5 xl:grid-cols-2">
          {[
            { label: "Check-in / Espera", val: stats.aguardando, icon: "ri-time-line", tone: "bg-amber-100 text-amber-700" },
            { label: "Em atendimento", val: stats.emAtendimento, icon: "ri-stethoscope-line", tone: "bg-accent-100 text-accent-700" },
            { label: "Atendidos hoje", val: stats.atendidos, icon: "ri-check-double-line", tone: "bg-emerald-100 text-emerald-700" },
            { label: "Total do dia", val: stats.total, icon: "ri-calendar-event-line", tone: "bg-primary-100 text-primary-700" },
          ].map((k) => (
            <div
              key={k.label}
              className="flex items-center gap-2.5 rounded-lg border border-background-200 bg-background-50 px-3.5 py-3"
            >
              <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${k.tone}`}>
                <i className={`${k.icon} text-base`} />
              </span>
              <div className="min-w-0">
                <p className="truncate text-[10px] font-semibold uppercase tracking-wider text-foreground-400">
                  {k.label}
                </p>
                <p className="font-heading text-lg font-bold leading-tight text-foreground-950">{k.val}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Área principal: Agenda (Dia / Semana / Mês / Lista) + Fila em Tempo Real */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        {/* Coluna Agenda */}
        <div className="xl:col-span-8">
          <Card>
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-background-200 px-4 py-3">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setAnchorDate(somarDias(anchorDate, -stepDays))}
                  className="flex h-8 w-8 items-center justify-center rounded-md border border-background-200 text-foreground-600 hover:bg-background-100"
                  aria-label="Período anterior"
                >
                  <i className="ri-arrow-left-s-line" />
                </button>
                <button
                  type="button"
                  onClick={() => setAnchorDate(hoje)}
                  className="h-8 rounded-md border border-background-200 px-3 text-xs font-semibold text-foreground-700 hover:bg-background-100"
                >
                  Hoje
                </button>
                <button
                  type="button"
                  onClick={() => setAnchorDate(somarDias(anchorDate, stepDays))}
                  className="flex h-8 w-8 items-center justify-center rounded-md border border-background-200 text-foreground-600 hover:bg-background-100"
                  aria-label="Próximo período"
                >
                  <i className="ri-arrow-right-s-line" />
                </button>
                <span className="ml-2 text-xs font-semibold text-foreground-700">
                  {rotuloPeriodo(periodDays, viewMode === "mes" ? "mes" : undefined)}
                </span>
              </div>

              <div className="inline-flex rounded-md border border-background-200 bg-background-100 p-0.5">
                {(
                  [
                    { key: "lista", label: "Lista do Dia" },
                    { key: "dia", label: "Dia" },
                    { key: "semana", label: "Semana" },
                    { key: "mes", label: "Mês" },
                  ] as const
                ).map((m) => (
                  <button
                    key={m.key}
                    type="button"
                    onClick={() => setViewMode(m.key)}
                    className={`rounded px-3 py-1 text-xs font-semibold transition-colors ${
                      viewMode === m.key
                        ? "bg-background-50 text-primary-700 shadow-sm"
                        : "text-foreground-500 hover:text-foreground-800"
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="p-3">
              {viewMode === "lista" ? (
                dayQueue.length === 0 ? (
                  <div className="py-12 text-center">
                    <i className="ri-calendar-line text-3xl text-foreground-300" />
                    <p className="mt-2 text-sm text-foreground-500">Sem consultas agendadas para este dia.</p>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full table-fixed text-left text-sm">
                      <thead>
                        <tr className="border-b border-background-200 text-[11px] font-semibold uppercase tracking-wider text-foreground-400">
                          <th className="w-[56px] px-2 py-2.5">Hora</th>
                          <th className="w-[24%] px-2 py-2.5">Paciente</th>
                          <th className="hidden w-[26%] px-2 py-2.5 md:table-cell">Procedimento / Convênio</th>
                          <th className="hidden w-[18%] px-2 py-2.5 sm:table-cell">Sala / Eq.</th>
                          <th className="w-[104px] px-2 py-2.5">Situação</th>
                          <th className="w-[152px] px-2 py-2.5 text-right">Ações</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-background-100">
                        {dayQueue.map((ag) => {
                          const st = STATUS_OPERACIONAL[ag.status];
                          const wait = ag.status === "aguardando" ? elapsedMinutes(ag.checkInEm, nowMs) : null;
                          return (
                            <tr
                              key={ag.id}
                              className={`transition-colors hover:bg-background-100/60 ${
                                ag.status === "em_atendimento" ? "bg-accent-50/40" : ""
                              }`}
                            >
                              <td className="whitespace-nowrap px-2 py-2.5 font-mono text-xs font-bold text-foreground-900">
                                {ag.hora}
                                {ag.encaixe && (
                                  <span className="ml-1 rounded bg-amber-100 px-1 py-0.5 text-[9px] font-bold text-amber-800">
                                    ENC
                                  </span>
                                )}
                              </td>
                              <td className="px-2 py-2.5">
                                <button
                                  type="button"
                                  onClick={() => openRecord(ag)}
                                  className="block w-full truncate text-left text-xs font-semibold text-foreground-950 hover:text-primary-600"
                                >
                                  {ag.pacienteNome}
                                </button>
                                <p className="truncate font-mono text-[10px] text-foreground-400">MRN {ag.pacienteMrn}</p>
                              </td>
                              <td className="hidden px-2 py-2.5 md:table-cell">
                                <p className="truncate text-xs font-medium text-foreground-800">{ag.procedimento}</p>
                                <p className="truncate text-[11px] text-foreground-400">{ag.convenio}</p>
                              </td>
                              <td className="hidden px-2 py-2.5 sm:table-cell">
                                <p className="truncate text-xs text-foreground-700">{ag.salaNome}</p>
                                {ag.equipamentoNome && (
                                  <p className="truncate text-[10px] text-primary-600">{ag.equipamentoNome}</p>
                                )}
                              </td>
                              <td className="px-2 py-2.5">
                                <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold ${st.badge}`}>
                                  <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${st.ponto}`} />
                                  <span className="truncate">{st.curto}{wait != null ? ` · ${wait}m` : ""}</span>
                                </span>
                              </td>
                              <td className="whitespace-nowrap px-2 py-2.5 text-right">
                                <div className="inline-flex items-center gap-1">
                                  {(ag.status === "aguardando" || ag.status === "confirmado" || ag.status === "agendado") && (
                                    <button
                                      type="button"
                                      onClick={() => callPatient(ag.id)}
                                      title="Chamar paciente"
                                      className="rounded border border-background-200 px-1.5 py-1 text-xs font-medium text-foreground-600 hover:bg-background-100"
                                    >
                                      <i className="ri-volume-up-line" />
                                    </button>
                                  )}
                                  <button
                                    type="button"
                                    onClick={() => openRecord(ag)}
                                    title="Abrir Ficha do Paciente"
                                    className="rounded border border-background-200 px-2 py-1 text-[11px] font-medium text-foreground-700 hover:bg-background-100"
                                  >
                                    Ficha
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => openEhr(ag, ag.status === "aguardando" || ag.status === "confirmado")}
                                    className="rounded bg-primary-500 px-2 py-1 text-[11px] font-semibold text-white hover:bg-primary-600"
                                  >
                                    Prontuário
                                  </button>
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )
              ) : (
                <AgendaCalendarGrid
                  mode={viewMode}
                  anchorDate={anchorDate}
                  items={doctorAppointments}
                  blocks={doctorBlocks}
                  onSelectDate={(d) => {
                    setAnchorDate(d);
                    if (viewMode === "mes") setViewMode("dia");
                  }}
                  onSelectAppointment={(ag) => setSelectedAg(ag)}
                />
              )}
            </div>
          </Card>
        </div>

        {/* Coluna Fila em Tempo Real */}
        <div className="xl:col-span-4">
          <Card className="flex h-full flex-col">
            <CardHeader
              title={
                <span className="flex items-center gap-2">
                  <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-500" />
                  Fila de Atendimento (Hoje)
                </span>
              }
              subtitle="Sincronizada em tempo real com a Recepção"
              action={
                nextPatient && !inConsultation ? (
                  <button
                    type="button"
                    onClick={() => callAndStart(nextPatient)}
                    className="rounded-md bg-primary-500 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-primary-600"
                  >
                    Chamar próximo
                  </button>
                ) : null
              }
            />
            <div className="flex-1 divide-y divide-background-100 overflow-y-auto max-h-[560px]">
              {activeQueue.length === 0 ? (
                <div className="p-8 text-center text-xs text-foreground-500">
                  Nenhum paciente na fila de hoje.
                </div>
              ) : (
                activeQueue.map((ag, idx) => {
                  const st = STATUS_OPERACIONAL[ag.status];
                  const waitMin = ag.status === "aguardando" ? elapsedMinutes(ag.checkInEm, nowMs) : null;
                  const consultMin = ag.status === "em_atendimento" ? elapsedMinutes(ag.iniciadoEm, nowMs) : null;
                  return (
                    <div
                      key={ag.id}
                      className={`px-4 py-3 transition-colors ${
                        ag.status === "em_atendimento"
                          ? "bg-accent-50/50"
                          : ag.status === "aguardando"
                            ? "bg-amber-50/30"
                            : ""
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <span className="mt-0.5 w-5 text-center font-mono text-[11px] font-semibold text-foreground-400">
                          {idx + 1}
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <button
                              type="button"
                              onClick={() => openRecord(ag)}
                              className="truncate text-left text-sm font-semibold text-foreground-950 hover:text-primary-600"
                            >
                              {ag.pacienteNome}
                            </button>
                            <span className="shrink-0 font-mono text-xs font-bold text-foreground-700">
                              {ag.hora}
                            </span>
                          </div>
                          <p className="mt-0.5 truncate text-xs text-foreground-500">
                            {ag.procedimento} · {ag.convenio}
                          </p>
                          {ag.observacao && (
                            <p className="mt-1 line-clamp-1 text-[11px] italic text-foreground-500">
                              “{ag.observacao}”
                            </p>
                          )}
                          <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                            <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold ${st.badge}`}>
                              <span className={`h-1.5 w-1.5 rounded-full ${st.ponto}`} />
                              {st.curto}
                              {waitMin != null && ` · ${waitMin} min espera`}
                              {consultMin != null && ` · ${consultMin} min`}
                            </span>
                            <div className="flex items-center gap-1">
                              {ag.status === "aguardando" && (
                                <button
                                  type="button"
                                  onClick={() => callAndStart(ag)}
                                  className="rounded bg-primary-500 px-2 py-1 text-[11px] font-semibold text-white hover:bg-primary-600"
                                >
                                  Atender
                                </button>
                              )}
                              {ag.status === "em_atendimento" && (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => openEhr(ag, false)}
                                    className="rounded bg-accent-600 px-2 py-1 text-[11px] font-semibold text-white hover:bg-accent-700"
                                  >
                                    Prontuário
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => finishConsultation(ag.id)}
                                    className="rounded border border-emerald-300 px-2 py-1 text-[11px] font-semibold text-emerald-700 hover:bg-emerald-50"
                                  >
                                    Finalizar
                                  </button>
                                </>
                              )}
                              {(ag.status === "confirmado" || ag.status === "agendado" || ag.status === "atendido") && (
                                <button
                                  type="button"
                                  onClick={() => openRecord(ag)}
                                  className="rounded border border-background-200 px-2 py-1 text-[11px] font-medium text-foreground-700 hover:bg-background-100"
                                >
                                  Abrir Ficha
                                </button>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
            <div className="border-t border-background-200 bg-background-100/50 px-4 py-2.5 text-[11px] text-foreground-500">
              Nota EasyDoctor: apenas <code className="font-mono">pcon.Situacao = '3'</code> (Atendido) possui significado confirmado; os códigos legados 0/1/2/4 aguardam validação clínica.
            </div>
          </Card>
        </div>
      </div>

      {/* Modal rápido ao clicar em um bloco no calendário Dia/Semana/Mês */}
      {selectedAg && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-foreground-950/40 p-4"
          onClick={() => setSelectedAg(null)}
        >
          <div
            className="w-full max-w-md rounded-xl border border-background-200 bg-background-50 p-5 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-primary-600">
                  {selectedAg.data.split("-").reverse().join("/")} às {selectedAg.hora} · {selectedAg.salaNome}
                </p>
                <h3 className="mt-1 font-heading text-lg font-bold text-foreground-950">
                  {selectedAg.pacienteNome}
                </h3>
                <p className="text-xs text-foreground-500">
                  MRN {selectedAg.pacienteMrn} · {selectedAg.procedimento} · {selectedAg.convenio}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedAg(null)}
                className="rounded p-1 text-foreground-400 hover:bg-background-100"
              >
                <i className="ri-close-line text-lg" />
              </button>
            </div>
            {selectedAg.observacao && (
              <p className="mt-3 rounded-md bg-background-100 px-3 py-2 text-xs text-foreground-700">
                {selectedAg.observacao}
              </p>
            )}
            <div className="mt-4 flex flex-wrap justify-end gap-2">
              {selectedAg.status !== "atendido" && selectedAg.status !== "cancelado" && (
                <button
                  type="button"
                  onClick={() => {
                    updateAppointmentStatus(selectedAg.id, "falta");
                    setSelectedAg(null);
                  }}
                  className="rounded-md border border-rose-200 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-50"
                >
                  Marcar falta
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  openRecord(selectedAg);
                  setSelectedAg(null);
                }}
                className="rounded-md border border-background-200 px-3 py-1.5 text-xs font-semibold text-foreground-700 hover:bg-background-100"
              >
                Ficha do Paciente
              </button>
              <button
                type="button"
                onClick={() => {
                  callAndStart(selectedAg);
                  setSelectedAg(null);
                }}
                className="rounded-md bg-primary-500 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-primary-600"
              >
                Atender e Abrir Prontuário
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

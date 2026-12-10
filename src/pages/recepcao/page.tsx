import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import PageHeader from "@/components/feature/PageHeader";
import Card, { CardHeader } from "@/components/base/Card";
import { DEMO_PHYSICIANS } from "@/config/demoSession";
import {
  STATUS_OPERACIONAL,
  isoDia,
  minutosDeHora,
  rotuloPeriodo,
  somarDias,
  type AgendamentoClinico,
  type OperationalStatus,
} from "@/lib/agendaEngine";
import {
  CONVENIOS_SINTETICOS,
  EQUIPAMENTOS_AGENDA,
  SALAS_CLINICAS,
  checkInAppointment,
  confirmAppointment,
  removeBlock,
  updateAppointmentStatus,
  useClinicalWorkspaceStore,
} from "@/mocks/synthetic/clinicalWorkspaceStore";
import BookingModal from "./components/BookingModal";
import BlockModal from "./components/BlockModal";

type ResourceAxis = "medico" | "sala" | "equipamento" | "lista";

const SLOTS = Array.from({ length: 22 }, (_, i) => {
  const totalMin = 8 * 60 + i * 30;
  const h = String(Math.floor(totalMin / 60)).padStart(2, "0");
  const m = String(totalMin % 60).padStart(2, "0");
  return `${h}:${m}`;
});

export default function ReceptionCentralPage() {
  const store = useClinicalWorkspaceStore();
  const hoje = isoDia(new Date());

  const [selectedDate, setSelectedDate] = useState(hoje);
  const [axis, setAxis] = useState<ResourceAxis>("medico");
  const [search, setSearch] = useState("");
  const [filterConvenio, setFilterConvenio] = useState("todos");
  const [filterStatus, setFilterStatus] = useState<"todos" | OperationalStatus>("todos");
  const [toast, setToast] = useState<string | null>(null);

  const [bookingState, setBookingState] = useState<{
    open: boolean;
    editing?: AgendamentoClinico | null;
    defaults?: {
      data?: string;
      hora?: string;
      medicoNome?: string;
      salaNome?: string;
      equipamentoNome?: string | null;
      encaixe?: boolean;
    };
  }>({ open: false });

  const [blockOpen, setBlockOpen] = useState(false);
  const [selectedAppointment, setSelectedAppointment] = useState<AgendamentoClinico | null>(null);

  const notify = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 3200);
  };

  const dayAppointments = useMemo(() => {
    const q = search.trim().toLowerCase();
    return store.agendamentos
      .filter((a) => a.data === selectedDate)
      .filter((a) => filterConvenio === "todos" || a.convenio === filterConvenio)
      .filter((a) => filterStatus === "todos" || a.status === filterStatus)
      .filter(
        (a) =>
          !q ||
          a.pacienteNome.toLowerCase().includes(q) ||
          a.pacienteMrn.toLowerCase().includes(q) ||
          a.procedimento.toLowerCase().includes(q)
      )
      .sort((a, b) => (minutosDeHora(a.hora) ?? 9999) - (minutosDeHora(b.hora) ?? 9999));
  }, [store.agendamentos, selectedDate, filterConvenio, filterStatus, search]);

  const dayBlocks = useMemo(
    () => store.bloqueios.filter((b) => b.data === selectedDate),
    [store.bloqueios, selectedDate]
  );

  const stats = useMemo(() => {
    const allDay = store.agendamentos.filter((a) => a.data === selectedDate);
    return {
      total: allDay.filter((a) => a.status !== "cancelado").length,
      confirmados: allDay.filter((a) => a.status === "confirmado").length,
      aguardando: allDay.filter((a) => a.status === "aguardando").length,
      emAtendimento: allDay.filter((a) => a.status === "em_atendimento").length,
      atendidos: allDay.filter((a) => a.status === "atendido").length,
    };
  }, [store.agendamentos, selectedDate]);

  const columns = useMemo(() => {
    if (axis === "medico") {
      return DEMO_PHYSICIANS.map((m) => ({
        key: m.name,
        title: m.name,
        subtitle: `${m.specialty} · ${m.sala}`,
        matchAg: (a: AgendamentoClinico) => a.medicoNome === m.name,
        matchBlk: (b: { escopo: string; recursoNome: string }) => b.escopo === "medico" && b.recursoNome === m.name,
        defaultProps: { medicoNome: m.name, salaNome: m.sala },
      }));
    }
    if (axis === "sala") {
      return SALAS_CLINICAS.map((s) => ({
        key: s.nome,
        title: s.nome,
        subtitle: s.tipo,
        matchAg: (a: AgendamentoClinico) => a.salaNome === s.nome,
        matchBlk: (b: { escopo: string; recursoNome: string }) => b.escopo === "sala" && b.recursoNome === s.nome,
        defaultProps: { salaNome: s.nome },
      }));
    }
    return EQUIPAMENTOS_AGENDA.map((eq) => ({
      key: eq.nome,
      title: eq.nome,
      subtitle: eq.modalidade,
      matchAg: (a: AgendamentoClinico) => a.equipamentoNome === eq.nome,
      matchBlk: (b: { escopo: string; recursoNome: string }) => b.escopo === "equipamento" && b.recursoNome === eq.nome,
      defaultProps: { equipamentoNome: eq.nome },
    }));
  }, [axis]);

  const matchesSlot = (horaAg: string, slot: string) => {
    const mAg = minutosDeHora(horaAg);
    const mSlot = minutosDeHora(slot);
    if (mAg == null || mSlot == null) return false;
    return mAg >= mSlot && mAg < mSlot + 30;
  };

  const blockCoversSlot = (ini: string, fim: string, slot: string) => {
    const mIni = minutosDeHora(ini);
    const mFim = minutosDeHora(fim);
    const mSlot = minutosDeHora(slot);
    if (mIni == null || mFim == null || mSlot == null) return false;
    return mSlot >= mIni && mSlot < mFim;
  };

  return (
    <div className="mx-auto max-w-[1600px]">
      <PageHeader
        crumbs={[{ label: "Clínico" }, { label: "Central da Recepção" }]}
        title="Central da Recepção"
        subtitle={`Agenda multiprofissional · ${rotuloPeriodo([selectedDate])} · Integração ao vivo com a fila médica`}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setBlockOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-md border border-background-200 bg-background-50 px-3 py-2 text-xs font-semibold text-foreground-700 hover:bg-background-100"
            >
              <i className="ri-lock-line" /> Bloquear Horário
            </button>
            <button
              type="button"
              onClick={() =>
                setBookingState({
                  open: true,
                  defaults: { data: selectedDate, hora: "10:00", encaixe: true },
                })
              }
              className="inline-flex items-center gap-1.5 rounded-md border border-amber-300 bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-900 hover:bg-amber-100"
            >
              <i className="ri-flashlight-line" /> Novo Encaixe
            </button>
            <button
              type="button"
              onClick={() =>
                setBookingState({
                  open: true,
                  defaults: { data: selectedDate, hora: "09:00" },
                })
              }
              className="inline-flex items-center gap-1.5 rounded-md bg-primary-500 px-3.5 py-2 text-xs font-semibold text-white hover:bg-primary-600"
            >
              <i className="ri-calendar-event-line" /> Novo Agendamento
            </button>
          </div>
        }
      />

      {toast && (
        <div className="mb-4 flex items-center justify-between rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-medium text-emerald-800">
          <span>
            <i className="ri-checkbox-circle-line mr-1.5 text-sm" />
            {toast}
          </span>
          <button type="button" onClick={() => setToast(null)} className="text-emerald-700">
            <i className="ri-close-line" />
          </button>
        </div>
      )}

      {/* Faixa de KPIs operacionais do dia */}
      <div className="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-5">
        {[
          { label: "Agendamentos do dia", val: stats.total, icon: "ri-calendar-check-line", tone: "bg-primary-100 text-primary-700" },
          { label: "Confirmados", val: stats.confirmados, icon: "ri-check-line", tone: "bg-primary-50 text-primary-600" },
          { label: "Check-in (Fila médica)", val: stats.aguardando, icon: "ri-user-received-line", tone: "bg-amber-100 text-amber-700" },
          { label: "Em consultório", val: stats.emAtendimento, icon: "ri-stethoscope-line", tone: "bg-accent-100 text-accent-700" },
          { label: "Atendidos", val: stats.atendidos, icon: "ri-check-double-line", tone: "bg-emerald-100 text-emerald-700" },
        ].map((k) => (
          <div
            key={k.label}
            className="flex items-center gap-3 rounded-lg border border-background-200 bg-background-50 px-3.5 py-2.5"
          >
            <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-md ${k.tone}`}>
              <i className={k.icon} />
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

      {/* Controles de Data, Eixo (Médico / Sala / Equipamento / Lista) e Filtros */}
      <Card className="mb-4">
        <div className="flex flex-wrap items-center justify-between gap-3 p-3">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setSelectedDate(somarDias(selectedDate, -1))}
              className="flex h-8 w-8 items-center justify-center rounded-md border border-background-200 text-foreground-600 hover:bg-background-100"
              aria-label="Dia anterior"
            >
              <i className="ri-arrow-left-s-line" />
            </button>
            <input
              type="date"
              aria-label="Data da agenda"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="h-8 rounded-md border border-background-200 bg-background-50 px-2.5 text-xs font-semibold text-foreground-800"
            />
            <button
              type="button"
              onClick={() => setSelectedDate(hoje)}
              className="h-8 rounded-md border border-background-200 px-3 text-xs font-semibold text-foreground-700 hover:bg-background-100"
            >
              Hoje
            </button>
            <button
              type="button"
              onClick={() => setSelectedDate(somarDias(selectedDate, 1))}
              className="flex h-8 w-8 items-center justify-center rounded-md border border-background-200 text-foreground-600 hover:bg-background-100"
              aria-label="Próximo dia"
            >
              <i className="ri-arrow-right-s-line" />
            </button>
          </div>

          <div className="inline-flex rounded-md border border-background-200 bg-background-100 p-0.5">
            {(
              [
                { k: "medico", label: "Por Médico", icon: "ri-stethoscope-line" },
                { k: "sala", label: "Por Sala", icon: "ri-door-open-line" },
                { k: "equipamento", label: "Por Equipamento", icon: "ri-scan-2-line" },
                { k: "lista", label: "Lista & Check-in", icon: "ri-list-check-2" },
              ] as const
            ).map((opt) => (
              <button
                key={opt.k}
                type="button"
                onClick={() => setAxis(opt.k)}
                className={`inline-flex items-center gap-1 rounded px-2.5 py-1 text-xs font-semibold transition-colors ${
                  axis === opt.k
                    ? "bg-background-50 text-primary-700 shadow-sm"
                    : "text-foreground-500 hover:text-foreground-800"
                }`}
              >
                <i className={opt.icon} />
                {opt.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <i className="ri-search-line absolute left-2.5 top-1/2 -translate-y-1/2 text-xs text-foreground-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Buscar paciente ou MRN…"
                className="h-8 w-44 rounded-md border border-background-200 bg-background-50 pl-7 pr-2 text-xs"
              />
            </div>
            <select
              aria-label="Filtrar convênio"
              value={filterConvenio}
              onChange={(e) => setFilterConvenio(e.target.value)}
              className="h-8 rounded-md border border-background-200 bg-background-50 px-2 text-xs"
            >
              <option value="todos">Todos convênios</option>
              {CONVENIOS_SINTETICOS.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            <select
              aria-label="Filtrar situação"
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value as "todos" | OperationalStatus)}
              className="h-8 rounded-md border border-background-200 bg-background-50 px-2 text-xs"
            >
              <option value="todos">Todas situações</option>
              {(Object.keys(STATUS_OPERACIONAL) as OperationalStatus[]).map((st) => (
                <option key={st} value={st}>
                  {STATUS_OPERACIONAL[st].rotulo}
                </option>
              ))}
            </select>
          </div>
        </div>
      </Card>

      {/* Bloqueios ativos do dia */}
      {dayBlocks.length > 0 && (
        <div className="mb-4 flex flex-wrap items-center gap-2 rounded-lg border border-background-200 bg-background-50 px-4 py-2 text-xs">
          <span className="font-semibold text-foreground-600">
            <i className="ri-lock-2-line mr-1" /> Bloqueios em {selectedDate.split("-").reverse().join("/")}:
          </span>
          {dayBlocks.map((b) => (
            <span
              key={b.id}
              className="inline-flex items-center gap-1.5 rounded-full border border-background-300 bg-background-100 px-2.5 py-0.5 text-[11px] text-foreground-700"
            >
              <strong>{b.recursoNome}</strong> ({b.horaInicio}–{b.horaFim}): {b.motivo}
              <button
                type="button"
                onClick={() => {
                  removeBlock(b.id);
                  notify(`Bloqueio de ${b.recursoNome} removido.`);
                }}
                className="ml-1 text-foreground-400 hover:text-rose-600"
                title="Remover bloqueio"
              >
                ×
              </button>
            </span>
          ))}
        </div>
      )}

      {/* Visão Matriz Multiprofissional ou Lista */}
      {axis === "lista" ? (
        <Card>
          <CardHeader
            title="Lista Operacional do Dia & Check-in"
            subtitle={`${dayAppointments.length} atendimento(s) filtrado(s)`}
            action={
              <Link
                to="/medico"
                className="inline-flex items-center gap-1 text-xs font-semibold text-primary-600 hover:underline"
              >
                Ver Fila no Portal Médico <i className="ri-arrow-right-line" />
              </Link>
            }
          />
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-background-200 bg-background-100/50 text-[11px] font-semibold uppercase tracking-wider text-foreground-500">
                  <th className="px-4 py-2.5">Hora</th>
                  <th className="px-4 py-2.5">Paciente</th>
                  <th className="px-4 py-2.5">Médico / Sala / Equip.</th>
                  <th className="px-4 py-2.5">Procedimento / Convênio</th>
                  <th className="px-4 py-2.5">Situação</th>
                  <th className="px-4 py-2.5 text-right">Operações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-background-100">
                {dayAppointments.map((ag) => {
                  const st = STATUS_OPERACIONAL[ag.status];
                  return (
                    <tr key={ag.id} className="hover:bg-background-100/50">
                      <td className="whitespace-nowrap px-4 py-2.5 font-mono font-bold text-foreground-900">
                        {ag.hora}
                        {ag.encaixe && (
                          <span className="ml-1.5 rounded bg-amber-100 px-1 py-0.5 text-[9px] font-bold text-amber-800">
                            ENC
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-2.5">
                        <Link to={`/patients/${ag.pacienteId}`} className="font-semibold text-foreground-950 hover:text-primary-600">
                          {ag.pacienteNome}
                        </Link>
                        <p className="font-mono text-[10px] text-foreground-400">
                          MRN {ag.pacienteMrn} {ag.pacienteTelefone ? `· ${ag.pacienteTelefone}` : ""}
                        </p>
                      </td>
                      <td className="px-4 py-2.5">
                        <p className="font-medium text-foreground-800">{ag.medicoNome}</p>
                        <p className="text-[11px] text-foreground-500">
                          {ag.salaNome} {ag.equipamentoNome ? `· ${ag.equipamentoNome}` : ""}
                        </p>
                      </td>
                      <td className="px-4 py-2.5">
                        <p className="font-medium text-foreground-800">{ag.procedimento}</p>
                        <p className="text-[11px] text-foreground-400">{ag.convenio}</p>
                      </td>
                      <td className="px-4 py-2.5">
                        <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${st.badge}`}>
                          <span className={`h-1.5 w-1.5 rounded-full ${st.ponto}`} />
                          {st.rotulo}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-4 py-2.5 text-right">
                        <div className="inline-flex items-center gap-1">
                          {ag.status === "agendado" && (
                            <button
                              type="button"
                              onClick={() => {
                                confirmAppointment(ag.id);
                                notify(`Presença confirmada para ${ag.pacienteNome}.`);
                              }}
                              className="rounded border border-primary-300 bg-primary-50 px-2.5 py-1 text-[11px] font-semibold text-primary-700 hover:bg-primary-100"
                            >
                              Confirmar
                            </button>
                          )}
                          {(ag.status === "agendado" || ag.status === "confirmado") && (
                            <button
                              type="button"
                              onClick={() => {
                                checkInAppointment(ag.id);
                                notify(`Check-in realizado! ${ag.pacienteNome} entrou na fila de ${ag.medicoNome}.`);
                              }}
                              className="rounded bg-amber-500 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-amber-600"
                            >
                              Check-in
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => setSelectedAppointment(ag)}
                            className="rounded border border-background-200 px-2 py-1 text-[11px] font-medium text-foreground-600 hover:bg-background-100"
                          >
                            Gerenciar
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <div className="min-w-[820px]">
              {/* Cabeçalho das colunas de recurso */}
              <div
                className="grid border-b border-background-200 bg-background-100/60"
                style={{ gridTemplateColumns: `72px repeat(${columns.length}, minmax(180px, 1fr))` }}
              >
                <div className="px-3 py-3 text-center text-[11px] font-semibold uppercase tracking-wider text-foreground-400">
                  Hora
                </div>
                {columns.map((col) => {
                  const count = dayAppointments.filter(
                    (a) => col.matchAg(a) && a.status !== "cancelado"
                  ).length;
                  return (
                    <div key={col.key} className="border-l border-background-200 px-3 py-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <p className="truncate text-xs font-bold text-foreground-950">{col.title}</p>
                        <span className="rounded bg-background-200 px-1.5 py-0.5 text-[10px] font-semibold text-foreground-700">
                          {count}
                        </span>
                      </div>
                      <p className="truncate text-[10px] text-foreground-500">{col.subtitle}</p>
                    </div>
                  );
                })}
              </div>

              {/* Linhas de horário (08:00 - 18:30) */}
              <div className="max-h-[600px] divide-y divide-background-100 overflow-y-auto">
                {SLOTS.map((slot) => (
                  <div
                    key={slot}
                    className="grid"
                    style={{ gridTemplateColumns: `72px repeat(${columns.length}, minmax(180px, 1fr))` }}
                  >
                    <div className="flex items-start justify-center bg-background-100/30 py-2 font-mono text-[11px] font-semibold text-foreground-500">
                      {slot}
                    </div>
                    {columns.map((col) => {
                      const slotAgs = dayAppointments.filter(
                        (a) => col.matchAg(a) && matchesSlot(a.hora, slot)
                      );
                      const slotBlocks = dayBlocks.filter(
                        (b) => col.matchBlk(b) && blockCoversSlot(b.horaInicio, b.horaFim, slot)
                      );

                      return (
                        <div
                          key={`${col.key}-${slot}`}
                          className="group relative min-h-[54px] border-l border-background-100 p-1 transition-colors hover:bg-background-100/40"
                        >
                          {slotBlocks.map((b) => (
                            <div
                              key={b.id}
                              className="mb-1 flex items-center gap-1 rounded border border-dashed border-background-300 bg-background-200/60 px-2 py-1 text-[10px] font-medium text-foreground-600"
                            >
                              <i className="ri-lock-2-line shrink-0" />
                              <span className="truncate">{b.motivo}</span>
                            </div>
                          ))}

                          {slotAgs.map((ag) => {
                            const st = STATUS_OPERACIONAL[ag.status];
                            return (
                              <div
                                key={ag.id}
                                onClick={() => setSelectedAppointment(ag)}
                                className={`mb-1 cursor-pointer rounded border-l-[3px] px-2 py-1 text-[11px] shadow-sm transition hover:shadow ${st.classe}`}
                              >
                                <div className="flex items-center justify-between gap-1">
                                  <span className="truncate font-bold">
                                    {ag.hora} · {ag.pacienteNome}
                                  </span>
                                  {ag.encaixe && (
                                    <span className="shrink-0 rounded bg-amber-200 px-1 text-[9px] font-bold text-amber-950">
                                      ENC
                                    </span>
                                  )}
                                </div>
                                <p className="truncate text-[10px] opacity-80">
                                  {ag.procedimento} · {ag.convenio}
                                </p>
                                {(ag.status === "agendado" || ag.status === "confirmado") && (
                                  <div className="mt-1 flex gap-1" onClick={(e) => e.stopPropagation()}>
                                    {ag.status === "agendado" && (
                                      <button
                                        type="button"
                                        onClick={() => {
                                          confirmAppointment(ag.id);
                                          notify(`Confirmado: ${ag.pacienteNome}`);
                                        }}
                                        className="rounded bg-background-50/90 px-1.5 py-0.5 text-[9px] font-bold text-primary-700 hover:bg-white"
                                      >
                                        Confirmar
                                      </button>
                                    )}
                                    <button
                                      type="button"
                                      onClick={() => {
                                        checkInAppointment(ag.id);
                                        notify(`Check-in enviado para fila de ${ag.medicoNome}: ${ag.pacienteNome}`);
                                      }}
                                      className="rounded bg-amber-500 px-1.5 py-0.5 text-[9px] font-bold text-white hover:bg-amber-600"
                                    >
                                      Check-in
                                    </button>
                                  </div>
                                )}
                              </div>
                            );
                          })}

                          {slotAgs.length === 0 && slotBlocks.length === 0 && (
                            <button
                              type="button"
                              onClick={() =>
                                setBookingState({
                                  open: true,
                                  defaults: {
                                    data: selectedDate,
                                    hora: slot,
                                    ...col.defaultProps,
                                  },
                                })
                              }
                              className="flex h-full w-full items-center justify-center rounded text-[10px] font-medium text-primary-600 opacity-0 transition-opacity hover:bg-primary-50/60 group-hover:opacity-100"
                            >
                              + Agendar {slot}
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </Card>
      )}

      {/* Modal de ações rápidas no agendamento selecionado */}
      {selectedAppointment && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-foreground-950/40 p-4"
          onClick={() => setSelectedAppointment(null)}
        >
          <div
            className="w-full max-w-md rounded-xl border border-background-200 bg-background-50 p-5 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-2 border-b border-background-200 pb-3">
              <div>
                <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold ${STATUS_OPERACIONAL[selectedAppointment.status].badge}`}>
                  {STATUS_OPERACIONAL[selectedAppointment.status].rotulo}
                </span>
                <h3 className="mt-1.5 font-heading text-lg font-bold text-foreground-950">
                  {selectedAppointment.pacienteNome}
                </h3>
                <p className="text-xs text-foreground-500">
                  {selectedAppointment.data.split("-").reverse().join("/")} às {selectedAppointment.hora} ({selectedAppointment.duracaoMin} min)
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedAppointment(null)}
                className="rounded p-1 text-foreground-400 hover:bg-background-100"
              >
                <i className="ri-close-line text-lg" />
              </button>
            </div>

            <dl className="mt-3 grid grid-cols-2 gap-2 text-xs">
              <div>
                <dt className="text-foreground-400">Médico</dt>
                <dd className="font-semibold text-foreground-900">{selectedAppointment.medicoNome}</dd>
              </div>
              <div>
                <dt className="text-foreground-400">Sala / Equip.</dt>
                <dd className="font-semibold text-foreground-900">
                  {selectedAppointment.salaNome}
                  {selectedAppointment.equipamentoNome ? ` · ${selectedAppointment.equipamentoNome}` : ""}
                </dd>
              </div>
              <div>
                <dt className="text-foreground-400">Procedimento</dt>
                <dd className="font-semibold text-foreground-900">{selectedAppointment.procedimento}</dd>
              </div>
              <div>
                <dt className="text-foreground-400">Convênio</dt>
                <dd className="font-semibold text-foreground-900">{selectedAppointment.convenio}</dd>
              </div>
            </dl>

            <div className="mt-4 flex flex-wrap gap-2 border-t border-background-200 pt-3">
              {selectedAppointment.status === "agendado" && (
                <button
                  type="button"
                  onClick={() => {
                    confirmAppointment(selectedAppointment.id);
                    notify(`Confirmado: ${selectedAppointment.pacienteNome}`);
                    setSelectedAppointment(null);
                  }}
                  className="rounded-md border border-primary-300 bg-primary-50 px-3 py-1.5 text-xs font-semibold text-primary-800"
                >
                  Confirmar
                </button>
              )}
              {(selectedAppointment.status === "agendado" || selectedAppointment.status === "confirmado") && (
                <button
                  type="button"
                  onClick={() => {
                    checkInAppointment(selectedAppointment.id);
                    notify(`Check-in concluído! Enviado para a fila médica.`);
                    setSelectedAppointment(null);
                  }}
                  className="rounded-md bg-amber-500 px-3 py-1.5 text-xs font-semibold text-white hover:bg-amber-600"
                >
                  <i className="ri-user-received-line mr-1" /> Fazer Check-in
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  const target = selectedAppointment;
                  setSelectedAppointment(null);
                  setBookingState({ open: true, editing: target });
                }}
                className="rounded-md border border-background-200 px-3 py-1.5 text-xs font-semibold text-foreground-700 hover:bg-background-100"
              >
                Remarcar
              </button>
              {selectedAppointment.status !== "cancelado" && selectedAppointment.status !== "atendido" && (
                <button
                  type="button"
                  onClick={() => {
                    updateAppointmentStatus(selectedAppointment.id, "cancelado", "Cancelado pela recepção");
                    notify(`Agendamento de ${selectedAppointment.pacienteNome} cancelado.`);
                    setSelectedAppointment(null);
                  }}
                  className="rounded-md border border-rose-200 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-50"
                >
                  Cancelar
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {bookingState.open && (
        <BookingModal
          open
          editing={bookingState.editing}
          defaults={bookingState.defaults}
          onClose={() => setBookingState({ open: false })}
          onSaved={notify}
        />
      )}

      {blockOpen && (
        <BlockModal
          open
          defaultDate={selectedDate}
          onClose={() => setBlockOpen(false)}
          onCreated={notify}
        />
      )}
    </div>
  );
}

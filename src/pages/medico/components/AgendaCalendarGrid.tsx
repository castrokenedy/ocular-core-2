import { useMemo } from "react";
import {
  STATUS_OPERACIONAL,
  deIso,
  faixaHorasAgenda,
  gradeMes,
  isoDia,
  layoutDia,
  minutosDeHora,
  nomeDiaSemana,
  type AgendamentoClinico,
  type BloqueioAgenda,
} from "@/lib/agendaEngine";

export type AgendaViewMode = "lista" | "dia" | "semana" | "mes";

const PX_PER_MIN = 1.15; // 69px/hour — compact Ocular Core density

interface AgendaCalendarGridProps {
  mode: AgendaViewMode;
  anchorDate: string;
  items: AgendamentoClinico[];
  blocks: BloqueioAgenda[];
  onSelectDate: (iso: string) => void;
  onSelectAppointment: (ag: AgendamentoClinico) => void;
}

export default function AgendaCalendarGrid({
  mode,
  anchorDate,
  items,
  blocks,
  onSelectDate,
  onSelectAppointment,
}: AgendaCalendarGridProps) {
  const hoje = isoDia(new Date());
  const now = new Date();
  const minNow = now.getHours() * 60 + now.getMinutes();

  const weekDays = useMemo(() => {
    const d = deIso(anchorDate);
    const dow = (d.getDay() + 6) % 7;
    const start = new Date(d);
    start.setDate(d.getDate() - dow);
    const arr = Array.from({ length: 7 }, (_, i) => {
      const c = new Date(start);
      c.setDate(start.getDate() + i);
      return isoDia(c);
    });
    const hasSunday = items.some((it) => deIso(it.data).getDay() === 0);
    return hasSunday ? arr : arr.slice(0, 6);
  }, [anchorDate, items]);

  const monthDays = useMemo(() => gradeMes(anchorDate), [anchorDate]);
  const anchorMonth = deIso(anchorDate).getMonth();

  if (mode === "mes") {
    const headers = ["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom"];
    return (
      <div className="overflow-hidden rounded-lg border border-background-200 bg-background-50">
        <div className="grid grid-cols-7 border-b border-background-200 bg-background-100/60">
          {headers.map((h) => (
            <div key={h} className="px-2 py-2 text-center text-[11px] font-semibold uppercase tracking-wider text-foreground-500">
              {h}
            </div>
          ))}
        </div>
        <div className="grid grid-cols-7 divide-x divide-y divide-background-200">
          {monthDays.map((d) => {
            const dayItems = items
              .filter((i) => i.data === d && i.status !== "cancelado")
              .sort((a, b) => a.hora.localeCompare(b.hora));
            const dayBlocks = blocks.filter((b) => b.data === d);
            const inMonth = deIso(d).getMonth() === anchorMonth;
            const isToday = d === hoje;
            const isSelected = d === anchorDate;
            return (
              <div
                key={d}
                onClick={() => onSelectDate(d)}
                className={`min-h-[104px] cursor-pointer p-1.5 transition-colors hover:bg-background-100/60 ${
                  !inMonth ? "bg-background-100/40 text-foreground-400" : ""
                } ${isSelected ? "ring-2 ring-inset ring-primary-400/70" : ""}`}
              >
                <div className="mb-1 flex items-center justify-between">
                  <span
                    className={`flex h-6 w-6 items-center justify-center rounded-full text-xs font-semibold ${
                      isToday ? "bg-primary-500 text-white" : inMonth ? "text-foreground-800" : "text-foreground-400"
                    }`}
                  >
                    {deIso(d).getDate()}
                  </span>
                  {dayItems.length > 0 && (
                    <span className="rounded bg-background-200/80 px-1.5 py-0.5 text-[10px] font-semibold text-foreground-700">
                      {dayItems.length}
                    </span>
                  )}
                </div>
                <div className="space-y-1">
                  {dayBlocks.slice(0, 1).map((b) => (
                    <div
                      key={b.id}
                      className="truncate rounded bg-background-200/70 px-1 py-0.5 text-[10px] font-medium text-foreground-600"
                    >
                      <i className="ri-lock-line mr-0.5" />
                      {b.motivo}
                    </div>
                  ))}
                  {dayItems.slice(0, 3).map((ag) => {
                    const st = STATUS_OPERACIONAL[ag.status];
                    return (
                      <button
                        key={ag.id}
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelectAppointment(ag);
                        }}
                        className={`flex w-full items-center gap-1 truncate rounded border-l-2 px-1 py-0.5 text-left text-[10px] ${st.classe}`}
                      >
                        <span className="font-semibold">{ag.hora}</span>
                        <span className="truncate">{ag.pacienteNome}</span>
                      </button>
                    );
                  })}
                  {dayItems.length > 3 && (
                    <p className="px-1 text-[10px] font-semibold text-primary-600">
                      +{dayItems.length - 3} mais
                    </p>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  const days = mode === "dia" ? [anchorDate] : weekDays;
  const visibleItems = items.filter((i) => days.includes(i.data));
  const { inicio, fim } = faixaHorasAgenda(visibleItems);
  const hours = Array.from({ length: fim - inicio }, (_, i) => inicio + i);

  return (
    <div className="overflow-hidden rounded-lg border border-background-200 bg-background-50">
      <div
        className="grid border-b border-background-200 bg-background-50"
        style={{ gridTemplateColumns: `52px repeat(${days.length}, minmax(0, 1fr))` }}
      >
        <div />
        {days.map((d) => {
          const isToday = d === hoje;
          const count = items.filter((i) => i.data === d && i.status !== "cancelado").length;
          return (
            <button
              key={d}
              type="button"
              onClick={() => onSelectDate(d)}
              className="border-l border-background-100 py-2 text-center transition-colors hover:bg-background-100/60"
            >
              <p className={`text-[10px] font-semibold uppercase ${isToday ? "text-primary-600" : "text-foreground-500"}`}>
                {nomeDiaSemana(d)}
              </p>
              <p
                className={`mx-auto mt-0.5 flex h-7 w-7 items-center justify-center rounded-full font-heading text-sm ${
                  isToday ? "bg-primary-500 font-bold text-white" : "font-semibold text-foreground-900"
                }`}
              >
                {deIso(d).getDate()}
              </p>
              <p className="text-[10px] text-foreground-400">
                {count ? `${count} cons.` : "livre"}
              </p>
            </button>
          );
        })}
      </div>

      <div className="relative max-h-[calc(100vh-21rem)] overflow-y-auto">
        <div
          className="grid"
          style={{ gridTemplateColumns: `52px repeat(${days.length}, minmax(0, 1fr))` }}
        >
          <div className="relative">
            {hours.map((h) => (
              <div key={h} style={{ height: 60 * PX_PER_MIN }} className="relative pr-2 text-right">
                <span className="relative -top-2 text-[11px] font-medium text-foreground-400">
                  {h > inicio ? `${String(h).padStart(2, "0")}:00` : ""}
                </span>
              </div>
            ))}
          </div>

          {days.map((d) => {
            const dayItems = items.filter((i) => i.data === d && i.status !== "cancelado");
            const dayBlocks = blocks.filter((b) => b.data === d);
            return (
              <div
                key={d}
                className="relative border-l border-background-100"
                style={{ height: (fim - inicio) * 60 * PX_PER_MIN }}
              >
                {hours.map((h) => (
                  <div key={h} className="border-t border-background-100" style={{ height: 60 * PX_PER_MIN }} />
                ))}

                {/* Bloqueios de horário */}
                {dayBlocks.map((b) => {
                  const bIni = minutosDeHora(b.horaInicio);
                  const bFim = minutosDeHora(b.horaFim);
                  if (bIni == null || bFim == null) return null;
                  return (
                    <div
                      key={b.id}
                      title={`Bloqueio: ${b.motivo} (${b.horaInicio}–${b.horaFim})`}
                      className="pointer-events-none absolute left-1 right-1 z-0 flex items-center gap-1 overflow-hidden rounded border border-dashed border-background-300 bg-background-200/50 px-2 text-[10px] font-medium text-foreground-500"
                      style={{
                        top: (bIni - inicio * 60) * PX_PER_MIN + 1,
                        height: Math.max(18, (bFim - bIni) * PX_PER_MIN - 2),
                      }}
                    >
                      <i className="ri-lock-2-line shrink-0" />
                      <span className="truncate">{b.motivo}</span>
                    </div>
                  );
                })}

                {/* Linha de horário atual */}
                {d === hoje && minNow >= inicio * 60 && minNow <= fim * 60 && (
                  <div
                    className="pointer-events-none absolute left-0 right-0 z-10 flex items-center"
                    style={{ top: (minNow - inicio * 60) * PX_PER_MIN }}
                  >
                    <span className="-ml-1.5 h-2.5 w-2.5 rounded-full bg-rose-500" />
                    <span className="h-[1.5px] flex-1 bg-rose-500" />
                  </div>
                )}

                {/* Agendamentos */}
                {layoutDia(dayItems).map(({ item, inicio: ini, duracao, coluna, colunas }) => {
                  const st = STATUS_OPERACIONAL[item.status];
                  const hPx = Math.max(22, duracao * PX_PER_MIN - 2);
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => onSelectAppointment(item)}
                      title={`${item.hora} · ${item.pacienteNome} · ${item.procedimento} (${st.rotulo})`}
                      className={`absolute z-10 overflow-hidden rounded border-l-[3px] px-1.5 py-0.5 text-left text-[11px] leading-tight shadow-sm transition hover:z-20 hover:shadow-md ${st.classe}`}
                      style={{
                        top: (ini - inicio * 60) * PX_PER_MIN + 1,
                        height: hPx,
                        left: `calc(${(coluna / colunas) * 100}% + 2px)`,
                        width: `calc(${100 / colunas}% - 4px)`,
                      }}
                    >
                      <div className="flex items-center gap-1 truncate">
                        <span className="font-bold">{item.hora}</span>
                        <span className="truncate font-semibold">{item.pacienteNome}</span>
                        {item.encaixe && (
                          <span className="ml-auto shrink-0 rounded bg-amber-200/80 px-1 text-[9px] font-bold text-amber-950">
                            ENC
                          </span>
                        )}
                      </div>
                      {hPx >= 26 && colunas === 1 && (
                        <p className="truncate text-[10px] opacity-80">
                          {item.procedimento} · {item.convenio}
                        </p>
                      )}
                    </button>
                  );
                })}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

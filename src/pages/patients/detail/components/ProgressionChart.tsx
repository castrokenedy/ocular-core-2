import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import Card, { CardHeader } from "@/components/base/Card";
import { supabase } from "@/lib/supabase";
import { DEMO_MODE } from "@/config/demo";
import {
  CLINICAL_METRICS,
  extractPatientMetricSeries,
  useClinicalWorkspaceStore,
  type ClinicalMetricKey,
} from "@/mocks/synthetic/clinicalWorkspaceStore";

interface TrendRow {
  id: number;
  date: string | null;
  cmt: number | null;
  rnfl: number | null;
  iop: number | null;
}

const legacyMetrics = [
  { key: "cmt" as const, labelKey: "patient.progression.cmt", fullKey: "patient.progression.cmtFull", unit: "µm", color: "oklch(0.620 0.110 190)" },
  { key: "rnfl" as const, labelKey: "patient.progression.rnfl", fullKey: "patient.progression.rnflFull", unit: "µm", color: "oklch(0.640 0.130 220)" },
  { key: "iop" as const, labelKey: "patient.progression.iop", fullKey: "patient.progression.iopFull", unit: "mmHg", color: "oklch(0.580 0.015 260)" },
];

function shortDate(iso: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso);
  return m ? `${m[3]}/${m[2]}/${m[1].slice(2)}` : iso;
}

export default function ProgressionChart({ patientId }: { patientId?: string }) {
  const { t } = useTranslation();
  const store = useClinicalWorkspaceStore();

  // Demo mode: séries reais OD / OE extraídas do prontuário estruturado
  const [selectedMetric, setSelectedMetric] = useState<ClinicalMetricKey>("pio");

  const demoSeriesMap = useMemo(() => {
    if (!DEMO_MODE || !patientId) return [];
    const regs = store.registros.filter((r) => r.pacienteId === patientId);
    return CLINICAL_METRICS.map((m) => ({
      metric: m,
      points: extractPatientMetricSeries(regs, m),
    })).filter((s) => s.points.length > 0);
  }, [patientId, store.registros]);

  const activeDemoSeries =
    demoSeriesMap.find((s) => s.metric.key === selectedMetric) ?? demoSeriesMap[0] ?? null;

  // Non-demo fallback (Supabase original)
  const [rows, setRows] = useState<TrendRow[]>([]);
  const [loading, setLoading] = useState(!DEMO_MODE);
  const [active, setActive] = useState<"cmt" | "rnfl" | "iop">("cmt");

  useEffect(() => {
    if (DEMO_MODE) return;
    let mounted = true;
    supabase
      .from("progression_trends")
      .select("*")
      .order("id", { ascending: true })
      .limit(24)
      .then(({ data }) => {
        if (mounted) setRows((data as TrendRow[]) ?? []);
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, []);

  if (DEMO_MODE) {
    const latest = activeDemoSeries?.points[activeDemoSeries.points.length - 1];
    const first = activeDemoSeries?.points[0];
    const deltaOd =
      latest?.od != null && first?.od != null && activeDemoSeries!.points.length > 1
        ? Number((latest.od - first.od).toFixed(2))
        : null;
    const deltaOe =
      latest?.oe != null && first?.oe != null && activeDemoSeries!.points.length > 1
        ? Number((latest.oe - first.oe).toFixed(2))
        : null;

    return (
      <Card>
        <CardHeader
          title="Progressão Clínica Bilateral (OD / OE)"
          subtitle={
            activeDemoSeries
              ? `${activeDemoSeries.metric.fullName}${activeDemoSeries.metric.normalRange ? ` · Ref: ${activeDemoSeries.metric.normalRange}` : ""}`
              : "Série longitudinal extraída dos registros estruturados do prontuário"
          }
          action={
            latest ? (
              <div className="flex items-center gap-3 text-xs">
                <span className="inline-flex items-center gap-1.5 font-semibold text-primary-700">
                  <span className="h-2 w-2 rounded-full bg-[#0d9488]" />
                  OD: {latest.od ?? "—"} {activeDemoSeries?.metric.unit}
                  {deltaOd != null && (
                    <span className="font-mono text-[10px] text-foreground-400">
                      ({deltaOd > 0 ? `+${deltaOd}` : deltaOd})
                    </span>
                  )}
                </span>
                <span className="inline-flex items-center gap-1.5 font-semibold text-indigo-700 dark:text-indigo-300">
                  <span className="h-2 w-2 rounded-full bg-[#6366f1]" />
                  OE: {latest.oe ?? "—"} {activeDemoSeries?.metric.unit}
                  {deltaOe != null && (
                    <span className="font-mono text-[10px] text-foreground-400">
                      ({deltaOe > 0 ? `+${deltaOe}` : deltaOe})
                    </span>
                  )}
                </span>
              </div>
            ) : undefined
          }
        />

        {demoSeriesMap.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-background-100 px-5 py-2.5">
            <div className="inline-flex flex-wrap items-center rounded-full border border-background-200 bg-background-100 p-0.5">
              {demoSeriesMap.map(({ metric }) => (
                <button
                  key={metric.key}
                  type="button"
                  onClick={() => setSelectedMetric(metric.key)}
                  className={`whitespace-nowrap rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
                    activeDemoSeries?.metric.key === metric.key
                      ? "bg-background-50 text-foreground-900 shadow-sm"
                      : "text-foreground-500 hover:text-foreground-800"
                  }`}
                >
                  {metric.label}
                </button>
              ))}
            </div>
            <span className="text-[11px] text-foreground-400">
              {activeDemoSeries?.points.length} {activeDemoSeries?.points.length === 1 ? "medida" : "consultas"}
            </span>
          </div>
        )}

        <div className="h-60 px-3 py-4">
          {!activeDemoSeries ? (
            <div className="flex h-full flex-col items-center justify-center text-center">
              <i className="ri-line-chart-line text-3xl text-foreground-300" />
              <p className="mt-2 text-sm text-foreground-500">
                Sem medidas numéricas seriadas (PIO, AV, CFNR, Paquimetria) registradas para este paciente.
              </p>
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={activeDemoSeries.points} margin={{ top: 10, right: 18, left: -6, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="oklch(var(--background-200))" vertical={false} />
                <XAxis
                  dataKey="date"
                  tickFormatter={shortDate}
                  tick={{ fontSize: 11, fill: "oklch(var(--foreground-400))" }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  domain={["auto", "auto"]}
                  tick={{ fontSize: 11, fill: "oklch(var(--foreground-400))" }}
                  axisLine={false}
                  tickLine={false}
                  width={42}
                />
                <Tooltip
                  labelFormatter={(l) => `Consulta: ${shortDate(String(l))}`}
                  formatter={(v, name) => [
                    `${String(v).replace(".", ",")}${activeDemoSeries.metric.unit ? ` ${activeDemoSeries.metric.unit}` : ""}`,
                    name,
                  ]}
                  contentStyle={{
                    borderRadius: 8,
                    border: "1px solid oklch(var(--background-200))",
                    background: "oklch(var(--background-50))",
                    fontSize: 12,
                  }}
                />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Line
                  type="monotone"
                  dataKey="od"
                  name="OD (Direito)"
                  stroke="#0d9488"
                  strokeWidth={2.5}
                  dot={{ r: 3.5, fill: "#0d9488" }}
                  activeDot={{ r: 5 }}
                  isAnimationActive={false}
                  connectNulls
                />
                <Line
                  type="monotone"
                  dataKey="oe"
                  name="OE (Esquerdo)"
                  stroke="#6366f1"
                  strokeWidth={2.5}
                  dot={{ r: 3.5, fill: "#6366f1" }}
                  activeDot={{ r: 5 }}
                  isAnimationActive={false}
                  connectNulls
                />
              </LineChart>
            </ResponsiveContainer>
          )}
        </div>
      </Card>
    );
  }

  const metric = legacyMetrics.find((m) => m.key === active) ?? legacyMetrics[0];
  const data = rows.filter((r) => r[active] != null);

  return (
    <Card>
      <CardHeader title={t("patient.progression.title")} subtitle={t("patient.progression.subtitle")} />
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-background-100 px-5 py-3">
        <div className="inline-flex items-center rounded-full border border-background-200 bg-background-100 p-1">
          {legacyMetrics.map((m) => (
            <button
              key={m.key}
              type="button"
              onClick={() => setActive(m.key)}
              className={`whitespace-nowrap rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                active === m.key ? "bg-background-50 text-foreground-900" : "text-foreground-500 hover:text-foreground-800"
              }`}
            >
              {t(m.labelKey)}
            </button>
          ))}
        </div>
      </div>

      <div className="h-60 px-3 py-4">
        {loading ? (
          <div className="h-full animate-pulse rounded-lg bg-background-100" />
        ) : data.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center text-center">
            <i className="ri-line-chart-line text-3xl text-foreground-300" />
            <p className="mt-2 text-sm text-foreground-500">{t("patient.progression.empty")}</p>
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={data} margin={{ top: 10, right: 16, left: -8, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="oklch(var(--background-200))" vertical={false} />
              <XAxis
                dataKey="date"
                tick={{ fontSize: 12, fill: "oklch(var(--foreground-400))" }}
                axisLine={false}
                tickLine={false}
                interval="preserveStartEnd"
              />
              <YAxis
                domain={["auto", "auto"]}
                tick={{ fontSize: 12, fill: "oklch(var(--foreground-400))" }}
                axisLine={false}
                tickLine={false}
                width={40}
              />
              <Tooltip
                contentStyle={{
                  borderRadius: 8,
                  border: "1px solid oklch(var(--background-200))",
                  background: "oklch(var(--background-50))",
                  fontSize: 12,
                }}
                formatter={(value) => [`${value} ${metric.unit}`, t(metric.fullKey)]}
              />
              <Line
                type="monotone"
                dataKey={active}
                stroke={metric.color}
                strokeWidth={2.5}
                dot={{ r: 3, fill: metric.color, strokeWidth: 0 }}
                activeDot={{ r: 5, strokeWidth: 0 }}
              />
            </LineChart>
          </ResponsiveContainer>
        )}
      </div>
    </Card>
  );
}

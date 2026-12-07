import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import StatCard from "@/components/base/StatCard";
import { supabase } from "@/lib/supabase";
import { DEMO_MODE } from "@/config/demo";
import { demoDashboardKpis } from "@/mocks/synthetic/demoClinical";

interface Kpi {
  labelKey: string;
  value: string;
  icon: string;
  tone: "primary" | "accent" | "success" | "warning" | "danger" | "secondary";
  hintKey: string;
  to: string;
}

export default function StatCards() {
  const { t } = useTranslation();
  const [kpis, setKpis] = useState<Kpi[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const load = async () => {
    setLoading(true);
    setError(false);
    try {
      if (DEMO_MODE) {
        const k = demoDashboardKpis();
        setKpis([
          { labelKey: "dashboard.kpi.studiesToday", value: String(k.studiesToday), icon: "ri-scan-2-line", tone: "primary", hintKey: "dashboard.kpi.studiesTodayHint", to: "/images" },
          { labelKey: "dashboard.kpi.unmatched", value: String(k.unmatched), icon: "ri-user-unfollow-line", tone: "warning", hintKey: "dashboard.kpi.unmatchedHint", to: "/devices/unmatched" },
          { labelKey: "dashboard.kpi.processing", value: String(k.processing), icon: "ri-loader-4-line", tone: "secondary", hintKey: "dashboard.kpi.processingHint", to: "/work-queue" },
          { labelKey: "dashboard.kpi.errors", value: String(k.imagingErrors), icon: "ri-error-warning-line", tone: "danger", hintKey: "dashboard.kpi.errorsHint", to: "/devices/unmatched" },
          { labelKey: "dashboard.kpi.pendingReports", value: String(k.pendingReports), icon: "ri-file-text-line", tone: "accent", hintKey: "dashboard.kpi.pendingReportsHint", to: "/reports" },
          { labelKey: "dashboard.kpi.patients", value: String(k.patients), icon: "ri-user-heart-line", tone: "success", hintKey: "dashboard.kpi.patientsHint", to: "/patients" },
        ]);
        return;
      }

      const startOfToday = new Date();
      startOfToday.setHours(0, 0, 0, 0);
      const iso = startOfToday.toISOString();

      const [patientsRes, examsTodayRes, reportsRes, studiesTodayRes, unmatchedRes, processingRes, errorsRes] =
        await Promise.all([
          supabase.from("patients").select("id", { count: "exact", head: true }),
          supabase.from("exams").select("id", { count: "exact", head: true }).gte("performed_at", iso),
          supabase.from("reports").select("id", { count: "exact", head: true }).in("status", ["draft", "review"]),
          supabase.from("imaging_studies").select("id", { count: "exact", head: true }).gte("received_at", iso),
          supabase
            .from("imaging_studies")
            .select("id", { count: "exact", head: true })
            .in("status", ["unmatched", "matching"]),
          supabase
            .from("imaging_studies")
            .select("id", { count: "exact", head: true })
            .in("status", ["processing", "received"]),
          supabase.from("imaging_studies").select("id", { count: "exact", head: true }).eq("status", "error"),
        ]);

      const anyError =
        patientsRes.error ||
        examsTodayRes.error ||
        reportsRes.error ||
        studiesTodayRes.error ||
        unmatchedRes.error ||
        processingRes.error ||
        errorsRes.error;
      if (anyError) throw anyError;

      setKpis([
        {
          labelKey: "dashboard.kpi.studiesToday",
          value: String(studiesTodayRes.count ?? 0),
          icon: "ri-scan-2-line",
          tone: "primary",
          hintKey: "dashboard.kpi.studiesTodayHint",
          to: "/images",
        },
        {
          labelKey: "dashboard.kpi.unmatched",
          value: String(unmatchedRes.count ?? 0),
          icon: "ri-user-unfollow-line",
          tone: "warning",
          hintKey: "dashboard.kpi.unmatchedHint",
          to: "/devices/unmatched",
        },
        {
          labelKey: "dashboard.kpi.processing",
          value: String(processingRes.count ?? 0),
          icon: "ri-loader-4-line",
          tone: "secondary",
          hintKey: "dashboard.kpi.processingHint",
          to: "/work-queue",
        },
        {
          labelKey: "dashboard.kpi.errors",
          value: String(errorsRes.count ?? 0),
          icon: "ri-error-warning-line",
          tone: "danger",
          hintKey: "dashboard.kpi.errorsHint",
          to: "/devices/unmatched",
        },
        {
          labelKey: "dashboard.kpi.pendingReports",
          value: String(reportsRes.count ?? 0),
          icon: "ri-file-text-line",
          tone: "accent",
          hintKey: "dashboard.kpi.pendingReportsHint",
          to: "/reports",
        },
        {
          labelKey: "dashboard.kpi.patients",
          value: String(patientsRes.count ?? 0),
          icon: "ri-user-heart-line",
          tone: "success",
          hintKey: "dashboard.kpi.patientsHint",
          to: "/patients",
        },
      ]);
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (loading) {
    return (
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        {Array.from({ length: 6 }).map((_, i) => (
          <div
            key={i}
            className="h-28 animate-pulse rounded-lg border border-background-200 bg-background-100"
          />
        ))}
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-between rounded-lg border border-background-200 bg-background-50 px-5 py-4">
        <p className="text-sm text-foreground-600">{t("dashboard.kpiError")}</p>
        <button
          type="button"
          onClick={load}
          className="whitespace-nowrap rounded-md bg-primary-500 px-4 py-2 text-sm font-semibold text-background-50 hover:bg-primary-600"
        >
          {t("common.tryAgain")}
        </button>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
      {kpis.map((kpi) => (
        <StatCard
          key={kpi.labelKey}
          label={t(kpi.labelKey)}
          value={kpi.value}
          icon={kpi.icon}
          tone={kpi.tone}
          hint={t(kpi.hintKey)}
          to={kpi.to}
        />
      ))}
    </div>
  );
}
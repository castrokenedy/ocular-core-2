import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import PageHeader from "@/components/feature/PageHeader";
import Card from "@/components/base/Card";
import Badge from "@/components/base/Badge";
import { useAsyncData } from "@/hooks/useAsyncData";
import { listDevices, isDeviceConfigured, deviceIntegrationType } from "@/services/devices.service";
import type { Device } from "@/types/clinical";

export default function Devices() {
  const { t } = useTranslation();
  const { data, loading, error, reload } = useAsyncData<Device[]>(() => listDevices(), []);
  const devices = data ?? [];

  const configured = devices.filter(isDeviceConfigured).length;
  const unconfigured = devices.length - configured;
  const integrations = new Set(
    devices.map((d) => deviceIntegrationType(d)).filter(Boolean) as string[]
  ).size;

  const integrationLabel = (d: Device) => {
    const value = deviceIntegrationType(d);
    return value ? t(`devices.integration.${value}`) : t("devices.integration.notConfigured");
  };

  const summary = [
    { labelKey: "devices.kpi.devices", value: devices.length, icon: "ri-cpu-line", tone: "text-foreground-600" },
    { labelKey: "devices.kpi.configured", value: configured, icon: "ri-plug-line", tone: "text-primary-600" },
    { labelKey: "devices.kpi.unconfigured", value: unconfigured, icon: "ri-plug-line", tone: "text-foreground-500" },
    { labelKey: "devices.kpi.integrations", value: integrations, icon: "ri-share-circle-line", tone: "text-accent-600" },
  ];

  return (
    <div className="mx-auto max-w-[1400px]">
      <PageHeader
        crumbs={[{ label: t("nav.section.imaging") }, { label: t("nav.devices") }]}
        title={t("devices.title")}
        subtitle={t("devices.subtitle")}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Link
              to="/devices/unmatched"
              className="whitespace-nowrap rounded-md border border-background-200 bg-background-50 px-4 py-2 text-sm font-medium text-foreground-700 hover:bg-background-100"
            >
              <i className="ri-user-unfollow-line mr-1.5" /> {t("devices.unmatchedLink")}
            </Link>
            <Link
              to="/devices/integration"
              className="whitespace-nowrap rounded-md bg-primary-500 px-4 py-2 text-sm font-semibold text-background-50 hover:bg-primary-600"
            >
              <i className="ri-plug-line mr-1.5" /> {t("devices.integrationCenter")}
            </Link>
          </div>
        }
      />

      <div className="mb-5 grid grid-cols-2 gap-4 lg:grid-cols-4">
        {summary.map((s) => (
          <Card key={s.labelKey} className="!p-4">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-md bg-background-100">
                <i className={`${s.icon} text-lg ${s.tone}`} />
              </span>
              <div>
                <p className="text-2xl font-bold text-foreground-950">{loading ? "—" : s.value}</p>
                <p className="text-xs text-foreground-500">{t(s.labelKey)}</p>
              </div>
            </div>
          </Card>
        ))}
      </div>

      <Card>
        {loading ? (
          <div className="space-y-3 p-5">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="h-12 animate-pulse rounded bg-background-100" />
            ))}
          </div>
        ) : error ? (
          <div className="flex flex-col items-center justify-center px-5 py-16 text-center">
            <i className="ri-error-warning-line mb-3 text-3xl text-foreground-400" />
            <p className="text-sm text-foreground-600">{error}</p>
            <button
              type="button"
              onClick={reload}
              className="mt-4 whitespace-nowrap rounded-md bg-primary-500 px-4 py-2 text-sm font-semibold text-background-50 hover:bg-primary-600"
            >
              {t("devices.retry")}
            </button>
          </div>
        ) : devices.length === 0 ? (
          <div className="px-5 py-16 text-center">
            <i className="ri-cpu-line mb-3 text-3xl text-foreground-300" />
            <p className="text-sm text-foreground-500">{t("devices.empty")}</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] text-sm">
              <thead>
                <tr className="border-b border-background-200 text-left text-xs font-semibold uppercase tracking-wider text-foreground-400">
                  <th className="px-5 py-3">{t("devices.table.device")}</th>
                  <th className="px-5 py-3">{t("devices.table.serial")}</th>
                  <th className="px-5 py-3">{t("devices.table.unit")}</th>
                  <th className="px-5 py-3">{t("devices.table.modality")}</th>
                  <th className="px-5 py-3">{t("devices.table.integration")}</th>
                  <th className="px-5 py-3">{t("devices.table.monitoring")}</th>
                  <th className="px-5 py-3 text-right">{t("devices.table.actions")}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-background-100">
                {devices.map((d) => (
                  <tr key={d.id} className="transition-colors hover:bg-background-50">
                    <td className="px-5 py-3.5">
                      <p className="font-medium text-foreground-900">{d.manufacturer}</p>
                      <p className="text-xs text-foreground-500">{d.model}</p>
                    </td>
                    <td className="px-5 py-3.5 font-mono text-xs text-foreground-500">{d.serial ?? "—"}</td>
                    <td className="px-5 py-3.5 text-foreground-600">
                      {d.unit ?? "—"}
                      <span className="block text-xs text-foreground-400">{d.room ?? "—"}</span>
                    </td>
                    <td className="px-5 py-3.5 text-foreground-600">{d.modality ?? "—"}</td>
                    <td className="px-5 py-3.5 text-foreground-600">{integrationLabel(d)}</td>
                    <td className="px-5 py-3.5">
                      <Badge tone="neutral">{t("devices.monitoring")}</Badge>
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="flex items-center justify-end gap-1">
                        <Link
                          to={`/devices/${d.id}`}
                          className="flex h-8 w-8 items-center justify-center rounded-md text-foreground-500 hover:bg-background-100 hover:text-primary-600"
                          aria-label={t("devices.viewDetails")}
                        >
                          <i className="ri-arrow-right-line text-lg" />
                        </Link>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
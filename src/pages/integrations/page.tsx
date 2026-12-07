import { useTranslation } from "react-i18next";
import PageHeader from "@/components/feature/PageHeader";
import Card from "@/components/base/Card";
import Badge from "@/components/base/Badge";

const integrations = [
  { name: "Ocular ERP", icon: "ri-stack-line", descKey: "integrations.item.erp.desc", statusKey: "integrations.status.configure", tone: "secondary" as const, connected: false },
  { nameKey: "integrations.item.email.name", icon: "ri-mail-send-line", descKey: "integrations.item.email.desc", statusKey: "integrations.status.connected", tone: "success" as const, connected: true },
  { name: "DICOM PACS", icon: "ri-database-2-line", descKey: "integrations.item.pacs.desc", statusKey: "integrations.status.connected", tone: "success" as const, connected: true },
  { name: "FHIR / HL7", icon: "ri-exchange-line", descKey: "integrations.item.fhir.desc", statusKey: "integrations.status.available", tone: "accent" as const, connected: false },
];

export default function Integrations() {
  const { t } = useTranslation();
  return (
    <div className="mx-auto max-w-[1200px]">
      <PageHeader
        crumbs={[{ label: t("settings.crumb.admin") }, { label: t("nav.integrations") }]}
        title={t("integrations.title")}
        subtitle={t("integrations.subtitle")}
      />

      <div className="space-y-4">
        {integrations.map((it) => {
          const name = "nameKey" in it && it.nameKey ? t(it.nameKey) : (it as { name: string }).name;
          return (
            <Card key={name}>
              <div className="flex items-center gap-4 p-5">
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-background-100 text-foreground-700">
                  <i className={`${it.icon} text-xl`} />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-base font-semibold text-foreground-950">{name}</h3>
                    <Badge tone={it.tone} dot>{t(it.statusKey)}</Badge>
                  </div>
                  <p className="mt-1 text-sm text-foreground-500">{t(it.descKey)}</p>
                </div>
                <button
                  className={`whitespace-nowrap rounded-md px-4 py-2 text-sm font-semibold ${
                    it.connected
                      ? "border border-background-200 text-foreground-700 hover:bg-background-100"
                      : "bg-primary-500 text-background-50 hover:bg-primary-600"
                  }`}
                >
                  {it.connected ? t("integrations.manage") : t("integrations.connect")}
                </button>
              </div>
            </Card>
          );
        })}
      </div>

      <Card className="mt-4">
        <div className="p-5">
          <div className="flex items-center gap-3">
            <span className="flex h-12 w-12 items-center justify-center rounded-lg bg-accent-100 text-accent-700">
              <i className="ri-stack-line text-xl" />
            </span>
            <div>
              <h3 className="text-base font-semibold text-foreground-950">{t("integrations.erpTitle")}</h3>
              <p className="text-sm text-foreground-500">{t("integrations.erpDesc")}</p>
            </div>
          </div>
          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
            {[
              { labelKey: "integrations.erpFeature.billing", icon: "ri-file-list-3-line" },
              { labelKey: "integrations.erpFeature.schedule", icon: "ri-calendar-check-line" },
              { labelKey: "integrations.erpFeature.reports", icon: "ri-line-chart-line" },
            ].map((f) => (
              <div key={f.labelKey} className="rounded-md bg-background-100 p-3">
                <i className={`${f.icon} text-foreground-500`} />
                <p className="mt-2 text-sm font-medium text-foreground-800">{t(f.labelKey)}</p>
              </div>
            ))}
          </div>
        </div>
      </Card>
    </div>
  );
}
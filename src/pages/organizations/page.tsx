import { useTranslation } from "react-i18next";
import PageHeader from "@/components/feature/PageHeader";
import Card from "@/components/base/Card";
import Badge from "@/components/base/Badge";

const organizations = [
  { name: "Retina Institute", typeKey: "organizations.type.main", members: 18, devices: 6, plan: "Enterprise" },
  { name: "Ocular Downtown", typeKey: "organizations.type.satellite", members: 8, devices: 3, plan: "Enterprise" },
  { name: "Ocular North Clinic", typeKey: "organizations.type.satellite", members: 5, devices: 2, plan: "Professional" },
];

export default function Organizations() {
  const { t } = useTranslation();
  return (
    <div className="mx-auto max-w-[1200px]">
      <PageHeader
        crumbs={[{ label: t("settings.crumb.admin") }, { label: t("nav.organizations") }]}
        title={t("organizations.title")}
        subtitle={t("organizations.subtitle")}
        actions={
          <button className="whitespace-nowrap rounded-md bg-primary-500 px-4 py-2 text-sm font-semibold text-background-50 hover:bg-primary-600">
            <i className="ri-add-line mr-1.5" /> {t("organizations.new")}
          </button>
        }
      />

      <div className="space-y-4">
        {organizations.map((org) => (
          <Card key={org.name}>
            <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center">
              <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-lg bg-primary-100 text-xl font-bold text-primary-700">
                {org.name.split(" ").map((n) => n[0]).slice(0, 2).join("")}
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-base font-semibold text-foreground-950">{org.name}</h3>
                  <Badge tone="success" dot>{t("organizations.status.active")}</Badge>
                </div>
                <p className="mt-1 text-sm text-foreground-500">
                  {t(org.typeKey)} · {t("organizations.members", { count: org.members })} · {t("organizations.devices", { count: org.devices })}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone="secondary">{org.plan}</Badge>
                <button className="whitespace-nowrap rounded-md border border-background-200 px-3 py-1.5 text-xs font-medium text-foreground-700 hover:bg-background-100">
                  <i className="ri-settings-3-line mr-1" /> {t("organizations.manage")}
                </button>
              </div>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
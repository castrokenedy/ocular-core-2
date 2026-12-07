import { useState } from "react";
import { useTranslation } from "react-i18next";
import PageHeader from "@/components/feature/PageHeader";
import Card from "@/components/base/Card";
import Badge from "@/components/base/Badge";

type Tab = "general" | "profile" | "users" | "roles" | "audit" | "security" | "devices" | "integrations" | "notifications";

const auditLog: { actor?: string; actorKey?: string; actionKey: string; actionParam?: string; target: string; timeKey: string }[] = [
  { actor: "Dra. Laura Costa", actionKey: "settings.audit.signedReport", actionParam: "R-1039", target: "Carlos Ferreira", timeKey: "settings.audit.time.hours3" },
  { actor: "Ocular AI", actionKey: "settings.audit.aiDone", target: "EX-5012", timeKey: "settings.audit.time.hours4" },
  { actor: "Dr. Rafael Nunes", actionKey: "settings.audit.updatedReport", actionParam: "R-1040", target: "João Silva", timeKey: "settings.audit.time.hours5" },
  { actorKey: "settings.audit.system", actionKey: "settings.audit.deviceConnected", target: "TOPCON DRI-Triton", timeKey: "settings.audit.time.hours6" },
  { actor: "Dra. Laura Costa", actionKey: "settings.audit.exported", target: "EX-5010", timeKey: "settings.audit.time.yesterday" },
];

const roles = [
  { nameKey: "settings.roles.admin.name", permKey: "settings.roles.admin.perm", count: 1 },
  { nameKey: "settings.roles.doctor.name", permKey: "settings.roles.doctor.perm", count: 2 },
  { nameKey: "settings.roles.tech.name", permKey: "settings.roles.tech.perm", count: 1 },
  { nameKey: "settings.roles.partner.name", permKey: "settings.roles.partner.perm", count: 0 },
];

const securitySettings = [
  { labelKey: "settings.security.2fa", descKey: "settings.security.2faDesc", value: true },
  { labelKey: "settings.security.session", descKey: "settings.security.sessionDesc", valueKey: "settings.security.sessionValue" },
  { labelKey: "settings.security.foreignIp", descKey: "settings.security.foreignIpDesc", value: false },
  { labelKey: "settings.security.encryption", descKey: "settings.security.encryptionDesc", value: true },
  { labelKey: "settings.security.accessHistory", descKey: "settings.security.accessHistoryDesc", value: true },
];

const userStatus = ["settings.users.status.active", "settings.users.status.pending"];

export default function Settings() {
  const { t } = useTranslation();
  const [tab, setTab] = useState<Tab>("general");

  const tabs: { key: Tab; labelKey: string; icon: string }[] = [
    { key: "general", labelKey: "settings.tab.general", icon: "ri-settings-3-line" },
    { key: "profile", labelKey: "settings.tab.profile", icon: "ri-user-line" },
    { key: "users", labelKey: "settings.tab.users", icon: "ri-group-line" },
    { key: "roles", labelKey: "settings.tab.roles", icon: "ri-shield-user-line" },
    { key: "audit", labelKey: "settings.tab.audit", icon: "ri-history-line" },
    { key: "security", labelKey: "settings.tab.security", icon: "ri-shield-check-line" },
    { key: "devices", labelKey: "settings.tab.devices", icon: "ri-server-line" },
    { key: "integrations", labelKey: "settings.tab.integrations", icon: "ri-plug-line" },
    { key: "notifications", labelKey: "settings.tab.notifications", icon: "ri-notification-3-line" },
  ];

  return (
    <div className="mx-auto max-w-[1200px]">
      <PageHeader
        crumbs={[{ label: t("settings.crumb.admin") }, { label: t("nav.settings") }]}
        title={t("settings.title")}
        subtitle={t("settings.subtitle")}
      />

      <div className="flex flex-col gap-5 lg:flex-row">
        <nav className="flex shrink-0 flex-row gap-1 overflow-x-auto lg:w-56 lg:flex-col">
          {tabs.map((tb) => (
            <button
              key={tb.key}
              type="button"
              onClick={() => setTab(tb.key)}
              className={`flex items-center gap-2 whitespace-nowrap rounded-md px-3 py-2 text-sm font-medium transition-colors ${
                tab === tb.key
                  ? "bg-primary-50 text-primary-700"
                  : "text-foreground-600 hover:bg-background-100"
              }`}
            >
              <i className={tb.icon} />
              {t(tb.labelKey)}
            </button>
          ))}
        </nav>

        <div className="flex-1">
          {/* Geral */}
          {tab === "general" && (
            <Card>
              <div className="space-y-4 p-5">
                {[
                  { labelKey: "settings.general.orgName", value: "Retina Institute" },
                  { labelKey: "settings.general.timezone", value: "America/Sao_Paulo (UTC-3)" },
                  { labelKey: "settings.general.language", valueKey: "settings.general.languageValue" },
                  { labelKey: "settings.general.dateFormat", valueKey: "settings.general.dateFormatValue" },
                ].map((f) => (
                  <div key={f.labelKey} className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
                    <span className="text-sm text-foreground-600">{t(f.labelKey)}</span>
                    <span className="text-sm font-medium text-foreground-900">
                      {f.valueKey ? t(f.valueKey) : f.value}
                    </span>
                  </div>
                ))}
              </div>
            </Card>
          )}

          {/* Perfil */}
          {tab === "profile" && (
            <Card>
              <div className="space-y-5 p-5">
                <div className="flex items-center gap-4">
                  <span className="flex h-16 w-16 items-center justify-center rounded-full bg-primary-100 text-xl font-bold text-primary-700">LC</span>
                  <div>
                    <p className="text-base font-semibold text-foreground-950">Dra. Laura Costa</p>
                    <p className="text-sm text-foreground-500">CRM-SP 123456</p>
                    <p className="text-sm text-foreground-500">laura@retina-institute.com</p>
                  </div>
                </div>
                <div className="border-t border-background-100 pt-4">
                  <h4 className="mb-3 text-sm font-semibold text-foreground-900">{t("settings.profile.profInfo")}</h4>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {[
                      { labelKey: "settings.profile.specialty", valueKey: "settings.profile.specialtyValue" },
                      { labelKey: "settings.profile.subspecialty", valueKey: "settings.profile.subspecialtyValue" },
                      { labelKey: "settings.profile.crm", value: "123456-SP" },
                      { labelKey: "settings.profile.rqe", value: "78901" },
                      { labelKey: "settings.profile.signature", valueKey: "settings.profile.signatureValue" },
                      { labelKey: "settings.profile.signedReports", value: "1.247" },
                    ].map((f) => (
                      <div key={f.labelKey} className="flex flex-col gap-0.5">
                        <span className="text-xs text-foreground-500">{t(f.labelKey)}</span>
                        <span className="text-sm font-medium text-foreground-900">{f.valueKey ? t(f.valueKey) : f.value}</span>
                      </div>
                    ))}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button className="whitespace-nowrap rounded-md bg-primary-500 px-4 py-2 text-sm font-semibold text-background-50 hover:bg-primary-600">
                    <i className="ri-edit-line mr-1" /> {t("settings.profile.edit")}
                  </button>
                  <button className="whitespace-nowrap rounded-md border border-background-200 px-4 py-2 text-sm font-medium text-foreground-700 hover:bg-background-100">
                    <i className="ri-key-line mr-1" /> {t("settings.profile.changePassword")}
                  </button>
                </div>
              </div>
            </Card>
          )}

          {/* Usuários e Acessos */}
          {tab === "users" && (
            <Card>
              <ul className="divide-y divide-background-100">
                {[
                  { name: "Dra. Laura Costa", role: "Administradora", email: "laura@retina-institute.com", statusIdx: 0 },
                  { name: "Dr. Rafael Nunes", role: "Médico", email: "rafael@retina-institute.com", statusIdx: 0 },
                  { name: "Camila Souza", role: "Técnica", email: "camila@retina-institute.com", statusIdx: 0 },
                  { name: "Dr. Gabriel Costa de Andrade", role: "Médico Parceiro", email: "gabriel@clinicaretina.com.br", statusIdx: 1 },
                ].map((u) => (
                  <li key={u.email} className="flex items-center gap-3 px-5 py-3.5">
                    <span className="flex h-9 w-9 items-center justify-center rounded-full bg-background-100 text-xs font-bold text-foreground-600">
                      {u.name.split(" ").map((n) => n[0]).slice(0, 2).join("")}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium text-foreground-900">{u.name}</p>
                      <p className="text-xs text-foreground-500">{u.email}</p>
                    </div>
                    <Badge tone={u.statusIdx === 0 ? "success" : "warning"}>{t(userStatus[u.statusIdx])}</Badge>
                    <Badge tone="secondary">{u.role}</Badge>
                  </li>
                ))}
              </ul>
            </Card>
          )}

          {/* Funções */}
          {tab === "roles" && (
            <Card>
              <div className="divide-y divide-background-100">
                {roles.map((r) => (
                  <div key={r.nameKey} className="flex items-start gap-3 px-5 py-3.5">
                    <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-background-100 text-foreground-600">
                      <i className="ri-shield-user-line" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-foreground-900">{t(r.nameKey)}</p>
                      <p className="text-xs text-foreground-500">{t(r.permKey)}</p>
                    </div>
                    <span className="shrink-0 text-xs text-foreground-400">{t("settings.roles.userCount", { count: r.count })}</span>
                  </div>
                ))}
              </div>
            </Card>
          )}

          {/* Registro de Auditoria */}
          {tab === "audit" && (
            <Card>
              <ul className="divide-y divide-background-100">
                {auditLog.map((a, i) => (
                  <li key={i} className="flex items-start gap-3 px-5 py-3.5">
                    <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-background-100 text-foreground-600">
                      <i className="ri-history-line" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm text-foreground-800">
                        <span className="font-medium text-foreground-950">{a.actorKey ? t(a.actorKey) : a.actor}</span>{" "}
                        {a.actionParam ? t(a.actionKey, { id: a.actionParam }) : t(a.actionKey)}
                      </p>
                      <p className="text-xs text-foreground-500">{a.target}</p>
                    </div>
                    <span className="shrink-0 text-xs text-foreground-400">{t(a.timeKey)}</span>
                  </li>
                ))}
              </ul>
            </Card>
          )}

          {/* Segurança */}
          {tab === "security" && (
            <Card>
              <div className="space-y-3 p-5">
                {securitySettings.map((s) => (
                  <label key={s.labelKey} className="flex items-start justify-between gap-4 border-b border-background-100 py-3 last:border-0">
                    <div>
                      <span className="text-sm font-medium text-foreground-700">{t(s.labelKey)}</span>
                      <p className="mt-0.5 text-xs text-foreground-500">{t(s.descKey)}</p>
                    </div>
                    <input
                      type="checkbox"
                      defaultChecked={typeof s.value === "boolean" ? s.value : true}
                      className="mt-0.5 h-4 w-4 shrink-0 rounded border-background-300 text-primary-500 focus:ring-primary-400"
                    />
                  </label>
                ))}
              </div>
            </Card>
          )}

          {/* Equipamentos */}
          {tab === "devices" && (
            <Card>
              <div className="space-y-4 p-5">
                <h4 className="text-sm font-semibold text-foreground-900">{t("settings.devicesTab.comms")}</h4>
                {[
                  { labelKey: "settings.devicesTab.offline", value: true },
                  { labelKey: "settings.devicesTab.maintenance", value: true },
                  { labelKey: "settings.devicesTab.dicomSync", value: true },
                  { labelKey: "settings.devicesTab.quality", value: false },
                ].map((d) => (
                  <label key={d.labelKey} className="flex items-center justify-between border-b border-background-100 py-2 last:border-0">
                    <span className="text-sm text-foreground-700">{t(d.labelKey)}</span>
                    <input type="checkbox" defaultChecked={d.value} className="h-4 w-4 rounded border-background-300 text-primary-500 focus:ring-primary-400" />
                  </label>
                ))}
                <h4 className="mt-4 text-sm font-semibold text-foreground-900">{t("settings.devicesTab.import")}</h4>
                {[
                  { labelKey: "settings.devicesTab.watchFolders", value: true },
                  { labelKey: "settings.devicesTab.autoMatch", value: true },
                  { labelKey: "settings.devicesTab.compress", value: false },
                ].map((d) => (
                  <label key={d.labelKey} className="flex items-center justify-between border-b border-background-100 py-2 last:border-0">
                    <span className="text-sm text-foreground-700">{t(d.labelKey)}</span>
                    <input type="checkbox" defaultChecked={d.value} className="h-4 w-4 rounded border-background-300 text-primary-500 focus:ring-primary-400" />
                  </label>
                ))}
              </div>
            </Card>
          )}

          {/* Integrações */}
          {tab === "integrations" && (
            <Card>
              <div className="space-y-4 p-5">
                {[
                  { name: "Ocular ERP", statusKey: "integrations.status.configure", description: "Faturamento, agenda e relatórios financeiros", tone: "warning" as const },
                  { name: "DICOM PACS", statusKey: "integrations.status.connected", description: "Recepção e envio de estudos DICOM", tone: "success" as const },
                  { name: "FHIR/HL7", statusKey: "integrations.status.available", description: "Interoperabilidade hospitalar", tone: "secondary" as const },
                  { name: "RetiSync", statusKey: "integrations.status.connected", description: "Análise temporal de imagens", tone: "success" as const },
                  { name: "Ocular AI", statusKey: "integrations.status.connected", description: "Detecção assistida por IA", tone: "success" as const },
                ].map((int) => (
                  <div key={int.name} className="flex items-start gap-3 border-b border-background-100 py-3 last:border-0">
                    <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-background-100 text-foreground-600">
                      <i className="ri-plug-line" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-foreground-900">{int.name}</p>
                      <p className="text-xs text-foreground-500">{int.description}</p>
                    </div>
                    <Badge tone={int.tone}>{t(int.statusKey)}</Badge>
                  </div>
                ))}
              </div>
            </Card>
          )}

          {/* Notificações */}
          {tab === "notifications" && (
            <Card>
              <div className="p-5">
                {[
                  "settings.notifications.signed",
                  "settings.notifications.ai",
                  "settings.notifications.device",
                  "settings.notifications.unmatched",
                  "settings.notifications.requested",
                  "settings.notifications.delivered",
                ].map((nKey) => (
                  <label key={nKey} className="flex items-center justify-between border-b border-background-100 py-3 last:border-0">
                    <span className="text-sm text-foreground-700">{t(nKey)}</span>
                    <input type="checkbox" defaultChecked className="h-4 w-4 rounded border-background-300 text-primary-500 focus:ring-primary-400" />
                  </label>
                ))}
              </div>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
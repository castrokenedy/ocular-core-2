import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Link, useNavigate, useParams } from "react-router-dom";
import PageHeader from "@/components/feature/PageHeader";
import Card, { CardHeader } from "@/components/base/Card";
import { devices } from "@/mocks/devices";

export default function MarketplaceAnnounce() {
  const { t } = useTranslation();
  const { deviceId } = useParams();
  const navigate = useNavigate();
  const device = devices.find((d) => d.id === deviceId);

  const [price, setPrice] = useState("185000");
  const [condition, setCondition] = useState("Seminovo");
  const [description, setDescription] = useState(
    device
      ? t("marketplace.announce.defaultDescription", {
          manufacturer: device.manufacturer,
          model: device.model,
        })
      : ""
  );
  const [done, setDone] = useState(false);

  if (!device) {
    return (
      <div className="mx-auto max-w-[1000px]">
        <PageHeader crumbs={[{ label: t("devices.title"), to: "/devices" }, { label: t("marketplace.announce.notFound.title") }]} title={t("marketplace.announce.notFound.title")} />
        <Card className="p-10 text-center">
          <p className="text-sm text-foreground-500">{t("marketplace.announce.notFound.body")}</p>
          <Link to="/devices" className="mt-3 inline-block text-sm font-medium text-primary-600 hover:text-primary-700">
            {t("marketplace.announce.backDevices")}
          </Link>
        </Card>
      </div>
    );
  }

  function publish() {
    setDone(true);
    setTimeout(() => navigate("/marketplace"), 1600);
  }

  return (
    <div className="mx-auto max-w-[1000px]">
      <PageHeader
        crumbs={[{ label: t("marketplace.crumb.admin") }, { label: t("marketplace.crumb.marketplace"), to: "/marketplace" }, { label: t("marketplace.announce.title") }]}
        title={t("marketplace.announce.title")}
        subtitle={t("marketplace.announce.subtitle")}
      />

      {done ? (
        <Card className="p-12 text-center">
          <i className="ri-checkbox-circle-line text-4xl text-emerald-500" />
          <h2 className="mt-3 font-heading text-lg font-bold text-foreground-950">{t("marketplace.announce.done.title")}</h2>
          <p className="mt-1 text-sm text-foreground-500">{t("marketplace.announce.done.body")}</p>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
          <div className="space-y-5 lg:col-span-2">
            <Card>
              <CardHeader title={t("marketplace.announce.deviceData")} subtitle={t("marketplace.announce.deviceDataSub")} />
              <div className="grid grid-cols-2 gap-4 p-5 sm:grid-cols-3">
                {[
                  { label: t("marketplace.announce.fields.manufacturer"), value: device.manufacturer },
                  { label: t("marketplace.announce.fields.model"), value: device.model },
                  { label: t("marketplace.announce.fields.serial"), value: device.serial, mono: true },
                  { label: t("marketplace.announce.fields.integration"), value: device.integration },
                  { label: t("marketplace.announce.fields.unit"), value: device.unit },
                  { label: t("marketplace.announce.fields.maintenance"), value: device.maintenance },
                  { label: t("marketplace.announce.fields.exams"), value: t("marketplace.announce.sampleExams") },
                  { label: t("marketplace.announce.fields.age"), value: t("marketplace.announce.sampleAge") },
                ].map((f) => (
                  <div key={f.label}>
                    <p className="text-xs text-foreground-500">{f.label}</p>
                    <p className={`mt-0.5 text-sm font-medium text-foreground-900 ${f.mono ? "font-mono text-xs" : ""}`}>{f.value}</p>
                  </div>
                ))}
              </div>
            </Card>

            <Card>
              <CardHeader title={t("marketplace.announce.details")} subtitle={t("marketplace.announce.detailsSub")} />
              <div className="space-y-4 p-5">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="mb-1 block text-sm font-semibold text-foreground-700">{t("marketplace.announce.price")}</label>
                    <input
                      type="text"
                      value={price}
                      onChange={(e) => setPrice(e.target.value)}
                      className="w-full rounded-md border border-background-200 bg-background-50 px-3 py-2 text-sm text-foreground-900 focus:border-primary-400 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-sm font-semibold text-foreground-700">{t("marketplace.announce.condition")}</label>
                    <select
                      value={condition}
                      onChange={(e) => setCondition(e.target.value)}
                      className="w-full rounded-md border border-background-200 bg-background-50 px-3 py-2 text-sm text-foreground-900 focus:border-primary-400 focus:outline-none"
                    >
                      <option value="Novo">{t("marketplace.condition.new")}</option>
                      <option value="Seminovo">{t("marketplace.condition.semiNew")}</option>
                      <option value="Usado">{t("marketplace.condition.used")}</option>
                      <option value="Recondicionado">{t("marketplace.condition.refurbished")}</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-sm font-semibold text-foreground-700">{t("marketplace.announce.description")}</label>
                  <textarea
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    rows={4}
                    maxLength={500}
                    className="w-full resize-none rounded-md border border-background-200 bg-background-50 p-3 text-sm leading-relaxed text-foreground-900 focus:border-primary-400 focus:outline-none"
                  />
                  <p className="mt-1 text-right text-[11px] text-foreground-400">{t("marketplace.announce.charCount", { n: description.length })}</p>
                </div>

                <div>
                  <label className="mb-1 block text-sm font-semibold text-foreground-700">{t("marketplace.announce.photos")}</label>
                  <div className="flex items-center justify-center rounded-lg border-2 border-dashed border-background-300 bg-background-50 p-6 text-center">
                    <div>
                      <i className="ri-image-add-line text-2xl text-foreground-400" />
                      <p className="mt-2 text-sm text-foreground-500">{t("marketplace.announce.photosHint")}</p>
                      <p className="text-xs text-foreground-400">{t("marketplace.announce.photosNote")}</p>
                    </div>
                  </div>
                </div>
              </div>
            </Card>
          </div>

          <Card className="h-fit">
            <CardHeader title={t("marketplace.announce.summary")} />
            <div className="space-y-3 p-5">
              <div className="flex justify-between text-sm">
                <span className="text-foreground-500">{t("marketplace.announce.summary.equipment")}</span>
                <span className="font-medium text-foreground-900">{device.manufacturer} {device.model}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-foreground-500">{t("marketplace.announce.summary.condition")}</span>
                <span className="font-medium text-foreground-900">
                  {t({
                    Novo: "marketplace.condition.new",
                    Seminovo: "marketplace.condition.semiNew",
                    Usado: "marketplace.condition.used",
                    Recondicionado: "marketplace.condition.refurbished",
                  }[condition] ?? "marketplace.condition.semiNew")}
                </span>
              </div>
              <div className="flex justify-between border-t border-background-200 pt-3 text-sm">
                <span className="text-foreground-500">{t("marketplace.announce.summary.price")}</span>
                <span className="text-base font-bold text-primary-700">
                  {Number(price || 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 })}
                </span>
              </div>
              <div className="flex gap-2 pt-2">
                <Link
                  to="/devices"
                  className="flex-1 whitespace-nowrap rounded-md border border-background-200 px-4 py-2 text-center text-sm font-medium text-foreground-700 hover:bg-background-100"
                >
                  {t("marketplace.announce.cancel")}
                </Link>
                <button
                  type="button"
                  onClick={publish}
                  className="flex-1 whitespace-nowrap rounded-md bg-primary-500 px-4 py-2 text-sm font-semibold text-background-50 hover:bg-primary-600"
                >
                  {t("marketplace.announce.publish")}
                </button>
              </div>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}
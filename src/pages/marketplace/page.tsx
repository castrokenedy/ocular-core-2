import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import PageHeader from "@/components/feature/PageHeader";
import Card from "@/components/base/Card";
import Badge from "@/components/base/Badge";
import { marketplaceListings } from "@/mocks/marketplace";

function formatCurrency(v: number) {
  return v.toLocaleString("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 });
}

const manufacturerOptions = [
  { value: "Todos", labelKey: "marketplace.manufacturer.all" },
  { value: "TOPCON", label: "TOPCON" },
  { value: "HEIDELBERG", label: "HEIDELBERG" },
  { value: "Haag-Streit", label: "Haag-Streit" },
  { value: "Multi-fabricante", label: "Multi-fabricante" },
];

const modalityOptions = [
  { value: "Todos", labelKey: "marketplace.modality.all" },
  { value: "OCT", label: "OCT" },
  { value: "Retinografia", labelKey: "marketplace.modality.retinography" },
  { value: "Angiografia", labelKey: "marketplace.modality.angiography" },
  { value: "Campo Visual", labelKey: "marketplace.modality.visualField" },
  { value: "Serviço", labelKey: "marketplace.modality.service" },
];

const conditionOptions = [
  { value: "Todas", labelKey: "marketplace.condition.all" },
  { value: "Novo", labelKey: "marketplace.condition.new" },
  { value: "Seminovo", labelKey: "marketplace.condition.semiNew" },
  { value: "Usado", labelKey: "marketplace.condition.used" },
  { value: "Recondicionado", labelKey: "marketplace.condition.refurbished" },
];

const conditionKeys: Record<string, string> = {
  Novo: "marketplace.condition.new",
  Seminovo: "marketplace.condition.semiNew",
  Usado: "marketplace.condition.used",
  Recondicionado: "marketplace.condition.refurbished",
};

const priceRangeOptions = [
  { labelKey: "marketplace.price.all", min: 0, max: Infinity },
  { labelKey: "marketplace.price.upTo10", min: 0, max: 10000 },
  { labelKey: "marketplace.price.10to100", min: 10000, max: 100000 },
  { labelKey: "marketplace.price.100to300", min: 100000, max: 300000 },
  { labelKey: "marketplace.price.above300", min: 300000, max: Infinity },
];

export default function Marketplace() {
  const { t } = useTranslation();
  const [type, setType] = useState<"equipamentos" | "servicos">("equipamentos");
  const [manufacturer, setManufacturer] = useState("Todos");
  const [modality, setModality] = useState("Todos");
  const [condition, setCondition] = useState("Todas");
  const [priceRange, setPriceRange] = useState(0);

  const list = useMemo(
    () =>
      marketplaceListings.filter((l) => {
        if (type === "equipamentos" && l.type !== "equipamento") return false;
        if (type === "servicos" && l.type !== "servico") return false;
        if (manufacturer !== "Todos" && l.manufacturer !== manufacturer) return false;
        if (condition !== "Todas" && l.condition !== condition) return false;
        const range = priceRangeOptions[priceRange];
        if (l.price < range.min || l.price > range.max) return false;
        return true;
      }),
    [type, manufacturer, modality, condition, priceRange]
  );

  return (
    <div className="mx-auto max-w-[1400px]">
      <PageHeader
        crumbs={[{ label: t("marketplace.crumb.admin") }, { label: t("marketplace.crumb.marketplace") }]}
        title={t("marketplace.title")}
        subtitle={t("marketplace.subtitle")}
        actions={
          <Link
            to="/marketplace/my"
            className="whitespace-nowrap rounded-md border border-background-200 bg-background-50 px-4 py-2 text-sm font-medium text-foreground-700 hover:bg-background-100"
          >
            <i className="ri-exchange-line mr-1.5" /> {t("marketplace.myTransactions")}
          </Link>
        }
      />

      {/* Abas */}
      <div className="mb-4 flex items-center gap-1 rounded-full border border-background-200 bg-background-50 p-1">
        {([
          ["equipamentos", "marketplace.tab.equipment"],
          ["servicos", "marketplace.tab.parts"],
        ] as const).map(([key, labelKey]) => (
          <button
            key={key}
            type="button"
            onClick={() => setType(key)}
            className={`whitespace-nowrap rounded-full px-4 py-1.5 text-sm font-medium ${
              type === key ? "bg-primary-500 text-background-50" : "text-foreground-600 hover:bg-background-100"
            }`}
          >
            {t(labelKey)}
          </button>
        ))}
      </div>

      {/* Filtros */}
      <div className="mb-5 flex flex-wrap items-center gap-2">
        {type === "equipamentos" && (
          <>
            <select
              value={manufacturer}
              onChange={(e) => setManufacturer(e.target.value)}
              className="rounded-md border border-background-200 bg-background-50 px-3 py-2 text-sm text-foreground-700 focus:outline-none"
            >
              {manufacturerOptions.map((m) => (
                <option key={m.value} value={m.value}>
                  {m.labelKey ? t(m.labelKey) : m.label}
                </option>
              ))}
            </select>
            <select
              value={modality}
              onChange={(e) => setModality(e.target.value)}
              className="rounded-md border border-background-200 bg-background-50 px-3 py-2 text-sm text-foreground-700 focus:outline-none"
            >
              {modalityOptions.map((m) => (
                <option key={m.value} value={m.value}>
                  {m.labelKey ? t(m.labelKey) : m.label}
                </option>
              ))}
            </select>
          </>
        )}
        <select
          value={condition}
          onChange={(e) => setCondition(e.target.value)}
          className="rounded-md border border-background-200 bg-background-50 px-3 py-2 text-sm text-foreground-700 focus:outline-none"
        >
          {conditionOptions.map((c) => (
            <option key={c.value} value={c.value}>
              {t(c.labelKey)}
            </option>
          ))}
        </select>
        <select
          value={priceRange}
          onChange={(e) => setPriceRange(Number(e.target.value))}
          className="rounded-md border border-background-200 bg-background-50 px-3 py-2 text-sm text-foreground-700 focus:outline-none"
        >
          {priceRangeOptions.map((r, i) => (
            <option key={r.labelKey} value={i}>
              {t(r.labelKey)}
            </option>
          ))}
        </select>
      </div>

      {/* Cards */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {list.map((l) => (
          <Link
            key={l.id}
            to={`/marketplace/${l.id}`}
            className="group overflow-hidden rounded-lg border border-background-200 bg-background-50 transition-colors hover:border-primary-300"
          >
            <div className="relative h-44 overflow-hidden">
              <img
                src={l.photo}
                alt={`${l.manufacturer} ${l.model}`}
                className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
              />
              <span className="absolute left-3 top-3">
                <Badge tone={l.condition === "Novo" ? "success" : l.condition === "Seminovo" ? "accent" : "neutral"}>
                  {t(conditionKeys[l.condition] ?? "marketplace.condition.used")}
                </Badge>
              </span>
            </div>
            <div className="p-4">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-foreground-950">{l.manufacturer} {l.model}</p>
                  <p className="mt-0.5 text-xs text-foreground-500">{l.location}</p>
                </div>
                <span className="shrink-0 text-sm font-bold text-primary-700">{formatCurrency(l.price)}</span>
              </div>

              {l.type === "equipamento" ? (
                <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-foreground-500">
                  <span className="flex items-center gap-1"><i className="ri-calendar-line" /> {t("marketplace.listing.age", { n: l.ageYears })}</span>
                  <span className="flex items-center gap-1"><i className="ri-scan-2-line" /> {t("marketplace.listing.exams", { n: l.examCount.toLocaleString("pt-BR") })}</span>
                  <span className="flex items-center gap-1"><i className="ri-tools-line" /> {l.maintenanceStatus}</span>
                </div>
              ) : (
                <p className="mt-2 line-clamp-1 text-xs text-foreground-500">{l.serviceSubcategory}</p>
              )}

              <p className="mt-2 text-xs text-foreground-400">{t("marketplace.listing.announcedBy", { unit: l.unit })}</p>
            </div>
          </Link>
        ))}
      </div>

      {list.length === 0 && (
        <Card className="py-12 text-center text-sm text-foreground-500">{t("marketplace.empty")}</Card>
      )}
    </div>
  );
}
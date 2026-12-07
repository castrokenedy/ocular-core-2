import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import PageHeader from "@/components/feature/PageHeader";
import Card from "@/components/base/Card";
import Badge from "@/components/base/Badge";
import { marketplaceTransactions } from "@/mocks/marketplace";

function formatCurrency(v: number) {
  return v.toLocaleString("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 });
}

const statusTone = {
  "Em negociação": "warning",
  "Concluída": "success",
  "Cancelada": "neutral",
} as const;

const statusKeys: Record<string, string> = {
  "Em negociação": "marketplace.status.negotiating",
  "Concluída": "marketplace.status.completed",
  "Cancelada": "marketplace.status.cancelled",
};

export default function MarketplaceMyTransactions() {
  const { t } = useTranslation();
  const published = ["Spectralis HRA — usado", "DRI-Triton — seminovo"];

  return (
    <div className="mx-auto max-w-[1200px]">
      <PageHeader
        crumbs={[{ label: t("marketplace.crumb.admin") }, { label: t("marketplace.crumb.marketplace"), to: "/marketplace" }, { label: t("marketplace.my.title") }]}
        title={t("marketplace.my.title")}
        subtitle={t("marketplace.my.subtitle")}
        actions={
          <Link
            to="/marketplace"
            className="whitespace-nowrap rounded-md border border-background-200 bg-background-50 px-4 py-2 text-sm font-medium text-foreground-700 hover:bg-background-100"
          >
            <i className="ri-arrow-left-line mr-1.5" /> {t("marketplace.my.back")}
          </Link>
        }
      />

      {/* Meus anúncios */}
      <Card className="mb-5">
        <div className="border-b border-background-200 px-5 py-4">
          <h2 className="text-sm font-semibold text-foreground-950">{t("marketplace.my.published")}</h2>
        </div>
        <ul className="divide-y divide-background-100">
          {published.map((p) => (
            <li key={p} className="flex items-center gap-3 px-5 py-3.5">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary-100 text-primary-700">
                <i className="ri-cpu-line text-lg" />
              </span>
              <span className="flex-1 text-sm font-medium text-foreground-900">{p}</span>
              <Badge tone="success" dot>{t("marketplace.my.publishedBadge")}</Badge>
            </li>
          ))}
        </ul>
      </Card>

      {/* Transações */}
      <Card>
        <div className="border-b border-background-200 px-5 py-4">
          <h2 className="text-sm font-semibold text-foreground-950">{t("marketplace.my.proposals")}</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[700px] text-sm">
            <thead>
              <tr className="border-b border-background-200 text-left text-xs font-semibold uppercase tracking-wider text-foreground-400">
                <th className="px-5 py-3">{t("marketplace.my.table.listing")}</th>
                <th className="px-5 py-3">{t("marketplace.my.table.counterparty")}</th>
                <th className="px-5 py-3">{t("marketplace.my.table.direction")}</th>
                <th className="px-5 py-3">{t("marketplace.my.table.value")}</th>
                <th className="px-5 py-3">{t("marketplace.my.table.status")}</th>
                <th className="px-5 py-3">{t("marketplace.my.table.date")}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-background-100">
              {marketplaceTransactions.map((tr) => (
                <tr key={tr.id} className="transition-colors hover:bg-background-50">
                  <td className="px-5 py-3.5 font-medium text-foreground-900">{tr.listing}</td>
                  <td className="px-5 py-3.5 text-foreground-600">{tr.counterparty}</td>
                  <td className="px-5 py-3.5">
                    <Badge tone={tr.direction === "enviada" ? "accent" : "secondary"}>
                      {tr.direction === "enviada" ? t("marketplace.direction.sent") : t("marketplace.direction.received")}
                    </Badge>
                  </td>
                  <td className="px-5 py-3.5 font-semibold text-foreground-900">{formatCurrency(tr.value)}</td>
                  <td className="px-5 py-3.5">
                    <Badge tone={statusTone[tr.status]} dot>{t(statusKeys[tr.status] ?? "marketplace.status.completed")}</Badge>
                  </td>
                  <td className="px-5 py-3.5 text-foreground-600">{tr.date}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
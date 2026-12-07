import { useState } from "react";
import { useTranslation } from "react-i18next";
import PageHeader from "@/components/feature/PageHeader";
import ConnectorsPanel from "./components/ConnectorsPanel";
import IngestionPanel from "./components/IngestionPanel";
import JobsPanel from "./components/JobsPanel";
import EventLogPanel from "./components/EventLogPanel";
import SimulatorPanel from "./components/SimulatorPanel";

const tabs = [
  { key: "connectors", labelKey: "connectors.tab.connectors", icon: "ri-router-line" },
  { key: "simulator", labelKey: "connectors.tab.simulator", icon: "ri-terminal-box-line" },
  { key: "ingestion", labelKey: "connectors.tab.ingestion", icon: "ri-download-cloud-2-line" },
  { key: "jobs", labelKey: "connectors.tab.jobs", icon: "ri-stack-line" },
  { key: "events", labelKey: "connectors.tab.events", icon: "ri-list-check-2" },
] as const;

type TabKey = (typeof tabs)[number]["key"];

export default function Connectors() {
  const { t } = useTranslation();
  const [tab, setTab] = useState<TabKey>("connectors");

  return (
    <div className="mx-auto max-w-[1400px]">
      <PageHeader
        crumbs={[{ label: t("connectors.crumb.integration") }, { label: t("connectors.crumb.breadcrumb") }]}
        title={t("connectors.title")}
        subtitle={t("connectors.subtitle")}
      />

      <div className="mb-5 inline-flex flex-wrap items-center rounded-full border border-background-200 bg-background-100 px-1 py-1">
        {tabs.map((item) => (
          <button
            key={item.key}
            type="button"
            onClick={() => setTab(item.key)}
            className={`whitespace-nowrap rounded-full px-4 py-1.5 text-sm font-semibold transition-colors ${
              tab === item.key
                ? "bg-background-50 text-foreground-900"
                : "text-foreground-500 hover:text-foreground-800"
            }`}
          >
            <i className={`${item.icon} mr-1.5`} />
            {t(item.labelKey)}
          </button>
        ))}
      </div>

      {tab === "connectors" && <ConnectorsPanel onOpenSimulator={() => setTab("simulator")} />}
      {tab === "simulator" && <SimulatorPanel />}
      {tab === "ingestion" && <IngestionPanel onOpenSimulator={() => setTab("simulator")} />}
      {tab === "jobs" && <JobsPanel />}
      {tab === "events" && <EventLogPanel />}
    </div>
  );
}
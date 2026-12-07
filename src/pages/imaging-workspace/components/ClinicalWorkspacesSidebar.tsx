import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { CLINICAL_WORKSPACES, COMING_SOON_LABEL } from "@/lib/viewerWorkspaces";
import type { ClinicalWorkspaceItem, ClinicalWorkspaceSection } from "@/types/imaging";

interface ClinicalWorkspacesSidebarProps {
  activeKey: string;
  onSelect: (key: string) => void;
  collapsed: boolean;
  onToggleCollapse: () => void;
}

/** Single workspace item, shared between expanded list and collapsed rail. */
function WorkspaceItem({
  item,
  active,
  rail,
  onSelect,
  comingSoonLabel,
}: {
  item: ClinicalWorkspaceItem;
  active: boolean;
  rail: boolean;
  onSelect: (key: string) => void;
  comingSoonLabel: string;
}) {
  const { t } = useTranslation();
  const label = t(item.label);

  if (item.ready && item.route) {
    return (
      <Link
        to={item.route}
        title={rail ? label : undefined}
        className={`flex items-center rounded-md text-xs font-medium text-foreground-600 transition-colors hover:bg-background-100 hover:text-foreground-900 ${
          rail ? "mx-auto h-8 w-8 justify-center" : "gap-2.5 px-2.5 py-1.5"
        }`}
      >
        <i className={`${item.icon} text-foreground-400`} />
        {!rail && (
          <>
            <span className="whitespace-nowrap">{label}</span>
            <i className="ri-arrow-right-up-line ml-auto text-foreground-300" />
          </>
        )}
      </Link>
    );
  }

  if (item.ready) {
    return (
      <button
        type="button"
        onClick={() => onSelect(item.key)}
        title={rail ? label : undefined}
        className={`flex items-center rounded-md text-xs font-medium transition-colors ${
          rail ? "mx-auto h-8 w-8 justify-center" : "w-full gap-2.5 px-2.5 py-1.5 text-left"
        } ${active ? "bg-primary-50 text-primary-700" : "text-foreground-600 hover:bg-background-100 hover:text-foreground-900"}`}
      >
        <i className={`${item.icon} ${active ? "text-primary-600" : "text-foreground-400"}`} />
        {!rail && <span className="whitespace-nowrap">{label}</span>}
      </button>
    );
  }

  return (
    <div
      title={`${label} — ${comingSoonLabel}`}
      aria-disabled="true"
      className={`flex cursor-not-allowed items-center rounded-md text-xs font-medium text-foreground-300 ${
        rail ? "mx-auto h-8 w-8 justify-center" : "gap-2.5 px-2.5 py-1.5"
      }`}
    >
      <i className={item.icon} />
      {!rail && (
        <>
          <span className="whitespace-nowrap">{label}</span>
          <span className="ml-auto rounded-full bg-background-100 px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wide text-foreground-400">
            {comingSoonLabel}
          </span>
        </>
      )}
    </div>
  );
}

/**
 * Sidebar esquerda com workspaces clínicos.
 * Pode colapsar para um rail de ícones (Viewer-first) ou expandir.
 * Itens ainda não implementados ficam claramente disabled + "Coming soon".
 */
export default function ClinicalWorkspacesSidebar({
  activeKey,
  onSelect,
  collapsed,
  onToggleCollapse,
}: ClinicalWorkspacesSidebarProps) {
  const { t } = useTranslation();
  // Per-section collapse is preserved in expanded mode.
  const [sectionCollapsed, setSectionCollapsed] = useState<Record<string, boolean>>({});

  const comingSoonLabel = t(COMING_SOON_LABEL);

  const renderSectionItems = (section: ClinicalWorkspaceSection, rail: boolean) => (
    <ul className={rail ? "space-y-0.5" : "mt-1 space-y-0.5"}>
      {section.items.map((item) => (
        <li key={item.key}>
          <WorkspaceItem
            item={item}
            active={activeKey === item.key}
            rail={rail}
            onSelect={onSelect}
            comingSoonLabel={comingSoonLabel}
          />
        </li>
      ))}
    </ul>
  );

  return (
    <aside
      className={`hidden shrink-0 flex-col border-r border-background-200 bg-background-50 lg:flex ${
        collapsed ? "w-[60px]" : "w-56 xl:w-60"
      }`}
    >
      <div
        className={`flex items-center border-b border-background-200 ${
          collapsed ? "justify-center py-2.5" : "justify-between gap-2 px-3 py-2.5"
        }`}
      >
        {!collapsed && (
          <p className="text-[10px] font-semibold uppercase tracking-wider text-foreground-400">
            {t("workspace.sidebar.title")}
          </p>
        )}
        <button
          type="button"
          onClick={onToggleCollapse}
          title={collapsed ? t("workspace.sidebar.expand") : t("workspace.sidebar.collapse")}
          className="flex h-6 w-6 items-center justify-center rounded-md text-foreground-400 transition-colors hover:bg-background-100 hover:text-foreground-700"
        >
          <i className={collapsed ? "ri-arrow-right-s-line" : "ri-arrow-left-s-line"} />
        </button>
      </div>

      {collapsed ? (
        <nav className="flex-1 overflow-y-auto px-1.5 py-2">
          {CLINICAL_WORKSPACES.map((section) => (
            <div key={section.key} className="mb-2 last:mb-0">
              <span
                className="mb-1 flex items-center justify-center text-foreground-300"
                title={t(section.label)}
              >
                <i className={`${section.icon} text-xs`} />
              </span>
              {renderSectionItems(section, true)}
            </div>
          ))}
        </nav>
      ) : (
        <>
          <nav className="flex-1 overflow-y-auto px-2 py-3">
            {CLINICAL_WORKSPACES.map((section) => {
              const isCollapsed = sectionCollapsed[section.key];
              return (
                <div key={section.key} className="mb-3">
                  <button
                    type="button"
                    onClick={() =>
                      setSectionCollapsed((prev) => ({ ...prev, [section.key]: !prev[section.key] }))
                    }
                    aria-expanded={!isCollapsed}
                    className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left transition-colors hover:bg-background-100"
                  >
                    <span className="flex h-5 w-5 items-center justify-center text-foreground-400">
                      <i className={`${section.icon} text-sm`} />
                    </span>
                    <span className="flex-1 text-[11px] font-semibold uppercase tracking-wider text-foreground-500">
                      {t(section.label)}
                    </span>
                    <i
                      className={`ri-arrow-down-s-line text-foreground-400 transition-transform ${
                        isCollapsed ? "-rotate-90" : ""
                      }`}
                    />
                  </button>
                  {!isCollapsed && renderSectionItems(section, false)}
                </div>
              );
            })}
          </nav>

          <div className="border-t border-background-200 px-3 py-2.5">
            <p className="text-[10px] leading-relaxed text-foreground-400">
              {t("workspace.sidebar.footer")}
            </p>
          </div>
        </>
      )}
    </aside>
  );
}
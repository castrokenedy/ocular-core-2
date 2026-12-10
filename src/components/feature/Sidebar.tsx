import { NavLink } from "react-router-dom";
import { useTranslation } from "react-i18next";

interface NavItem {
  labelKey: string;
  icon: string;
  path: string;
}

interface NavSection {
  titleKey: string;
  items: NavItem[];
}

/**
 * Only routes that actually exist in the router are listed here — no empty menu
 * items. The grouping (Clinical / Imaging / Intelligence / Operations / System)
 * follows the product's information architecture.
 */
const sections: NavSection[] = [
  {
    titleKey: "nav.section.clinical",
    items: [
      { labelKey: "nav.medicalPortal", icon: "ri-stethoscope-line", path: "/medico" },
      { labelKey: "nav.receptionCentral", icon: "ri-calendar-schedule-line", path: "/recepcao" },
      { labelKey: "nav.dashboard", icon: "ri-dashboard-3-line", path: "/dashboard" },
      { labelKey: "nav.patients", icon: "ri-user-heart-line", path: "/patients" },
      { labelKey: "nav.exams", icon: "ri-scan-2-line", path: "/exams" },
      { labelKey: "nav.workQueue", icon: "ri-list-check-3", path: "/work-queue" },
      { labelKey: "nav.reports", icon: "ri-file-text-line", path: "/reports" },
      { labelKey: "nav.secondOpinion", icon: "ri-question-answer-line", path: "/second-opinion" },
      { labelKey: "nav.partnerDoctors", icon: "ri-user-shared-line", path: "/partner-doctors" },
    ],
  },
  {
    titleKey: "nav.section.imaging",
    items: [
      { labelKey: "nav.images", icon: "ri-image-2-line", path: "/images" },
      { labelKey: "nav.viewer", icon: "ri-eye-line", path: "/viewer" },
      { labelKey: "nav.retisync", icon: "ri-time-line", path: "/retisync" },
      { labelKey: "nav.visionExplorer", icon: "ri-eye-2-line", path: "/vision-explorer" },
    ],
  },
  {
    titleKey: "nav.section.intelligence",
    items: [{ labelKey: "nav.ocularAi", icon: "ri-brain-line", path: "/ocular-ai" }],
  },
  {
    titleKey: "nav.section.operations",
    items: [
      { labelKey: "nav.devices", icon: "ri-cpu-line", path: "/devices" },
      { labelKey: "nav.unmatched", icon: "ri-links-line", path: "/devices/unmatched" },
      { labelKey: "nav.connectors", icon: "ri-router-line", path: "/connectors" },
      { labelKey: "nav.organizations", icon: "ri-building-2-line", path: "/organizations" },
    ],
  },
  {
    titleKey: "nav.section.system",
    items: [
      { labelKey: "nav.integrations", icon: "ri-plug-line", path: "/integrations" },
      { labelKey: "nav.reportTemplates", icon: "ri-file-copy-line", path: "/report-templates" },
      { labelKey: "nav.marketplace", icon: "ri-store-2-line", path: "/marketplace" },
      { labelKey: "nav.settings", icon: "ri-settings-3-line", path: "/settings" },
    ],
  },
];

interface SidebarProps {
  open: boolean;
  onClose: () => void;
  /** Desktop rail mode. On mobile the drawer always renders full width. */
  collapsed?: boolean;
  onToggleCollapse?: () => void;
}

export default function Sidebar({
  open,
  onClose,
  collapsed = false,
  onToggleCollapse,
}: SidebarProps) {
  const { t } = useTranslation();

  return (
    <>
      {/* Mobile overlay */}
      {open && (
        <div
          className="fixed inset-0 z-30 bg-foreground-950/30 lg:hidden"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-64 flex-col border-r border-background-200 bg-background-50 transition-[transform,width] duration-200 lg:translate-x-0 ${
          open ? "translate-x-0" : "-translate-x-full"
        } ${collapsed ? "lg:w-[68px]" : "lg:w-64"}`}
      >
        {/* Brand */}
        <div
          className={`flex h-16 items-center gap-3 border-b border-background-200 ${
            collapsed ? "lg:justify-center lg:gap-0 lg:px-0" : "px-5"
          }`}
        >
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary-500 text-background-50">
            <i className="ri-eye-line text-lg" aria-hidden="true" />
          </div>
          <div className={`leading-tight ${collapsed ? "lg:hidden" : ""}`}>
            <p className="font-heading text-base font-bold tracking-tight text-foreground-950">
              {t("app.name")}
            </p>
            <p className="text-[10px] font-medium uppercase tracking-widest text-foreground-400">
              {t("app.core")}
            </p>
          </div>
        </div>

        {/* Nav */}
        <nav className={`flex-1 overflow-y-auto ${collapsed ? "lg:px-2 px-3" : "px-3"} py-4`}>
          {sections.map((section) => (
            <div key={section.titleKey} className="mb-4">
              <p
                className={`px-3 pb-2 text-[11px] font-semibold uppercase tracking-wider text-foreground-400 ${
                  collapsed ? "lg:hidden" : ""
                }`}
              >
                {t(section.titleKey)}
              </p>
              <ul className="space-y-0.5">
                {section.items.map((item) => (
                  <li key={item.path}>
                    <NavLink
                      to={item.path}
                      end={item.path === "/dashboard"}
                      onClick={onClose}
                      title={collapsed ? t(item.labelKey) : undefined}
                      className={({ isActive }) =>
                        `group flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors ${
                          collapsed ? "lg:justify-center lg:gap-0 lg:px-0" : ""
                        } ${
                          isActive
                            ? "bg-primary-50 text-primary-700"
                            : "text-foreground-600 hover:bg-background-100 hover:text-foreground-900"
                        }`
                      }
                    >
                      {({ isActive }) => (
                        <>
                          <span
                            className={`flex h-6 w-6 items-center justify-center ${
                              isActive
                                ? "text-primary-600"
                                : "text-foreground-400 group-hover:text-foreground-600"
                            }`}
                          >
                            <i className={`${item.icon} text-base`} aria-hidden="true" />
                          </span>
                          <span className={`whitespace-nowrap ${collapsed ? "lg:hidden" : ""}`}>
                            {t(item.labelKey)}
                          </span>
                        </>
                      )}
                    </NavLink>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>

        {/* Footer */}
        <div className={`border-t border-background-200 py-3 ${collapsed ? "lg:px-2 px-4" : "px-4"}`}>
          {/* Full card (mobile always; desktop when expanded) */}
          <div
            className={`flex items-center gap-3 rounded-md bg-background-100 px-3 py-2.5 ${
              collapsed ? "lg:hidden" : ""
            }`}
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-accent-100 text-accent-700">
              <i className="ri-shield-check-line text-base" aria-hidden="true" />
            </span>
            <div className="min-w-0 leading-tight">
              <p className="truncate text-xs font-semibold text-foreground-800">{t("nav.version")}</p>
              <p className="text-[11px] text-foreground-500">{t("nav.systemStatus")}</p>
            </div>
          </div>

          {/* Icon-only badge (desktop collapsed) */}
          {collapsed && (
            <div className="hidden justify-center lg:flex">
              <span
                className="flex h-8 w-8 items-center justify-center rounded-full bg-accent-100 text-accent-700"
                title={t("nav.version")}
              >
                <i className="ri-shield-check-line text-base" aria-hidden="true" />
              </span>
            </div>
          )}

          {onToggleCollapse && (
            <button
              type="button"
              onClick={onToggleCollapse}
              title={collapsed ? t("common.expand") : t("common.collapse")}
              className="mt-3 hidden w-full items-center justify-center gap-2 whitespace-nowrap rounded-md border border-background-200 px-2 py-1.5 text-[11px] font-medium text-foreground-500 transition-colors hover:bg-background-100 hover:text-foreground-800 lg:flex"
            >
              <i className={collapsed ? "ri-arrow-right-s-line" : "ri-arrow-left-s-line"} />
              <span className={collapsed ? "lg:hidden" : ""}>{collapsed ? t("common.expand") : t("common.collapse")}</span>
            </button>
          )}
        </div>
      </aside>
    </>
  );
}
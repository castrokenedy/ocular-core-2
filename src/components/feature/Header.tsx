import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useTheme } from "@/hooks/useTheme";
import { useAuth } from "@/hooks/useAuth";
import LanguageSwitcher from "@/components/feature/LanguageSwitcher";
import OrganizationSwitcher from "@/components/feature/OrganizationSwitcher";
import DemoBadge from "@/components/feature/DemoBadge";
import { DEMO_MODE } from "@/config/demo";
import { useDemoSession } from "@/config/demoSession";
import { getAllSyntheticPatients, resetDemoWorkspace } from "@/mocks/synthetic/clinicalWorkspaceStore";

interface HeaderProps {
  onMenuClick: () => void;
}

interface Notification {
  id: number;
  icon: string;
  tone: string;
  titleKey: string;
  descKey: string;
  timeKey: string;
}

const notifications: Notification[] = [
  { id: 1, icon: "ri-alert-line", tone: "text-amber-600", titleKey: "header.notif.deviceAlert.title", descKey: "header.notif.deviceAlert.desc", timeKey: "header.time.minutesAgo" },
  { id: 2, icon: "ri-brain-line", tone: "text-accent-600", titleKey: "header.notif.aiDone.title", descKey: "header.notif.aiDone.desc", timeKey: "header.time.minutesAgo" },
  { id: 3, icon: "ri-time-line", tone: "text-primary-600", titleKey: "header.notif.retisync.title", descKey: "header.notif.retisync.desc", timeKey: "header.time.hoursAgo" },
  { id: 4, icon: "ri-file-text-line", tone: "text-secondary-600", titleKey: "header.notif.report.title", descKey: "header.notif.report.desc", timeKey: "header.time.hoursAgo" },
];

const TIME_COUNT: Record<string, number> = {
  "header.time.minutesAgo": 8,
  "header.time.hoursAgo": 2,
};

export default function Header({ onMenuClick }: HeaderProps) {
  const [notifOpen, setNotifOpen] = useState(false);
  const [userOpen, setUserOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const searchInputRef = useRef<HTMLInputElement>(null);
  const notifRef = useRef<HTMLDivElement>(null);
  const userRef = useRef<HTMLDivElement>(null);
  const { dark, toggle } = useTheme();
  const { user, profile, signOut } = useAuth();
  const demo = useDemoSession();
  const { t } = useTranslation();
  const navigate = useNavigate();

  const displayName = profile?.full_name || user?.email?.split("@")[0] || t("header.userFallback");
  const initials = displayName
    .split(" ")
    .map((n) => n[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
  const roleLabel =
    profile?.role === "recepcao"
      ? t("header.role.reception")
      : profile?.role === "clinica"
        ? t("header.role.clinic")
        : t("header.role.physician");

  const handleLogout = async () => {
    setUserOpen(false);
    await signOut();
    navigate("/login", { replace: true });
  };

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) setNotifOpen(false);
      if (userRef.current && !userRef.current.contains(e.target as Node)) setUserOpen(false);
    }
    function handleKey(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    }
    document.addEventListener("mousedown", handleClick);
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("mousedown", handleClick);
      document.removeEventListener("keydown", handleKey);
    };
  }, []);

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!DEMO_MODE) {
      return [
        { label: "Michael Thompson", sub: "00293821", to: "/patients/SYN-000001", icon: "ri-user-heart-line" },
        { label: "Sarah Williams", sub: "00310457", to: "/patients/SYN-000002", icon: "ri-user-heart-line" },
        { label: "Macular OCT", sub: t("nav.exams"), to: "/exams", icon: "ri-scan-2-line" },
      ];
    }
    const patients = getAllSyntheticPatients();
    if (!q) {
      return [
        { label: "Michael Thompson", sub: "MRN 00293821 · Ficha Clínica", to: "/patients/SYN-000001", icon: "ri-user-heart-line" },
        { label: "Sarah Williams", sub: "MRN 00310457 · Ficha Clínica", to: "/patients/SYN-000002", icon: "ri-user-heart-line" },
        { label: "Portal Médico (Agenda & Fila)", sub: "Atendimento", to: "/medico", icon: "ri-stethoscope-line" },
        { label: "Central da Recepção", sub: "Agendamento & Check-in", to: "/recepcao", icon: "ri-calendar-schedule-line" },
      ];
    }
    return patients
      .filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          (p.medical_record_number ?? "").toLowerCase().includes(q) ||
          p.id.toLowerCase().includes(q)
      )
      .slice(0, 6)
      .map((p) => ({
        label: p.name,
        sub: `MRN ${p.medical_record_number ?? p.id}`,
        to: `/patients/${p.id}`,
        icon: "ri-user-heart-line",
      }));
  }, [searchQuery, t]);

  return (
    <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-background-200 bg-background-50/90 px-4 backdrop-blur md:px-6">
      {/* Menu (mobile) */}
      <button
        type="button"
        onClick={onMenuClick}
        className="flex h-9 w-9 items-center justify-center rounded-md text-foreground-600 hover:bg-background-100 lg:hidden"
        aria-label={t("header.menuOpen")}
      >
        <i className="ri-menu-line text-xl" />
      </button>

      {/* Global search */}
      <div className="relative max-w-md flex-1">
        <div className="flex items-center gap-2 rounded-md border border-background-200 bg-background-100/60 px-3 py-2 focus-within:border-primary-400">
          <i className="ri-search-line text-sm text-foreground-400" aria-hidden="true" />
          <input
            ref={searchInputRef}
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={t("header.searchPlaceholder")}
            onFocus={() => setSearchOpen(true)}
            onBlur={() => setTimeout(() => setSearchOpen(false), 180)}
            className="w-full bg-transparent text-sm text-foreground-900 placeholder:text-foreground-400 focus:outline-none"
          />
          <kbd className="hidden rounded border border-background-300 bg-background-50 px-1.5 py-0.5 text-[10px] font-medium text-foreground-400 md:inline">
            Ctrl+K
          </kbd>
        </div>
        {searchOpen && (
          <div className="absolute left-0 right-0 top-full z-30 mt-1 overflow-hidden rounded-md border border-background-200 bg-background-50 shadow-lg">
            <p className="px-3 py-2 text-[11px] font-semibold uppercase tracking-wider text-foreground-400">
              {searchQuery.trim() ? "Pacientes encontrados" : t("header.quickResults")}
            </p>
            {searchResults.length === 0 ? (
              <p className="px-3 py-3 text-xs text-foreground-500">Nenhum paciente encontrado.</p>
            ) : (
              searchResults.map((r) => (
                <Link
                  key={`${r.to}-${r.label}`}
                  to={r.to}
                  onMouseDown={() => {
                    setSearchQuery("");
                    setSearchOpen(false);
                  }}
                  className="flex w-full items-center gap-2.5 px-3 py-2 text-left text-sm text-foreground-700 hover:bg-background-100"
                >
                  <i className={`${r.icon} text-sm text-primary-600`} aria-hidden="true" />
                  <span className="truncate font-medium">{r.label}</span>
                  <span className="ml-auto shrink-0 text-xs text-foreground-400">{r.sub}</span>
                </Link>
              ))
            )}
          </div>
        )}
      </div>

      <div className="ml-auto flex items-center gap-2">
        {DEMO_MODE && (
          <div
            className="hidden items-center rounded-md border border-background-200 bg-background-100 p-0.5 xl:inline-flex"
            role="group"
            aria-label="Perfil de homologação"
          >
            <button
              type="button"
              onClick={() => {
                demo.setRole("medico");
                navigate("/medico");
              }}
              className={`rounded px-2.5 py-1 text-xs font-semibold transition-colors ${
                demo.role === "medico"
                  ? "bg-background-50 text-primary-700 shadow-sm"
                  : "text-foreground-500 hover:text-foreground-800"
              }`}
            >
              <i className="ri-stethoscope-line mr-1" />
              Médico
            </button>
            <button
              type="button"
              onClick={() => {
                demo.setRole("recepcao");
                navigate("/recepcao");
              }}
              className={`rounded px-2.5 py-1 text-xs font-semibold transition-colors ${
                demo.role === "recepcao"
                  ? "bg-background-50 text-primary-700 shadow-sm"
                  : "text-foreground-500 hover:text-foreground-800"
              }`}
            >
              <i className="ri-calendar-schedule-line mr-1" />
              Recepção
            </button>
          </div>
        )}

        {DEMO_MODE && <DemoBadge />}

        {/* Active organization (multi-tenant indicator) */}
        <OrganizationSwitcher />

        {/* Language */}
        <LanguageSwitcher />

        {/* Theme toggle */}
        <button
          type="button"
          onClick={toggle}
          className="flex h-9 w-9 items-center justify-center rounded-md text-foreground-600 hover:bg-background-100"
          aria-label={dark ? t("header.themeLight") : t("header.themeDark")}
          title={dark ? t("header.themeLight") : t("header.themeDark")}
        >
          <i className={`text-xl ${dark ? "ri-sun-line" : "ri-moon-line"}`} aria-hidden="true" />
        </button>

        {/* Notifications */}
        <div className="relative" ref={notifRef}>
          <button
            type="button"
            onClick={() => setNotifOpen((v) => !v)}
            className="relative flex h-9 w-9 items-center justify-center rounded-md text-foreground-600 hover:bg-background-100"
            aria-label={t("header.notifications")}
          >
            <i className="ri-notification-3-line text-xl" aria-hidden="true" />
            <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-rose-500 ring-2 ring-background-50" />
          </button>
          {notifOpen && (
            <div className="absolute right-0 top-full z-30 mt-1 w-80 overflow-hidden rounded-md border border-background-200 bg-background-50 shadow-sm">
              <div className="flex items-center justify-between border-b border-background-200 px-4 py-3">
                <p className="text-sm font-semibold text-foreground-950">{t("header.notifications")}</p>
                <span className="rounded-full bg-primary-100 px-2 py-0.5 text-[11px] font-semibold text-primary-700">
                  {t("header.newCount", { count: notifications.length })}
                </span>
              </div>
              <ul>
                {notifications.map((n) => (
                  <li key={n.id}>
                    <button
                      type="button"
                      className="flex w-full items-start gap-3 px-4 py-3 text-left hover:bg-background-100"
                    >
                      <span className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-background-100 ${n.tone}`}>
                        <i className={`${n.icon} text-base`} aria-hidden="true" />
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-foreground-800">{t(n.titleKey)}</p>
                        <p className="truncate text-xs text-foreground-500">{t(n.descKey)}</p>
                        <p className="mt-0.5 text-[11px] text-foreground-400">
                          {t(n.timeKey, { count: TIME_COUNT[n.timeKey] ?? 0 })}
                        </p>
                      </div>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        {/* User */}
        <div className="relative" ref={userRef}>
          <button
            type="button"
            onClick={() => setUserOpen((v) => !v)}
            className="flex items-center gap-2 rounded-md px-1.5 py-1 hover:bg-background-100"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-primary-500 to-accent-500 text-xs font-bold text-background-50">
              {initials}
            </span>
            <div className="hidden text-left leading-tight md:block">
              <p className="max-w-[140px] truncate text-xs font-semibold text-foreground-900">{displayName}</p>
              <p className="text-[11px] text-foreground-500">{roleLabel}</p>
            </div>
            <i className="ri-arrow-down-s-line text-sm text-foreground-400" aria-hidden="true" />
          </button>
          {userOpen && (
            <div className="absolute right-0 top-full z-30 mt-1 w-64 overflow-hidden rounded-md border border-background-200 bg-background-50 shadow-lg">
              {DEMO_MODE && (
                <div className="border-b border-background-200 px-4 py-2.5">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-foreground-400">
                    Perfil ativo (sintético)
                  </p>
                  <div className="mt-1.5 grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        demo.setRole("medico");
                        setUserOpen(false);
                        navigate("/medico");
                      }}
                      className={`rounded px-2 py-1.5 text-xs font-semibold ${
                        demo.role === "medico" ? "bg-primary-500 text-white" : "bg-background-100 text-foreground-700"
                      }`}
                    >
                      Médico
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        demo.setRole("recepcao");
                        setUserOpen(false);
                        navigate("/recepcao");
                      }}
                      className={`rounded px-2 py-1.5 text-xs font-semibold ${
                        demo.role === "recepcao" ? "bg-primary-500 text-white" : "bg-background-100 text-foreground-700"
                      }`}
                    >
                      Recepção
                    </button>
                  </div>
                </div>
              )}
              <Link
                to="/settings"
                onClick={() => setUserOpen(false)}
                className="flex w-full items-center gap-3 px-4 py-2.5 text-left text-sm text-foreground-700 hover:bg-background-100"
              >
                <i className="ri-settings-3-line text-base text-foreground-400" aria-hidden="true" />
                {t("header.settings")}
              </Link>
              {DEMO_MODE && (
                <button
                  type="button"
                  onClick={() => {
                    resetDemoWorkspace();
                    setUserOpen(false);
                  }}
                  className="flex w-full items-center gap-3 px-4 py-2.5 text-left text-sm text-amber-700 hover:bg-amber-50"
                >
                  <i className="ri-restart-line text-base" aria-hidden="true" />
                  Restaurar dados sintéticos
                </button>
              )}
              {!DEMO_MODE && (
                <button
                  type="button"
                  onClick={handleLogout}
                  className="flex w-full items-center gap-3 px-4 py-2.5 text-left text-sm text-foreground-700 hover:bg-background-100"
                >
                  <i className="ri-logout-box-r-line text-base text-foreground-400" aria-hidden="true" />
                  {t("header.logout")}
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </header>
  );
}

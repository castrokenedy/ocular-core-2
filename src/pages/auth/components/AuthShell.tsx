import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import LanguageSwitcher from "@/components/feature/LanguageSwitcher";

interface AuthShellProps {
  title: string;
  subtitle: string;
  children: ReactNode;
  footer?: ReactNode;
}

const benefits = [
  { icon: "ri-image-2-line", key: "auth.brand.benefit1" },
  { icon: "ri-brain-line", key: "auth.brand.benefit2" },
  { icon: "ri-time-line", key: "auth.brand.benefit3" },
];

export default function AuthShell({ title, subtitle, children, footer }: AuthShellProps) {
  const { t } = useTranslation();
  return (
    <div className="min-h-screen bg-background-50 lg:grid lg:grid-cols-[1.05fr_1fr]">
      {/* Brand panel */}
      <div className="relative hidden overflow-hidden bg-gradient-to-br from-primary-900 to-primary-950 lg:flex lg:flex-col lg:justify-between lg:p-12">
        <div
          className="pointer-events-none absolute inset-0 opacity-60"
          style={{
            backgroundImage:
              "radial-gradient(60rem 60rem at 15% -10%, oklch(var(--primary-600) / 0.55), transparent 60%), radial-gradient(50rem 50rem at 110% 110%, oklch(var(--accent-600) / 0.35), transparent 55%)",
          }}
        />
        <Link to="/" className="relative z-10 flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-background-50/15 text-background-50 backdrop-blur">
            <i className="ri-eye-line text-xl" aria-hidden="true" />
          </span>
          <span className="leading-tight">
            <span className="block font-heading text-lg font-bold tracking-tight text-background-50">
              {t("app.name")}
            </span>
            <span className="block text-[10px] font-medium uppercase tracking-widest text-background-50/60">
              {t("app.core")}
            </span>
          </span>
        </Link>

        <div className="relative z-10 max-w-md">
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-accent-300">
            {t("app.tagline")}
          </p>
          <h2 className="mt-4 font-heading text-3xl font-bold leading-tight text-background-50">
            {t("auth.brand.headline")}
          </h2>
          <ul className="mt-8 space-y-4">
            {benefits.map((b) => (
              <li key={b.key} className="flex items-center gap-3 text-sm text-background-50/85">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-background-50/10">
                  <i className={`${b.icon} text-base text-accent-300`} aria-hidden="true" />
                </span>
                {t(b.key)}
              </li>
            ))}
          </ul>
        </div>

        <p className="relative z-10 text-xs text-background-50/50">{t("auth.brand.footer")}</p>
      </div>

      {/* Form side */}
      <div className="flex items-center justify-center px-4 py-10 md:px-8">
        <div className="w-full max-w-md">
          <div className="mb-8 flex items-center justify-between">
            <Link to="/" className="flex items-center gap-2.5 lg:hidden">
              <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary-500 text-background-50">
                <i className="ri-eye-line text-lg" aria-hidden="true" />
              </span>
              <span className="font-heading text-lg font-bold tracking-tight text-foreground-950">
                {t("app.name")}
              </span>
            </Link>
            <div className="ml-auto">
              <LanguageSwitcher variant="inline" />
            </div>
          </div>

          <h1 className="font-heading text-2xl font-bold text-foreground-950">{title}</h1>
          <p className="mt-2 text-sm text-foreground-500">{subtitle}</p>

          <div className="mt-8">{children}</div>

          {footer && <div className="mt-6">{footer}</div>}
        </div>
      </div>
    </div>
  );
}
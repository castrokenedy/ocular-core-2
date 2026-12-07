import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useDemoModal } from "@/pages/landing/components/DemoModal";
import LanguageSwitcher from "@/components/feature/LanguageSwitcher";

const links = [
  { labelKey: "landing.nav.platform", href: "#plataforma" },
  { labelKey: "landing.nav.features", href: "#recursos" },
  { labelKey: "landing.nav.howItWorks", href: "#como-funciona" },
  { labelKey: "landing.nav.integrations", href: "#integracoes" },
  { labelKey: "landing.nav.ecosystem", href: "#ecossistema" },
];

export default function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const { openDemo } = useDemoModal();
  const { t } = useTranslation();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll);
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const light = !scrolled && !open;

  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 transition-all duration-200 ${
        scrolled || open
          ? "border-b border-background-200 bg-background-50/90 backdrop-blur"
          : "bg-transparent"
      }`}
    >
      <nav className="mx-auto flex h-16 w-full items-center justify-between px-4 md:px-6 lg:px-8">
        <Link to="/" className="flex items-center gap-2.5">
          <span
            className={`flex h-9 w-9 items-center justify-center rounded-lg ${
              light ? "bg-background-50/15 text-background-50 backdrop-blur" : "bg-primary-500 text-background-50"
            }`}
          >
            <i className="ri-eye-line text-lg" aria-hidden="true" />
          </span>
          <span
            className={`font-heading text-lg font-bold tracking-tight ${
              light ? "text-background-50" : "text-foreground-950"
            }`}
          >
            {t("app.name")}
          </span>
        </Link>

        <div className="hidden items-center gap-4 lg:flex xl:gap-6">
          {links.map((l) => (
            <a
              key={l.href}
              href={l.href}
              className={`whitespace-nowrap text-sm font-medium transition-colors ${
                light ? "text-background-50/80 hover:text-background-50" : "text-foreground-600 hover:text-foreground-950"
              }`}
            >
              {t(l.labelKey)}
            </a>
          ))}
        </div>

        <div className="hidden items-center gap-2 lg:flex">
          <LanguageSwitcher />
          <Link
            to="/login"
            className={`whitespace-nowrap rounded-md px-3.5 py-2 text-sm font-semibold transition-colors ${
              light ? "text-background-50 hover:bg-background-50/10" : "text-foreground-700 hover:bg-background-100"
            }`}
          >
            {t("landing.nav.login")}
          </Link>
          <button
            type="button"
            onClick={openDemo}
            className="whitespace-nowrap rounded-md bg-primary-500 px-3.5 py-2 text-sm font-semibold text-background-50 hover:bg-primary-600"
          >
            {t("landing.nav.requestDemo")}
          </button>
        </div>

        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className={`flex h-9 w-9 items-center justify-center rounded-md lg:hidden ${
            light ? "text-background-50" : "text-foreground-700"
          }`}
          aria-label={t("header.menuOpen")}
        >
          <i className={`text-xl ${open ? "ri-close-line" : "ri-menu-line"}`} />
        </button>
      </nav>

      {open && (
        <div className="border-t border-background-200 bg-background-50 px-4 py-4 lg:hidden">
          <div className="flex flex-col gap-1">
            {links.map((l) => (
              <a
                key={l.href}
                href={l.href}
                onClick={() => setOpen(false)}
                className="rounded-md px-3 py-2.5 text-sm font-medium text-foreground-700 hover:bg-background-100"
              >
                {t(l.labelKey)}
              </a>
            ))}
          </div>
          <div className="mt-3 flex items-center justify-between border-t border-background-200 pt-3">
            <LanguageSwitcher variant="inline" />
            <div className="flex gap-2">
              <Link
                to="/login"
                onClick={() => setOpen(false)}
                className="whitespace-nowrap rounded-md border border-background-200 px-4 py-2 text-center text-sm font-semibold text-foreground-700"
              >
                {t("landing.nav.login")}
              </Link>
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  openDemo();
                }}
                className="whitespace-nowrap rounded-md bg-primary-500 px-4 py-2 text-center text-sm font-semibold text-background-50"
              >
                {t("landing.nav.requestDemo")}
              </button>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";

interface FooterColumn {
  titleKey: string;
  links: { labelKey: string; href: string }[];
}

const columns: FooterColumn[] = [
  {
    titleKey: "landing.footer.col.platform",
    links: [
      { labelKey: "landing.features.f1.title", href: "#plataforma" },
      { labelKey: "landing.viewer.title", href: "#recursos" },
      { labelKey: "landing.features.f3.title", href: "#recursos" },
      { labelKey: "landing.footer.link.reports", href: "#recursos" },
    ],
  },
  {
    titleKey: "landing.footer.col.intelligence",
    links: [
      { labelKey: "landing.features.f4.title", href: "#retisync" },
      { labelKey: "landing.features.f5.title", href: "#ocular-ai" },
    ],
  },
  {
    titleKey: "landing.footer.col.integrations",
    links: [
      { labelKey: "landing.footer.link.devices", href: "#integracoes" },
      { labelKey: "landing.features.f6.title", href: "#integracoes" },
      { labelKey: "landing.features.f8.title", href: "#ecossistema" },
    ],
  },
  {
    titleKey: "landing.footer.col.ecosystem",
    links: [
      { labelKey: "landing.footer.link.patientPortal", href: "#ecossistema" },
      { labelKey: "landing.footer.link.expertNetwork", href: "#ecossistema" },
      { labelKey: "landing.footer.link.marketplace", href: "#ecossistema" },
    ],
  },
  {
    titleKey: "landing.footer.col.company",
    links: [
      { labelKey: "landing.footer.link.about", href: "#" },
      { labelKey: "landing.footer.link.contact", href: "#" },
      { labelKey: "landing.footer.link.privacy", href: "#" },
      { labelKey: "landing.footer.link.terms", href: "#" },
    ],
  },
];

export default function Footer() {
  const { t } = useTranslation();
  return (
    <footer className="bg-primary-950">
      <div className="mx-auto max-w-6xl px-4 py-16 md:px-6">
        <div className="grid grid-cols-2 gap-10 md:grid-cols-6">
          <div className="col-span-2">
            <Link to="/" className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-background-50/15 text-background-50">
                <i className="ri-eye-line text-lg" aria-hidden="true" />
              </span>
              <span className="font-heading text-lg font-bold tracking-tight text-background-50">
                {t("app.name")}
              </span>
            </Link>
            <p className="mt-4 max-w-xs text-sm leading-relaxed text-background-50/60">
              {t("landing.footer.tagline")}
            </p>
          </div>

          {columns.map((col) => (
            <div key={col.titleKey}>
              <h3 className="font-heading text-sm font-bold text-background-50">{t(col.titleKey)}</h3>
              <ul className="mt-4 space-y-2.5">
                {col.links.map((l) => (
                  <li key={l.labelKey}>
                    <a
                      href={l.href}
                      className="text-sm text-background-50/60 transition-colors hover:text-background-50"
                    >
                      {t(l.labelKey)}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-12 flex flex-col gap-3 border-t border-background-50/10 pt-8 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-background-50/50">{t("landing.footer.rights")}</p>
          <div className="flex items-center gap-4">
            {["ri-linkedin-fill", "ri-twitter-x-fill", "ri-instagram-line"].map((icon) => (
              <a
                key={icon}
                href="#"
                rel="nofollow"
                className="flex h-8 w-8 items-center justify-center rounded-md text-background-50/60 hover:bg-background-50/10 hover:text-background-50"
                aria-label={t("landing.footer.social")}
              >
                <i className={`${icon} text-base`} />
              </a>
            ))}
          </div>
        </div>
      </div>
    </footer>
  );
}
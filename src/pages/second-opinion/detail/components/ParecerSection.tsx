import { useState } from "react";
import { useTranslation } from "react-i18next";
import { formatDate } from "@/lib/i18nFormat";

interface Props {
  specialistName: string;
  date: string | null;
  text: string;
}

/** Card do parecer do especialista + visualização ampliada (demonstrativo). */
export default function ParecerSection({ specialistName, date, text }: Props) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);

  return (
    <section className="rounded-lg border border-accent-200 bg-accent-50/60 p-4">
      <div className="mb-3 flex items-center gap-2">
        <i className="ri-award-line text-accent-700" aria-hidden="true" />
        <h2 className="text-xs font-bold uppercase tracking-wide text-accent-900">
          {t("secondOpinion.detail.parecer.title")}
        </h2>
      </div>

      <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-wider text-accent-800">
            {t("secondOpinion.detail.parecer.specialist")}
          </p>
          <p className="font-semibold text-foreground-900">{specialistName}</p>
        </div>
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-wider text-accent-800">
            {t("secondOpinion.detail.parecer.date")}
          </p>
          <p className="font-semibold text-foreground-900">{date ? formatDate(date) : "—"}</p>
        </div>
      </div>

      <p className="mt-3 line-clamp-3 text-sm leading-relaxed text-foreground-700">{text}</p>

      <button
        type="button"
        onClick={() => setOpen(true)}
        className="mt-3 flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-md border border-accent-300 bg-background-50 px-3 py-1.5 text-xs font-semibold text-accent-800 hover:bg-accent-100"
      >
        <i className="ri-file-text-line" aria-hidden="true" />
        {t("secondOpinion.detail.action.viewParecer")}
      </button>

      {open && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-foreground-950/60" onClick={() => setOpen(false)} />
          <div className="relative flex max-h-[88vh] w-full max-w-2xl flex-col overflow-hidden rounded-lg border border-background-200 bg-background-50">
            <div className="flex items-center justify-between border-b border-background-200 px-5 py-3.5">
              <div>
                <h3 className="text-sm font-bold text-foreground-950">{t("secondOpinion.detail.parecer.title")}</h3>
                <p className="text-[11px] text-foreground-500">
                  {[specialistName, date ? formatDate(date) : null].filter(Boolean).join(" · ")}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label={t("secondOpinion.detail.preview.close")}
                className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-md text-foreground-500 hover:bg-background-100"
              >
                <i className="ri-close-line text-lg" aria-hidden="true" />
              </button>
            </div>
            <div className="overflow-y-auto p-5">
              <p className="whitespace-pre-line text-sm leading-relaxed text-foreground-800">{text}</p>
            </div>
            <div className="flex items-center justify-end gap-2 border-t border-background-200 px-5 py-3.5">
              <button
                type="button"
                onClick={() => window.print()}
                className="flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-md border border-background-200 px-3.5 py-2 text-sm font-medium text-foreground-700 hover:bg-background-100"
              >
                <i className="ri-printer-line" aria-hidden="true" />
                {t("secondOpinion.detail.action.print")}
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="whitespace-nowrap rounded-md bg-primary-500 px-4 py-2 text-sm font-semibold text-background-50 hover:bg-primary-600"
              >
                {t("secondOpinion.detail.preview.close")}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
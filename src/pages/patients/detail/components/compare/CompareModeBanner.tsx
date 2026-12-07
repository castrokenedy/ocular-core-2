import { useTranslation } from "react-i18next";

interface Props {
  count: number;
  onExit: () => void;
}

/**
 * Faixa do modo de seleção longitudinal. Deixa explícito o que a interface
 * espera do usuário e oferece a saída do modo. Nunca usa apenas cor: ícone,
 * texto e contador.
 */
export default function CompareModeBanner({ count, onExit }: Props) {
  const { t } = useTranslation();

  return (
    <div className="mb-3 flex flex-wrap items-center gap-3 rounded-lg border border-accent-300 bg-accent-50 px-4 py-2.5">
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-accent-500 text-background-50 dark:text-foreground-950">
        <i className="ri-layout-column-line text-lg" aria-hidden="true" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-bold text-accent-900">{t("patient.compare.mode.title")}</p>
        <p className="text-xs text-accent-800/80">{t("patient.compare.mode.message")}</p>
      </div>
      <span className="whitespace-nowrap rounded-full bg-accent-100 px-2.5 py-1 text-[11px] font-semibold text-accent-900">
        {t("patient.compare.mode.counter", { count })}
      </span>
      <button
        type="button"
        onClick={onExit}
        className="flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-md border border-accent-300 bg-background-50 px-3 py-1.5 text-xs font-medium text-accent-900 transition-colors hover:bg-accent-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-400"
      >
        <i className="ri-close-line" aria-hidden="true" />
        {t("patient.compare.mode.exit")}
      </button>
    </div>
  );
}
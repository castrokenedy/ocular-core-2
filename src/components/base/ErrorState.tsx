import { useTranslation } from "react-i18next";

interface ErrorStateProps {
  /** Optional specific message. Falls back to a localized generic message. */
  message?: string;
  title?: string;
  onRetry?: () => void;
  className?: string;
}

export default function ErrorState({ message, title, onRetry, className = "" }: ErrorStateProps) {
  const { t } = useTranslation();
  return (
    <div className={`flex flex-col items-center justify-center px-6 py-16 text-center ${className}`}>
      <span className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-rose-50 text-rose-500">
        <i className="ri-error-warning-line text-2xl" aria-hidden="true" />
      </span>
      <p className="text-sm font-semibold text-foreground-800">{title ?? t("error.title")}</p>
      <p className="mt-1 max-w-md text-sm text-foreground-500">
        {message ?? t("error.description")}
      </p>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="mt-5 whitespace-nowrap rounded-md bg-primary-500 px-4 py-2 text-sm font-semibold text-background-50 transition-colors hover:bg-primary-600"
        >
          {t("common.tryAgain")}
        </button>
      )}
    </div>
  );
}
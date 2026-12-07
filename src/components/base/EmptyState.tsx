import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";

interface EmptyStateProps {
  icon?: string;
  title?: string;
  description?: string;
  action?: ReactNode;
  className?: string;
}

export default function EmptyState({
  icon = "ri-inbox-line",
  title,
  description,
  action,
  className = "",
}: EmptyStateProps) {
  const { t } = useTranslation();
  return (
    <div className={`flex flex-col items-center justify-center px-6 py-16 text-center ${className}`}>
      <span className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-background-100 text-foreground-400">
        <i className={`${icon} text-2xl`} aria-hidden="true" />
      </span>
      <p className="text-sm font-semibold text-foreground-800">{title ?? t("empty.title")}</p>
      <p className="mt-1 max-w-sm text-sm text-foreground-500">
        {description ?? t("empty.description")}
      </p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
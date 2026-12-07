import { useState } from "react";
import { useTranslation } from "react-i18next";

interface Props {
  open: boolean;
  onClose: () => void;
  onConfirm: (text: string) => void;
}

/** Modal demonstrativo para o especialista registrar o parecer. */
export default function EmitParecerModal({ open, onClose, onConfirm }: Props) {
  const { t } = useTranslation();
  const [text, setText] = useState("");

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-foreground-950/60" onClick={onClose} />
      <div className="relative w-full max-w-lg overflow-hidden rounded-lg border border-background-200 bg-background-50">
        <div className="flex items-center justify-between border-b border-background-200 px-5 py-3.5">
          <h3 className="text-sm font-bold text-foreground-950">{t("secondOpinion.detail.emit.title")}</h3>
          <button
            type="button"
            onClick={onClose}
            aria-label={t("secondOpinion.detail.preview.close")}
            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-md text-foreground-500 hover:bg-background-100"
          >
            <i className="ri-close-line text-lg" aria-hidden="true" />
          </button>
        </div>
        <div className="p-5">
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value.slice(0, 500))}
            rows={6}
            maxLength={500}
            placeholder={t("secondOpinion.detail.emit.placeholder")}
            className="w-full resize-none rounded-md border border-background-200 bg-background-50 p-3 text-sm leading-relaxed text-foreground-900 placeholder:text-foreground-400 focus:border-primary-400 focus:outline-none"
          />
          <p className="mt-1 text-right text-[11px] text-foreground-400">{text.length}/500</p>
        </div>
        <div className="flex items-center justify-end gap-2 border-t border-background-200 px-5 py-3.5">
          <button
            type="button"
            onClick={onClose}
            className="whitespace-nowrap rounded-md border border-background-200 px-4 py-2 text-sm font-medium text-foreground-700 hover:bg-background-100"
          >
            {t("secondOpinion.detail.emit.cancel")}
          </button>
          <button
            type="button"
            disabled={text.trim().length === 0}
            onClick={() => onConfirm(text.trim())}
            className="flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-md bg-primary-500 px-4 py-2 text-sm font-semibold text-background-50 hover:bg-primary-600 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <i className="ri-send-plane-line" aria-hidden="true" />
            {t("secondOpinion.detail.emit.confirm")}
          </button>
        </div>
      </div>
    </div>
  );
}
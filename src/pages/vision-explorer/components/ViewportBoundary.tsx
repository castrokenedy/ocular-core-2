import { Component, type ReactNode } from "react";
import { useTranslation } from "react-i18next";

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
}

/**
 * Isolates the experimental 3D viewport. If the WebGL viewport ever throws during
 * render, the rest of the OCULAR workspace keeps working — the lab module simply
 * degrades to an elegant message.
 */
export default class ViewportBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return <ViewportFallback />;
    }
    return this.props.children;
  }
}

function ViewportFallback() {
  const { t } = useTranslation();
  return (
    <div className="flex h-full w-full flex-col items-center justify-center gap-3 rounded-lg border border-[#42d2e1]/15 bg-[#020a0f] px-8 text-center">
      <span className="flex h-12 w-12 items-center justify-center rounded-full border border-[#13d8e8]/30 text-[#13d8e8]">
        <i className="ri-error-warning-line text-2xl" aria-hidden="true" />
      </span>
      <p className="text-sm font-semibold text-[#f3f8fa]">{t("vision.viewport.failedTitle")}</p>
      <p className="max-w-sm text-xs leading-relaxed text-[#8faab5]">{t("vision.viewport.failedDesc")}</p>
    </div>
  );
}
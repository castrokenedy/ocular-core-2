import { useCallback, useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";

interface ImageCanvasProps {
  src: string;
  alt: string;
  zoom: number;
  activeTools: string[];
  onPick?: () => void;
  loadingLabel?: string;
  /** Laterality chip shown in a corner of the viewport (OD / OS). */
  eyeLabel?: string;
}

type LoadState = "loading" | "ready" | "error";

export default function ImageCanvas({
  src,
  alt,
  zoom,
  activeTools,
  onPick,
  loadingLabel,
  eyeLabel,
}: ImageCanvasProps) {
  const { t } = useTranslation();
  const [state, setState] = useState<LoadState>("loading");
  const [retryKey, setRetryKey] = useState(0);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const dragStart = useRef({ x: 0, y: 0 });
  const panStart = useRef({ x: 0, y: 0 });

  /**
   * The load state is driven EXCLUSIVELY by the rendered <img> onLoad/onError.
   * A detached preloader (`new Image()`) is unreliable: its `load` event can fire
   * before the handler is attached for cached images, leaving the canvas blank
   * forever while the plain <img> thumbnails still render. Keeping the state on
   * the element itself removes that race entirely.
   */
  useEffect(() => {
    setState("loading");
  }, [src, retryKey]);

  const panEnabled = activeTools.includes("pan") || zoom > 1;

  const onMouseDown = useCallback(
    (e: React.MouseEvent) => {
      if (!panEnabled) return;
      setDragging(true);
      dragStart.current = { x: e.clientX, y: e.clientY };
      panStart.current = { ...pan };
    },
    [panEnabled, pan]
  );

  const onMouseMove = useCallback(
    (e: React.MouseEvent) => {
      if (!dragging) return;
      const dx = e.clientX - dragStart.current.x;
      const dy = e.clientY - dragStart.current.y;
      setPan({ x: panStart.current.x + dx, y: panStart.current.y + dy });
    },
    [dragging]
  );

  const onMouseUp = useCallback(() => {
    setDragging(false);
  }, []);

  // Reset pan when zoom resets to 1
  useEffect(() => {
    if (zoom <= 1) setPan({ x: 0, y: 0 });
  }, [zoom]);

  return (
    <div
      ref={containerRef}
      className={`relative flex h-full w-full items-center justify-center overflow-hidden ${
        panEnabled ? (dragging ? "cursor-grabbing" : "cursor-grab") : "cursor-default"
      }`}
      onMouseDown={onMouseDown}
      onMouseMove={onMouseMove}
      onMouseUp={onMouseUp}
      onMouseLeave={onMouseUp}
    >
      {/* Discrete loading indicator — never a silent black canvas */}
      {state === "loading" && src && (
        <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-2 text-foreground-300">
          <i className="ri-loader-4-line animate-spin text-3xl" aria-hidden="true" />
          <span className="text-xs">{loadingLabel ?? t("viewer.loadingImage")}</span>
        </div>
      )}

      {/* Explicit error state with retry — a failed image never looks like a black screen */}
      {state === "error" && (
        <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-3 text-foreground-300">
          <i className="ri-error-warning-line text-3xl" aria-hidden="true" />
          <p className="text-sm font-medium">{t("viewer.imageError")}</p>
          <button
            type="button"
            onClick={() => setRetryKey((k) => k + 1)}
            className="flex items-center gap-1.5 whitespace-nowrap rounded-md bg-primary-500 px-3 py-1.5 text-xs font-semibold text-background-50 hover:bg-primary-600"
          >
            <i className="ri-refresh-line" aria-hidden="true" /> {t("viewer.retry")}
          </button>
        </div>
      )}

      {eyeLabel && (
        <span className="absolute left-3 top-3 z-20 rounded-full bg-foreground-950/70 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-background-50">
          {eyeLabel}
        </span>
      )}

      <img
        key={retryKey}
        src={src}
        alt={alt}
        onClick={onPick}
        onLoad={() => setState("ready")}
        onError={() => setState("error")}
        className={`max-h-full max-w-full rounded-md object-contain transition-opacity duration-300 ${
          state === "ready" ? "opacity-100" : "opacity-0"
        }`}
        style={{
          transform: `scale(${zoom}) translate(${pan.x / zoom}px, ${pan.y / zoom}px)`,
          transformOrigin: "center center",
        }}
        draggable={false}
      />
    </div>
  );
}
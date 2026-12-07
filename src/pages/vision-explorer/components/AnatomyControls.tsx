import { useTranslation } from "react-i18next";
import type { LayerOpacityState, LayerState } from "@/pages/vision-explorer/lib/retinaScene";
import {
  ANATOMY_LAYERS,
  OPACITY_LAYERS,
  type AnatomyLayerId,
  type Eye,
  type StructureId,
} from "@/pages/vision-explorer/lib/anatomy";

interface AnatomyControlsProps {
  eye: Eye;
  onEye: (eye: Eye) => void;
  layers: LayerState;
  onToggleLayer: (key: keyof LayerState) => void;
  opacity: LayerOpacityState;
  onOpacity: (id: AnatomyLayerId, value: number) => void;
  cutaway: boolean;
  onCutaway: (value: boolean) => void;
  selected: StructureId | null;
  onSelect: (id: StructureId | null) => void;
}

function Switch({ on, label, onClick }: { on: boolean; label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      onClick={onClick}
      className={`relative h-4 w-8 shrink-0 cursor-pointer rounded-full transition-colors ${on ? "bg-[#13d8e8]" : "bg-white/15"}`}
    >
      <span
        className={`absolute top-0.5 h-3 w-3 rounded-full bg-[#020a0f] transition-transform ${
          on ? "translate-x-[18px]" : "translate-x-0.5"
        }`}
      />
    </button>
  );
}

export default function AnatomyControls({
  eye,
  onEye,
  layers,
  onToggleLayer,
  opacity,
  onOpacity,
  cutaway,
  onCutaway,
  selected,
  onSelect,
}: AnatomyControlsProps) {
  const { t } = useTranslation();
  const opacityTarget =
    selected && OPACITY_LAYERS.includes(selected as AnatomyLayerId) ? (selected as AnatomyLayerId) : null;

  return (
    <div className="flex h-full min-h-0 flex-col gap-2.5 overflow-hidden rounded-lg border border-[#42d2e1]/12 bg-[#07151c] p-3">
      <div className="flex items-center justify-between">
        <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-[#0aa7b8]">{t("vision.panel.anatomy")}</p>
        <span className="font-mono text-[10px] text-[#607985]">{ANATOMY_LAYERS.length}</span>
      </div>

      {/* Laterality */}
      <div className="flex gap-1 rounded-full border border-[#42d2e1]/15 bg-[#020a0f]/60 p-1">
        {(["OD", "OS"] as Eye[]).map((e) => (
          <button
            key={e}
            type="button"
            onClick={() => onEye(e)}
            className={`min-w-[44px] flex-1 cursor-pointer whitespace-nowrap rounded-full px-3 py-1 text-[11px] font-semibold transition-colors ${
              eye === e ? "bg-[#13d8e8] text-[#020a0f]" : "text-[#8faab5] hover:bg-white/5"
            }`}
          >
            {e}
          </button>
        ))}
      </div>

      {/* Layers — compact rows, scroll internally when needed */}
      <ul className="min-h-0 flex-1 space-y-0.5 overflow-y-auto pr-0.5">
        {ANATOMY_LAYERS.map((layer) => {
          const on = layers[layer.id];
          const isSelected = selected === layer.id;
          return (
            <li key={layer.id}>
              <div
                className={`flex h-9 items-center gap-1.5 rounded-md border px-1.5 transition-colors ${
                  isSelected ? "border-[#27dceb]/50 bg-[#13d8e8]/10" : "border-transparent hover:bg-white/[0.04]"
                }`}
              >
                <button
                  type="button"
                  onClick={() => onToggleLayer(layer.id)}
                  aria-label={t(`vision.layer.${layer.id}`)}
                  className="flex h-6 w-6 shrink-0 cursor-pointer items-center justify-center"
                >
                  <i
                    className={`${on ? "ri-eye-line" : "ri-eye-off-line"} text-sm ${
                      on ? "text-[#13d8e8]" : "text-[#607985]"
                    }`}
                    aria-hidden="true"
                  />
                </button>
                <button
                  type="button"
                  onClick={() => onSelect(layer.id)}
                  className="flex min-w-0 flex-1 cursor-pointer items-center gap-2 text-left"
                >
                  <i
                    className={`${layer.icon} text-[13px] ${isSelected ? "text-[#13d8e8]" : "text-[#8faab5]"}`}
                    aria-hidden="true"
                  />
                  <span className={`truncate text-[11px] ${isSelected ? "text-[#f3f8fa]" : "text-[#c3d4db]"}`}>
                    {t(`vision.layer.${layer.id}`)}
                  </span>
                </button>
                <Switch on={on} label={t(`vision.layer.${layer.id}`)} onClick={() => onToggleLayer(layer.id)} />
              </div>
            </li>
          );
        })}
      </ul>

      {/* Opacity of the selected layer */}
      {opacityTarget && (
        <div className="rounded-md border border-[#42d2e1]/15 bg-[#0a1b23] px-2.5 py-1.5">
          <label className="flex items-center gap-2.5 text-[10px] text-[#8faab5]">
            <span className="whitespace-nowrap font-medium">{t("vision.panel.opacity")}</span>
            <input
              type="range"
              min={0}
              max={100}
              value={opacity[opacityTarget]}
              onChange={(e) => onOpacity(opacityTarget, Number(e.target.value))}
              className="h-1 flex-1 cursor-pointer accent-[#13d8e8]"
              aria-label={`${t("vision.panel.opacity")} ${t(`vision.layer.${opacityTarget}`)}`}
            />
            <span className="w-8 text-right font-mono text-[#c3d4db]">{opacity[opacityTarget]}%</span>
          </label>
        </div>
      )}

      {/* Cutaway only (global reset lives in the header) */}
      <div className="flex items-center justify-between gap-2 border-t border-[#42d2e1]/12 pt-2.5">
        <div className="min-w-0">
          <p className="text-[11px] font-semibold text-[#f3f8fa]">{t("vision.controls.cutaway")}</p>
          <p className="truncate text-[10px] text-[#607985]">{t("vision.controls.cutawayHint")}</p>
        </div>
        <Switch on={cutaway} label={t("vision.controls.cutaway")} onClick={() => onCutaway(!cutaway)} />
      </div>
    </div>
  );
}
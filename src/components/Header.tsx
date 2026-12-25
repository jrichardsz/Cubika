import React from 'react';
import {
  Box,
  Calculator,
  ChevronDown,
  Sparkles,
  Layers,
  AlertTriangle,
} from 'lucide-react';
import type { CalculationReport, FurnitureModel, Unit } from '../types/furniture';
import { FURNITURE_PRESETS } from '../presets/presets';

interface HeaderProps {
  model: FurnitureModel | null;
  report: CalculationReport | null;
  displayUnit: Unit;
  overlapCount: number;
  selectedPresetId: string;
  onSelectPreset: (presetId: string) => void;
  onOpenPromptModal: () => void;
  onOpenExportModal: () => void;
}

function formatDim(mm: number, unit: Unit): string {
  if (unit === 'cm') return `${(mm / 10).toFixed(1).replace(/\.0$/, '')}`;
  return `${Math.round(mm)}`;
}

export const Header: React.FC<HeaderProps> = ({
  model,
  report,
  displayUnit,
  overlapCount,
  selectedPresetId,
  onSelectPreset,
  onOpenPromptModal,
  onOpenExportModal,
}) => {
  return (
    <header className="h-14 shrink-0 border-b border-slate-800 bg-slate-900/95 px-4 flex items-center justify-between gap-3 select-none">
      {/* Left: Brand & Furniture Info */}
      <div className="flex items-center gap-3 min-w-0">
        <div className="h-8 w-8 rounded-lg bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400 shrink-0">
          <Box className="w-4 h-4" />
        </div>
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h1 className="text-sm font-semibold tracking-tight text-slate-100 whitespace-nowrap">
              Muebles Maker
            </h1>
            {model && (
              <span className="hidden lg:inline-flex items-center text-[11px] font-mono px-2 py-0.5 rounded bg-slate-800 text-slate-300 border border-slate-700/70 whitespace-nowrap">
                {formatDim(model.dimensiones_totales.ancho, displayUnit)} ×{' '}
                {formatDim(model.dimensiones_totales.alto, displayUnit)} ×{' '}
                {formatDim(model.dimensiones_totales.profundidad, displayUnit)} {displayUnit}
              </span>
            )}
          </div>
          {model && (
            <p className="text-[11px] text-slate-400 truncate max-w-[260px] xl:max-w-[360px]">
              {model.mueble}
            </p>
          )}
        </div>
      </div>

      {/* Center: Live Material Readout Pill */}
      {report && (
        <button
          type="button"
          onClick={onOpenExportModal}
          title="Ver detalle de m², planchas y despiece"
          className="hidden md:flex items-center gap-3 px-3 py-1.5 rounded-lg bg-slate-950/80 border border-slate-800 hover:border-emerald-500/50 transition-colors text-xs"
        >
          <Layers className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
          <div className="flex items-center gap-3">
            {report.materials.slice(0, 2).map((m) => (
              <span key={m.material.id} className="flex items-center gap-1.5 whitespace-nowrap">
                <span
                  className="w-2.5 h-2.5 rounded-sm border border-slate-600 shrink-0"
                  style={{ backgroundColor: m.material.color }}
                />
                <span className="text-slate-400">{m.material.espesor_mm}mm:</span>
                <span className="font-mono font-semibold text-slate-100">
                  {m.netArea_m2.toFixed(2)} m²
                </span>
                <span className="text-emerald-400 font-mono text-[11px]">
                  ({m.packedSheetsCount} pl.)
                </span>
              </span>
            ))}
            {report.materials.length > 2 && (
              <span className="text-slate-400 text-[11px]">
                +{report.materials.length - 2} más
              </span>
            )}
          </div>
          {overlapCount > 0 && (
            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-300 border border-amber-500/30 text-[11px] font-medium">
              <AlertTriangle className="w-3 h-3" />
              {overlapCount}
            </span>
          )}
        </button>
      )}

      {/* Right: Actions */}
      <div className="flex items-center gap-2 shrink-0">
        {/* Preset Selector */}
        <div className="relative">
          <select
            aria-label="Cargar ejemplo de mueble"
            value={selectedPresetId}
            onChange={(e) => onSelectPreset(e.target.value)}
            className="appearance-none bg-slate-800 hover:bg-slate-700/80 border border-slate-700 text-slate-200 text-xs rounded-lg pl-2.5 pr-7 py-1.5 cursor-pointer focus:outline-none focus:ring-1 focus:ring-emerald-500 max-w-[180px] xl:max-w-[230px] truncate"
          >
            <option value="custom" disabled>
              Personalizado (editado)
            </option>
            {FURNITURE_PRESETS.map((preset) => (
              <option key={preset.id} value={preset.id}>
                {preset.name}
              </option>
            ))}
          </select>
          <ChevronDown className="w-3.5 h-3.5 text-slate-400 pointer-events-none absolute right-2 top-1/2 -translate-y-1/2" />
        </div>

        {/* Copy LLM Prompt Button */}
        <button
          type="button"
          onClick={onOpenPromptModal}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 text-xs font-medium transition-colors"
        >
          <Sparkles className="w-3.5 h-3.5 text-sky-400" />
          <span className="hidden sm:inline">Prompt LLM</span>
        </button>

        {/* Export Materials CTA */}
        <button
          type="button"
          onClick={onOpenExportModal}
          disabled={!report}
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 disabled:cursor-not-allowed text-white text-xs font-semibold shadow-sm shadow-emerald-950 transition-colors"
        >
          <Calculator className="w-3.5 h-3.5" />
          <span>Exportar m²</span>
        </button>
      </div>
    </header>
  );
};

import React, { useState } from 'react';
import {
  AlertTriangle,
  Check,
  Copy,
  FileJson,
  FileSpreadsheet,
  FileText,
  Layers,
  LayoutGrid,
  Scissors,
  Table,
  Wrench,
  X,
} from 'lucide-react';
import type { CalculationReport, PackedSheet } from '../types/furniture';
import {
  downloadTextFile,
  exportCutListCsv,
  exportReportJson,
  exportReportPdf,
  exportWhatsAppSummary,
} from '../core/exporters';

interface ExportModalProps {
  report: CalculationReport;
  onClose: () => void;
}

const PIECE_PALETTE = [
  '#10b981',
  '#38bdf8',
  '#8b5cf6',
  '#f59e0b',
  '#ec4899',
  '#14b8a6',
  '#6366f1',
  '#84cc16',
];

const SheetDiagramSvg: React.FC<{
  sheet: PackedSheet;
  materialName: string;
}> = ({ sheet, materialName }) => {
  const maxWidth = 520;
  const scale = maxWidth / sheet.largo_mm;
  const svgW = Math.round(sheet.largo_mm * scale);
  const svgH = Math.round(sheet.ancho_mm * scale);

  return (
    <div className="rounded-xl border border-slate-800 bg-slate-950/90 p-3 space-y-2">
      <div className="flex items-center justify-between text-xs">
        <span className="font-medium text-slate-200">
          {materialName} — Plancha #{sheet.sheetIndex}
        </span>
        <span className="font-mono text-[11px] text-slate-400">
          {sheet.largo_mm} × {sheet.ancho_mm} mm ·{' '}
          <strong className="text-emerald-400">{sheet.utilizationPercent}%</strong> usado (
          {sheet.usedArea_m2.toFixed(2)} m²)
        </span>
      </div>

      <div className="overflow-x-auto">
        <svg
          width={svgW}
          height={svgH}
          viewBox={`0 0 ${sheet.largo_mm} ${sheet.ancho_mm}`}
          className="rounded border border-slate-700 bg-slate-900 max-w-full h-auto"
        >
          {/* Sheet background */}
          <rect
            x={0}
            y={0}
            width={sheet.largo_mm}
            height={sheet.ancho_mm}
            fill="#0f172a"
          />

          {/* Placed cut pieces */}
          {sheet.rects.map((rect, idx) => {
            const fill = PIECE_PALETTE[idx % PIECE_PALETTE.length];
            const showLabel = rect.width_mm > 220 && rect.height_mm > 110;
            return (
              <g key={`${rect.pieceId}-${idx}`}>
                <rect
                  x={rect.x_mm}
                  y={rect.y_mm}
                  width={rect.width_mm}
                  height={rect.height_mm}
                  fill={fill}
                  fillOpacity={0.28}
                  stroke={fill}
                  strokeWidth={6}
                />
                {showLabel && (
                  <>
                    <text
                      x={rect.x_mm + rect.width_mm / 2}
                      y={rect.y_mm + rect.height_mm / 2 - 22}
                      textAnchor="middle"
                      fill="#f8fafc"
                      fontSize={44}
                      fontWeight="600"
                    >
                      {rect.pieceName.length > 22
                        ? `${rect.pieceName.slice(0, 21)}…`
                        : rect.pieceName}
                    </text>
                    <text
                      x={rect.x_mm + rect.width_mm / 2}
                      y={rect.y_mm + rect.height_mm / 2 + 34}
                      textAnchor="middle"
                      fill="#cbd5e1"
                      fontSize={38}
                      fontFamily="monospace"
                    >
                      {rect.width_mm}×{rect.height_mm}
                      {rect.rotated ? ' ↻' : ''}
                    </text>
                  </>
                )}
                <title>
                  {rect.pieceName} ({rect.sectionName}): {rect.width_mm}×{rect.height_mm} mm
                  {rect.rotated ? ' (rotada 90°)' : ''}
                </title>
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
};

export const ExportModal: React.FC<ExportModalProps> = ({ report, onClose }) => {
  const [activeTab, setActiveTab] = useState<'summary' | 'packing' | 'cutlist'>('summary');
  const [copiedWhatsApp, setCopiedWhatsApp] = useState(false);

  const slug = report.mueble
    .toLowerCase()
    .replace(/[^a-z0-9]+/gi, '-')
    .replace(/^-|-$/g, '');

  const handleDownloadCsv = () => {
    const csv = exportCutListCsv(report);
    downloadTextFile(csv, `${slug || 'mueble'}-despiece.csv`, 'text/csv;charset=utf-8');
  };

  const handleDownloadJson = () => {
    const json = exportReportJson(report);
    downloadTextFile(json, `${slug || 'mueble'}-materiales.json`, 'application/json;charset=utf-8');
  };

  const handleCopyWhatsApp = async () => {
    const text = exportWhatsAppSummary(report);
    await navigator.clipboard.writeText(text);
    setCopiedWhatsApp(true);
    setTimeout(() => setCopiedWhatsApp(false), 2000);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-5xl max-h-[90vh] rounded-2xl bg-slate-900 border border-slate-700/80 shadow-2xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-slate-100">
              Cálculo de Materiales y Despiece
            </h2>
            <p className="text-xs text-slate-400">
              {report.mueble} · {report.totalPieces} piezas ·{' '}
              <span className="text-emerald-400 font-mono font-semibold">
                {report.totalNetArea_m2.toFixed(2)} m² netos
              </span>{' '}
              ({report.totalGrossArea_m2.toFixed(2)} m² con merma)
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-slate-100"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tabs */}
        <div className="px-6 pt-3 border-b border-slate-800 flex items-center gap-2 text-xs">
          <button
            type="button"
            onClick={() => setActiveTab('summary')}
            className={`inline-flex items-center gap-1.5 px-3 py-2 border-b-2 font-medium transition-colors ${
              activeTab === 'summary'
                ? 'border-emerald-500 text-emerald-400'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            Resumen m² y Planchas
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('packing')}
            className={`inline-flex items-center gap-1.5 px-3 py-2 border-b-2 font-medium transition-colors ${
              activeTab === 'packing'
                ? 'border-emerald-500 text-emerald-400'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <LayoutGrid className="w-3.5 h-3.5" />
            Mapa de Corte 2D
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('cutlist')}
            className={`inline-flex items-center gap-1.5 px-3 py-2 border-b-2 font-medium transition-colors ${
              activeTab === 'cutlist'
                ? 'border-emerald-500 text-emerald-400'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Table className="w-3.5 h-3.5" />
            Lista de Despiece ({report.cutList.length})
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {activeTab === 'summary' && (
            <>
              {/* Materials Cards */}
              <div className="space-y-3">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Melamina y Tableros
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {report.materials.map((m) => (
                    <div
                      key={m.material.id}
                      className="rounded-xl border border-slate-800 bg-slate-950/70 p-4 space-y-3"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2.5">
                          <span
                            className="w-6 h-6 rounded-md border border-slate-600 shrink-0 shadow-inner"
                            style={{ backgroundColor: m.material.color }}
                          />
                          <div>
                            <h4 className="text-sm font-semibold text-slate-100">
                              {m.material.nombre}
                            </h4>
                            <p className="text-[11px] text-slate-400">
                              {m.material.espesor_mm} mm · {m.pieceCount} piezas ·{' '}
                              {m.material.tiene_veta ? 'Con veta (sin rotar)' : 'Sin veta'}
                            </p>
                          </div>
                        </div>
                        <span className="px-2.5 py-1 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 font-mono text-xs font-bold">
                          {m.packedSheetsCount} plancha{m.packedSheetsCount === 1 ? '' : 's'}
                        </span>
                      </div>

                      <div className="grid grid-cols-3 gap-2 text-xs">
                        <div className="rounded-lg bg-slate-900 p-2 border border-slate-800/80">
                          <span className="text-[10px] text-slate-400 block">Área neta</span>
                          <span className="font-mono text-sm font-semibold text-slate-100">
                            {m.netArea_m2.toFixed(2)} m²
                          </span>
                        </div>
                        <div className="rounded-lg bg-slate-900 p-2 border border-slate-800/80">
                          <span className="text-[10px] text-slate-400 block">
                            Con merma (+{m.wastePercent}%)
                          </span>
                          <span className="font-mono text-sm font-semibold text-sky-300">
                            {m.grossArea_m2.toFixed(2)} m²
                          </span>
                        </div>
                        <div className="rounded-lg bg-slate-900 p-2 border border-slate-800/80">
                          <span className="text-[10px] text-slate-400 block">Aprovechamiento</span>
                          <span className="font-mono text-sm font-semibold text-emerald-300">
                            {m.utilizationPercent}%
                          </span>
                        </div>
                      </div>

                      <div className="text-[11px] text-slate-400 flex items-center justify-between pt-1 border-t border-slate-800/80">
                        <span>
                          Plancha: {m.material.plancha.largo_mm} × {m.material.plancha.ancho_mm} mm (
                          {m.sheetArea_m2.toFixed(2)} m²)
                        </span>
                        <span>Sierra: {m.material.sierra_mm} mm</span>
                      </div>

                      {m.oversizedPieces.length > 0 && (
                        <div className="flex items-start gap-2 p-2 rounded-lg bg-rose-950/50 border border-rose-800/60 text-xs text-rose-200">
                          <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                          <span>
                            {m.oversizedPieces.length} pieza(s) superan el tamaño de la plancha:{' '}
                            {m.oversizedPieces.map((p) => p.nombre).join(', ')}.
                          </span>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {/* Tapacanto & Herrajes Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Tapacanto */}
                <div className="space-y-2.5">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                    <Scissors className="w-3.5 h-3.5 text-cyan-400" />
                    Tapacanto (metros lineales)
                  </h3>
                  {report.tapacantos.length === 0 ? (
                    <p className="text-xs text-slate-500 italic">
                      No se definieron cantos con tapacanto.
                    </p>
                  ) : (
                    <div className="rounded-xl border border-slate-800 bg-slate-950/70 divide-y divide-slate-800">
                      {report.tapacantos.map((t) => (
                        <div
                          key={t.tapacanto.id}
                          className="p-3 flex items-center justify-between gap-3 text-xs"
                        >
                          <div>
                            <p className="font-medium text-slate-200">{t.tapacanto.nombre}</p>
                            <p className="text-[11px] text-slate-400">
                              {t.edgeCount} cantos · {t.netMeters.toFixed(2)} m netos
                            </p>
                          </div>
                          <div className="text-right">
                            <span className="font-mono text-sm font-semibold text-cyan-300 block">
                              {t.grossMeters.toFixed(2)} m
                            </span>
                            <span className="text-[10px] text-slate-500">
                              incl. +{t.wastePercent}% merma
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Herrajes */}
                <div className="space-y-2.5">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                    <Wrench className="w-3.5 h-3.5 text-amber-400" />
                    Herrajes y Accesorios
                  </h3>
                  {report.herrajes.length === 0 ? (
                    <p className="text-xs text-slate-500 italic">
                      No se listaron herrajes en el YAML.
                    </p>
                  ) : (
                    <div className="rounded-xl border border-slate-800 bg-slate-950/70 divide-y divide-slate-800">
                      {report.herrajes.map((h, i) => (
                        <div
                          key={`${h.nombre}-${i}`}
                          className="p-3 flex items-center justify-between gap-3 text-xs"
                        >
                          <div>
                            <p className="font-medium text-slate-200">{h.nombre}</p>
                            {h.notas && <p className="text-[11px] text-slate-400">{h.notas}</p>}
                          </div>
                          <span className="font-mono font-semibold text-amber-300 px-2 py-0.5 rounded bg-amber-500/10 border border-amber-500/20">
                            {h.cantidad}×
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </>
          )}

          {activeTab === 'packing' && (
            <div className="space-y-5">
              <p className="text-xs text-slate-400">
                Distribución automática 2D (algoritmo MaxRects) respetando el grosor de disco de
                sierra (<code className="text-slate-300">sierra_mm</code>) y la dirección de veta (
                <code className="text-slate-300">tiene_veta</code>). Pasa el cursor sobre cada
                rectángulo para ver el detalle.
              </p>
              {report.materials.map((m) => (
                <div key={m.material.id} className="space-y-3">
                  {m.packing.sheets.map((sheet) => (
                    <SheetDiagramSvg
                      key={`${m.material.id}-s${sheet.sheetIndex}`}
                      sheet={sheet}
                      materialName={m.material.nombre}
                    />
                  ))}
                </div>
              ))}
            </div>
          )}

          {activeTab === 'cutlist' && (
            <div className="overflow-x-auto rounded-xl border border-slate-800">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-950 text-slate-400 border-b border-slate-800">
                    <th className="py-2.5 px-3 font-medium">#</th>
                    <th className="py-2.5 px-3 font-medium">Sección</th>
                    <th className="py-2.5 px-3 font-medium">Pieza</th>
                    <th className="py-2.5 px-3 font-medium">Material</th>
                    <th className="py-2.5 px-3 font-medium text-right">Dim 1 (mm)</th>
                    <th className="py-2.5 px-3 font-medium text-right">Dim 2 (mm)</th>
                    <th className="py-2.5 px-3 font-medium text-right">Área (m²)</th>
                    <th className="py-2.5 px-3 font-medium">Tapacanto</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70 bg-slate-900/40">
                  {report.cutList.map((row) => (
                    <tr key={row.pieceId} className="hover:bg-slate-800/40">
                      <td className="py-2 px-3 font-mono text-slate-500">{row.index}</td>
                      <td className="py-2 px-3 text-slate-400">{row.seccion}</td>
                      <td className="py-2 px-3 font-medium text-slate-100">{row.pieza}</td>
                      <td className="py-2 px-3 text-slate-300">
                        {row.materialNombre}{' '}
                        <span className="text-slate-500">({row.espesor_mm}mm)</span>
                      </td>
                      <td className="py-2 px-3 font-mono text-right text-slate-200">
                        {row.dim1_mm}
                      </td>
                      <td className="py-2 px-3 font-mono text-right text-slate-200">
                        {row.dim2_mm}
                      </td>
                      <td className="py-2 px-3 font-mono text-right text-emerald-300">
                        {row.area_m2.toFixed(3)}
                      </td>
                      <td className="py-2 px-3 text-slate-300">{row.tapacantoResumen}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Footer Export Buttons */}
        <div className="px-6 py-4 border-t border-slate-800 bg-slate-950/70 flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={handleCopyWhatsApp}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-100 text-xs font-medium transition-colors"
          >
            {copiedWhatsApp ? (
              <Check className="w-4 h-4 text-emerald-400" />
            ) : (
              <Copy className="w-4 h-4 text-emerald-400" />
            )}
            {copiedWhatsApp ? 'Resumen copiado' : 'Copiar resumen (WhatsApp)'}
          </button>

          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={handleDownloadJson}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 text-xs font-medium transition-colors"
            >
              <FileJson className="w-4 h-4 text-slate-400" />
              JSON
            </button>
            <button
              type="button"
              onClick={handleDownloadCsv}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-xs font-semibold transition-colors"
            >
              <FileSpreadsheet className="w-4 h-4" />
              Exportar CSV (Despiece)
            </button>
            <button
              type="button"
              onClick={() => exportReportPdf(report)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold transition-colors"
            >
              <FileText className="w-4 h-4" />
              Descargar PDF
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

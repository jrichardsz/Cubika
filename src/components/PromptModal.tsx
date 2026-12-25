import React, { useMemo, useState } from 'react';
import { Check, Copy, Sparkles, X } from 'lucide-react';
import { buildVisionPrompt, SHEET_PRESETS } from '../presets/promptTemplate';

interface PromptModalProps {
  onClose: () => void;
}

export const PromptModal: React.FC<PromptModalProps> = ({ onClose }) => {
  const [anchoMm, setAnchoMm] = useState('');
  const [altoMm, setAltoMm] = useState('');
  const [profundidadMm, setProfundidadMm] = useState('');
  const [espesorMm, setEspesorMm] = useState(18);
  const [planchaLargoMm, setPlanchaLargoMm] = useState(2440);
  const [planchaAnchoMm, setPlanchaAnchoMm] = useState(2140);
  const [notas, setNotas] = useState('');
  const [copied, setCopied] = useState(false);

  const generatedPrompt = useMemo(
    () =>
      buildVisionPrompt({
        anchoMm,
        altoMm,
        profundidadMm,
        espesorMm,
        planchaLargoMm,
        planchaAnchoMm,
        notas,
      }),
    [anchoMm, altoMm, profundidadMm, espesorMm, planchaLargoMm, planchaAnchoMm, notas],
  );

  const handleCopy = async () => {
    await navigator.clipboard.writeText(generatedPrompt);
    setCopied(true);
    setTimeout(() => setCopied(false), 2200);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-4xl max-h-[90vh] rounded-2xl bg-slate-900 border border-slate-700/80 shadow-2xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-sky-500/15 border border-sky-500/30 flex items-center justify-center text-sky-400">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-slate-100">
                Prompt para cualquier LLM con Visión (Gemini, ChatGPT, Claude)
              </h2>
              <p className="text-xs text-slate-400">
                Sube la foto del mueble + pega este prompt. Luego pega el YAML resultante en el panel izquierdo.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-slate-100"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Controls */}
        <div className="p-5 border-b border-slate-800 bg-slate-950/50 space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            <label className="space-y-1">
              <span className="text-slate-400 block">Ancho deseado (mm)</span>
              <input
                type="number"
                placeholder="Ej. 900 (opcional)"
                value={anchoMm}
                onChange={(e) => setAnchoMm(e.target.value)}
                className="w-full rounded-lg bg-slate-900 border border-slate-700 px-2.5 py-1.5 text-slate-100 font-mono focus:outline-none focus:border-emerald-500"
              />
            </label>
            <label className="space-y-1">
              <span className="text-slate-400 block">Alto deseado (mm)</span>
              <input
                type="number"
                placeholder="Ej. 2100 (opcional)"
                value={altoMm}
                onChange={(e) => setAltoMm(e.target.value)}
                className="w-full rounded-lg bg-slate-900 border border-slate-700 px-2.5 py-1.5 text-slate-100 font-mono focus:outline-none focus:border-emerald-500"
              />
            </label>
            <label className="space-y-1">
              <span className="text-slate-400 block">Profundidad (mm)</span>
              <input
                type="number"
                placeholder="Ej. 350 (opcional)"
                value={profundidadMm}
                onChange={(e) => setProfundidadMm(e.target.value)}
                className="w-full rounded-lg bg-slate-900 border border-slate-700 px-2.5 py-1.5 text-slate-100 font-mono focus:outline-none focus:border-emerald-500"
              />
            </label>
            <label className="space-y-1">
              <span className="text-slate-400 block">Espesor melamina</span>
              <select
                value={espesorMm}
                onChange={(e) => setEspesorMm(Number(e.target.value))}
                className="w-full rounded-lg bg-slate-900 border border-slate-700 px-2.5 py-1.5 text-slate-100 font-mono focus:outline-none focus:border-emerald-500"
              >
                <option value={18}>18 mm (estándar)</option>
                <option value={15}>15 mm</option>
                <option value={25}>25 mm</option>
              </select>
            </label>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="text-slate-400">Plancha local:</span>
            {SHEET_PRESETS.map((sp) => {
              const active = sp.largo === planchaLargoMm && sp.ancho === planchaAnchoMm;
              return (
                <button
                  key={sp.label}
                  type="button"
                  onClick={() => {
                    setPlanchaLargoMm(sp.largo);
                    setPlanchaAnchoMm(sp.ancho);
                  }}
                  className={`px-2.5 py-1 rounded-lg border transition-colors ${
                    active
                      ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-300'
                      : 'bg-slate-900 border-slate-700 text-slate-300 hover:bg-slate-800'
                  }`}
                >
                  {sp.label}
                </button>
              );
            })}
          </div>

          <label className="block space-y-1 text-xs">
            <span className="text-slate-400">Notas adicionales para el LLM (opcional)</span>
            <input
              type="text"
              placeholder="Ej. 'Puertas en color roble con veta, interior blanco, agregar 2 cajones abajo'"
              value={notas}
              onChange={(e) => setNotas(e.target.value)}
              className="w-full rounded-lg bg-slate-900 border border-slate-700 px-3 py-1.5 text-slate-100 focus:outline-none focus:border-emerald-500"
            />
          </label>
        </div>

        {/* Prompt Preview */}
        <div className="flex-1 overflow-y-auto p-5 bg-[#0b1120]">
          <pre className="text-xs font-mono text-slate-300 whitespace-pre-wrap leading-relaxed select-all">
            {generatedPrompt}
          </pre>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-slate-800 bg-slate-950/70 flex items-center justify-between gap-3">
          <span className="text-xs text-slate-400">
            Consejo: Si ya mediste el espacio del cliente, llena Ancho y Alto arriba para máxima precisión.
          </span>
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold transition-colors"
          >
            {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
            {copied ? 'Prompt copiado al portapapeles' : 'Copiar Prompt completo'}
          </button>
        </div>
      </div>
    </div>
  );
};

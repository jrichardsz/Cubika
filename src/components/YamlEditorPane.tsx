import React, { useEffect, useRef, useState } from 'react';
import { EditorState, StateEffect, StateField } from '@codemirror/state';
import { Decoration, type DecorationSet, EditorView } from '@codemirror/view';
import { basicSetup } from 'codemirror';
import { yaml } from '@codemirror/lang-yaml';
import { oneDark } from '@codemirror/theme-one-dark';
import { setDiagnostics, type Diagnostic } from '@codemirror/lint';
import {
  AlertCircle,
  AlertTriangle,
  Check,
  CheckCircle2,
  Copy,
  Download,
  FileCode2,
  Sparkles,
  Upload,
  Wrench,
} from 'lucide-react';
import { parseDocument, stringify } from 'yaml';
import type {
  FurnitureModel,
  LineRange,
  OverlapWarning,
  ParseIssue,
  Unit,
} from '../types/furniture';
import { buildOverlapFixPrompt } from '../presets/promptTemplate';
import { downloadTextFile } from '../core/exporters';

const setHighlightRange = StateEffect.define<LineRange | null>();

const highlightField = StateField.define<DecorationSet>({
  create() {
    return Decoration.none;
  },
  update(decorations, tr) {
    for (const e of tr.effects) {
      if (e.is(setHighlightRange)) {
        if (!e.value) return Decoration.none;
        const { startLine, endLine } = e.value;
        const decos = [];
        const maxLine = tr.state.doc.lines;
        const fromLine = Math.max(1, Math.min(startLine, maxLine));
        const toLine = Math.max(fromLine, Math.min(endLine, maxLine));
        for (let ln = fromLine; ln <= toLine; ln++) {
          const line = tr.state.doc.line(ln);
          decos.push(Decoration.line({ class: 'cm-active-piece-line' }).range(line.from));
        }
        return Decoration.set(decos);
      }
    }
    return decorations.map(tr.changes);
  },
  provide: (f) => EditorView.decorations.from(f),
});

interface YamlEditorPaneProps {
  value: string;
  onChange: (nextYaml: string) => void;
  model: FurnitureModel | null;
  errors: ParseIssue[];
  warnings: ParseIssue[];
  overlaps: OverlapWarning[];
  selectedPieceId: string | null;
  onCursorPieceChange: (pieceId: string | null) => void;
  displayUnit: Unit;
  onToggleUnit: () => void;
}

export const YamlEditorPane: React.FC<YamlEditorPaneProps> = ({
  value,
  onChange,
  model,
  errors,
  warnings,
  overlaps,
  selectedPieceId,
  onCursorPieceChange,
  displayUnit,
  onToggleUnit,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const viewRef = useRef<EditorView | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const modelRef = useRef<FurnitureModel | null>(model);
  const onChangeRef = useRef(onChange);
  const onCursorChangeRef = useRef(onCursorPieceChange);
  const isExternalUpdateRef = useRef(false);

  const [copiedYaml, setCopiedYaml] = useState(false);
  const [copiedFix, setCopiedFix] = useState(false);
  const [showIssuesDrawer, setShowIssuesDrawer] = useState(false);

  modelRef.current = model;
  onChangeRef.current = onChange;
  onCursorChangeRef.current = onCursorPieceChange;

  // Initialize CodeMirror 6 once
  useEffect(() => {
    if (!containerRef.current) return;

    const updateListener = EditorView.updateListener.of((update) => {
      if (update.docChanged && !isExternalUpdateRef.current) {
        onChangeRef.current(update.state.doc.toString());
      }
      if (update.selectionSet && modelRef.current) {
        const pos = update.state.selection.main.head;
        const lineNum = update.state.doc.lineAt(pos).number;
        const matched = modelRef.current.allPieces.find(
          (p) =>
            p.lineRange &&
            lineNum >= p.lineRange.startLine &&
            lineNum <= p.lineRange.endLine,
        );
        onCursorChangeRef.current(matched ? matched.id : null);
      }
    });

    const state = EditorState.create({
      doc: value,
      extensions: [
        basicSetup,
        yaml(),
        oneDark,
        highlightField,
        updateListener,
        EditorView.theme({
          '&': { backgroundColor: '#0b1120', height: '100%' },
          '.cm-gutters': {
            backgroundColor: '#0b1120',
            borderRight: '1px solid #1e293b',
            color: '#64748b',
          },
          '.cm-activeLineGutter': { backgroundColor: '#1e293b' },
          '.cm-activeLine': { backgroundColor: 'rgba(30, 41, 59, 0.45)' },
        }),
      ],
    });

    const view = new EditorView({ state, parent: containerRef.current });
    viewRef.current = view;

    return () => {
      view.destroy();
      viewRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Sync external YAML updates (e.g., preset switch or file load) into CodeMirror
  useEffect(() => {
    const view = viewRef.current;
    if (!view) return;
    const currentDoc = view.state.doc.toString();
    if (currentDoc !== value) {
      isExternalUpdateRef.current = true;
      view.dispatch({
        changes: { from: 0, to: currentDoc.length, insert: value },
      });
      isExternalUpdateRef.current = false;
    }
  }, [value]);

  // Push diagnostics (errors + warnings) into CodeMirror
  useEffect(() => {
    const view = viewRef.current;
    if (!view) return;
    const doc = view.state.doc;
    const diagnostics: Diagnostic[] = [];

    for (const issue of [...errors, ...warnings]) {
      const lineNumber = Math.max(1, Math.min(issue.line ?? 1, doc.lines));
      const line = doc.line(lineNumber);
      diagnostics.push({
        from: line.from,
        to: line.to,
        severity: issue.severity,
        message: issue.message,
      });
    }

    view.dispatch(setDiagnostics(view.state, diagnostics));
  }, [errors, warnings]);

  // Highlight and scroll to selected piece when clicked in 3D
  useEffect(() => {
    const view = viewRef.current;
    if (!view || !model) return;
    const piece = selectedPieceId
      ? model.allPieces.find((p) => p.id === selectedPieceId)
      : null;

    if (!piece?.lineRange) {
      view.dispatch({ effects: setHighlightRange.of(null) });
      return;
    }

    const lineNumber = Math.max(1, Math.min(piece.lineRange.startLine, view.state.doc.lines));
    const line = view.state.doc.line(lineNumber);
    view.dispatch({
      effects: [
        setHighlightRange.of(piece.lineRange),
        EditorView.scrollIntoView(line.from, { y: 'center' }),
      ],
    });
  }, [selectedPieceId, model]);

  const jumpToLine = (lineNumber?: number) => {
    const view = viewRef.current;
    if (!view || !lineNumber) return;
    const clamped = Math.max(1, Math.min(lineNumber, view.state.doc.lines));
    const line = view.state.doc.line(clamped);
    view.dispatch({
      selection: { anchor: line.from },
      effects: EditorView.scrollIntoView(line.from, { y: 'center' }),
    });
    view.focus();
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onChange(reader.result);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleDownloadYaml = () => {
    const slug = (model?.mueble ?? 'mueble')
      .toLowerCase()
      .replace(/[^a-z0-9]+/gi, '-')
      .replace(/^-|-$/g, '');
    downloadTextFile(value, `${slug || 'mueble'}.yaml`, 'text/yaml;charset=utf-8');
  };

  const handleCopyYaml = async () => {
    await navigator.clipboard.writeText(value);
    setCopiedYaml(true);
    setTimeout(() => setCopiedYaml(false), 1800);
  };

  const handleFormatYaml = () => {
    const cleaned = value
      .split('\n')
      .filter((line) => !/^\s*```[a-zA-Z0-9_-]*\s*$/.test(line))
      .join('\n');
    const doc = parseDocument(cleaned);
    if (doc.errors.length === 0) {
      const formatted = stringify(doc.toJS(), { lineWidth: 100 });
      onChange(formatted);
    } else if (cleaned !== value) {
      onChange(cleaned);
    }
  };

  const handleCopyOverlapFix = async () => {
    const prompt = buildOverlapFixPrompt(overlaps, value);
    await navigator.clipboard.writeText(prompt);
    setCopiedFix(true);
    setTimeout(() => setCopiedFix(false), 2000);
  };

  const totalAlerts = errors.length + warnings.length + overlaps.length;

  return (
    <div className="h-full flex flex-col bg-[#0b1120] border-r border-slate-800">
      {/* Editor Sub-toolbar */}
      <div className="h-10 shrink-0 px-3 bg-slate-900/80 border-b border-slate-800 flex items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-2 text-slate-300 font-medium">
          <FileCode2 className="w-3.5 h-3.5 text-emerald-400" />
          <span>Especificación YAML</span>
          <span className="text-[10px] uppercase tracking-wider px-1.5 py-0.5 rounded bg-slate-800 text-slate-400">
            Tiempo real
          </span>
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={onToggleUnit}
            title="Cambiar unidad mostrada en 3D y cotas (mm / cm)"
            className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 font-mono text-[11px] border border-slate-700/80 transition-colors"
          >
            Ver: {displayUnit}
          </button>

          <input
            ref={fileInputRef}
            type="file"
            accept=".yaml,.yml,.txt"
            className="hidden"
            onChange={handleFileUpload}
          />
          <button
            type="button"
            onClick={handleFormatYaml}
            title="Limpiar bloques markdown y formatear YAML"
            className="p-1.5 rounded hover:bg-slate-800 text-slate-400 hover:text-slate-100 transition-colors"
          >
            <Sparkles className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            title="Cargar archivo .yaml"
            className="p-1.5 rounded hover:bg-slate-800 text-slate-400 hover:text-slate-100 transition-colors"
          >
            <Upload className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={handleDownloadYaml}
            title="Guardar archivo .yaml"
            className="p-1.5 rounded hover:bg-slate-800 text-slate-400 hover:text-slate-100 transition-colors"
          >
            <Download className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={handleCopyYaml}
            title="Copiar YAML"
            className="p-1.5 rounded hover:bg-slate-800 text-slate-400 hover:text-slate-100 transition-colors"
          >
            {copiedYaml ? (
              <Check className="w-3.5 h-3.5 text-emerald-400" />
            ) : (
              <Copy className="w-3.5 h-3.5" />
            )}
          </button>
        </div>
      </div>

      {/* CodeMirror Container */}
      <div ref={containerRef} className="flex-1 min-h-0 overflow-hidden" />

      {/* Expandable Issues & Overlaps Drawer */}
      {(showIssuesDrawer || errors.length > 0) && totalAlerts > 0 && (
        <div className="max-h-48 overflow-y-auto border-t border-slate-800 bg-slate-950/95 px-3 py-2 space-y-1.5 text-xs">
          {errors.map((err, i) => (
            <button
              key={`err-${i}`}
              type="button"
              onClick={() => jumpToLine(err.line)}
              className="w-full text-left flex items-start gap-2 p-1.5 rounded bg-rose-950/50 border border-rose-800/60 hover:bg-rose-950/80 text-rose-200"
            >
              <AlertCircle className="w-3.5 h-3.5 text-rose-400 shrink-0 mt-0.5" />
              <div className="min-w-0">
                {err.line && (
                  <span className="font-mono text-[11px] text-rose-400 mr-1.5">
                    L{err.line}
                  </span>
                )}
                <span>{err.message}</span>
              </div>
            </button>
          ))}

          {warnings.map((w, i) => (
            <button
              key={`warn-${i}`}
              type="button"
              onClick={() => jumpToLine(w.line)}
              className="w-full text-left flex items-start gap-2 p-1.5 rounded bg-amber-950/40 border border-amber-800/50 hover:bg-amber-950/70 text-amber-200"
            >
              <AlertTriangle className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" />
              <div className="min-w-0">
                {w.line && (
                  <span className="font-mono text-[11px] text-amber-400 mr-1.5">
                    L{w.line}
                  </span>
                )}
                <span>{w.message}</span>
              </div>
            </button>
          ))}

          {overlaps.length > 0 && (
            <div className="pt-1 space-y-1">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold uppercase tracking-wide text-amber-400">
                  Colisiones 3D detectadas ({overlaps.length})
                </span>
                <button
                  type="button"
                  onClick={handleCopyOverlapFix}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-amber-500/20 hover:bg-amber-500/30 text-amber-200 border border-amber-500/40 text-[11px]"
                >
                  {copiedFix ? <Check className="w-3 h-3" /> : <Wrench className="w-3 h-3" />}
                  {copiedFix ? 'Prompt copiado' : 'Copiar prompt de corrección'}
                </button>
              </div>
              {overlaps.map((o) => (
                <button
                  key={o.id}
                  type="button"
                  onClick={() => jumpToLine(o.pieceA.lineRange?.startLine)}
                  className="w-full text-left flex items-start gap-2 p-1.5 rounded bg-amber-950/35 border border-amber-800/40 hover:bg-amber-950/60 text-amber-100"
                >
                  <AlertTriangle className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" />
                  <span>
                    <strong>{o.pieceA.nombre}</strong> ↔ <strong>{o.pieceB.nombre}</strong>{' '}
                    <span className="font-mono text-[11px] text-amber-300">
                      (Δ {o.overlapX_mm}×{o.overlapY_mm}×{o.overlapZ_mm} mm)
                    </span>
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Bottom Status Bar */}
      <div className="h-8 shrink-0 px-3 bg-slate-900 border-t border-slate-800 flex items-center justify-between text-[11px]">
        <div className="flex items-center gap-2.5">
          {errors.length === 0 && model ? (
            <span className="inline-flex items-center gap-1.5 text-emerald-400 font-medium">
              <CheckCircle2 className="w-3.5 h-3.5" />
              Válido · {model.allPieces.length} piezas · {model.secciones.length} secciones
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 text-rose-400 font-medium">
              <AlertCircle className="w-3.5 h-3.5" />
              {errors.length} error(es) — mostrando último modelo válido
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={() => setShowIssuesDrawer((prev) => !prev)}
          className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded transition-colors ${
            overlaps.length > 0 || warnings.length > 0
              ? 'bg-amber-500/15 text-amber-300 hover:bg-amber-500/25'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          {overlaps.length > 0 ? (
            <>
              <AlertTriangle className="w-3 h-3" />
              {overlaps.length} colisión(es)
            </>
          ) : (
            <span>0 colisiones</span>
          )}
        </button>
      </div>
    </div>
  );
};

import React, { useEffect, useMemo, useState } from 'react';
import { Panel, PanelGroup, PanelResizeHandle } from 'react-resizable-panels';
import { parseFurnitureYaml } from './core/yamlParser';
import { buildSceneGeometry } from './core/geometry';
import { detectOverlaps } from './core/collision';
import { calculateMaterials } from './core/calculator';
import { FURNITURE_PRESETS, SECRETARY_DESK_YAML } from './presets/presets';
import type { FurnitureModel, ParseIssue, Unit } from './types/furniture';
import { Header } from './components/Header';
import { YamlEditorPane } from './components/YamlEditorPane';
import { Viewport3D } from './components/Viewport3D';
import { ExportModal } from './components/ExportModal';
import { PromptModal } from './components/PromptModal';

const STORAGE_KEY = 'muebles-maker-yaml-v1';

function loadInitialYaml(): { yaml: string; presetId: string } {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved && saved.trim().length > 0) {
      const matchingPreset = FURNITURE_PRESETS.find((p) => p.yaml === saved);
      return { yaml: saved, presetId: matchingPreset ? matchingPreset.id : 'custom' };
    }
  } catch {
    // ignore storage errors
  }
  return { yaml: SECRETARY_DESK_YAML, presetId: 'secretary-desk' };
}

export const App: React.FC = () => {
  const initial = useMemo(() => loadInitialYaml(), []);
  const [yamlText, setYamlText] = useState<string>(initial.yaml);
  const [debouncedYaml, setDebouncedYaml] = useState<string>(initial.yaml);
  const [selectedPresetId, setSelectedPresetId] = useState<string>(initial.presetId);
  const [displayUnit, setDisplayUnit] = useState<Unit>('mm');
  const [selectedPieceId, setSelectedPieceId] = useState<string | null>(null);
  const [editorCursorPieceId, setEditorCursorPieceId] = useState<string | null>(null);
  const [showExportModal, setShowExportModal] = useState(false);
  const [showPromptModal, setShowPromptModal] = useState(false);

  // Preserve the last valid 3D model while user is mid-keystroke with temporary syntax errors
  const [lastValidModel, setLastValidModel] = useState<FurnitureModel | null>(() => {
    const parsed = parseFurnitureYaml(initial.yaml);
    return parsed.model;
  });

  // Fast debounce for ultra-smooth live editing
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedYaml(yamlText);
      try {
        localStorage.setItem(STORAGE_KEY, yamlText);
      } catch {
        // ignore quota errors
      }
    }, 120);
    return () => clearTimeout(timer);
  }, [yamlText]);

  const parseResult = useMemo(() => parseFurnitureYaml(debouncedYaml), [debouncedYaml]);

  useEffect(() => {
    if (parseResult.model) {
      setLastValidModel(parseResult.model);
    }
  }, [parseResult.model]);

  const activeModel = parseResult.model ?? lastValidModel;

  const { boxes, boundsMm } = useMemo(() => {
    if (!activeModel) {
      return {
        boxes: [],
        boundsMm: {
          min: [0, 0, 0] as [number, number, number],
          max: [1000, 1000, 500] as [number, number, number],
          size: [1000, 1000, 500] as [number, number, number],
          center: [500, 500, 250] as [number, number, number],
        },
      };
    }
    return buildSceneGeometry(activeModel);
  }, [activeModel]);

  const overlaps = useMemo(() => detectOverlaps(boxes, 1.0), [boxes]);

  const report = useMemo(() => {
    if (!activeModel) return null;
    return calculateMaterials(activeModel);
  }, [activeModel]);

  const handleYamlChange = (next: string) => {
    setYamlText(next);
    setSelectedPresetId('custom');
  };

  const handleSelectPreset = (presetId: string) => {
    const preset = FURNITURE_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    setSelectedPresetId(preset.id);
    setYamlText(preset.yaml);
    setDebouncedYaml(preset.yaml);
    setSelectedPieceId(null);
  };

  const errors: ParseIssue[] = parseResult.errors;
  const warnings: ParseIssue[] = parseResult.warnings;

  return (
    <div className="h-screen w-screen flex flex-col bg-slate-950 text-slate-100 overflow-hidden">
      <Header
        model={activeModel}
        report={report}
        displayUnit={displayUnit}
        overlapCount={overlaps.length}
        selectedPresetId={selectedPresetId}
        onSelectPreset={handleSelectPreset}
        onOpenPromptModal={() => setShowPromptModal(true)}
        onOpenExportModal={() => setShowExportModal(true)}
      />

      {/* Split-Screen Workspace: Left YAML, Right 3D */}
      <main className="flex-1 min-h-0">
        <PanelGroup direction="horizontal" autoSaveId="muebles-maker-split">
          <Panel defaultSize={42} minSize={24} maxSize={70}>
            <YamlEditorPane
              value={yamlText}
              onChange={handleYamlChange}
              model={activeModel}
              errors={errors}
              warnings={warnings}
              overlaps={overlaps}
              selectedPieceId={selectedPieceId}
              onCursorPieceChange={setEditorCursorPieceId}
              displayUnit={displayUnit}
              onToggleUnit={() => setDisplayUnit((u) => (u === 'mm' ? 'cm' : 'mm'))}
            />
          </Panel>

          <PanelResizeHandle className="w-1.5 bg-slate-900 hover:bg-emerald-500/60 active:bg-emerald-500 transition-colors cursor-col-resize relative group">
            <div className="absolute inset-y-0 left-1/2 -translate-x-1/2 w-px bg-slate-700 group-hover:bg-emerald-400" />
          </PanelResizeHandle>

          <Panel defaultSize={58} minSize={30}>
            <Viewport3D
              model={activeModel}
              boxes={boxes}
              boundsMm={boundsMm}
              overlaps={overlaps}
              selectedPieceId={selectedPieceId}
              editorCursorPieceId={editorCursorPieceId}
              displayUnit={displayUnit}
              onSelectPiece={setSelectedPieceId}
            />
          </Panel>
        </PanelGroup>
      </main>

      {showExportModal && report && (
        <ExportModal report={report} onClose={() => setShowExportModal(false)} />
      )}

      {showPromptModal && <PromptModal onClose={() => setShowPromptModal(false)} />}
    </div>
  );
};

export default App;

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import { Grid, OrbitControls } from '@react-three/drei';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import {
  AlertTriangle,
  Eye,
  EyeOff,
  Layers,
  Maximize2,
  RotateCcw,
  Ruler,
  Scissors,
  X,
} from 'lucide-react';
import type {
  BoardBox3D,
  FurnitureModel,
  OverlapWarning,
  PieceResolved,
  Unit,
} from '../types/furniture';
import { BoardMesh } from './BoardMesh';
import { DimensionGuides } from './DimensionGuides';

type CameraPreset = 'iso' | 'front' | 'side' | 'top' | 'back';

interface Viewport3DProps {
  model: FurnitureModel | null;
  boxes: BoardBox3D[];
  boundsMm: {
    min: [number, number, number];
    max: [number, number, number];
    size: [number, number, number];
    center: [number, number, number];
  };
  overlaps: OverlapWarning[];
  selectedPieceId: string | null;
  editorCursorPieceId: string | null;
  displayUnit: Unit;
  onSelectPiece: (pieceId: string | null) => void;
}

const MM_TO_M = 0.001;

function formatDim(mm: number, unit: Unit): string {
  if (unit === 'cm') return `${(mm / 10).toFixed(1).replace(/\.0$/, '')} cm`;
  return `${Math.round(mm)} mm`;
}

interface CameraControllerProps {
  preset: CameraPreset;
  presetTrigger: number;
  boundsMm: Viewport3DProps['boundsMm'];
}

const CameraController: React.FC<CameraControllerProps> = ({
  preset,
  presetTrigger,
  boundsMm,
}) => {
  const controlsRef = useRef<OrbitControlsImpl | null>(null);
  const { camera } = useThree();

  useEffect(() => {
    const cx = boundsMm.center[0] * MM_TO_M;
    const cy = boundsMm.center[1] * MM_TO_M;
    const cz = boundsMm.center[2] * MM_TO_M;
    const maxDim = Math.max(boundsMm.size[0], boundsMm.size[1], boundsMm.size[2]) * MM_TO_M;
    const dist = Math.max(1.6, maxDim * 1.65);

    if (preset === 'iso') {
      camera.position.set(cx + dist * 0.72, cy + dist * 0.42, cz + dist * 0.92);
    } else if (preset === 'front') {
      camera.position.set(cx, cy, cz + dist * 1.15);
    } else if (preset === 'side') {
      camera.position.set(cx + dist * 1.15, cy, cz);
    } else if (preset === 'top') {
      camera.position.set(cx, cy + dist * 1.35, cz + 0.01);
    } else if (preset === 'back') {
      camera.position.set(cx, cy, cz - dist * 1.15);
    }

    camera.lookAt(cx, cy, cz);
    if (controlsRef.current) {
      controlsRef.current.target.set(cx, cy, cz);
      controlsRef.current.update();
    }
  }, [preset, presetTrigger, boundsMm, camera]);

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enableDamping
      dampingFactor={0.08}
      minDistance={0.35}
      maxDistance={18}
    />
  );
};

class ViewportErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; message: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, message: error.message };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="h-full w-full flex flex-col items-center justify-center p-6 text-center bg-slate-950 text-slate-300 gap-2">
          <AlertTriangle className="w-8 h-8 text-amber-400" />
          <h3 className="text-sm font-semibold text-slate-100">
            No se pudo inicializar el visor 3D (WebGL)
          </h3>
          <p className="text-xs text-slate-400 max-w-md">{this.state.message}</p>
        </div>
      );
    }
    return this.props.children;
  }
}

export const Viewport3D: React.FC<Viewport3DProps> = ({
  model,
  boxes,
  boundsMm,
  overlaps,
  selectedPieceId,
  editorCursorPieceId,
  displayUnit,
  onSelectPiece,
}) => {
  const [cameraPreset, setCameraPreset] = useState<CameraPreset>('iso');
  const [presetTrigger, setPresetTrigger] = useState(0);
  const [explodeFactor, setExplodeFactor] = useState(0);
  const [showDimensions, setShowDimensions] = useState(true);
  const [showTapacanto, setShowTapacanto] = useState(false);
  const [showOverlaps, setShowOverlaps] = useState(true);
  const [showSectionsDrawer, setShowSectionsDrawer] = useState(false);
  const [hiddenSections, setHiddenSections] = useState<Record<string, boolean>>({});

  // Reset hidden sections when furniture name changes
  useEffect(() => {
    setHiddenSections({});
  }, [model?.mueble]);

  const overlappingPieceIds = useMemo(() => {
    const ids = new Set<string>();
    for (const ov of overlaps) {
      ids.add(ov.pieceA.id);
      ids.add(ov.pieceB.id);
    }
    return ids;
  }, [overlaps]);

  const visibleBoxes = useMemo(
    () => boxes.filter((b) => !hiddenSections[b.piece.sectionName]),
    [boxes, hiddenSections],
  );

  const furnitureCenterM = useMemo<[number, number, number]>(
    () => [
      boundsMm.center[0] * MM_TO_M,
      boundsMm.center[1] * MM_TO_M,
      boundsMm.center[2] * MM_TO_M,
    ],
    [boundsMm.center],
  );

  const selectedPiece: PieceResolved | null = useMemo(() => {
    if (!model || !selectedPieceId) return null;
    return model.allPieces.find((p) => p.id === selectedPieceId) ?? null;
  }, [model, selectedPieceId]);

  const triggerPreset = (next: CameraPreset) => {
    setCameraPreset(next);
    setPresetTrigger((n) => n + 1);
  };

  const handleResetView = () => {
    setExplodeFactor(0);
    setHiddenSections({});
    onSelectPiece(null);
    triggerPreset('iso');
  };

  const toggleSection = (name: string) => {
    setHiddenSections((prev) => ({ ...prev, [name]: !prev[name] }));
  };

  return (
    <div className="relative h-full w-full bg-gradient-to-b from-slate-900 via-slate-950 to-slate-950 select-none overflow-hidden">
      {/* Top Floating Camera & Overlay Controls */}
      <div className="absolute top-3 left-3 right-3 z-10 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
        {/* Camera Preset Pills */}
        <div className="pointer-events-auto inline-flex items-center gap-0.5 p-1 rounded-lg bg-slate-900/90 backdrop-blur border border-slate-700/80 shadow-lg text-[11px]">
          {(
            [
              ['iso', 'Iso'],
              ['front', 'Frente'],
              ['side', 'Lateral'],
              ['top', 'Superior'],
              ['back', 'Atrás'],
            ] as [CameraPreset, string][]
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => triggerPreset(key)}
              className={`px-2 py-1 rounded transition-colors ${
                cameraPreset === key
                  ? 'bg-emerald-600 text-white font-medium'
                  : 'text-slate-300 hover:bg-slate-800'
              }`}
            >
              {label}
            </button>
          ))}
          <button
            type="button"
            onClick={handleResetView}
            title="Restablecer cámara, vista explotada y secciones"
            className="px-2 py-1 rounded text-slate-400 hover:text-slate-100 hover:bg-slate-800 transition-colors"
          >
            <RotateCcw className="w-3 h-3" />
          </button>
        </div>

        {/* Display Toggles */}
        <div className="pointer-events-auto flex items-center gap-1.5 flex-wrap">
          {/* Exploded View Slider */}
          <div className="flex items-center gap-2 px-2.5 py-1 rounded-lg bg-slate-900/90 backdrop-blur border border-slate-700/80 shadow-lg text-[11px] text-slate-300">
            <Maximize2 className="w-3 h-3 text-slate-400" />
            <span>Explotar</span>
            <input
              type="range"
              min={0}
              max={1}
              step={0.02}
              value={explodeFactor}
              onChange={(e) => setExplodeFactor(Number(e.target.value))}
              className="w-16 accent-emerald-500 cursor-pointer"
            />
          </div>

          <button
            type="button"
            onClick={() => setShowDimensions((v) => !v)}
            title="Mostrar/ocultar cotas generales"
            className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border text-[11px] shadow-lg transition-colors ${
              showDimensions
                ? 'bg-sky-500/20 border-sky-500/50 text-sky-200'
                : 'bg-slate-900/90 border-slate-700/80 text-slate-300 hover:bg-slate-800'
            }`}
          >
            <Ruler className="w-3.5 h-3.5" />
            <span>Cotas</span>
          </button>

          <button
            type="button"
            onClick={() => setShowTapacanto((v) => !v)}
            title="Resaltar bordes con tapacanto (Cyan: 2mm, Ámbar: 0.45mm)"
            className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border text-[11px] shadow-lg transition-colors ${
              showTapacanto
                ? 'bg-cyan-500/20 border-cyan-500/50 text-cyan-200'
                : 'bg-slate-900/90 border-slate-700/80 text-slate-300 hover:bg-slate-800'
            }`}
          >
            <Scissors className="w-3.5 h-3.5" />
            <span>Tapacanto</span>
          </button>

          {overlaps.length > 0 && (
            <button
              type="button"
              onClick={() => setShowOverlaps((v) => !v)}
              title="Resaltar colisiones entre tableros"
              className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border text-[11px] shadow-lg transition-colors ${
                showOverlaps
                  ? 'bg-rose-500/20 border-rose-500/50 text-rose-200'
                  : 'bg-slate-900/90 border-slate-700/80 text-slate-300'
              }`}
            >
              <AlertTriangle className="w-3.5 h-3.5" />
              <span>Colisiones ({overlaps.length})</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setShowSectionsDrawer((v) => !v)}
            title="Mostrar/ocultar secciones del mueble"
            className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border text-[11px] shadow-lg transition-colors ${
              showSectionsDrawer
                ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-200'
                : 'bg-slate-900/90 border-slate-700/80 text-slate-300 hover:bg-slate-800'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            <span>Secciones</span>
          </button>
        </div>
      </div>

      {/* Section Visibility Floating Drawer */}
      {showSectionsDrawer && model && (
        <div className="absolute top-14 right-3 z-20 w-64 max-h-72 overflow-y-auto rounded-xl bg-slate-900/95 backdrop-blur border border-slate-700/80 shadow-2xl p-2.5 space-y-1">
          <div className="flex items-center justify-between px-1 pb-1 border-b border-slate-800">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Visibilidad por sección
            </span>
            <button
              type="button"
              onClick={() => setHiddenSections({})}
              className="text-[11px] text-emerald-400 hover:underline"
            >
              Mostrar todo
            </button>
          </div>
          {model.secciones.map((sec) => {
            const hidden = Boolean(hiddenSections[sec.nombre]);
            return (
              <button
                key={sec.index}
                type="button"
                onClick={() => toggleSection(sec.nombre)}
                className={`w-full flex items-center justify-between gap-2 px-2 py-1.5 rounded-lg text-xs transition-colors ${
                  hidden
                    ? 'text-slate-500 bg-slate-950/60 hover:bg-slate-800/60'
                    : 'text-slate-200 hover:bg-slate-800'
                }`}
              >
                <span className="truncate">{sec.nombre}</span>
                <span className="flex items-center gap-1.5 shrink-0">
                  <span className="text-[10px] font-mono text-slate-500">
                    {sec.piezas.length}p
                  </span>
                  {hidden ? (
                    <EyeOff className="w-3.5 h-3.5 text-slate-500" />
                  ) : (
                    <Eye className="w-3.5 h-3.5 text-emerald-400" />
                  )}
                </span>
              </button>
            );
          })}
        </div>
      )}

      {/* Tapacanto Color Legend */}
      {showTapacanto && (
        <div className="absolute bottom-3 right-3 z-10 px-3 py-1.5 rounded-lg bg-slate-900/90 border border-slate-700/80 text-[11px] flex items-center gap-3 text-slate-300">
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-sm bg-cyan-500" /> Grueso (≥1.5mm)
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-sm bg-amber-500" /> Delgado (0.45mm)
          </span>
        </div>
      )}

      {/* Selected Piece Inspector Card */}
      {selectedPiece && (
        <div className="absolute bottom-3 left-3 z-10 w-72 rounded-xl bg-slate-900/95 backdrop-blur border border-emerald-500/40 shadow-2xl p-3 text-xs space-y-2">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-[10px] uppercase tracking-wider text-emerald-400 font-semibold">
                {selectedPiece.sectionName}
              </p>
              <h3 className="text-sm font-semibold text-slate-100 leading-tight">
                {selectedPiece.nombre}
              </h3>
            </div>
            <button
              type="button"
              onClick={() => onSelectPiece(null)}
              className="p-1 rounded hover:bg-slate-800 text-slate-400 hover:text-slate-100"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-2 gap-1.5 text-[11px]">
            <div className="bg-slate-950/70 rounded p-1.5 border border-slate-800">
              <span className="text-slate-400 block">Corte ({selectedPiece.cutDim1Label}×{selectedPiece.cutDim2Label})</span>
              <span className="font-mono font-semibold text-slate-100">
                {formatDim(selectedPiece.cutDim1_mm, displayUnit)} ×{' '}
                {formatDim(selectedPiece.cutDim2_mm, displayUnit)}
              </span>
            </div>
            <div className="bg-slate-950/70 rounded p-1.5 border border-slate-800">
              <span className="text-slate-400 block">Área neta</span>
              <span className="font-mono font-semibold text-emerald-300">
                {((selectedPiece.cutDim1_mm * selectedPiece.cutDim2_mm) / 1_000_000).toFixed(3)} m²
              </span>
            </div>
          </div>

          <div className="text-[11px] space-y-1 text-slate-300">
            <div className="flex items-center justify-between">
              <span className="text-slate-400">Material:</span>
              <span className="flex items-center gap-1.5 font-medium">
                <span
                  className="w-2.5 h-2.5 rounded-sm border border-slate-600"
                  style={{ backgroundColor: selectedPiece.material.color }}
                />
                {selectedPiece.material.nombre}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-400">Posición [x, y, z]:</span>
              <span className="font-mono text-slate-200">
                [{selectedPiece.posicion_mm.join(', ')}] mm
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-400">Tapacanto:</span>
              <span className="text-slate-200 truncate max-w-[160px]">
                {Object.keys(selectedPiece.tapacanto).length > 0
                  ? Object.keys(selectedPiece.tapacanto).join(', ')
                  : 'Ninguno'}
              </span>
            </div>
            {selectedPiece.notas && (
              <p className="text-[11px] text-slate-400 italic pt-1 border-t border-slate-800">
                {selectedPiece.notas}
              </p>
            )}
          </div>
        </div>
      )}

      {/* Three.js Canvas */}
      <ViewportErrorBoundary>
        <Canvas
          shadows
          dpr={[1, 2]}
          camera={{ fov: 38, near: 0.05, far: 100, position: [2.2, 1.8, 2.8] }}
          onPointerMissed={() => onSelectPiece(null)}
        >
          <color attach="background" args={['#0c1322']} />
          <ambientLight intensity={0.68} />
          <hemisphereLight args={['#f8fafc', '#1e293b', 0.45]} />
          <directionalLight
            position={[4, 6, 5]}
            intensity={1.15}
            castShadow
            shadow-mapSize-width={1024}
            shadow-mapSize-height={1024}
          />
          <directionalLight position={[-4, 3, -3]} intensity={0.4} />

          {/* Subtle workshop floor grid */}
          <Grid
            position={[furnitureCenterM[0], -0.001, furnitureCenterM[2]]}
            args={[8, 8]}
            cellSize={0.1}
            cellThickness={0.5}
            cellColor="#1e293b"
            sectionSize={0.5}
            sectionThickness={1}
            sectionColor="#334155"
            fadeDistance={9}
            fadeStrength={1.2}
          />

          {/* Furniture Boards */}
          <group>
            {visibleBoxes.map((box) => (
              <BoardMesh
                key={box.piece.id}
                box={box}
                furnitureCenterM={furnitureCenterM}
                explodeFactor={explodeFactor}
                isSelected={selectedPieceId === box.piece.id}
                isHighlightedFromEditor={editorCursorPieceId === box.piece.id}
                isOverlapping={overlappingPieceIds.has(box.piece.id)}
                showOverlapHighlight={showOverlaps}
                showTapacanto={showTapacanto}
                tapacantos={model?.tapacantos ?? {}}
                onSelect={(id) => onSelectPiece(id)}
              />
            ))}
          </group>

          {/* Dimension Guides & Overlap Volumes */}
          {model && (
            <DimensionGuides
              boundsMm={boundsMm}
              displayUnit={displayUnit}
              showDimensions={showDimensions}
              overlaps={overlaps}
              showOverlaps={showOverlaps}
            />
          )}

          <CameraController
            preset={cameraPreset}
            presetTrigger={presetTrigger}
            boundsMm={boundsMm}
          />
        </Canvas>
      </ViewportErrorBoundary>
    </div>
  );
};

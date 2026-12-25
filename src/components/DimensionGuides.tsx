import React from 'react';
import { Html, Line } from '@react-three/drei';
import type { OverlapWarning, Unit } from '../types/furniture';

interface DimensionGuidesProps {
  boundsMm: {
    min: [number, number, number];
    max: [number, number, number];
    size: [number, number, number];
  };
  displayUnit: Unit;
  showDimensions: boolean;
  overlaps: OverlapWarning[];
  showOverlaps: boolean;
}

const MM_TO_M = 0.001;

function formatMeasure(mm: number, unit: Unit): string {
  if (unit === 'cm') return `${(mm / 10).toFixed(1).replace(/\.0$/, '')} cm`;
  return `${Math.round(mm)} mm`;
}

export const DimensionGuides: React.FC<DimensionGuidesProps> = ({
  boundsMm,
  displayUnit,
  showDimensions,
  overlaps,
  showOverlaps,
}) => {
  const [minX, minY, minZ] = boundsMm.min.map((v) => v * MM_TO_M);
  const [maxX, maxY, maxZ] = boundsMm.max.map((v) => v * MM_TO_M);
  const offset = 0.08;

  return (
    <group>
      {showDimensions && (
        <>
          {/* Width (X) line along front bottom */}
          <Line
            points={[
              [minX, minY, maxZ + offset],
              [maxX, minY, maxZ + offset],
            ]}
            color="#38bdf8"
            lineWidth={1.5}
          />
          <Html
            position={[(minX + maxX) / 2, minY, maxZ + offset + 0.03]}
            center
            distanceFactor={4}
            style={{ pointerEvents: 'none' }}
          >
            <div className="px-1.5 py-0.5 rounded bg-slate-900/90 border border-sky-500/50 text-sky-300 font-mono text-[10px] whitespace-nowrap shadow">
              Ancho: {formatMeasure(boundsMm.size[0], displayUnit)}
            </div>
          </Html>

          {/* Height (Y) line along left front */}
          <Line
            points={[
              [minX - offset, minY, maxZ],
              [minX - offset, maxY, maxZ],
            ]}
            color="#34d399"
            lineWidth={1.5}
          />
          <Html
            position={[minX - offset - 0.04, (minY + maxY) / 2, maxZ]}
            center
            distanceFactor={4}
            style={{ pointerEvents: 'none' }}
          >
            <div className="px-1.5 py-0.5 rounded bg-slate-900/90 border border-emerald-500/50 text-emerald-300 font-mono text-[10px] whitespace-nowrap shadow">
              Alto: {formatMeasure(boundsMm.size[1], displayUnit)}
            </div>
          </Html>

          {/* Depth (Z) line along right bottom */}
          <Line
            points={[
              [maxX + offset, minY, minZ],
              [maxX + offset, minY, maxZ],
            ]}
            color="#f59e0b"
            lineWidth={1.5}
          />
          <Html
            position={[maxX + offset + 0.04, minY, (minZ + maxZ) / 2]}
            center
            distanceFactor={4}
            style={{ pointerEvents: 'none' }}
          >
            <div className="px-1.5 py-0.5 rounded bg-slate-900/90 border border-amber-500/50 text-amber-300 font-mono text-[10px] whitespace-nowrap shadow">
              Prof: {formatMeasure(boundsMm.size[2], displayUnit)}
            </div>
          </Html>
        </>
      )}

      {/* Overlap Intersection Volumes */}
      {showOverlaps &&
        overlaps.map((ov) => {
          const cx = ((ov.minMm[0] + ov.maxMm[0]) / 2) * MM_TO_M;
          const cy = ((ov.minMm[1] + ov.maxMm[1]) / 2) * MM_TO_M;
          const cz = ((ov.minMm[2] + ov.maxMm[2]) / 2) * MM_TO_M;
          const sx = Math.max(0.004, (ov.maxMm[0] - ov.minMm[0]) * MM_TO_M);
          const sy = Math.max(0.004, (ov.maxMm[1] - ov.minMm[1]) * MM_TO_M);
          const sz = Math.max(0.004, (ov.maxMm[2] - ov.minMm[2]) * MM_TO_M);
          return (
            <mesh key={ov.id} position={[cx, cy, cz]}>
              <boxGeometry args={[sx, sy, sz]} />
              <meshBasicMaterial
                color="#ef4444"
                transparent
                opacity={0.55}
                depthTest={false}
              />
            </mesh>
          );
        })}
    </group>
  );
};

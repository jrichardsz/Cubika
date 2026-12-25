import React, { useMemo, useState } from 'react';
import * as THREE from 'three';
import { Edges } from '@react-three/drei';
import type { ThreeEvent } from '@react-three/fiber';
import type { BoardBox3D, EdgeKey, TapacantoSpec } from '../types/furniture';

const grainTextureCache = new Map<string, THREE.CanvasTexture>();

function getWoodGrainTexture(baseHex: string): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const cached = grainTextureCache.get(baseHex);
  if (cached) return cached;

  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 256, 256);

  // Subtle horizontal wood grain streaks
  for (let y = 0; y < 256; y += 3) {
    const alpha = 0.03 + ((Math.sin(y * 0.27) + 1) / 2) * 0.06;
    ctx.fillStyle = y % 6 === 0 ? `rgba(0,0,0,${alpha.toFixed(3)})` : `rgba(255,255,255,${(alpha * 0.5).toFixed(3)})`;
    ctx.fillRect(0, y, 256, 1.5);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  grainTextureCache.set(baseHex, tex);
  return tex;
}

interface BoardMeshProps {
  box: BoardBox3D;
  furnitureCenterM: [number, number, number];
  explodeFactor: number;
  isSelected: boolean;
  isHighlightedFromEditor: boolean;
  isOverlapping: boolean;
  showOverlapHighlight: boolean;
  showTapacanto: boolean;
  tapacantos: Record<string, TapacantoSpec>;
  onSelect: (pieceId: string) => void;
}

const STRIP_OFFSET = 0.0008; // 0.8mm outward to prevent z-fighting
const STRIP_THICKNESS = 0.0025; // visual ribbon thickness

function getTapacantoStrips(
  box: BoardBox3D,
  tapacantos: Record<string, TapacantoSpec>,
): Array<{
  key: EdgeKey;
  pos: [number, number, number];
  size: [number, number, number];
  color: string;
}> {
  const [sx, sy, sz] = box.sizeM;
  const strips: Array<{
    key: EdgeKey;
    pos: [number, number, number];
    size: [number, number, number];
    color: string;
  }> = [];

  for (const [edge, tcId] of Object.entries(box.piece.tapacanto) as [EdgeKey, string][]) {
    const spec = tapacantos[tcId];
    // Use high-contrast workshop indicator colors: thick (2mm) = cyan, thin (0.45mm) = amber
    const color = spec && spec.espesor_mm >= 1.5 ? '#06b6d4' : '#f59e0b';

    if (edge === 'frente') {
      strips.push({
        key: edge,
        pos: [0, 0, sz / 2 + STRIP_OFFSET],
        size: [sx, sy, STRIP_THICKNESS],
        color,
      });
    } else if (edge === 'atras') {
      strips.push({
        key: edge,
        pos: [0, 0, -sz / 2 - STRIP_OFFSET],
        size: [sx, sy, STRIP_THICKNESS],
        color,
      });
    } else if (edge === 'izquierda') {
      strips.push({
        key: edge,
        pos: [-sx / 2 - STRIP_OFFSET, 0, 0],
        size: [STRIP_THICKNESS, sy, sz],
        color,
      });
    } else if (edge === 'derecha') {
      strips.push({
        key: edge,
        pos: [sx / 2 + STRIP_OFFSET, 0, 0],
        size: [STRIP_THICKNESS, sy, sz],
        color,
      });
    } else if (edge === 'arriba') {
      strips.push({
        key: edge,
        pos: [0, sy / 2 + STRIP_OFFSET, 0],
        size: [sx, STRIP_THICKNESS, sz],
        color,
      });
    } else if (edge === 'abajo') {
      strips.push({
        key: edge,
        pos: [0, -sy / 2 - STRIP_OFFSET, 0],
        size: [sx, STRIP_THICKNESS, sz],
        color,
      });
    }
  }

  return strips;
}

export const BoardMesh: React.FC<BoardMeshProps> = ({
  box,
  furnitureCenterM,
  explodeFactor,
  isSelected,
  isHighlightedFromEditor,
  isOverlapping,
  showOverlapHighlight,
  showTapacanto,
  tapacantos,
  onSelect,
}) => {
  const [hovered, setHovered] = useState(false);

  const position = useMemo<[number, number, number]>(() => {
    if (explodeFactor <= 0.001) return box.centerM;
    const dx = box.centerM[0] - furnitureCenterM[0];
    const dy = box.centerM[1] - furnitureCenterM[1];
    const dz = box.centerM[2] - furnitureCenterM[2];
    const spread = explodeFactor * 0.65;
    return [
      box.centerM[0] + dx * spread,
      box.centerM[1] + dy * spread,
      box.centerM[2] + dz * spread,
    ];
  }, [box.centerM, furnitureCenterM, explodeFactor]);

  const strips = useMemo(
    () => (showTapacanto ? getTapacantoStrips(box, tapacantos) : []),
    [showTapacanto, box, tapacantos],
  );

  const baseColor = box.piece.material.color || '#F3F2EE';
  const grainMap = useMemo(
    () => (box.piece.material.tiene_veta ? getWoodGrainTexture(baseColor) : null),
    [box.piece.material.tiene_veta, baseColor],
  );
  const overlapActive = isOverlapping && showOverlapHighlight;

  const meshColor = overlapActive
    ? '#f87171'
    : isSelected
      ? '#a7f3d0'
      : baseColor;

  const emissiveColor = overlapActive
    ? '#dc2626'
    : isSelected
      ? '#10b981'
      : isHighlightedFromEditor
        ? '#38bdf8'
        : hovered
          ? '#64748b'
          : '#000000';

  const emissiveIntensity = overlapActive
    ? 0.25
    : isSelected
      ? 0.22
      : isHighlightedFromEditor
        ? 0.18
        : hovered
          ? 0.12
          : 0;

  const edgeColor = overlapActive
    ? '#ef4444'
    : isSelected
      ? '#10b981'
      : isHighlightedFromEditor
        ? '#38bdf8'
        : hovered
          ? '#94a3b8'
          : '#475569';

  const handleClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    onSelect(box.piece.id);
  };

  return (
    <group position={position} rotation={box.rotationRad}>
      <mesh
        castShadow
        receiveShadow
        onClick={handleClick}
        onPointerOver={(e) => {
          e.stopPropagation();
          setHovered(true);
          document.body.style.cursor = 'pointer';
        }}
        onPointerOut={(e) => {
          e.stopPropagation();
          setHovered(false);
          document.body.style.cursor = 'auto';
        }}
      >
        <boxGeometry args={box.sizeM} />
        <meshStandardMaterial
          color={grainMap && !overlapActive && !isSelected ? '#ffffff' : meshColor}
          map={grainMap && !overlapActive && !isSelected ? grainMap : null}
          roughness={box.piece.material.tiene_veta ? 0.65 : 0.42}
          metalness={0.04}
          emissive={emissiveColor}
          emissiveIntensity={emissiveIntensity}
        />
        <Edges threshold={15} color={edgeColor} />
      </mesh>

      {/* Tapacanto visual indicator strips */}
      {strips.map((s) => (
        <mesh key={s.key} position={s.pos}>
          <boxGeometry args={s.size} />
          <meshBasicMaterial color={s.color} />
        </mesh>
      ))}
    </group>
  );
};

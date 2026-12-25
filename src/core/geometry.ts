import type { BoardBox3D, FurnitureModel, PieceResolved } from '../types/furniture';

const DEG2RAD = Math.PI / 180;
const MM_TO_M = 0.001;

export function pieceToBoardBox3D(piece: PieceResolved): BoardBox3D {
  const [x, y, z] = piece.posicion_mm;
  const dx = piece.ancho_mm;
  const dy = piece.alto_mm;
  const dz = piece.profundidad_mm;

  const minMm: [number, number, number] = [x, y, z];
  const maxMm: [number, number, number] = [x + dx, y + dy, z + dz];

  const centerM: [number, number, number] = [
    (x + dx / 2) * MM_TO_M,
    (y + dy / 2) * MM_TO_M,
    (z + dz / 2) * MM_TO_M,
  ];

  const sizeM: [number, number, number] = [dx * MM_TO_M, dy * MM_TO_M, dz * MM_TO_M];

  const rotationRad: [number, number, number] = [
    piece.rotacion_deg[0] * DEG2RAD,
    piece.rotacion_deg[1] * DEG2RAD,
    piece.rotacion_deg[2] * DEG2RAD,
  ];

  return {
    piece,
    centerM,
    sizeM,
    minMm,
    maxMm,
    rotationRad,
  };
}

export function buildSceneGeometry(model: FurnitureModel): {
  boxes: BoardBox3D[];
  boundsMm: {
    min: [number, number, number];
    max: [number, number, number];
    size: [number, number, number];
    center: [number, number, number];
  };
} {
  const boxes = model.allPieces.map(pieceToBoardBox3D);

  if (boxes.length === 0) {
    return {
      boxes,
      boundsMm: {
        min: [0, 0, 0],
        max: [1000, 1000, 500],
        size: [1000, 1000, 500],
        center: [500, 500, 250],
      },
    };
  }

  let minX = Infinity;
  let minY = Infinity;
  let minZ = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  let maxZ = -Infinity;

  for (const b of boxes) {
    minX = Math.min(minX, b.minMm[0]);
    minY = Math.min(minY, b.minMm[1]);
    minZ = Math.min(minZ, b.minMm[2]);
    maxX = Math.max(maxX, b.maxMm[0]);
    maxY = Math.max(maxY, b.maxMm[1]);
    maxZ = Math.max(maxZ, b.maxMm[2]);
  }

  return {
    boxes,
    boundsMm: {
      min: [minX, minY, minZ],
      max: [maxX, maxY, maxZ],
      size: [maxX - minX, maxY - minY, maxZ - minZ],
      center: [(minX + maxX) / 2, (minY + maxY) / 2, (minZ + maxZ) / 2],
    },
  };
}

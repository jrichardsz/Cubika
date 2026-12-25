import type { BoardBox3D, OverlapWarning } from '../types/furniture';

/**
 * Detects 3D AABB intersections across all boards.
 * Boards that merely touch flush (overlap <= toleranceMm) are NOT flagged.
 */
export function detectOverlaps(boxes: BoardBox3D[], toleranceMm = 1.0): OverlapWarning[] {
  const overlaps: OverlapWarning[] = [];

  for (let i = 0; i < boxes.length; i++) {
    const a = boxes[i];
    // Skip rotated pieces from simple AABB checks to avoid false positives
    const aRotated = a.piece.rotacion_deg.some((deg) => Math.abs(deg) > 0.01);
    if (aRotated) continue;

    for (let j = i + 1; j < boxes.length; j++) {
      const b = boxes[j];
      const bRotated = b.piece.rotacion_deg.some((deg) => Math.abs(deg) > 0.01);
      if (bRotated) continue;

      const minX = Math.max(a.minMm[0], b.minMm[0]);
      const maxX = Math.min(a.maxMm[0], b.maxMm[0]);
      const overlapX = maxX - minX;
      if (overlapX <= toleranceMm) continue;

      const minY = Math.max(a.minMm[1], b.minMm[1]);
      const maxY = Math.min(a.maxMm[1], b.maxMm[1]);
      const overlapY = maxY - minY;
      if (overlapY <= toleranceMm) continue;

      const minZ = Math.max(a.minMm[2], b.minMm[2]);
      const maxZ = Math.min(a.maxMm[2], b.maxMm[2]);
      const overlapZ = maxZ - minZ;
      if (overlapZ <= toleranceMm) continue;

      overlaps.push({
        id: `${a.piece.id}__${b.piece.id}`,
        pieceA: a.piece,
        pieceB: b.piece,
        overlapX_mm: Math.round(overlapX * 10) / 10,
        overlapY_mm: Math.round(overlapY * 10) / 10,
        overlapZ_mm: Math.round(overlapZ * 10) / 10,
        minMm: [minX, minY, minZ],
        maxMm: [maxX, maxY, maxZ],
      });
    }
  }

  return overlaps;
}

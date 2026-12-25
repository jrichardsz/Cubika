import type {
  MaterialPackingResult,
  MaterialSpec,
  PackedRect,
  PackedSheet,
  PieceResolved,
} from '../types/furniture';

interface FreeRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

const MM2_TO_M2 = 1 / 1_000_000;

class MaxRectsSheetBin {
  public readonly largo: number;
  public readonly ancho: number;
  public readonly kerf: number;
  public readonly allowRotate: boolean;
  public freeRects: FreeRect[];
  public placed: PackedRect[] = [];

  constructor(largo: number, ancho: number, kerf: number, allowRotate: boolean) {
    this.largo = largo;
    this.ancho = ancho;
    this.kerf = kerf;
    this.allowRotate = allowRotate;
    this.freeRects = [{ x: 0, y: 0, w: largo, h: ancho }];
  }

  public canFitOnEmpty(w: number, h: number): boolean {
    if (w <= this.largo && h <= this.ancho) return true;
    if (this.allowRotate && h <= this.largo && w <= this.ancho) return true;
    return false;
  }

  public tryInsert(piece: PieceResolved): boolean {
    const w = piece.cutDim1_mm;
    const h = piece.cutDim2_mm;

    let bestScore1 = Infinity;
    let bestScore2 = Infinity;
    let bestNode: { x: number; y: number; w: number; h: number; rotated: boolean } | null = null;

    for (const free of this.freeRects) {
      // Normal orientation
      if (w <= free.w && h <= free.h) {
        const leftoverH = Math.abs(free.w - w);
        const leftoverV = Math.abs(free.h - h);
        const shortSide = Math.min(leftoverH, leftoverV);
        const longSide = Math.max(leftoverH, leftoverV);
        if (
          shortSide < bestScore1 ||
          (shortSide === bestScore1 && longSide < bestScore2)
        ) {
          bestNode = { x: free.x, y: free.y, w, h, rotated: false };
          bestScore1 = shortSide;
          bestScore2 = longSide;
        }
      }

      // Rotated 90 degrees (only when grain is free)
      if (this.allowRotate && h <= free.w && w <= free.h) {
        const leftoverH = Math.abs(free.w - h);
        const leftoverV = Math.abs(free.h - w);
        const shortSide = Math.min(leftoverH, leftoverV);
        const longSide = Math.max(leftoverH, leftoverV);
        if (
          shortSide < bestScore1 ||
          (shortSide === bestScore1 && longSide < bestScore2)
        ) {
          bestNode = { x: free.x, y: free.y, w: h, h: w, rotated: true };
          bestScore1 = shortSide;
          bestScore2 = longSide;
        }
      }
    }

    if (!bestNode) return false;

    this.placed.push({
      pieceId: piece.id,
      pieceName: piece.nombre,
      sectionName: piece.sectionName,
      x_mm: bestNode.x,
      y_mm: bestNode.y,
      width_mm: bestNode.w,
      height_mm: bestNode.h,
      rotated: bestNode.rotated,
      origDim1_mm: piece.cutDim1_mm,
      origDim2_mm: piece.cutDim2_mm,
    });

    // Inflate placed rect by saw kerf when splitting remaining free space
    const usedWithKerf: FreeRect = {
      x: bestNode.x,
      y: bestNode.y,
      w: Math.min(bestNode.w + this.kerf, this.largo - bestNode.x),
      h: Math.min(bestNode.h + this.kerf, this.ancho - bestNode.y),
    };

    this.splitFreeRects(usedWithKerf);
    this.pruneFreeRects();
    return true;
  }

  private splitFreeRects(used: FreeRect): void {
    const nextFree: FreeRect[] = [];
    for (const free of this.freeRects) {
      // Check if they intersect
      if (
        used.x >= free.x + free.w ||
        used.x + used.w <= free.x ||
        used.y >= free.y + free.h ||
        used.y + used.h <= free.y
      ) {
        nextFree.push(free);
        continue;
      }

      // Horizontal splits
      if (used.x < free.x + free.w && used.x + used.w > free.x) {
        if (used.y > free.y && used.y < free.y + free.h) {
          nextFree.push({
            x: free.x,
            y: free.y,
            w: free.w,
            h: used.y - free.y,
          });
        }
        if (used.y + used.h < free.y + free.h) {
          nextFree.push({
            x: free.x,
            y: used.y + used.h,
            w: free.w,
            h: free.y + free.h - (used.y + used.h),
          });
        }
      }

      // Vertical splits
      if (used.y < free.y + free.h && used.y + used.h > free.y) {
        if (used.x > free.x && used.x < free.x + free.w) {
          nextFree.push({
            x: free.x,
            y: free.y,
            w: used.x - free.x,
            h: free.h,
          });
        }
        if (used.x + used.w < free.x + free.w) {
          nextFree.push({
            x: used.x + used.w,
            y: free.y,
            w: free.x + free.w - (used.x + used.w),
            h: free.h,
          });
        }
      }
    }
    this.freeRects = nextFree.filter((r) => r.w > 1 && r.h > 1);
  }

  private pruneFreeRects(): void {
    for (let i = 0; i < this.freeRects.length; i++) {
      for (let j = i + 1; j < this.freeRects.length; j++) {
        if (isContainedIn(this.freeRects[i], this.freeRects[j])) {
          this.freeRects.splice(i, 1);
          i--;
          break;
        }
        if (isContainedIn(this.freeRects[j], this.freeRects[i])) {
          this.freeRects.splice(j, 1);
          j--;
        }
      }
    }
  }
}

function isContainedIn(a: FreeRect, b: FreeRect): boolean {
  return (
    a.x >= b.x &&
    a.y >= b.y &&
    a.x + a.w <= b.x + b.w &&
    a.y + a.h <= b.y + b.h
  );
}

/**
 * Packs a list of pieces onto standard sheets for one material using MaxRects BSSF.
 */
export function packMaterialSheets(
  material: MaterialSpec,
  pieces: PieceResolved[],
): MaterialPackingResult {
  const largo = material.plancha.largo_mm;
  const ancho = material.plancha.ancho_mm;
  const kerf = material.sierra_mm;
  const allowRotate = !material.tiene_veta;

  // Sort descending by longest dimension, then by area
  const sorted = [...pieces].sort((a, b) => {
    const maxA = Math.max(a.cutDim1_mm, a.cutDim2_mm);
    const maxB = Math.max(b.cutDim1_mm, b.cutDim2_mm);
    if (maxB !== maxA) return maxB - maxA;
    return b.cutDim1_mm * b.cutDim2_mm - a.cutDim1_mm * a.cutDim2_mm;
  });

  const bins: MaxRectsSheetBin[] = [];
  const unplacedPieces: PieceResolved[] = [];

  const templateBin = new MaxRectsSheetBin(largo, ancho, kerf, allowRotate);

  for (const piece of sorted) {
    if (!templateBin.canFitOnEmpty(piece.cutDim1_mm, piece.cutDim2_mm)) {
      unplacedPieces.push(piece);
      continue;
    }

    let placed = false;
    for (const bin of bins) {
      if (bin.tryInsert(piece)) {
        placed = true;
        break;
      }
    }

    if (!placed) {
      const newBin = new MaxRectsSheetBin(largo, ancho, kerf, allowRotate);
      if (newBin.tryInsert(piece)) {
        bins.push(newBin);
      } else {
        unplacedPieces.push(piece);
      }
    }
  }

  const singleSheetArea_m2 = largo * ancho * MM2_TO_M2;

  const sheets: PackedSheet[] = bins.map((bin, idx) => {
    const usedArea_m2 = bin.placed.reduce(
      (sum, r) => sum + r.width_mm * r.height_mm * MM2_TO_M2,
      0,
    );
    const utilizationPercent =
      singleSheetArea_m2 > 0
        ? Math.round((usedArea_m2 / singleSheetArea_m2) * 1000) / 10
        : 0;
    return {
      sheetIndex: idx + 1,
      largo_mm: largo,
      ancho_mm: ancho,
      rects: bin.placed,
      usedArea_m2,
      utilizationPercent,
    };
  });

  const totalUsedArea_m2 = sheets.reduce((sum, s) => sum + s.usedArea_m2, 0);
  const totalSheetArea_m2 = sheets.length * singleSheetArea_m2;
  const overallUtilizationPercent =
    totalSheetArea_m2 > 0
      ? Math.round((totalUsedArea_m2 / totalSheetArea_m2) * 1000) / 10
      : 0;

  return {
    materialId: material.id,
    sheets,
    unplacedPieces,
    totalUsedArea_m2,
    totalSheetArea_m2,
    overallUtilizationPercent,
  };
}

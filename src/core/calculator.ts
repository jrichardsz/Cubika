import type {
  CalculationReport,
  CutListRow,
  EdgeKey,
  FurnitureModel,
  MaterialSummary,
  PieceResolved,
  TapacantoSummary,
} from '../types/furniture';
import { packMaterialSheets } from './sheetPacker';

const MM2_TO_M2 = 1 / 1_000_000;
const MM_TO_M = 1 / 1000;

export function getEdgeLengthMm(piece: PieceResolved, edge: EdgeKey): number {
  if (piece.orientacion === 'horizontal') {
    if (edge === 'frente' || edge === 'atras') return piece.ancho_mm;
    if (edge === 'izquierda' || edge === 'derecha') return piece.profundidad_mm;
  } else if (piece.orientacion === 'vertical_lateral') {
    if (edge === 'frente' || edge === 'atras') return piece.alto_mm;
    if (edge === 'arriba' || edge === 'abajo') return piece.profundidad_mm;
  } else {
    // vertical_frontal
    if (edge === 'arriba' || edge === 'abajo') return piece.ancho_mm;
    if (edge === 'izquierda' || edge === 'derecha') return piece.alto_mm;
  }
  return 0;
}

function formatTapacantoSummary(
  piece: PieceResolved,
  model: FurnitureModel,
): string {
  const entries = Object.entries(piece.tapacanto) as [EdgeKey, string][];
  if (entries.length === 0) return '—';

  const uniqueIds = new Set(entries.map(([, id]) => id));
  if (entries.length === 4 && uniqueIds.size === 1) {
    const id = entries[0][1];
    const spec = model.tapacantos[id];
    return `4 cantos (${spec ? `${spec.espesor_mm}mm` : id})`;
  }

  return entries
    .map(([edge, id]) => {
      const spec = model.tapacantos[id];
      return `${edge} (${spec ? `${spec.espesor_mm}mm` : id})`;
    })
    .join(', ');
}

export function calculateMaterials(model: FurnitureModel): CalculationReport {
  const piecesByMaterial = new Map<string, PieceResolved[]>();
  const tapacantoNetMm = new Map<string, { mm: number; count: number }>();

  const cutList: CutListRow[] = model.allPieces.map((piece, idx) => {
    const list = piecesByMaterial.get(piece.materialId) ?? [];
    list.push(piece);
    piecesByMaterial.set(piece.materialId, list);

    // Accumulate tapacanto lengths
    for (const [edge, tcId] of Object.entries(piece.tapacanto) as [EdgeKey, string][]) {
      const lenMm = getEdgeLengthMm(piece, edge);
      if (lenMm > 0) {
        const prev = tapacantoNetMm.get(tcId) ?? { mm: 0, count: 0 };
        prev.mm += lenMm;
        prev.count += 1;
        tapacantoNetMm.set(tcId, prev);
      }
    }

    const area_m2 = piece.cutDim1_mm * piece.cutDim2_mm * MM2_TO_M2;

    return {
      index: idx + 1,
      pieceId: piece.id,
      seccion: piece.sectionName,
      pieza: piece.nombre,
      materialId: piece.materialId,
      materialNombre: piece.material.nombre,
      espesor_mm: piece.material.espesor_mm,
      dim1_mm: piece.cutDim1_mm,
      dim2_mm: piece.cutDim2_mm,
      area_m2,
      veta: piece.material.tiene_veta ? piece.veta : 'Libre',
      tapacantoResumen: formatTapacantoSummary(piece, model),
      tapacanto: piece.tapacanto,
      notas: piece.notas,
    };
  });

  const materials: MaterialSummary[] = [];
  let totalNetArea_m2 = 0;
  let totalGrossArea_m2 = 0;

  for (const [matId, mat] of Object.entries(model.materiales)) {
    const pieces = piecesByMaterial.get(matId) ?? [];
    if (pieces.length === 0) continue;

    const netArea_m2 = pieces.reduce(
      (sum, p) => sum + p.cutDim1_mm * p.cutDim2_mm * MM2_TO_M2,
      0,
    );
    const wasteFactor = 1 + mat.merma_porcentaje / 100;
    const grossArea_m2 = netArea_m2 * wasteFactor;
    const sheetArea_m2 = mat.plancha.largo_mm * mat.plancha.ancho_mm * MM2_TO_M2;
    const estimatedSheetsByArea = sheetArea_m2 > 0 ? Math.ceil(grossArea_m2 / sheetArea_m2) : 0;

    const packing = packMaterialSheets(mat, pieces);

    totalNetArea_m2 += netArea_m2;
    totalGrossArea_m2 += grossArea_m2;

    materials.push({
      material: mat,
      pieceCount: pieces.length,
      netArea_m2,
      wastePercent: mat.merma_porcentaje,
      grossArea_m2,
      sheetArea_m2,
      estimatedSheetsByArea,
      packedSheetsCount: packing.sheets.length,
      utilizationPercent: packing.overallUtilizationPercent,
      oversizedPieces: packing.unplacedPieces,
      packing,
    });
  }

  const tapacantos: TapacantoSummary[] = [];
  for (const [tcId, tc] of Object.entries(model.tapacantos)) {
    const acc = tapacantoNetMm.get(tcId);
    if (!acc || acc.mm <= 0) continue;
    const netMeters = acc.mm * MM_TO_M;
    const grossMeters = netMeters * (1 + tc.merma_porcentaje / 100);
    tapacantos.push({
      tapacanto: tc,
      netMeters,
      wastePercent: tc.merma_porcentaje,
      grossMeters,
      edgeCount: acc.count,
    });
  }

  return {
    mueble: model.mueble,
    totalPieces: model.allPieces.length,
    totalNetArea_m2,
    totalGrossArea_m2,
    materials,
    tapacantos,
    cutList,
    herrajes: model.herrajes,
  };
}

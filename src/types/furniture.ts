export type Unit = 'mm' | 'cm';

export type Orientation = 'horizontal' | 'vertical_lateral' | 'vertical_frontal';

export type GrainDirection = 'libre' | 'ancho' | 'alto' | 'profundidad';

export type EdgeKey = 'frente' | 'atras' | 'izquierda' | 'derecha' | 'arriba' | 'abajo';

export interface SheetSize {
  largo_mm: number;
  ancho_mm: number;
}

export interface MaterialSpec {
  id: string;
  nombre: string;
  espesor_mm: number;
  color: string;
  tiene_veta: boolean;
  plancha: SheetSize;
  merma_porcentaje: number;
  sierra_mm: number;
}

export interface TapacantoSpec {
  id: string;
  nombre: string;
  espesor_mm: number;
  color: string;
  merma_porcentaje: number;
}

export interface HolgurasSpec {
  luz_puerta: number;
  corredera_cajon: number;
  ranura_fondo: number;
}

export interface HardwareItem {
  nombre: string;
  cantidad: number;
  notas?: string;
}

export interface LineRange {
  startLine: number;
  endLine: number;
}

export interface PieceResolved {
  id: string;
  sectionIndex: number;
  pieceIndex: number;
  sectionName: string;
  nombre: string;
  materialId: string;
  material: MaterialSpec;
  orientacion: Orientation;
  /** Physical 3D dimensions in mm (always aligned to X, Y, Z before rotation) */
  ancho_mm: number;
  alto_mm: number;
  profundidad_mm: number;
  /** Planar cut dimensions in mm */
  cutDim1_mm: number;
  cutDim2_mm: number;
  cutDim1Label: string;
  cutDim2Label: string;
  /** Min corner [x, y, z] in mm */
  posicion_mm: [number, number, number];
  /** Optional Euler rotation [rx, ry, rz] in degrees */
  rotacion_deg: [number, number, number];
  veta: GrainDirection;
  /** Resolved edge -> tapacantoId map */
  tapacanto: Partial<Record<EdgeKey, string>>;
  notas?: string;
  lineRange?: LineRange;
}

export interface SectionResolved {
  index: number;
  nombre: string;
  piezas: PieceResolved[];
  lineRange?: LineRange;
}

export interface FurnitureModel {
  version: number;
  mueble: string;
  unidad: Unit;
  dimensiones_totales: {
    ancho: number;
    alto: number;
    profundidad: number;
  };
  holguras_mm: HolgurasSpec;
  materiales: Record<string, MaterialSpec>;
  tapacantos: Record<string, TapacantoSpec>;
  secciones: SectionResolved[];
  allPieces: PieceResolved[];
  herrajes: HardwareItem[];
}

export interface ParseIssue {
  severity: 'error' | 'warning';
  message: string;
  line?: number;
  column?: number;
  path?: string;
  pieceId?: string;
}

export interface ParseResult {
  model: FurnitureModel | null;
  errors: ParseIssue[];
  warnings: ParseIssue[];
}

export interface BoardBox3D {
  piece: PieceResolved;
  /** Center in meters (for Three.js: 1 unit = 1 meter) */
  centerM: [number, number, number];
  /** Size [dx, dy, dz] in meters */
  sizeM: [number, number, number];
  /** AABB min [x, y, z] in mm */
  minMm: [number, number, number];
  /** AABB max [x, y, z] in mm */
  maxMm: [number, number, number];
  /** Rotation in radians */
  rotationRad: [number, number, number];
}

export interface OverlapWarning {
  id: string;
  pieceA: PieceResolved;
  pieceB: PieceResolved;
  overlapX_mm: number;
  overlapY_mm: number;
  overlapZ_mm: number;
  minMm: [number, number, number];
  maxMm: [number, number, number];
}

export interface CutListRow {
  index: number;
  pieceId: string;
  seccion: string;
  pieza: string;
  materialId: string;
  materialNombre: string;
  espesor_mm: number;
  dim1_mm: number;
  dim2_mm: number;
  area_m2: number;
  veta: string;
  tapacantoResumen: string;
  tapacanto: Partial<Record<EdgeKey, string>>;
  notas?: string;
}

export interface MaterialSummary {
  material: MaterialSpec;
  pieceCount: number;
  netArea_m2: number;
  wastePercent: number;
  grossArea_m2: number;
  sheetArea_m2: number;
  estimatedSheetsByArea: number;
  packedSheetsCount: number;
  utilizationPercent: number;
  oversizedPieces: PieceResolved[];
  packing: MaterialPackingResult;
}

export interface TapacantoSummary {
  tapacanto: TapacantoSpec;
  netMeters: number;
  wastePercent: number;
  grossMeters: number;
  edgeCount: number;
}

export interface PackedRect {
  pieceId: string;
  pieceName: string;
  sectionName: string;
  x_mm: number;
  y_mm: number;
  width_mm: number;
  height_mm: number;
  rotated: boolean;
  origDim1_mm: number;
  origDim2_mm: number;
}

export interface PackedSheet {
  sheetIndex: number;
  largo_mm: number;
  ancho_mm: number;
  rects: PackedRect[];
  usedArea_m2: number;
  utilizationPercent: number;
}

export interface MaterialPackingResult {
  materialId: string;
  sheets: PackedSheet[];
  unplacedPieces: PieceResolved[];
  totalUsedArea_m2: number;
  totalSheetArea_m2: number;
  overallUtilizationPercent: number;
}

export interface CalculationReport {
  mueble: string;
  totalPieces: number;
  totalNetArea_m2: number;
  totalGrossArea_m2: number;
  materials: MaterialSummary[];
  tapacantos: TapacantoSummary[];
  cutList: CutListRow[];
  herrajes: HardwareItem[];
}

import {
  LineCounter,
  parseDocument,
  isMap,
  isSeq,
  isScalar,
  type Node,
  type Document,
} from 'yaml';
import { furnitureYamlSchema, VALID_EDGES_BY_ORIENTATION } from './schema';
import type {
  EdgeKey,
  FurnitureModel,
  LineRange,
  MaterialSpec,
  ParseIssue,
  ParseResult,
  PieceResolved,
  SectionResolved,
  TapacantoSpec,
} from '../types/furniture';

function getNodeLineRange(node: Node | null | undefined, lineCounter: LineCounter): LineRange | undefined {
  if (!node || !node.range) return undefined;
  const start = lineCounter.linePos(node.range[0]);
  const endOffset = Math.max(node.range[0], node.range[1] - 1);
  const end = lineCounter.linePos(endOffset);
  return {
    startLine: start.line,
    endLine: Math.max(start.line, end.line),
  };
}

function findNodeByPath(doc: Document, path: (string | number)[]): Node | null {
  let current: unknown = doc.contents;
  for (const segment of path) {
    if (isMap(current)) {
      const pair = current.items.find(
        (item) => isScalar(item.key) && String(item.key.value) === String(segment),
      );
      if (!pair) return current;
      current = pair.value ?? pair.key;
    } else if (isSeq(current) && typeof segment === 'number') {
      const item = current.items[segment];
      if (!item) return current;
      current = item;
    } else {
      break;
    }
  }
  return (current as Node) ?? null;
}

function getPieceLineRanges(
  doc: Document,
  lineCounter: LineCounter,
): { sectionRanges: Map<number, LineRange>; pieceRanges: Map<string, LineRange> } {
  const sectionRanges = new Map<number, LineRange>();
  const pieceRanges = new Map<string, LineRange>();

  const root = doc.contents;
  if (!isMap(root)) return { sectionRanges, pieceRanges };

  const seccionesPair = root.items.find(
    (item) => isScalar(item.key) && item.key.value === 'secciones',
  );
  if (!seccionesPair || !isSeq(seccionesPair.value)) {
    return { sectionRanges, pieceRanges };
  }

  seccionesPair.value.items.forEach((secNode, sIdx) => {
    const secRange = getNodeLineRange(secNode as Node, lineCounter);
    if (secRange) sectionRanges.set(sIdx, secRange);
    if (!isMap(secNode)) return;

    const piezasPair = secNode.items.find(
      (item) => isScalar(item.key) && item.key.value === 'piezas',
    );
    if (!piezasPair || !isSeq(piezasPair.value)) return;

    piezasPair.value.items.forEach((pieceNode, pIdx) => {
      const pRange = getNodeLineRange(pieceNode as Node, lineCounter);
      if (pRange) pieceRanges.set(`s${sIdx}-p${pIdx}`, pRange);
    });
  });

  return { sectionRanges, pieceRanges };
}

/**
 * Replaces accidental markdown code fences (```yaml / ```) with blank lines
 * so LLMs' copy-pasted responses parse smoothly while preserving exact line numbers.
 */
function sanitizeMarkdownFences(source: string): string {
  const lines = source.split('\n');
  let changed = false;
  const cleaned = lines.map((line) => {
    if (/^\s*```[a-zA-Z0-9_-]*\s*$/.test(line)) {
      changed = true;
      return '';
    }
    return line;
  });
  return changed ? cleaned.join('\n') : source;
}

export function parseFurnitureYaml(source: string): ParseResult {
  const errors: ParseIssue[] = [];
  const warnings: ParseIssue[] = [];

  if (!source.trim()) {
    return {
      model: null,
      errors: [{ severity: 'error', message: 'El editor YAML está vacío.', line: 1, column: 1 }],
      warnings,
    };
  }

  const sanitized = sanitizeMarkdownFences(source);
  const lineCounter = new LineCounter();
  const doc = parseDocument(sanitized, { lineCounter, prettyErrors: false });

  if (doc.errors.length > 0) {
    for (const err of doc.errors) {
      const pos = err.linePos?.[0];
      errors.push({
        severity: 'error',
        message: `Error de sintaxis YAML: ${err.message}`,
        line: pos?.line,
        column: pos?.col,
      });
    }
    return { model: null, errors, warnings };
  }

  const rawData = doc.toJS();
  const parsed = furnitureYamlSchema.safeParse(rawData);

  if (!parsed.success) {
    for (const issue of parsed.error.issues) {
      const node = findNodeByPath(doc, issue.path);
      const range = getNodeLineRange(node, lineCounter);
      errors.push({
        severity: 'error',
        message: `${issue.path.join('.') || 'raíz'}: ${issue.message}`,
        line: range?.startLine,
        path: issue.path.join('.'),
      });
    }
    return { model: null, errors, warnings };
  }

  const data = parsed.data;
  const scale = data.unidad === 'cm' ? 10 : 1;
  const { sectionRanges, pieceRanges } = getPieceLineRanges(doc, lineCounter);

  const materiales: Record<string, MaterialSpec> = {};
  for (const [id, mat] of Object.entries(data.materiales)) {
    materiales[id] = { id, ...mat };
  }

  const tapacantos: Record<string, TapacantoSpec> = {};
  for (const [id, tc] of Object.entries(data.tapacantos)) {
    tapacantos[id] = { id, ...tc };
  }

  const secciones: SectionResolved[] = [];
  const allPieces: PieceResolved[] = [];

  data.secciones.forEach((sec, sIdx) => {
    const resolvedPieces: PieceResolved[] = [];

    sec.piezas.forEach((rawPiece, pIdx) => {
      const pieceId = `s${sIdx}-p${pIdx}`;
      const lineRange = pieceRanges.get(pieceId);
      const mat = materiales[rawPiece.material];

      if (!mat) {
        errors.push({
          severity: 'error',
          message: `Pieza "${rawPiece.nombre}" referencia un material inexistente: "${rawPiece.material}".`,
          line: lineRange?.startLine,
          path: `secciones.${sIdx}.piezas.${pIdx}.material`,
          pieceId,
        });
        return;
      }

      const espesor = mat.espesor_mm;
      let ancho_mm = 0;
      let alto_mm = 0;
      let profundidad_mm = 0;
      let cutDim1_mm = 0;
      let cutDim2_mm = 0;
      let cutDim1Label = '';
      let cutDim2Label = '';

      if (rawPiece.orientacion === 'horizontal') {
        if (rawPiece.ancho === undefined || rawPiece.profundidad === undefined) {
          errors.push({
            severity: 'error',
            message: `Pieza "${rawPiece.nombre}" (horizontal) requiere "ancho" y "profundidad".`,
            line: lineRange?.startLine,
            pieceId,
          });
          return;
        }
        ancho_mm = Math.round(rawPiece.ancho * scale * 100) / 100;
        profundidad_mm = Math.round(rawPiece.profundidad * scale * 100) / 100;
        alto_mm = espesor;
        cutDim1_mm = ancho_mm;
        cutDim2_mm = profundidad_mm;
        cutDim1Label = 'Ancho';
        cutDim2Label = 'Profundidad';
      } else if (rawPiece.orientacion === 'vertical_lateral') {
        if (rawPiece.alto === undefined || rawPiece.profundidad === undefined) {
          errors.push({
            severity: 'error',
            message: `Pieza "${rawPiece.nombre}" (vertical_lateral) requiere "alto" y "profundidad".`,
            line: lineRange?.startLine,
            pieceId,
          });
          return;
        }
        alto_mm = Math.round(rawPiece.alto * scale * 100) / 100;
        profundidad_mm = Math.round(rawPiece.profundidad * scale * 100) / 100;
        ancho_mm = espesor;
        cutDim1_mm = alto_mm;
        cutDim2_mm = profundidad_mm;
        cutDim1Label = 'Alto';
        cutDim2Label = 'Profundidad';
      } else {
        // vertical_frontal
        if (rawPiece.ancho === undefined || rawPiece.alto === undefined) {
          errors.push({
            severity: 'error',
            message: `Pieza "${rawPiece.nombre}" (vertical_frontal) requiere "ancho" y "alto".`,
            line: lineRange?.startLine,
            pieceId,
          });
          return;
        }
        ancho_mm = Math.round(rawPiece.ancho * scale * 100) / 100;
        alto_mm = Math.round(rawPiece.alto * scale * 100) / 100;
        profundidad_mm = espesor;
        cutDim1_mm = ancho_mm;
        cutDim2_mm = alto_mm;
        cutDim1Label = 'Ancho';
        cutDim2Label = 'Alto';
      }

      // Resolve tapacanto map
      const validEdges = VALID_EDGES_BY_ORIENTATION[rawPiece.orientacion];
      const resolvedTapacanto: Partial<Record<EdgeKey, string>> = {};

      if (rawPiece.tapacanto && rawPiece.tapacanto !== 'ninguno') {
        for (const [edgeOrShorthand, tcId] of Object.entries(rawPiece.tapacanto)) {
          if (tcId === 'ninguno') continue;
          if (!tapacantos[tcId]) {
            errors.push({
              severity: 'error',
              message: `Pieza "${rawPiece.nombre}" referencia tapacanto inexistente: "${tcId}".`,
              line: lineRange?.startLine,
              pieceId,
            });
            continue;
          }

          if (edgeOrShorthand === 'todos') {
            for (const edge of validEdges) {
              resolvedTapacanto[edge] = tcId;
            }
          } else if (validEdges.includes(edgeOrShorthand as EdgeKey)) {
            resolvedTapacanto[edgeOrShorthand as EdgeKey] = tcId;
          } else {
            warnings.push({
              severity: 'warning',
              message: `Pieza "${rawPiece.nombre}" (${rawPiece.orientacion}): borde de tapacanto "${edgeOrShorthand}" no aplica (válidos: ${validEdges.join(', ')}).`,
              line: lineRange?.startLine,
              pieceId,
            });
          }
        }
      }

      const posMm: [number, number, number] = [
        Math.round(rawPiece.posicion[0] * scale * 100) / 100,
        Math.round(rawPiece.posicion[1] * scale * 100) / 100,
        Math.round(rawPiece.posicion[2] * scale * 100) / 100,
      ];

      const piece: PieceResolved = {
        id: pieceId,
        sectionIndex: sIdx,
        pieceIndex: pIdx,
        sectionName: sec.nombre,
        nombre: rawPiece.nombre,
        materialId: rawPiece.material,
        material: mat,
        orientacion: rawPiece.orientacion,
        ancho_mm,
        alto_mm,
        profundidad_mm,
        cutDim1_mm,
        cutDim2_mm,
        cutDim1Label,
        cutDim2Label,
        posicion_mm: posMm,
        rotacion_deg: rawPiece.rotacion_deg ?? [0, 0, 0],
        veta: rawPiece.veta ?? (mat.tiene_veta ? (rawPiece.orientacion === 'horizontal' ? 'ancho' : 'alto') : 'libre'),
        tapacanto: resolvedTapacanto,
        notas: rawPiece.notas,
        lineRange,
      };

      // Check oversized against sheet
      const sheetMax = Math.max(mat.plancha.largo_mm, mat.plancha.ancho_mm);
      const sheetMin = Math.min(mat.plancha.largo_mm, mat.plancha.ancho_mm);
      const fitsNormal =
        cutDim1_mm <= mat.plancha.largo_mm && cutDim2_mm <= mat.plancha.ancho_mm;
      const fitsRotated =
        !mat.tiene_veta &&
        cutDim1_mm <= sheetMax &&
        cutDim2_mm <= sheetMin &&
        Math.max(cutDim1_mm, cutDim2_mm) <= sheetMax &&
        Math.min(cutDim1_mm, cutDim2_mm) <= sheetMin;

      if (!fitsNormal && !fitsRotated) {
        warnings.push({
          severity: 'warning',
          message: `Pieza "${rawPiece.nombre}" (${cutDim1_mm}×${cutDim2_mm} mm) excede la plancha "${mat.nombre}" (${mat.plancha.largo_mm}×${mat.plancha.ancho_mm} mm).`,
          line: lineRange?.startLine,
          pieceId,
        });
      }

      resolvedPieces.push(piece);
      allPieces.push(piece);
    });

    secciones.push({
      index: sIdx,
      nombre: sec.nombre,
      piezas: resolvedPieces,
      lineRange: sectionRanges.get(sIdx),
    });
  });

  if (errors.length > 0) {
    return { model: null, errors, warnings };
  }

  // Compute total bounds if dimensiones_totales wasn't explicitly specified
  let maxX = 0;
  let maxY = 0;
  let maxZ = 0;
  for (const p of allPieces) {
    maxX = Math.max(maxX, p.posicion_mm[0] + p.ancho_mm);
    maxY = Math.max(maxY, p.posicion_mm[1] + p.alto_mm);
    maxZ = Math.max(maxZ, p.posicion_mm[2] + p.profundidad_mm);
  }

  const dimensiones_totales = data.dimensiones_totales
    ? {
        ancho: Math.round(data.dimensiones_totales.ancho * scale * 100) / 100,
        alto: Math.round(data.dimensiones_totales.alto * scale * 100) / 100,
        profundidad: Math.round(data.dimensiones_totales.profundidad * scale * 100) / 100,
      }
    : { ancho: maxX, alto: maxY, profundidad: maxZ };

  const model: FurnitureModel = {
    version: data.version,
    mueble: data.mueble,
    unidad: data.unidad,
    dimensiones_totales,
    holguras_mm: data.holguras_mm,
    materiales,
    tapacantos,
    secciones,
    allPieces,
    herrajes: data.herrajes,
  };

  return { model, errors, warnings };
}

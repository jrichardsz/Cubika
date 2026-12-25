import { describe, expect, it } from 'vitest';
import { parseFurnitureYaml } from '../yamlParser';
import { buildSceneGeometry } from '../geometry';
import { detectOverlaps } from '../collision';
import { calculateMaterials } from '../calculator';
import { packMaterialSheets } from '../sheetPacker';
import { exportCutListCsv, exportWhatsAppSummary } from '../exporters';
import { FURNITURE_PRESETS, SECRETARY_DESK_YAML } from '../../presets/presets';

describe('Muebles Maker Core Engine', () => {
  it('parses all built-in presets cleanly with zero errors and zero 3D overlaps', () => {
    for (const preset of FURNITURE_PRESETS) {
      const result = parseFurnitureYaml(preset.yaml);
      expect(result.errors, `Preset ${preset.id} errors`).toEqual([]);
      expect(result.model, `Preset ${preset.id} model`).not.toBeNull();

      const { boxes } = buildSceneGeometry(result.model!);
      const overlaps = detectOverlaps(boxes, 1.0);
      expect(
        overlaps.map((o) => `${o.pieceA.nombre} <-> ${o.pieceB.nombre}`),
        `Preset ${preset.id} overlaps`,
      ).toEqual([]);
    }
  });

  it('extracts accurate YAML line ranges for every piece', () => {
    const res = parseFurnitureYaml(SECRETARY_DESK_YAML);
    expect(res.model).not.toBeNull();
    for (const piece of res.model!.allPieces) {
      expect(piece.lineRange).toBeDefined();
      expect(piece.lineRange!.startLine).toBeGreaterThan(10);
      expect(piece.lineRange!.endLine).toBeGreaterThanOrEqual(piece.lineRange!.startLine);
    }
  });

  it('reports line-numbered syntax and semantic errors cleanly', () => {
    const badYaml = `
version: 1
mueble: "Prueba"
materiales:
  m1:
    nombre: "Melamina 18"
    espesor_mm: 18
secciones:
  - nombre: "Test"
    piezas:
      - nombre: "Pieza rota"
        material: no_existe
        orientacion: horizontal
        ancho: 500
        profundidad: 300
        posicion: [0, 0, 0]
`;
    const res = parseFurnitureYaml(badYaml);
    expect(res.model).toBeNull();
    expect(res.errors.length).toBe(1);
    expect(res.errors[0].message).toContain('no_existe');
    expect(res.errors[0].line).toBeGreaterThan(1);
  });

  it('converts cm units to mm internally', () => {
    const cmYaml = `
version: 1
mueble: "Estante en cm"
unidad: cm
materiales:
  mel18:
    nombre: "Melamina 18mm"
    espesor_mm: 18
secciones:
  - nombre: "Base"
    piezas:
      - nombre: "Repisa"
        material: mel18
        orientacion: horizontal
        ancho: 100
        profundidad: 50
        posicion: [0, 10, 0]
`;
    const res = parseFurnitureYaml(cmYaml);
    expect(res.errors).toEqual([]);
    const piece = res.model!.allPieces[0];
    expect(piece.ancho_mm).toBe(1000);
    expect(piece.profundidad_mm).toBe(500);
    expect(piece.alto_mm).toBe(18);
    expect(piece.posicion_mm).toEqual([0, 100, 0]);
  });

  it('computes exact m², waste, and tapacanto linear meters', () => {
    const simpleYaml = `
version: 1
mueble: "Caja simple"
unidad: mm
materiales:
  mel18:
    nombre: "Melamina Blanca 18mm"
    espesor_mm: 18
    color: "#FFFFFF"
    tiene_veta: false
    plancha:
      largo_mm: 2440
      ancho_mm: 2140
    merma_porcentaje: 20
    sierra_mm: 4
tapacantos:
  tc2:
    nombre: "Tapacanto 2mm"
    espesor_mm: 2
    color: "#FFFFFF"
    merma_porcentaje: 10
secciones:
  - nombre: "Unica"
    piezas:
      - nombre: "Tablero 1x1m"
        material: mel18
        orientacion: horizontal
        ancho: 1000
        profundidad: 1000
        posicion: [0, 0, 0]
        tapacanto:
          todos: tc2
`;
    const res = parseFurnitureYaml(simpleYaml);
    const report = calculateMaterials(res.model!);
    expect(report.totalNetArea_m2).toBeCloseTo(1.0, 5);
    expect(report.totalGrossArea_m2).toBeCloseTo(1.2, 5);
    expect(report.materials[0].packedSheetsCount).toBe(1);
    expect(report.tapacantos[0].netMeters).toBeCloseTo(4.0, 5);
    expect(report.tapacantos[0].grossMeters).toBeCloseTo(4.4, 5);
  });

  it('detects 3D board overlaps while ignoring flush joints', () => {
    const overlapYaml = `
version: 1
mueble: "Test colisión"
unidad: mm
materiales:
  mel18:
    nombre: "Melamina 18mm"
    espesor_mm: 18
secciones:
  - nombre: "Test"
    piezas:
      - nombre: "Lateral izquierdo"
        material: mel18
        orientacion: vertical_lateral
        alto: 500
        profundidad: 300
        posicion: [0, 0, 0]
      - nombre: "Repisa bien puesta (al ras)"
        material: mel18
        orientacion: horizontal
        ancho: 400
        profundidad: 300
        posicion: [18, 200, 0]
      - nombre: "Repisa mal puesta (choca 10mm)"
        material: mel18
        orientacion: horizontal
        ancho: 400
        profundidad: 300
        posicion: [8, 400, 0]
`;
    const res = parseFurnitureYaml(overlapYaml);
    const { boxes } = buildSceneGeometry(res.model!);
    const overlaps = detectOverlaps(boxes, 1.0);
    expect(overlaps.length).toBe(1);
    expect(overlaps[0].pieceA.nombre).toBe('Lateral izquierdo');
    expect(overlaps[0].pieceB.nombre).toBe('Repisa mal puesta (choca 10mm)');
    expect(overlaps[0].overlapX_mm).toBe(10);
  });

  it('packs 2D sheets respecting grain lock (tiene_veta), kerf, and oversized pieces', () => {
    const grainYaml = `
version: 1
mueble: "Test veta"
unidad: mm
materiales:
  madera:
    nombre: "Roble 18mm"
    espesor_mm: 18
    tiene_veta: true
    plancha:
      largo_mm: 1000
      ancho_mm: 500
    merma_porcentaje: 15
    sierra_mm: 4
secciones:
  - nombre: "Tableros"
    piezas:
      - nombre: "Pieza A (entra normal)"
        material: madera
        orientacion: horizontal
        ancho: 490
        profundidad: 490
        posicion: [0, 0, 0]
      - nombre: "Pieza B (entra normal al lado con sierra 4mm)"
        material: madera
        orientacion: horizontal
        ancho: 490
        profundidad: 490
        posicion: [0, 20, 0]
      - nombre: "Pieza C (solo entraría rotada, bloqueada por veta)"
        material: madera
        orientacion: horizontal
        ancho: 400
        profundidad: 800
        posicion: [0, 40, 0]
`;
    const res = parseFurnitureYaml(grainYaml);
    const mat = res.model!.materiales.madera;
    const packing = packMaterialSheets(mat, res.model!.allPieces);

    // Piece A and Piece B both fit side-by-side on sheet 1 (490 + 4 + 490 = 984 <= 1000)
    expect(packing.sheets.length).toBe(1);
    expect(packing.sheets[0].rects.length).toBe(2);
    expect(packing.sheets[0].rects.every((r) => !r.rotated)).toBe(true);

    // Piece C (400 x 800) cannot rotate because tiene_veta=true, and 800 > ancho_mm(500)
    expect(packing.unplacedPieces.length).toBe(1);
    expect(packing.unplacedPieces[0].nombre).toContain('Pieza C');
  });

  it('tolerates copy-pasted markdown ```yaml code fences while preserving line numbers', () => {
    const fenced = '```yaml\n' + SECRETARY_DESK_YAML + '\n```';
    const res = parseFurnitureYaml(fenced);
    expect(res.errors).toEqual([]);
    expect(res.model).not.toBeNull();
    expect(res.model!.allPieces.length).toBe(16);
    // Line 1 is ```yaml, so piece line numbers should be shifted +1 relative to unfenced
    const unfenced = parseFurnitureYaml(SECRETARY_DESK_YAML);
    expect(res.model!.allPieces[0].lineRange!.startLine).toBe(
      unfenced.model!.allPieces[0].lineRange!.startLine + 1,
    );
  });

  it('generates valid CSV and WhatsApp summary exports', () => {
    const res = parseFurnitureYaml(SECRETARY_DESK_YAML);
    const report = calculateMaterials(res.model!);
    const csv = exportCutListCsv(report);
    const wa = exportWhatsAppSummary(report);

    expect(csv).toContain('Sección,Pieza,Material');
    expect(csv).toContain('RESUMEN DE MATERIALES');
    expect(csv).toContain('Lateral izquierdo');
    expect(wa).toContain('MATERIALES (m² y Planchas)');
    expect(wa).toContain('plancha(s)');
  });
});

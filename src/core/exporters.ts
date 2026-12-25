import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import type { CalculationReport } from '../types/furniture';

function escapeCsvCell(value: string | number): string {
  const str = String(value);
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function exportCutListCsv(report: CalculationReport): string {
  const lines: string[] = [];

  lines.push(
    [
      '#',
      'Sección',
      'Pieza',
      'Material',
      'Espesor (mm)',
      'Dim 1 (mm)',
      'Dim 2 (mm)',
      'Área (m²)',
      'Veta',
      'Tapacanto',
      'Notas',
    ]
      .map(escapeCsvCell)
      .join(','),
  );

  for (const row of report.cutList) {
    lines.push(
      [
        row.index,
        row.seccion,
        row.pieza,
        row.materialNombre,
        row.espesor_mm,
        row.dim1_mm,
        row.dim2_mm,
        row.area_m2.toFixed(4),
        row.veta,
        row.tapacantoResumen,
        row.notas ?? '',
      ]
        .map(escapeCsvCell)
        .join(','),
    );
  }

  lines.push('');
  lines.push('RESUMEN DE MATERIALES');
  lines.push(
    [
      'Material',
      'Espesor (mm)',
      'Piezas',
      'Área Neta (m²)',
      'Merma (%)',
      'Área Bruta (m²)',
      'Plancha (mm)',
      'Planchas (2D Packing)',
      'Aprovechamiento (%)',
    ]
      .map(escapeCsvCell)
      .join(','),
  );

  for (const m of report.materials) {
    lines.push(
      [
        m.material.nombre,
        m.material.espesor_mm,
        m.pieceCount,
        m.netArea_m2.toFixed(3),
        m.wastePercent,
        m.grossArea_m2.toFixed(3),
        `${m.material.plancha.largo_mm}x${m.material.plancha.ancho_mm}`,
        m.packedSheetsCount,
        `${m.utilizationPercent}%`,
      ]
        .map(escapeCsvCell)
        .join(','),
    );
  }

  if (report.tapacantos.length > 0) {
    lines.push('');
    lines.push('RESUMEN DE TAPACANTO');
    lines.push(
      ['Tapacanto', 'Espesor (mm)', 'Cantos', 'Metros Netos', 'Merma (%)', 'Metros a Comprar']
        .map(escapeCsvCell)
        .join(','),
    );
    for (const t of report.tapacantos) {
      lines.push(
        [
          t.tapacanto.nombre,
          t.tapacanto.espesor_mm,
          t.edgeCount,
          t.netMeters.toFixed(2),
          t.wastePercent,
          t.grossMeters.toFixed(2),
        ]
          .map(escapeCsvCell)
          .join(','),
      );
    }
  }

  if (report.herrajes.length > 0) {
    lines.push('');
    lines.push('HERRAJES');
    lines.push(['Herraje', 'Cantidad', 'Notas'].map(escapeCsvCell).join(','));
    for (const h of report.herrajes) {
      lines.push([h.nombre, h.cantidad, h.notas ?? ''].map(escapeCsvCell).join(','));
    }
  }

  // Add UTF-8 BOM for Excel compatibility with accents
  return `\uFEFF${lines.join('\n')}`;
}

export function exportWhatsAppSummary(report: CalculationReport): string {
  const lines: string[] = [];
  lines.push(`*${report.mueble}*`);
  lines.push(`Total piezas: ${report.totalPieces}`);
  lines.push('');
  lines.push('*MATERIALES (m² y Planchas):*');
  for (const m of report.materials) {
    lines.push(
      `• ${m.material.nombre} (${m.material.espesor_mm}mm): ${m.netArea_m2.toFixed(2)} m² netos | ${m.grossArea_m2.toFixed(2)} m² c/merma (${m.wastePercent}%) → *${m.packedSheetsCount} plancha(s)* de ${m.material.plancha.largo_mm}×${m.material.plancha.ancho_mm}mm (aprov. ${m.utilizationPercent}%)`,
    );
  }

  if (report.tapacantos.length > 0) {
    lines.push('');
    lines.push('*TAPACANTO:*');
    for (const t of report.tapacantos) {
      lines.push(
        `• ${t.tapacanto.nombre}: ${t.netMeters.toFixed(2)} m netos → *${t.grossMeters.toFixed(2)} m* (+${t.wastePercent}%)`,
      );
    }
  }

  if (report.herrajes.length > 0) {
    lines.push('');
    lines.push('*HERRAJES:*');
    for (const h of report.herrajes) {
      lines.push(`• ${h.cantidad}× ${h.nombre}${h.notas ? ` (${h.notas})` : ''}`);
    }
  }

  return lines.join('\n');
}

export function exportReportJson(report: CalculationReport): string {
  return JSON.stringify(report, null, 2);
}

export function exportReportPdf(report: CalculationReport): void {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });

  doc.setFontSize(16);
  doc.text(`Muebles Maker — Lista de Materiales y Despiece`, 14, 16);
  doc.setFontSize(11);
  doc.setTextColor(90);
  doc.text(`${report.mueble} (${report.totalPieces} piezas)`, 14, 23);

  // Materials summary table
  doc.setTextColor(20);
  doc.setFontSize(12);
  doc.text('1. Resumen de Melamina / Tableros', 14, 32);

  autoTable(doc, {
    startY: 35,
    head: [['Material', 'Esp.', 'Piezas', 'Neto (m²)', 'Bruto (m²)', 'Plancha (mm)', 'Planchas']],
    body: report.materials.map((m) => [
      m.material.nombre,
      `${m.material.espesor_mm}mm`,
      String(m.pieceCount),
      m.netArea_m2.toFixed(2),
      `${m.grossArea_m2.toFixed(2)} (+${m.wastePercent}%)`,
      `${m.material.plancha.largo_mm}×${m.material.plancha.ancho_mm}`,
      `${m.packedSheetsCount} (${m.utilizationPercent}%)`,
    ]),
    styles: { fontSize: 8.5 },
    headStyles: { fillColor: [30, 41, 59] },
  });

  let nextY = (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? 60;

  if (report.tapacantos.length > 0) {
    nextY += 8;
    doc.setFontSize(12);
    doc.text('2. Resumen de Tapacanto', 14, nextY);
    autoTable(doc, {
      startY: nextY + 3,
      head: [['Tapacanto', 'Espesor', 'Cantos', 'Metros Netos', 'A Comprar']],
      body: report.tapacantos.map((t) => [
        t.tapacanto.nombre,
        `${t.tapacanto.espesor_mm}mm`,
        String(t.edgeCount),
        `${t.netMeters.toFixed(2)} m`,
        `${t.grossMeters.toFixed(2)} m (+${t.wastePercent}%)`,
      ]),
      styles: { fontSize: 8.5 },
      headStyles: { fillColor: [30, 41, 59] },
    });
    nextY = (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? nextY + 25;
  }

  // Cut List table
  nextY += 8;
  doc.setFontSize(12);
  doc.text('3. Lista de Despiece', 14, nextY);
  autoTable(doc, {
    startY: nextY + 3,
    head: [['#', 'Sección', 'Pieza', 'Material', 'Dim 1', 'Dim 2', 'm²', 'Tapacanto']],
    body: report.cutList.map((r) => [
      String(r.index),
      r.seccion,
      r.pieza,
      `${r.materialNombre} (${r.espesor_mm}mm)`,
      `${r.dim1_mm}`,
      `${r.dim2_mm}`,
      r.area_m2.toFixed(3),
      r.tapacantoResumen,
    ]),
    styles: { fontSize: 7.5 },
    headStyles: { fillColor: [30, 41, 59] },
  });

  if (report.herrajes.length > 0) {
    nextY = (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? nextY + 40;
    nextY += 8;
    if (nextY > 250) {
      doc.addPage();
      nextY = 18;
    }
    doc.setFontSize(12);
    doc.text('4. Herrajes', 14, nextY);
    autoTable(doc, {
      startY: nextY + 3,
      head: [['Herraje', 'Cantidad', 'Notas']],
      body: report.herrajes.map((h) => [h.nombre, String(h.cantidad), h.notas ?? '']),
      styles: { fontSize: 8.5 },
      headStyles: { fillColor: [30, 41, 59] },
    });
  }

  const slug = report.mueble
    .toLowerCase()
    .replace(/[^a-z0-9]+/gi, '-')
    .replace(/^-|-$/g, '');
  doc.save(`${slug || 'mueble'}-materiales.pdf`);
}

export function downloadTextFile(content: string, filename: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

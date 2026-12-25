import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseFurnitureYaml } from '../core/yamlParser';
import { buildSceneGeometry } from '../core/geometry';
import { detectOverlaps } from '../core/collision';
import { calculateMaterials } from '../core/calculator';
import { exportCutListCsv } from '../core/exporters';
import { FURNITURE_PRESETS } from '../presets/presets';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export function createApp() {
  const app = express();
  app.use(express.json({ limit: '2mb' }));

  // Health check
  app.get('/api/health', (_req, res) => {
    res.json({
      status: 'ok',
      service: 'muebles-maker',
      timestamp: new Date().toISOString(),
    });
  });

  // Built-in furniture YAML presets
  app.get('/api/presets', (_req, res) => {
    res.json({ presets: FURNITURE_PRESETS });
  });

  // Server-side YAML validation, collision detection & material calculation
  app.post('/api/calculate', (req, res) => {
    const yamlText = typeof req.body?.yaml === 'string' ? req.body.yaml : '';
    const parsed = parseFurnitureYaml(yamlText);

    if (!parsed.model) {
      res.status(400).json({
        valid: false,
        errors: parsed.errors,
        warnings: parsed.warnings,
        overlaps: [],
        report: null,
      });
      return;
    }

    const { boxes } = buildSceneGeometry(parsed.model);
    const overlaps = detectOverlaps(boxes);
    const report = calculateMaterials(parsed.model);

    res.json({
      valid: true,
      errors: parsed.errors,
      warnings: parsed.warnings,
      overlaps: overlaps.map((o) => ({
        id: o.id,
        pieceA: o.pieceA.nombre,
        pieceB: o.pieceB.nombre,
        overlapX_mm: o.overlapX_mm,
        overlapY_mm: o.overlapY_mm,
        overlapZ_mm: o.overlapZ_mm,
      })),
      report,
    });
  });

  // Direct CSV download endpoint
  app.post('/api/export/csv', (req, res) => {
    const yamlText = typeof req.body?.yaml === 'string' ? req.body.yaml : '';
    const parsed = parseFurnitureYaml(yamlText);
    if (!parsed.model) {
      res.status(400).json({ errors: parsed.errors });
      return;
    }

    const report = calculateMaterials(parsed.model);
    const csv = exportCutListCsv(report);
    const slug = parsed.model.mueble
      .toLowerCase()
      .replace(/[^a-z0-9]+/gi, '-')
      .replace(/^-|-$/g, '');

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="${slug || 'mueble'}-despiece.csv"`,
    );
    res.send(csv);
  });

  // Serve built frontend static files
  // Works both when run from dist/server.mjs (dist/client) and from src/server/index.ts (../../dist/client)
  const candidateDirs = [
    path.resolve(__dirname, 'client'),
    path.resolve(__dirname, '../../dist/client'),
  ];
  const clientDistDir = candidateDirs.find((dir) =>
    fs.existsSync(path.join(dir, 'index.html')),
  );

  if (clientDistDir) {
    app.use(express.static(clientDistDir));
    app.get('*', (req, res, next) => {
      if (req.path.startsWith('/api/')) {
        next();
        return;
      }
      res.sendFile(path.join(clientDistDir, 'index.html'));
    });
  } else {
    app.get('/', (_req, res) => {
      res.status(200).send(
        'Muebles Maker API is running. Run "npm run build" to build the frontend or use Vite dev server ("npm run dev").',
      );
    });
  }

  return app;
}

const isDirectExecution =
  process.argv[1] &&
  path.resolve(process.argv[1]) === path.resolve(__filename);

if (isDirectExecution) {
  const port = Number(process.env.PORT ?? 3000);
  const host = process.env.HOST ?? '0.0.0.0';
  const app = createApp();
  app.listen(port, host, () => {
    console.log(`Muebles Maker Node.js server listening on http://localhost:${port}`);
  });
}

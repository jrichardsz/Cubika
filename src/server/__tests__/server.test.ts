import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { Server } from 'node:http';
import { createApp } from '../index';
import { SECRETARY_DESK_YAML } from '../../presets/presets';

describe('Muebles Maker Node.js Backend API', () => {
  let server: Server;
  let baseUrl: string;

  beforeAll(async () => {
    const app = createApp();
    await new Promise<void>((resolve) => {
      server = app.listen(0, '127.0.0.1', () => {
        const addr = server.address();
        if (addr && typeof addr !== 'string') {
          baseUrl = `http://127.0.0.1:${addr.port}`;
        }
        resolve();
      });
    });
  });

  afterAll(async () => {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  });

  it('responds on GET /api/health', async () => {
    const res = await fetch(`${baseUrl}/api/health`);
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.status).toBe('ok');
    expect(data.service).toBe('muebles-maker');
  });

  it('returns presets on GET /api/presets', async () => {
    const res = await fetch(`${baseUrl}/api/presets`);
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(Array.isArray(data.presets)).toBe(true);
    expect(data.presets.length).toBeGreaterThanOrEqual(3);
  });

  it('calculates materials and sheets on POST /api/calculate', async () => {
    const res = await fetch(`${baseUrl}/api/calculate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ yaml: SECRETARY_DESK_YAML }),
    });
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.valid).toBe(true);
    expect(data.overlaps).toEqual([]);
    expect(data.report.totalPieces).toBe(16);
    expect(data.report.totalNetArea_m2).toBeGreaterThan(5);
    expect(data.report.materials.length).toBe(2);
  });

  it('returns 400 on invalid YAML for POST /api/calculate', async () => {
    const res = await fetch(`${baseUrl}/api/calculate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ yaml: 'not: valid: [yaml' }),
    });
    expect(res.status).toBe(400);
    const data = await res.json();
    expect(data.valid).toBe(false);
    expect(data.errors.length).toBeGreaterThan(0);
  });

  it('exports CSV attachment on POST /api/export/csv', async () => {
    const res = await fetch(`${baseUrl}/api/export/csv`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ yaml: SECRETARY_DESK_YAML }),
    });
    expect(res.status).toBe(200);
    expect(res.headers.get('content-type')).toContain('text/csv');
    const csv = await res.text();
    expect(csv).toContain('Lateral izquierdo');
    expect(csv).toContain('RESUMEN DE MATERIALES');
  });
});

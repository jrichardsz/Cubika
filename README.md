# Muebles Maker

YAML-driven **3D melamine furniture designer**, **real-time cut-list (*despiece*) calculator**, and **2D sheet packing optimizer**, hosted by a Node.js backend.

## Workflow

1. Click **Prompt LLM** inside the web app, optionally enter your target `Ancho × Alto × Profundidad` and local sheet size, and copy the prompt.
2. Paste the prompt + any reference furniture photo into Gemini, ChatGPT, or Claude.
3. Paste the returned YAML into the **left panel** — the **right panel** renders the 3D furniture in real time, checks for board collisions, and updates m² & sheet counts live.
4. Click **Exportar m²** to view the net/gross m², 2D cutting diagram (*mapa de corte*), edge banding (*tapacanto*), cut list (*despiece*), and hardware (*herrajes*), and export to **CSV**, **PDF**, **JSON**, or **WhatsApp text**.

## Commands

```bash
# Install dependencies
npm install

# Run automated tests (engine + Node.js API)
npm test

# Production build (TypeScript check + Vite client + Node.js server bundle)
npm run build

# Start Node.js production server (serves web app + /api/* on http://localhost:3000)
npm start

# Development mode (hot reload)
npm run dev:server   # Terminal 1: Node.js API on :3000
npm run dev          # Terminal 2: Vite client on :5173 (proxies /api -> :3000)
```

## Architecture & Plans

- [plans/01-implementation-plan.md](plans/01-implementation-plan.md)
- [plans/02-yaml-schema-spec.md](plans/02-yaml-schema-spec.md)
- [plans/03-llm-vision-prompt.md](plans/03-llm-vision-prompt.md)

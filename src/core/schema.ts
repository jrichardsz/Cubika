import { z } from 'zod';
import type { EdgeKey, Orientation } from '../types/furniture';

export const VALID_EDGES_BY_ORIENTATION: Record<Orientation, EdgeKey[]> = {
  horizontal: ['frente', 'atras', 'izquierda', 'derecha'],
  vertical_lateral: ['frente', 'atras', 'arriba', 'abajo'],
  vertical_frontal: ['arriba', 'abajo', 'izquierda', 'derecha'],
};

const positiveNumber = z.number().finite().positive();
const nonNegativeNumber = z.number().finite().min(0);

const planchaSchema = z.object({
  largo_mm: positiveNumber.default(2440),
  ancho_mm: positiveNumber.default(2140),
});

const materialSchema = z.object({
  nombre: z.string().min(1, 'El material requiere un nombre'),
  espesor_mm: positiveNumber,
  color: z.string().min(3).default('#F3F2EE'),
  tiene_veta: z.boolean().default(false),
  plancha: planchaSchema.default({ largo_mm: 2440, ancho_mm: 2140 }),
  merma_porcentaje: z.number().finite().min(0).max(100).default(15),
  sierra_mm: nonNegativeNumber.max(20).default(4),
});

const tapacantoDefSchema = z.object({
  nombre: z.string().min(1, 'El tapacanto requiere un nombre'),
  espesor_mm: positiveNumber.default(0.45),
  color: z.string().min(3).default('#FFFFFF'),
  merma_porcentaje: z.number().finite().min(0).max(100).default(10),
});

const tapacantoEdgeValue = z.union([
  z.literal('ninguno'),
  z.record(z.string(), z.string()),
]);

const pieceSchema = z.object({
  nombre: z.string().min(1, 'Cada pieza requiere un nombre'),
  material: z.string().min(1, 'Cada pieza requiere un material'),
  orientacion: z.enum(['horizontal', 'vertical_lateral', 'vertical_frontal']),
  ancho: positiveNumber.optional(),
  alto: positiveNumber.optional(),
  profundidad: positiveNumber.optional(),
  posicion: z.tuple([z.number().finite(), z.number().finite(), z.number().finite()]),
  veta: z.enum(['libre', 'ancho', 'alto', 'profundidad']).optional(),
  rotacion_deg: z
    .tuple([z.number().finite(), z.number().finite(), z.number().finite()])
    .optional(),
  tapacanto: tapacantoEdgeValue.optional(),
  notas: z.string().optional(),
});

const sectionSchema = z.object({
  nombre: z.string().min(1, 'Cada sección requiere un nombre'),
  piezas: z.array(pieceSchema).min(1, 'Cada sección debe tener al menos una pieza'),
});

const hardwareSchema = z.object({
  nombre: z.string().min(1),
  cantidad: z.number().finite().positive(),
  notas: z.string().optional(),
});

export const furnitureYamlSchema = z.object({
  version: z.number().int().positive().default(1),
  mueble: z.string().min(1, 'El mueble requiere un nombre').default('Mueble sin nombre'),
  unidad: z.enum(['mm', 'cm']).default('mm'),
  dimensiones_totales: z
    .object({
      ancho: positiveNumber,
      alto: positiveNumber,
      profundidad: positiveNumber,
    })
    .optional(),
  holguras_mm: z
    .object({
      luz_puerta: nonNegativeNumber.default(2),
      corredera_cajon: nonNegativeNumber.default(26),
      ranura_fondo: nonNegativeNumber.default(0),
    })
    .default({ luz_puerta: 2, corredera_cajon: 26, ranura_fondo: 0 }),
  materiales: z
    .record(z.string(), materialSchema)
    .refine((m) => Object.keys(m).length > 0, {
      message: 'Debe definir al menos un material en "materiales"',
    }),
  tapacantos: z.record(z.string(), tapacantoDefSchema).default({}),
  secciones: z.array(sectionSchema).min(1, 'Debe definir al menos una sección en "secciones"'),
  herrajes: z.array(hardwareSchema).default([]),
});

export type FurnitureYamlInput = z.infer<typeof furnitureYamlSchema>;

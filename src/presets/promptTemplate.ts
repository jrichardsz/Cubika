import type { OverlapWarning } from '../types/furniture';

export interface PromptOptions {
  anchoMm?: string;
  altoMm?: string;
  profundidadMm?: string;
  espesorMm: number;
  planchaLargoMm: number;
  planchaAnchoMm: number;
  notas?: string;
}

export const SHEET_PRESETS = [
  { label: 'Pelíkano / Vesto (2440 × 2140 mm)', largo: 2440, ancho: 2140 },
  { label: 'Masisa / Arauco (2500 × 1830 mm)', largo: 2500, ancho: 1830 },
  { label: 'Estándar 4×8 pies (2440 × 1220 mm)', largo: 2440, ancho: 1220 },
  { label: 'Faplac (2750 × 1830 mm)', largo: 2750, ancho: 1830 },
];

export function buildVisionPrompt(options: PromptOptions): string {
  const ancho = options.anchoMm?.trim()
    ? `${options.anchoMm.trim()} mm`
    : 'Estimar según proporciones reales de la foto';
  const alto = options.altoMm?.trim()
    ? `${options.altoMm.trim()} mm`
    : 'Estimar según proporciones reales de la foto';
  const prof = options.profundidadMm?.trim()
    ? `${options.profundidadMm.trim()} mm`
    : 'Estimar según proporciones reales de la foto';
  const notas = options.notas?.trim() || 'Ninguna';

  return `Actúa como un carpintero experto en muebles de melamina y diseñador técnico de despiece.
Analiza la imagen adjunta y genera el despiece completo del mueble en formato YAML válido, siguiendo estrictamente el esquema indicado abajo.

### Medidas de referencia del usuario
- Ancho total deseado: ${ancho}
- Alto total deseado: ${alto}
- Profundidad total deseada: ${prof}
- Espesor de melamina principal: ${options.espesorMm} mm
- Tamaño de plancha estándar: ${options.planchaLargoMm} x ${options.planchaAnchoMm} mm
- Notas adicionales: ${notas}

### Reglas técnicas de carpintería en melamina (MUY IMPORTANTE)
1. **Unidades y sistema de coordenadas:**
   - Usa milímetros (\`mm\`) enteros en todas las medidas y posiciones.
   - Origen \`[0, 0, 0]\` en la esquina **inferior-izquierda-trasera** del mueble:
     - \`x\`: izquierda (\`0\`) hacia derecha (\`+ancho\`)
     - \`y\`: piso (\`0\`) hacia arriba (\`+alto\`)
     - \`z\`: pared trasera (\`0\`) hacia el frente (\`+profundidad\`)
   - \`posicion: [x, y, z]\` es SIEMPRE la esquina mínima (inferior-izquierda-trasera) de cada tablero.

2. **Descuentos de espesor (cero colisiones):**
   - Nunca superpongas dos tableros. Si los laterales son de ${options.espesorMm} mm (\`x=0..${options.espesorMm}\` y \`x=ancho-${options.espesorMm}..ancho\`), las repisas y bases internas empiezan en \`x=${options.espesorMm}\` y tienen \`ancho = ancho_total - ${options.espesorMm * 2}\`.
   - El fondo suele ser MDF/Nordex de \`3 mm\` (\`z=0..3\`), por lo que los laterales y repisas empiezan en \`z=3\` con profundidad \`profundidad_mueble - 3\`.
   - Las puertas superpuestas (externas) van al frente del casco (\`z = profundidad_mueble\`), dejando \`2 mm\` de luz entre puertas y bordes.
   - Si el mueble tiene **cajones**, desglosa SIEMPRE las 5–6 piezas de cada cajón (2 laterales + trasera + contrafrente + fondo de 3 mm + frente visible), descontando \`26 mm\` (13 mm por lado) para correderas telescópicas.
   - Si el mueble tiene puertas cerradas cuyo interior no se ve en la foto, asume una configuración práctica estándar (ej. 1 repisa interna) y documéntalo en \`notas\`.

3. **Orientación y dimensiones de cada pieza:**
   Cada pieza debe declarar \`orientacion\` y EXACTAMENTE 2 dimensiones (la tercera es el \`espesor_mm\` de su material):
   - \`horizontal\`: requiere \`ancho\` (X) y \`profundidad\` (Z). Bordes de tapacanto válidos: \`frente\`, \`atras\`, \`izquierda\`, \`derecha\`.
   - \`vertical_lateral\`: requiere \`alto\` (Y) y \`profundidad\` (Z). Bordes de tapacanto válidos: \`frente\`, \`atras\`, \`arriba\`, \`abajo\`.
   - \`vertical_frontal\`: requiere \`ancho\` (X) y \`alto\` (Y). Bordes de tapacanto válidos: \`arriba\`, \`abajo\`, \`izquierda\`, \`derecha\`.

4. **Detalles reales de melamina:**
   - Separa materiales por color, textura/veta (\`tiene_veta: true\` para madera, \`false\` para colores lisos) y espesor (\`${options.espesorMm} mm\`, \`3 mm\`).
   - Especifica \`tapacanto\` en todos los cantos visibles (\`grueso_2mm\` en frentes de puertas, tapas y repisas principales; \`delgado_045mm\` en cantos secundarios).
   - Incluye la lista estimada de \`herrajes\` (bisagras, correderas, pistones, compases, tiradores, etc.).

5. **Organización:**
   - Agrupa las piezas en \`secciones\` claras y legibles para un humano (ej. "Estructura principal", "Zócalo", "Cajón 1", "Módulo superior", "Puertas").

### Formato de salida OBLIGATORIO
Devuelve ÚNICAMENTE un bloque de código YAML válido (sin explicaciones antes ni después) siguiendo esta estructura exacta:

\`\`\`yaml
version: 1
mueble: "Nombre del mueble"
unidad: mm

dimensiones_totales:
  ancho: 900
  alto: 2100
  profundidad: 368

holguras_mm:
  luz_puerta: 2
  corredera_cajon: 26
  ranura_fondo: 0

materiales:
  melamina_principal:
    nombre: "Melamina Blanca ${options.espesorMm}mm"
    espesor_mm: ${options.espesorMm}
    color: "#F3F2EE"
    tiene_veta: false
    plancha:
      largo_mm: ${options.planchaLargoMm}
      ancho_mm: ${options.planchaAnchoMm}
    merma_porcentaje: 15
    sierra_mm: 4
  mdf_fondo_3:
    nombre: "MDF Blanco 3mm"
    espesor_mm: 3
    color: "#E4E2DC"
    tiene_veta: false
    plancha:
      largo_mm: 2440
      ancho_mm: 1520
    merma_porcentaje: 10
    sierra_mm: 4

tapacantos:
  delgado_045mm:
    nombre: "Tapacanto Delgado 0.45mm"
    espesor_mm: 0.45
    color: "#FFFFFF"
    merma_porcentaje: 10
  grueso_2mm:
    nombre: "Tapacanto Grueso 2mm"
    espesor_mm: 2.0
    color: "#D8D4C9"
    merma_porcentaje: 10

secciones:
  - nombre: "Estructura principal"
    piezas:
      - nombre: "Lateral izquierdo"
        material: melamina_principal
        orientacion: vertical_lateral
        alto: 2100
        profundidad: 347
        posicion: [0, 0, 3]
        tapacanto:
          frente: grueso_2mm
      - nombre: "Techo superior"
        material: melamina_principal
        orientacion: horizontal
        ancho: 864
        profundidad: 347
        posicion: [${options.espesorMm}, ${2100 - options.espesorMm}, 3]
        tapacanto:
          frente: delgado_045mm
      - nombre: "Puerta ejemplo"
        material: melamina_principal
        orientacion: vertical_frontal
        ancho: 447
        alto: 649
        posicion: [1, 81, 350]
        tapacanto:
          todos: grueso_2mm

herrajes:
  - nombre: "Bisagra cazoleta 35mm recta"
    cantidad: 4
    notas: "Puertas inferiores"
\`\`\``;
}

export function buildOverlapFixPrompt(overlaps: OverlapWarning[], currentYaml: string): string {
  const list = overlaps
    .map(
      (o, i) =>
        `${i + 1}. "${o.pieceA.nombre}" (${o.pieceA.sectionName}) colisiona con "${o.pieceB.nombre}" (${o.pieceB.sectionName}) en X=${o.overlapX_mm}mm, Y=${o.overlapY_mm}mm, Z=${o.overlapZ_mm}mm.`,
    )
    .join('\n');

  return `El siguiente YAML de mueble de melamina tiene colisiones/superposiciones entre tableros detectadas en 3D:

${list}

Por favor corrige las dimensiones o posiciones de las piezas afectadas para eliminar todas las colisiones (descontando espesores correctamente) y devuelve ÚNICAMENTE el YAML completo corregido:

\`\`\`yaml
${currentYaml}
\`\`\``;
}

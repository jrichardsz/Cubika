export interface FurniturePreset {
  id: string;
  name: string;
  description: string;
  yaml: string;
}

export const SECRETARY_DESK_YAML = `version: 1
mueble: "Escritorio abatible con librero y módulos cerrados"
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
  melamina_blanca_18:
    nombre: "Melamina Blanca 18mm"
    espesor_mm: 18
    color: "#F3F2EE"
    tiene_veta: false
    plancha:
      largo_mm: 2440
      ancho_mm: 2140
    merma_porcentaje: 15
    sierra_mm: 4

  mdf_fondo_3:
    nombre: "MDF / Nordex Blanco 3mm"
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
    nombre: "Tapacanto Delgado 0.45mm Blanco"
    espesor_mm: 0.45
    color: "#FFFFFF"
    merma_porcentaje: 10
  grueso_2mm:
    nombre: "Tapacanto Grueso 2mm Blanco"
    espesor_mm: 2.0
    color: "#D8D4C9"
    merma_porcentaje: 10

secciones:
  - nombre: "Estructura principal"
    piezas:
      - nombre: "Lateral izquierdo"
        material: melamina_blanca_18
        orientacion: vertical_lateral
        alto: 2100
        profundidad: 347
        posicion: [0, 0, 3]
        tapacanto:
          frente: grueso_2mm
          arriba: delgado_045mm

      - nombre: "Lateral derecho"
        material: melamina_blanca_18
        orientacion: vertical_lateral
        alto: 2100
        profundidad: 347
        posicion: [882, 0, 3]
        tapacanto:
          frente: grueso_2mm
          arriba: delgado_045mm

      - nombre: "Techo superior"
        material: melamina_blanca_18
        orientacion: horizontal
        ancho: 864
        profundidad: 347
        posicion: [18, 2082, 3]
        tapacanto:
          frente: delgado_045mm

      - nombre: "Fondo completo"
        material: mdf_fondo_3
        orientacion: vertical_frontal
        ancho: 900
        alto: 2020
        posicion: [0, 80, 0]
        notas: "Clavado/atornillado detrás del mueble desde el piso base"

  - nombre: "Zócalo (base)"
    piezas:
      - nombre: "Zócalo frontal"
        material: melamina_blanca_18
        orientacion: vertical_frontal
        ancho: 864
        alto: 80
        posicion: [18, 0, 312]
        tapacanto:
          abajo: delgado_045mm

      - nombre: "Zócalo trasero"
        material: melamina_blanca_18
        orientacion: vertical_frontal
        ancho: 864
        alto: 80
        posicion: [18, 0, 3]

  - nombre: "Módulo inferior (2 puertas)"
    piezas:
      - nombre: "Base inferior"
        material: melamina_blanca_18
        orientacion: horizontal
        ancho: 864
        profundidad: 347
        posicion: [18, 80, 3]
        tapacanto:
          frente: delgado_045mm

      - nombre: "Repisa interna inferior"
        material: melamina_blanca_18
        orientacion: horizontal
        ancho: 864
        profundidad: 320
        posicion: [18, 400, 3]
        tapacanto:
          frente: delgado_045mm

      - nombre: "Puerta inferior izquierda"
        material: melamina_blanca_18
        orientacion: vertical_frontal
        ancho: 447
        alto: 649
        posicion: [1, 81, 350]
        tapacanto:
          todos: grueso_2mm

      - nombre: "Puerta inferior derecha"
        material: melamina_blanca_18
        orientacion: vertical_frontal
        ancho: 447
        alto: 649
        posicion: [452, 81, 350]
        tapacanto:
          todos: grueso_2mm

  - nombre: "Escritorio abatible"
    piezas:
      - nombre: "Base fija del escritorio"
        material: melamina_blanca_18
        orientacion: horizontal
        ancho: 864
        profundidad: 347
        posicion: [18, 732, 3]
        tapacanto:
          frente: grueso_2mm

      - nombre: "Tapa abatible (posición abierta)"
        material: melamina_blanca_18
        orientacion: horizontal
        ancho: 896
        profundidad: 546
        posicion: [2, 732, 350]
        tapacanto:
          todos: grueso_2mm
        notas: "Al cerrarse se pliega verticalmente cubriendo el nicho del escritorio"

  - nombre: "Librero abierto (2 niveles)"
    piezas:
      - nombre: "Base del librero / Techo escritorio"
        material: melamina_blanca_18
        orientacion: horizontal
        ancho: 864
        profundidad: 347
        posicion: [18, 1282, 3]
        tapacanto:
          frente: grueso_2mm

      - nombre: "Repisa central del librero"
        material: melamina_blanca_18
        orientacion: horizontal
        ancho: 864
        profundidad: 347
        posicion: [18, 1500, 3]
        tapacanto:
          frente: grueso_2mm

  - nombre: "Módulo superior (puerta abatible)"
    piezas:
      - nombre: "Base módulo superior"
        material: melamina_blanca_18
        orientacion: horizontal
        ancho: 864
        profundidad: 347
        posicion: [18, 1718, 3]
        tapacanto:
          frente: grueso_2mm

      - nombre: "Puerta superior abatible"
        material: melamina_blanca_18
        orientacion: vertical_frontal
        ancho: 896
        alto: 380
        posicion: [2, 1719, 350]
        tapacanto:
          todos: grueso_2mm

herrajes:
  - nombre: "Bisagra cazoleta 35mm recta (cierre suave)"
    cantidad: 4
    notas: "2 por cada puerta inferior"
  - nombre: "Bisagra abatible / piano para escritorio"
    cantidad: 2
    notas: "Unión de tapa abatible con base del escritorio"
  - nombre: "Compás retenedor abatible para escritorio"
    cantidad: 2
    notas: "Soportes laterales visibles en la foto"
  - nombre: "Bisagra recta + pistón a gas 80N"
    cantidad: 2
    notas: "Para puerta superior abatible hacia arriba"
  - nombre: "Sistema push-to-open (pulsador)"
    cantidad: 3
    notas: "Puertas sin tirador visible"
`;

export const CLOSET_DRAWERS_YAML = `version: 1
mueble: "Ropero 2 puertas con 2 cajones internos (Roble + Blanco)"
unidad: mm

dimensiones_totales:
  ancho: 1000
  alto: 2000
  profundidad: 568

holguras_mm:
  luz_puerta: 2
  corredera_cajon: 26
  ranura_fondo: 0

materiales:
  melamina_roble_18:
    nombre: "Melamina Roble Natural 18mm"
    espesor_mm: 18
    color: "#C89F72"
    tiene_veta: true
    plancha:
      largo_mm: 2440
      ancho_mm: 2140
    merma_porcentaje: 20
    sierra_mm: 4

  melamina_blanca_18:
    nombre: "Melamina Blanca 18mm (Interior)"
    espesor_mm: 18
    color: "#F3F2EE"
    tiene_veta: false
    plancha:
      largo_mm: 2440
      ancho_mm: 2140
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
  roble_2mm:
    nombre: "Tapacanto Roble 2mm"
    espesor_mm: 2.0
    color: "#B48758"
    merma_porcentaje: 10
  blanco_045mm:
    nombre: "Tapacanto Blanco 0.45mm"
    espesor_mm: 0.45
    color: "#FFFFFF"
    merma_porcentaje: 10

secciones:
  - nombre: "Estructura principal"
    piezas:
      - nombre: "Lateral izquierdo"
        material: melamina_roble_18
        orientacion: vertical_lateral
        alto: 2000
        profundidad: 547
        posicion: [0, 0, 3]
        tapacanto:
          frente: roble_2mm
          arriba: roble_2mm

      - nombre: "Lateral derecho"
        material: melamina_roble_18
        orientacion: vertical_lateral
        alto: 2000
        profundidad: 547
        posicion: [982, 0, 3]
        tapacanto:
          frente: roble_2mm
          arriba: roble_2mm

      - nombre: "Techo superior"
        material: melamina_roble_18
        orientacion: horizontal
        ancho: 964
        profundidad: 547
        posicion: [18, 1982, 3]
        tapacanto:
          frente: roble_2mm

      - nombre: "Base inferior"
        material: melamina_blanca_18
        orientacion: horizontal
        ancho: 964
        profundidad: 547
        posicion: [18, 80, 3]
        tapacanto:
          frente: blanco_045mm

      - nombre: "Fondo ropero"
        material: mdf_fondo_3
        orientacion: vertical_frontal
        ancho: 1000
        alto: 1920
        posicion: [0, 80, 0]

  - nombre: "Zócalo"
    piezas:
      - nombre: "Zócalo frontal"
        material: melamina_roble_18
        orientacion: vertical_frontal
        ancho: 964
        alto: 80
        posicion: [18, 0, 512]
        tapacanto:
          abajo: roble_2mm

      - nombre: "Zócalo trasero"
        material: melamina_blanca_18
        orientacion: vertical_frontal
        ancho: 964
        alto: 80
        posicion: [18, 0, 3]

  - nombre: "Divisiones internas"
    piezas:
      - nombre: "Maletero superior"
        material: melamina_blanca_18
        orientacion: horizontal
        ancho: 964
        profundidad: 520
        posicion: [18, 1620, 3]
        tapacanto:
          frente: blanco_045mm

      - nombre: "Tapa superior cajonera"
        material: melamina_blanca_18
        orientacion: horizontal
        ancho: 964
        profundidad: 520
        posicion: [18, 520, 3]
        tapacanto:
          frente: blanco_045mm

  - nombre: "Cajón 1 (inferior)"
    piezas:
      - nombre: "Lateral izquierdo cajón 1"
        material: melamina_blanca_18
        orientacion: vertical_lateral
        alto: 160
        profundidad: 450
        posicion: [31, 108, 60]
        tapacanto:
          arriba: blanco_045mm

      - nombre: "Lateral derecho cajón 1"
        material: melamina_blanca_18
        orientacion: vertical_lateral
        alto: 160
        profundidad: 450
        posicion: [951, 108, 60]
        tapacanto:
          arriba: blanco_045mm

      - nombre: "Trasera cajón 1"
        material: melamina_blanca_18
        orientacion: vertical_frontal
        ancho: 902
        alto: 160
        posicion: [49, 108, 60]
        tapacanto:
          arriba: blanco_045mm

      - nombre: "Contrafrente cajón 1"
        material: melamina_blanca_18
        orientacion: vertical_frontal
        ancho: 902
        alto: 160
        posicion: [49, 108, 492]
        tapacanto:
          arriba: blanco_045mm

      - nombre: "Fondo cajón 1"
        material: mdf_fondo_3
        orientacion: horizontal
        ancho: 938
        profundidad: 450
        posicion: [31, 105, 60]

      - nombre: "Frente visible cajón 1"
        material: melamina_roble_18
        orientacion: vertical_frontal
        ancho: 956
        alto: 196
        posicion: [22, 102, 512]
        tapacanto:
          todos: roble_2mm

  - nombre: "Cajón 2 (superior)"
    piezas:
      - nombre: "Lateral izquierdo cajón 2"
        material: melamina_blanca_18
        orientacion: vertical_lateral
        alto: 160
        profundidad: 450
        posicion: [31, 314, 60]
        tapacanto:
          arriba: blanco_045mm

      - nombre: "Lateral derecho cajón 2"
        material: melamina_blanca_18
        orientacion: vertical_lateral
        alto: 160
        profundidad: 450
        posicion: [951, 314, 60]
        tapacanto:
          arriba: blanco_045mm

      - nombre: "Trasera cajón 2"
        material: melamina_blanca_18
        orientacion: vertical_frontal
        ancho: 902
        alto: 160
        posicion: [49, 314, 60]
        tapacanto:
          arriba: blanco_045mm

      - nombre: "Contrafrente cajón 2"
        material: melamina_blanca_18
        orientacion: vertical_frontal
        ancho: 902
        alto: 160
        posicion: [49, 314, 492]
        tapacanto:
          arriba: blanco_045mm

      - nombre: "Fondo cajón 2"
        material: mdf_fondo_3
        orientacion: horizontal
        ancho: 938
        profundidad: 450
        posicion: [31, 311, 60]

      - nombre: "Frente visible cajón 2"
        material: melamina_roble_18
        orientacion: vertical_frontal
        ancho: 956
        alto: 196
        posicion: [22, 308, 512]
        tapacanto:
          todos: roble_2mm

  - nombre: "Puertas exteriores"
    piezas:
      - nombre: "Puerta izquierda"
        material: melamina_roble_18
        orientacion: vertical_frontal
        ancho: 497
        alto: 1916
        posicion: [1, 82, 550]
        tapacanto:
          todos: roble_2mm

      - nombre: "Puerta derecha"
        material: melamina_roble_18
        orientacion: vertical_frontal
        ancho: 497
        alto: 1916
        posicion: [502, 82, 550]
        tapacanto:
          todos: roble_2mm

herrajes:
  - nombre: "Bisagra cazoleta 35mm recta cierre suave"
    cantidad: 8
    notas: "4 por puerta alta"
  - nombre: "Corredera telescópica 450mm (par)"
    cantidad: 2
    notas: "Para cajón 1 y cajón 2"
  - nombre: "Tubo colgador ovalado cromado 96cm + soportes"
    cantidad: 1
  - nombre: "Tiradores perfil aluminio 25cm"
    cantidad: 2
`;

export const TV_CONSOLE_YAML = `version: 1
mueble: "Mueble de TV flotante minimalista (160cm)"
unidad: mm

dimensiones_totales:
  ancho: 1600
  alto: 360
  profundidad: 398

holguras_mm:
  luz_puerta: 2
  corredera_cajon: 26
  ranura_fondo: 0

materiales:
  melamina_nogal_18:
    nombre: "Melamina Nogal Terracota 18mm"
    espesor_mm: 18
    color: "#8A6244"
    tiene_veta: true
    plancha:
      largo_mm: 2440
      ancho_mm: 2140
    merma_porcentaje: 18
    sierra_mm: 4

  melamina_grafito_18:
    nombre: "Melamina Grafito Mate 18mm"
    espesor_mm: 18
    color: "#383C42"
    tiene_veta: false
    plancha:
      largo_mm: 2440
      ancho_mm: 2140
    merma_porcentaje: 15
    sierra_mm: 4

  mdf_fondo_3:
    nombre: "MDF Grafito 3mm"
    espesor_mm: 3
    color: "#2B2E33"
    tiene_veta: false
    plancha:
      largo_mm: 2440
      ancho_mm: 1520
    merma_porcentaje: 10
    sierra_mm: 4

tapacantos:
  nogal_2mm:
    nombre: "Tapacanto Nogal 2mm"
    espesor_mm: 2.0
    color: "#735036"
    merma_porcentaje: 10
  grafito_2mm:
    nombre: "Tapacanto Grafito 2mm"
    espesor_mm: 2.0
    color: "#2C3035"
    merma_porcentaje: 10

secciones:
  - nombre: "Casco principal"
    piezas:
      - nombre: "Tapa superior"
        material: melamina_nogal_18
        orientacion: horizontal
        ancho: 1600
        profundidad: 377
        posicion: [0, 342, 3]
        tapacanto:
          frente: nogal_2mm
          izquierda: nogal_2mm
          derecha: nogal_2mm

      - nombre: "Base inferior"
        material: melamina_nogal_18
        orientacion: horizontal
        ancho: 1600
        profundidad: 377
        posicion: [0, 0, 3]
        tapacanto:
          frente: nogal_2mm
          izquierda: nogal_2mm
          derecha: nogal_2mm

      - nombre: "Lateral izquierdo"
        material: melamina_nogal_18
        orientacion: vertical_lateral
        alto: 324
        profundidad: 377
        posicion: [0, 18, 3]
        tapacanto:
          frente: nogal_2mm

      - nombre: "Lateral derecho"
        material: melamina_nogal_18
        orientacion: vertical_lateral
        alto: 324
        profundidad: 377
        posicion: [1582, 18, 3]
        tapacanto:
          frente: nogal_2mm

      - nombre: "Fondo posterior"
        material: mdf_fondo_3
        orientacion: vertical_frontal
        ancho: 1600
        alto: 360
        posicion: [0, 0, 0]

  - nombre: "Divisiones y nicho central"
    piezas:
      - nombre: "División vertical izquierda"
        material: melamina_grafito_18
        orientacion: vertical_lateral
        alto: 324
        profundidad: 377
        posicion: [520, 18, 3]
        tapacanto:
          frente: grafito_2mm

      - nombre: "División vertical derecha"
        material: melamina_grafito_18
        orientacion: vertical_lateral
        alto: 324
        profundidad: 377
        posicion: [1062, 18, 3]
        tapacanto:
          frente: grafito_2mm

      - nombre: "Repisa nicho central (consolas)"
        material: melamina_grafito_18
        orientacion: horizontal
        ancho: 524
        profundidad: 360
        posicion: [538, 171, 3]
        tapacanto:
          frente: grafito_2mm

  - nombre: "Puertas laterales abatibles"
    piezas:
      - nombre: "Puerta izquierda"
        material: melamina_grafito_18
        orientacion: vertical_frontal
        ancho: 526
        alto: 356
        posicion: [2, 2, 380]
        tapacanto:
          todos: grafito_2mm

      - nombre: "Puerta derecha"
        material: melamina_grafito_18
        orientacion: vertical_frontal
        ancho: 526
        alto: 356
        posicion: [1072, 2, 380]
        tapacanto:
          todos: grafito_2mm

herrajes:
  - nombre: "Bisagra cazoleta 35mm recta"
    cantidad: 4
  - nombre: "Pistón a gas invertido 60N (puerta abatible hacia abajo)"
    cantidad: 2
  - nombre: "Sistema push-to-open"
    cantidad: 2
  - nombre: "Escuadras metálicas reforzadas para muro + tarugos"
    cantidad: 4
`;

export const FURNITURE_PRESETS: FurniturePreset[] = [
  {
    id: 'secretary-desk',
    name: 'Escritorio Abatible + Librero (90×210)',
    description: 'Referencia foto: módulo superior, librero abierto, escritorio abatible y puertas inferiores',
    yaml: SECRETARY_DESK_YAML,
  },
  {
    id: 'closet-drawers',
    name: 'Ropero 2 Puertas + 2 Cajones (100×200)',
    description: 'Roble con veta + interior blanco y despiece completo de 2 cajones (5 piezas c/u)',
    yaml: CLOSET_DRAWERS_YAML,
  },
  {
    id: 'tv-console',
    name: 'Mueble de TV Flotante (160×36)',
    description: 'Nogal + Grafito con nicho central abierto y 2 puertas laterales',
    yaml: TV_CONSOLE_YAML,
  },
];

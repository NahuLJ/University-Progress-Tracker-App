# Vista de Correlativas en Árbol Horizontal — Documento de Implementación

> **Estado:** ✅ Implementada en `frontend/` (lint y build OK). No requiere cambios de backend ni migraciones.
>
> **Nota de vigencia:** las secciones 1–22 describen el diseño inicial; los ajustes finales de UI,
> enrutado ortogonal y Focus (vecinos directos, cards aisladas sin botón) están en las secciones 23–25
> y prevalecen sobre cualquier detalle anterior (p. ej. altura fija, `ROW_GAP` 20 o Focus en la leyenda).
>
> **Objetivo:** agregar una tercera vista al detalle del plan de estudios (`/carreras/:id`) y una
> vista alternativa en Progreso Académico (`/progreso`) que muestre **todas las materias del plan
> como un grafo dirigido izquierda → derecha**, donde cada materia es un recuadro y las flechas van
> desde una materia hacia las materias que la tienen como correlativa. Cada recuadro se ilumina según
> el estado real del usuario: **Completada**, **En Proceso** o **Pendiente**.

---

## 1. Resumen del requerimiento

| Punto | Definición |
|---|---|
| Formato | Árbol/grafo horizontal (línea de tiempo) de izquierda a derecha |
| Nodo | Recuadro con código, nombre, año/cuatrimestre, créditos y estado |
| Arista | Flecha desde la materia correlativa (requisito) hacia la materia dependiente |
| Columnas | Agrupadas por **Año** y, dentro del año, por **Cuatrimestre** |
| Estado visual | `Completada` → verde; `En Proceso` → ámbar; `Pendiente` → rojo (misma convención que `StatusBadge`) |
| Páginas | `CarreraDetailPage` (detalle del plan) y `ProgresoPage` |
| Interacción | Click en materia abre su detalle; en Progreso además permite editar el estado |
| Backend | **Sin cambios**: se reutiliza `GET /carreras/:id/plan-estudios?usuarioId=` |

**Motivación:** el árbol actual por acordeones y la tabla muestran las materias agrupadas por
año/cuatrimestre, pero no permiten ver de un vistazo el recorrido de correlativas ni qué materias
habilitan a cuáles. El grafo horizontal hace visible ese camino y el avance real del usuario.

---

## 2. Alcance

### Incluido

- Utilidad pura para construir nodos, aristas y columnas a partir del plan de estudios.
- Utilidad pura de layout (posiciones X/Y) sin dependencias externas.
- Componente reutilizable `MapaCorrelativas`.
- Subcomponentes de nodo, leyenda y control segmentado de vistas.
- Integración en `CarreraDetailPage` como tercera vista: `Vista árbol | Vista tabla | Vista correlativas`.
- Integración en `ProgresoPage` como vista alternativa: `Vista lista | Vista correlativas`.
- Estilos de estado con glow suave en `index.css`.
- Drag-to-scroll horizontal y vertical (mismo patrón ya usado en `ArbolTrayectoria`).
- Accesibilidad básica: cards como `<button>`, leyenda, `aria-label`, foco visible.

### Fuera de alcance

- Cambios en endpoints, entidades o base de datos.
- Edición de correlativas desde el grafo (eso sigue en `/admin`).
- Zoom, minimapa, exportación a imagen, ruta crítica o sugerencias de cursada.
- Virtualización del grafo (los planes reales tienen decenas de materias; no es necesaria).

---

## 3. Estado actual relevante

| Archivo | Rol actual |
|---|---|
| `frontend/src/pages/CarreraDetailPage.tsx` | Detalle del plan; hoy tiene toggle `arbol` / `tabla` |
| `frontend/src/components/carrera/PlanEstudiosTree.tsx` | Vista árbol por acordeones |
| `frontend/src/pages/ProgresoPage.tsx` | Progreso; hoy muestra stats + filtros + `ProgresoTree` |
| `frontend/src/components/progreso/ProgresoTree.tsx` | Vista lista por año/cuatrimestre |
| `frontend/src/hooks/usePlanEstudios.ts` | Query `['plan-estudios', carreraId, usuarioId]` |
| `frontend/src/hooks/useProgreso.ts` | Query `['progreso', usuarioCarreraId]` + mutaciones |
| `frontend/src/components/carrera/MateriaDetailModal.tsx` | Modal de detalle de materia + correlativas |
| `frontend/src/components/ui/StatusBadge.tsx` | Colores de estado ya definidos |
| `frontend/src/components/planificacion/ArbolTrayectoria.tsx` | Referencia de drag-to-scroll horizontal |
| `frontend/src/index.css` | Tokens y clases de componentes (`.badge-*`, `.codigo-chip`, etc.) |

---

## 4. Fuente de datos y semántica de correlativas

### 4.1 Endpoint existente

`GET /carreras/:id/plan-estudios?usuarioId=<id>` devuelve:

```ts
{
  carrera: Carrera;
  materias: MateriaPlanEstudios[];
  anios: { anio: number; cuatrimestres: { cuatrimestre: number; materias: MateriaPlanEstudios[] }[] }[];
}
```

Cada `MateriaPlanEstudios` incluye:

```ts
{
  materiaId: number;
  carreraMateriaId: number;
  nombre: string;
  codigo: string;
  descripcion: string | null;
  cargaHoraria: number;
  creditos: number;
  anio: number;
  cuatrimestre: number;
  orden: number;
  estadoUsuario: string | null;      // 'Completada' | 'En Proceso' | 'Pendiente' | null
  nota: number | null;
  tipoAprobacion: string | null;
  correlativas: {
    correlativaId: number;
    materiaId: number;               // materia dependiente
    materiaCorrelativaId: number;    // materia requisito
    materiaCorrelativa: { materiaId: number; nombre: string; codigo: string };
    estadoUsuario: string | null;
    nota: number | null;
    tipoAprobacion: string | null;
  }[];
  esCorrelativaDe: { ... }[];
}
```

### 4.2 Dirección de la flecha

En `materia.correlativas` cada elemento significa: **`materiaCorrelativa` es requisito de `materia`**.
Por lo tanto la arista es:

```
materiaCorrelativaId  ──►  materiaId
   (requisito)              (dependiente)
```

Ejemplo: si `Análisis II` tiene como correlativa a `Análisis I`, la flecha va de `Análisis I` a
`Análisis II`.

### 4.3 Reglas que garantiza el backend

El backend (`materias.service.ts`) valida al asignar correlativas que:

- La materia correlativa esté en el plan de la misma carrera.
- La correlativa esté en un año anterior, o en el mismo año con cuatrimestre estrictamente menor.

Consecuencia: **el grafo es un DAG y todas las aristas van de una columna a otra columna posterior**.
No hay ciclos ni aristas hacia atrás. El layout por columnas `año → cuatrimestre` ya es un orden
topológico válido, por lo que no hace falta un algoritmo de detección de ciclos ni de longest-path.

### 4.4 Por qué no hay cambios de backend

El plan de estudios ya trae `estadoUsuario`, `nota`, `tipoAprobacion` y todas las correlativas
filtradas por carrera. Progreso puede reutilizar el mismo endpoint: el estado que muestra el plan
es el progreso compartido del usuario (`progreso` se guarda por `usuario`, no por inscripción), que
es exactamente el mismo criterio que usa `/progreso`.

---

## 5. Arquitectura de la solución

```
frontend/src/
├── types/
│   └── correlativas.types.ts          # NUEVO: NodoMapa, AristaMapa, GrafoMapa, LayoutMapa...
├── utils/
│   └── grafoCorrelativas.ts           # NUEVO: construirGrafo(), calcularLayout(), pathArista()
├── components/
│   ├── correlativas/
│   │   ├── MapaCorrelativas.tsx       # NUEVO: contenedor scroll + SVG + nodos + leyenda
│   │   ├── NodoMateriaMapa.tsx        # NUEVO: card de una materia
│   │   └── LeyendaMapaCorrelativas.tsx# NUEVO: referencias de estado + flecha
│   └── ui/
│       └── SegmentedControl.tsx       # NUEVO: toggle de vistas reutilizable
├── pages/
│   ├── CarreraDetailPage.tsx          # EDITAR: tercera vista
│   └── ProgresoPage.tsx               # EDITAR: vista alternativa
├── hooks/
│   ├── usePlanEstudios.ts             # EDITAR (opcional): parámetro enabled
│   └── useProgreso.ts                 # EDITAR: exponer progresosTodos
└── index.css                          # EDITAR: clases .mapa-nodo / .mapa-arista
```

> No se agregan dependencias npm. Todo se resuelve con React, TypeScript, Tailwind y SVG nativo.

---

## 6. Tipos (`types/correlativas.types.ts`)

```ts
import type { MateriaPlanEstudios } from './carrera.types';

export type EstadoMapa = 'Completada' | 'En Proceso' | 'Pendiente';

export interface NodoMapa {
    materiaId: number;
    nombre: string;
    codigo: string;
    creditos: number;
    anio: number;
    cuatrimestre: number;
    orden: number;
    estado: EstadoMapa;
    nota: number | null;
    tipoAprobacion: string | null;
}

export interface AristaMapa {
    id: string;       // `${desde}->${hasta}`
    desde: number;    // materiaCorrelativaId
    hasta: number;    // materiaId dependiente
}

export interface ColumnaMapa {
    key: string;      // `${anio}-${cuatrimestre}`
    anio: number;
    cuatrimestre: number;
    nodos: NodoMapa[];
}

export interface GrafoMapa {
    nodos: NodoMapa[];
    aristas: AristaMapa[];
    columnas: ColumnaMapa[];
    faltantes: number; // correlativas que apuntan a materias fuera del plan
}

export interface NodoPosicionado extends NodoMapa {
    x: number;
    y: number;
    width: number;
    height: number;
}

export interface ColumnaPosicionada {
    key: string;
    anio: number;
    cuatrimestre: number;
    x: number;
    width: number;
}

export interface LayoutMapa {
    nodos: NodoPosicionado[];
    columnas: ColumnaPosicionada[];
    ancho: number;
    alto: number;
}

export type MateriaMapa = MateriaPlanEstudios;
```

---

## 7. Utilidad de construcción del grafo (`utils/grafoCorrelativas.ts`)

### 7.1 Normalización de estado

```ts
function normalizarEstado(estado?: string | null): EstadoMapa {
    if (estado === 'Completada' || estado === 'En Proceso') return estado;
    return 'Pendiente';
}
```

`null` (usuario sin registro de progreso) se trata como `Pendiente`, igual que el resto de la app.

### 7.2 `construirGrafo`

```ts
export function construirGrafo(materias: MateriaPlanEstudios[]): GrafoMapa {
    const nodos: NodoMapa[] = materias.map((m) => ({
        materiaId: m.materiaId,
        nombre: m.nombre,
        codigo: m.codigo,
        creditos: m.creditos,
        anio: m.anio,
        cuatrimestre: m.cuatrimestre,
        orden: m.orden,
        estado: normalizarEstado(m.estadoUsuario),
        nota: m.nota,
        tipoAprobacion: m.tipoAprobacion,
    }));

    const ids = new Set(nodos.map((n) => n.materiaId));
    const aristas = new Map<string, AristaMapa>();
    let faltantes = 0;

    for (const materia of materias) {
        for (const corr of materia.correlativas ?? []) {
            const desde = corr.materiaCorrelativaId;
            const hasta = materia.materiaId;

            if (desde === hasta) continue;          // defensivo: sin auto-aristas
            if (!ids.has(desde)) {                   // correlativa fuera del plan
                faltantes++;
                continue;
            }

            const id = `${desde}->${hasta}`;
            if (!aristas.has(id)) {
                aristas.set(id, { id, desde, hasta });
            }
        }
    }

    const columnasMap = new Map<string, ColumnaMapa>();
    for (const nodo of nodos) {
        const key = `${nodo.anio}-${nodo.cuatrimestre}`;
        if (!columnasMap.has(key)) {
            columnasMap.set(key, {
                key,
                anio: nodo.anio,
                cuatrimestre: nodo.cuatrimestre,
                nodos: [],
            });
        }
        columnasMap.get(key)!.nodos.push(nodo);
    }

    const columnas = [...columnasMap.values()]
        .sort((a, b) => a.anio - b.anio || a.cuatrimestre - b.cuatrimestre)
        .map((col) => ({
            ...col,
            nodos: [...col.nodos].sort(
                (a, b) => a.orden - b.orden || a.nombre.localeCompare(b.nombre),
            ),
        }));

    return { nodos, aristas: [...aristas.values()], columnas, faltantes };
}
```

**Detalles importantes:**

- Se deduplican aristas con un `Map` por `${desde}->${hasta}`. Aunque el backend ya impide duplicados
  por carrera, esto protege ante datos históricos.
- Se usa solo `materia.correlativas` (requisitos). **No** se recorren `esCorrelativaDe` para evitar
  duplicar la misma arista en sentido inverso.
- Las materias sin correlativas ni dependientes se incluyen igual (nodos aislados).
- Si una correlativa apunta a una materia que ya no está en el plan, la arista se omite y se cuenta
  en `faltantes` para poder avisar en la UI.

---

## 8. Layout horizontal (`calcularLayout`)

### 8.1 Constantes

```ts
export const MAPA = {
    CARD_W: 224,
    CARD_H: 104,
    COL_GAP: 88,
    ROW_GAP: 20,
    PADDING_X: 32,
    PADDING_Y: 32,
    HEADER_H: 56,
} as const;
```

- `CARD_W` / `CARD_H`: tamaño fijo de cada recuadro. Altura fija para que las posiciones sean estables.
- `COL_GAP`: espacio horizontal entre columnas para que pasen las flechas.
- `ROW_GAP`: separación vertical entre recuadros de una misma columna.
- `HEADER_H`: espacio reservado para el encabezado `N° Año / N° Cuatrimestre`.

### 8.2 Asignación de columnas

- El eje X está determinado por el orden de columnas `año asc, cuatrimestre asc`.
- `x = PADDING_X + indiceColumna * (CARD_W + COL_GAP)`.
- Esto produce bandas verticales por año y, dentro de cada año, sub-bandas por cuatrimestre.
- Como las correlativas siempre apuntan a columnas posteriores, todas las flechas fluyen hacia la
  derecha.

### 8.3 Orden vertical y reducción de cruces

El orden inicial dentro de cada columna es `orden` y luego `nombre`. Para reducir cruces se aplican
dos barridos de **barycenter** (promedio de la posición de los vecinos):

1. Barrido izquierda → derecha usando predecesores (entrantes).
2. Barrido derecha → izquierda usando sucesores (salientes).
3. (Opcional) un tercer barrido izquierda → derecha.

Los nodos sin vecinos conservan su índice original como barycenter, de modo que el resultado es
determinista. El orden final se usa para asignar `y`.

### 8.4 Implementación

```ts
export function calcularLayout(grafo: GrafoMapa): LayoutMapa {
    const columnas = grafo.columnas.map((col) => ({ ...col, nodos: [...col.nodos] }));

    const indiceY = new Map<number, number>();
    columnas.forEach((col) => col.nodos.forEach((n, i) => indiceY.set(n.materiaId, i)));

    const entrantes = new Map<number, number[]>();
    const salientes = new Map<number, number[]>();
    for (const a of grafo.aristas) {
        if (!entrantes.has(a.hasta)) entrantes.set(a.hasta, []);
        entrantes.get(a.hasta)!.push(a.desde);
        if (!salientes.has(a.desde)) salientes.set(a.desde, []);
        salientes.get(a.desde)!.push(a.hasta);
    }

    const barrer = (cols: ColumnaMapa[], adyacencia: Map<number, number[]>) => {
        for (const col of cols) {
            const ordenados = col.nodos
                .map((nodo, indice) => {
                    const vecinos = adyacencia.get(nodo.materiaId) ?? [];
                    const valores = vecinos
                        .map((id) => indiceY.get(id))
                        .filter((v): v is number => v !== undefined);
                    const bary = valores.length
                        ? valores.reduce((a, b) => a + b, 0) / valores.length
                        : indice;
                    return { nodo, bary, indice };
                })
                .sort((a, b) => a.bary - b.bary || a.indice - b.indice)
                .map((x) => x.nodo);

            col.nodos = ordenados;
            col.nodos.forEach((n, i) => indiceY.set(n.materiaId, i));
        }
    };

    barrer(columnas, entrantes);
    barrer([...columnas].reverse(), salientes);
    barrer(columnas, entrantes);

    const maxNodos = Math.max(...columnas.map((c) => c.nodos.length), 1);
    const alto =
        MAPA.PADDING_Y * 2 +
        MAPA.HEADER_H +
        maxNodos * MAPA.CARD_H +
        (maxNodos - 1) * MAPA.ROW_GAP;

    const nodos: NodoPosicionado[] = [];
    const columnasPos: ColumnaPosicionada[] = columnas.map((col, ci) => {
        const x = MAPA.PADDING_X + ci * (MAPA.CARD_W + MAPA.COL_GAP);
        const offset =
            ((maxNodos - col.nodos.length) * (MAPA.CARD_H + MAPA.ROW_GAP)) / 2;

        col.nodos.forEach((nodo, i) => {
            nodos.push({
                ...nodo,
                x,
                y:
                    MAPA.PADDING_Y +
                    MAPA.HEADER_H +
                    offset +
                    i * (MAPA.CARD_H + MAPA.ROW_GAP),
                width: MAPA.CARD_W,
                height: MAPA.CARD_H,
            });
        });

        return {
            key: col.key,
            anio: col.anio,
            cuatrimestre: col.cuatrimestre,
            x,
            width: MAPA.CARD_W,
        };
    });

    const ancho =
        MAPA.PADDING_X * 2 +
        columnas.length * MAPA.CARD_W +
        Math.max(columnas.length - 1, 0) * MAPA.COL_GAP;

    return { nodos, columnas: columnasPos, ancho, alto };
}
```

> Las columnas con menos materias se centran verticalmente respecto de la columna más alta
> (`offset`). Esto evita que el grafo quede “pegado” arriba y mejora la lectura de las flechas.

### 8.5 Path de una arista

```ts
export function pathArista(desde: NodoPosicionado, hasta: NodoPosicionado): string {
    const x1 = desde.x + desde.width;
    const y1 = desde.y + desde.height / 2;
    const x2 = hasta.x;
    const y2 = hasta.y + hasta.height / 2;
    const dx = Math.max(32, Math.min(64, (x2 - x1) / 2));

    // Defensivo: si por datos inválidos la arista no avanza, se curva por abajo.
    if (x2 <= x1 + 8) {
        const midY = Math.max(y1, y2) + MAPA.CARD_H / 2 + 24;
        return `M ${x1} ${y1} C ${x1 + 48} ${midY}, ${x2 - 48} ${midY}, ${x2} ${y2}`;
    }

    return `M ${x1} ${y1} C ${x1 + dx} ${y1}, ${x2 - dx} ${y2}, ${x2} ${y2}`;
}
```

---

## 9. Componente `MapaCorrelativas`

### 9.1 Props

```ts
interface MapaCorrelativasProps {
    materias: MateriaPlanEstudios[];
    onMateriaClick?: (materia: MateriaPlanEstudios) => void;
    onEditarProgreso?: (nodo: NodoMapa) => void; // solo se usa en Progreso
    altura?: string;                             // default '70vh'
    className?: string;
}
```

### 9.2 Estructura general

`MapaCorrelativas` **no renderiza su propia `Card`**: se usa dentro de la card existente de cada
página. Devuelve un fragmento con la leyenda y el contenedor con scroll.

```
<>
  <LeyendaMapaCorrelativas ... />             (fuera del scroll, siempre visible)
  <div ref={containerRef} overflow-auto>      (scroll + drag)
    <div relative style={{ width, height }}>  (lienzo del grafo)
      <svg absolute>                          (aristas + arrow marker)
      <encabezados de columna>
      <separadores de año>                    (opcional)
      {nodos.map(<NodoMateriaMapa />)}
    </div>
  </div>
</>
```

- En `CarreraDetailPage` ya existe una `<Card>` que envuelve la vista; el mapa va adentro.
- En `ProgresoPage` se envuelve explícitamente con `<Card className="overflow-hidden">`.

### 9.3 Construcción de estado interno

```tsx
const grafo = useMemo(() => construirGrafo(materias), [materias]);
const layout = useMemo(() => calcularLayout(grafo), [grafo]);
const posiciones = useMemo(
    () => new Map(layout.nodos.map((n) => [n.materiaId, n])),
    [layout],
);
const [hover, setHover] = useState<number | null>(null);
const markerId = `mapa-arrow-${useId().replace(/:/g, '')}`;
```

> `useId()` evita IDs de `<marker>` duplicados si se renderizan dos mapas en la misma página.

### 9.4 Contenedor con drag-to-scroll

Se reutiliza el patrón de `ArbolTrayectoria` (Pointer Events con listeners en `document`), con un
`ref` extra para saber si hubo arrastre y no disparar el click del nodo al soltar:

```tsx
const containerRef = useRef<HTMLDivElement>(null);
const arrastre = useRef({
    startX: 0,
    startY: 0,
    scrollLeft: 0,
    scrollTop: 0,
    movido: false,
});
const [arrastrando, setArrastrando] = useState(false);

const handlePointerDown = (e: React.PointerEvent) => {
    if (e.button !== 0) return;
    const el = containerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    arrastre.current = {
        startX: e.clientX - rect.left,
        startY: e.clientY - rect.top,
        scrollLeft: el.scrollLeft,
        scrollTop: el.scrollTop,
        movido: false,
    };

    const handleMove = (ev: PointerEvent) => {
        if (!containerRef.current) return;
        const r = containerRef.current.getBoundingClientRect();
        const dx = ev.clientX - r.left - arrastre.current.startX;
        const dy = ev.clientY - r.top - arrastre.current.startY;

        if (Math.abs(dx) > 4 || Math.abs(dy) > 4) {
            arrastre.current.movido = true;
            setArrastrando(true);
        }
        if (arrastre.current.movido) {
            containerRef.current.scrollLeft = arrastre.current.scrollLeft - dx;
            containerRef.current.scrollTop = arrastre.current.scrollTop - dy;
            ev.preventDefault();
        }
    };

    const handleUp = () => {
        setArrastrando(false);
        document.removeEventListener('pointermove', handleMove);
        document.removeEventListener('pointerup', handleUp);
        document.removeEventListener('pointercancel', handleUp);
    };

    document.addEventListener('pointermove', handleMove);
    document.addEventListener('pointerup', handleUp);
    document.addEventListener('pointercancel', handleUp);
};

const handleNodoClick = (materia: MateriaPlanEstudios) => {
    if (arrastre.current.movido) {
        arrastre.current.movido = false;
        return;
    }
    onMateriaClick?.(materia);
};
```

Clases del contenedor:

```tsx
<div
    ref={containerRef}
    role="group"
    aria-label="Mapa de correlativas"
    tabIndex={0}
    onPointerDown={handlePointerDown}
    className={`relative overflow-auto scrollbar-none touch-none select-none
        ${arrastrando ? 'cursor-grabbing' : 'cursor-grab'}`}
    style={{ height: altura ?? '70vh' }}
>
```

Clases del lienzo interno:

```tsx
<div className="relative" style={{ width: layout.ancho, height: layout.alto }}>
```

### 9.5 Render de aristas

```tsx
<svg
    aria-hidden="true"
    focusable="false"
    className="pointer-events-none absolute left-0 top-0"
    width={layout.ancho}
    height={layout.alto}
>
    <defs>
        <marker
            id={markerId}
            viewBox="0 0 10 10"
            refX="9"
            refY="5"
            markerWidth="6"
            markerHeight="6"
            orient="auto"
        >
            <path d="M 0 0 L 10 5 L 0 10 z" className="fill-accent-primary/60" />
        </marker>
    </defs>

    {grafo.aristas.map((arista) => {
        const desde = posiciones.get(arista.desde);
        const hasta = posiciones.get(arista.hasta);
        if (!desde || !hasta) return null;

        const activa =
            hover === null || arista.desde === hover || arista.hasta === hover;

        return (
            <path
                key={arista.id}
                d={pathArista(desde, hasta)}
                markerEnd={`url(#${markerId})`}
                className={`mapa-arista ${activa ? 'opacity-100' : 'opacity-15'}`}
            />
        );
    })}
</svg>
```

> El resaltado por hover (aristas conectadas al nodo bajo el cursor) es una mejora de legibilidad.
> Si se quiere simplificar la primera versión, se puede omitir `hover` y dejar todas las aristas
> con la misma opacidad.

### 9.6 Encabezados de columna y separadores de año

```tsx
{layout.columnas.map((col) => (
    <div
        key={col.key}
        className="absolute"
        style={{ left: col.x, top: MAPA.PADDING_Y, width: col.width }}
    >
        <p className="label">{col.anio}° Año</p>
        <p className="mt-0.5 font-mono text-[11px] text-text-muted">
            {col.cuatrimestre}° Cuatrimestre
        </p>
    </div>
))}
```

Separadores verticales entre años (opcional, recomendado):

```tsx
{/* Para cada año, tomar la x de su primera columna y dibujar una línea a la izquierda */}
<div
    className="absolute bottom-0 top-0 border-l border-hairline"
    style={{ left: primeraColumnaDelAnio.x - MAPA.COL_GAP / 2 }}
/>
```

### 9.7 Nodos

```tsx
{layout.nodos.map((nodo) => (
    <NodoMateriaMapa
        key={nodo.materiaId}
        nodo={nodo}
        resaltado={hover === nodo.materiaId}
        onClick={() => handleNodoClick(materias.find((m) => m.materiaId === nodo.materiaId)!)}
        onEditarProgreso={onEditarProgreso}
        onHover={setHover}
    />
))}
```

> Para evitar un `find` por nodo, construir antes un `Map` de `materias` por `materiaId`.

### 9.8 Leyenda

`LeyendaMapaCorrelativas` recibe `grafo` (o solo los contadores) y muestra:

```
Referencias   ● Completada   ● En Proceso   ● Pendiente   → correlativa
12 materias · 9 correlativas
```

- Los tres estados se renderizan con `<StatusBadge estado="..." />`.
- La flecha puede ser un pequeño SVG inline con el mismo estilo que las aristas.
- Si `grafo.faltantes > 0`, agregar un chip de advertencia:
  `"1 correlativa fuera del plan"` con `title` explicativo.
- El contador de materias es `grafo.nodos.length`; el de correlativas es `grafo.aristas.length`.

---

## 10. Componente `NodoMateriaMapa`

### 10.1 Variante según estado

```ts
const variante =
    nodo.estado === 'Completada'
        ? 'completada'
        : nodo.estado === 'En Proceso'
          ? 'proceso'
          : 'pendiente';
```

### 10.2 Render

El nodo se compone de un `div` posicionado (wrapper) con la card como `<button>` y, si corresponde,
el lápiz como **hermano** (nunca un botón dentro de otro botón):

```tsx
<div
    className={`absolute ${resaltado ? 'z-10' : ''}`}
    style={{
        left: nodo.x,
        top: nodo.y,
        width: nodo.width,
        height: nodo.height,
    }}
    onMouseEnter={() => onHover(nodo.materiaId)}
    onMouseLeave={() => onHover(null)}
>
    <button
        type="button"
        onClick={onClick}
        aria-label={`${nodo.nombre}, ${nodo.estado}, ${nodo.anio}° año, ${nodo.cuatrimestre}° cuatrimestre`}
        className={`mapa-nodo mapa-nodo--${variante} h-full w-full ${
            resaltado ? 'ring-2 ring-accent-primary/60' : ''
        }`}
    >
        <div className="flex items-start justify-between gap-2 pr-5">
            <span className="codigo-chip">{nodo.codigo}</span>
            <StatusDot estado={nodo.estado} />
        </div>

        <p
            className="mt-1.5 line-clamp-2 text-sm font-medium leading-snug text-text-default"
            title={nodo.nombre}
        >
            {nodo.nombre}
        </p>

        <div className="mt-auto flex items-center justify-between font-mono text-[11px] text-text-muted">
            <span>
                {nodo.anio}° · {nodo.cuatrimestre}°C
            </span>
            <span className="flex items-center gap-2">
                {nodo.estado === 'Completada' && nodo.nota != null && (
                    <span className="nota-chip nota-media">{nodo.nota}</span>
                )}
                <span>{nodo.creditos} cr.</span>
            </span>
        </div>
    </button>

    {onEditarProgreso && (
        <button
            type="button"
            title="Editar progreso"
            aria-label={`Editar progreso de ${nodo.nombre}`}
            onClick={(e) => {
                e.stopPropagation();
                onEditarProgreso(nodo);
            }}
            className="absolute right-2 top-2 rounded p-1 text-text-muted
                hover:bg-bg-surface-secondary hover:text-text-default
                focus:outline-none focus-visible:ring-1 focus-visible:ring-accent-primary"
        >
            <Icon name="edit" className="h-3.5 w-3.5" />
        </button>
    )}
</div>
```

### 10.3 Comportamiento por página

| Página | Click en card | Lápiz |
|---|---|---|
| `CarreraDetailPage` | Abre `MateriaDetailModal` | No se muestra |
| `ProgresoPage` | Abre `MateriaDetailModal` | Abre `EditarProgresoModal` (solo si la carrera está activa) |

---

## 11. Control segmentado de vistas (`ui/SegmentedControl.tsx`)

Para no duplicar los botones de toggle en dos páginas:

```tsx
interface SegmentedControlProps<T extends string> {
    value: T;
    onChange: (value: T) => void;
    options: { value: T; label: string }[];
    ariaLabel: string;
}

export function SegmentedControl<T extends string>({
    value,
    onChange,
    options,
    ariaLabel,
}: SegmentedControlProps<T>) {
    return (
        <div
            role="tablist"
            aria-label={ariaLabel}
            className="inline-flex rounded-md border border-hairline bg-bg-surface-secondary p-0.5"
        >
            {options.map((opt) => {
                const activo = opt.value === value;
                return (
                    <button
                        key={opt.value}
                        type="button"
                        role="tab"
                        aria-selected={activo}
                        onClick={() => onChange(opt.value)}
                        className={`rounded px-3 py-1.5 text-xs font-medium transition-colors ${
                            activo
                                ? 'bg-accent-primary text-accent-foreground'
                                : 'text-text-muted hover:text-text-default'
                        }`}
                    >
                        {opt.label}
                    </button>
                );
            })}
        </div>
    );
}
```

Este componente reemplaza los botones inline actuales de `CarreraDetailPage` y se reutiliza en
`ProgresoPage`.

---

## 12. Integración en `CarreraDetailPage`

### 12.1 Estado de la vista

Reemplazar:

```ts
const [vistaActiva, setVistaActiva] = useState<'arbol' | 'tabla'>('arbol');
```

por:

```ts
const [vistaActiva, setVistaActiva] = useLocalStorage<
    'arbol' | 'tabla' | 'correlativas'
>('carrera-detail-vista', 'arbol');
```

Opcional pero recomendado: persistir la vista elegida (mismo criterio que las tabs del admin).
Si se prefiere no persistir, usar `useState` con la unión de tres valores.

### 12.2 Toggle

Hoy el toggle solo se muestra si `planEstudios.anios.length > 1`. Cambiar la condición a
`planEstudios.materias.length > 0` y renderizar:

```tsx
<SegmentedControl
    ariaLabel="Vista del plan de estudios"
    value={vistaActiva}
    onChange={setVistaActiva}
    options={[
        { value: 'arbol', label: 'Vista árbol' },
        { value: 'tabla', label: 'Vista tabla' },
        { value: 'correlativas', label: 'Vista correlativas' },
    ]}
/>
```

### 12.3 Header de la card "Plan de estudios"

- Los botones **Expandir todo / Contraer todo** se muestran **solo** si `vistaActiva === 'arbol'`.
- En `vistaActiva === 'correlativas'`, la leyenda va dentro de `MapaCorrelativas`, no en el header.

### 12.4 Render de la tercera vista

La estructura actual es:

```tsx
{planEstudios.anios.length === 0 ? (
    <mensaje vacío />
) : vistaActiva === 'arbol' ? (
    <PlanEstudiosTree ... />
) : (
    <tabla />
)}
```

Cambiar la última rama para distinguir tabla de correlativas:

```tsx
{planEstudios.anios.length === 0 ? (
    <mensaje vacío />
) : vistaActiva === 'arbol' ? (
    <PlanEstudiosTree
        planEstudios={planEstudios}
        onMateriaClick={(materia) => setMateriaSeleccionada(materia)}
        expandirSignal={expandirSignal}
        contraerSignal={contraerSignal}
    />
) : vistaActiva === 'tabla' ? (
    <div className="divide-y divide-hairline">
        {/* tabla actual sin cambios */}
    </div>
) : (
    <MapaCorrelativas
        materias={planEstudios.materias}
        onMateriaClick={(materia) => setMateriaSeleccionada(materia)}
    />
)}
```

### 12.5 Modal de detalle

No cambia: `materiaSeleccionada` ya se pasa a `MateriaDetailModal`, y las materias del plan ya
incluyen `estadoUsuario`, `nota`, `tipoAprobacion`, `correlativas` y `esCorrelativaDe`.

---

## 13. Integración en `ProgresoPage`

### 13.1 Obtener usuario y plan de estudios

```tsx
import { usePlanEstudios } from '../hooks/usePlanEstudios';
import { useAuthStore } from '../store/auth.store';
import { useLocalStorage } from '../hooks/useLocalStorage';

const authUsuario = useAuthStore((s) => s.usuario);
const usuarioId = authUsuario?.id ?? authUsuario?.usuarioId;

const [vista, setVista] = useLocalStorage<'lista' | 'correlativas'>(
    'progreso-vista',
    'lista',
);

const {
    data: planEstudios,
    isLoading: cargandoPlan,
    error: errorPlan,
    refetch: refetchPlan,
} = usePlanEstudios(
    carreraActiva?.carrera?.carreraId,
    usuarioId,
    vista === 'correlativas', // ver 13.2
);
```

### 13.2 Extender `usePlanEstudios` con `enabled` (opcional)

Para no pedir el plan si el usuario está en la vista lista:

```ts
export function usePlanEstudios(
    carreraId: number | undefined,
    usuarioId?: number | null,
    enabled = true,
) {
    return useQuery({
        queryKey: ['plan-estudios', carreraId, usuarioId],
        queryFn: () => carrerasService.obtenerPlanEstudios(carreraId!, usuarioId ?? undefined),
        enabled: enabled && !!carreraId,
    });
}
```

> La query ya se invalida desde `useProgreso` (`['plan-estudios']`) al guardar cambios, por lo que
> el grafo se actualiza automáticamente después de editar un estado.

### 13.3 Exponer todos los progresos en `useProgreso`

Hoy el hook devuelve `progresos` ya filtrados por estado/búsqueda. Para editar desde el grafo se
necesita el registro completo (con `progresoId`) aunque no coincida con el filtro:

```ts
const progresosTodos = progresos ?? [];
// ...
return {
    progresos: progresosFiltrados,
    progresosTodos,
    // ...resto igual
};
```

En `ProgresoPage`:

```tsx
const { progresos, progresosTodos, ... } = useProgreso(usuarioCarreraId, carreraActiva?.carrera?.carreraId);

const progresoPorMateria = useMemo(
    () => new Map(progresosTodos.map((p: Progreso) => [p.materia.materiaId, p])),
    [progresosTodos],
);
```

### 13.4 Toggle y layout

Reemplazar la barra de filtros por un bloque que muestre filtros solo en la vista lista:

```tsx
<div className="flex flex-col gap-3">
    <div className="flex justify-end">
        <SegmentedControl
            ariaLabel="Vista del progreso"
            value={vista}
            onChange={setVista}
            options={[
                { value: 'lista', label: 'Vista lista' },
                { value: 'correlativas', label: 'Vista correlativas' },
            ]}
        />
    </div>

    {vista === 'lista' ? (
        <>
            <div className="flex flex-col sm:flex-row justify-between gap-4">
                <FiltroEstado filtroEstado={filtroEstado} setFiltroEstado={setFiltroEstado} />
                <FiltroBusqueda busqueda={busqueda} setBusqueda={setBusqueda} />
            </div>

            <ProgresoTree
                progresos={progresos}
                onSave={actualizar}
                isSaving={isSaving}
                carreraId={carreraActiva?.carrera?.carreraId}
                progresoMap={progresoMap}
            />
        </>
    ) : (
        <Card className="overflow-hidden">
            {cargandoPlan ? (
                <div className="p-6">
                    <Skeleton className="h-64 w-full" />
                </div>
            ) : errorPlan ? (
                <QueryError error={errorPlan} onRetry={() => refetchPlan()} />
            ) : (
                <MapaCorrelativas
                    materias={planEstudios?.materias ?? []}
                    onMateriaClick={(materia) => setMateriaDetalle(materia)}
                    onEditarProgreso={
                        carreraInactiva
                            ? undefined
                            : (nodo) => {
                                  const progreso = progresoPorMateria.get(nodo.materiaId);
                                  if (progreso) setProgresoEditar(progreso);
                              }
                    }
                />
            )}
        </Card>
    )}
</div>
```

> En la vista correlativas los filtros de estado/búsqueda **no aplican**: el grafo muestra el plan
> completo para que se entienda el recorrido. Si se quiere evitar dudas, agregar un texto auxiliar:
> “Los filtros se aplican a la vista lista”.

### 13.5 Modales en Progreso

```tsx
const [materiaDetalle, setMateriaDetalle] = useState<any>(null);
const [progresoEditar, setProgresoEditar] = useState<Progreso | null>(null);

// ...

<MateriaDetailModal
    isOpen={!!materiaDetalle}
    onClose={() => setMateriaDetalle(null)}
    materia={materiaDetalle}
/>

<EditarProgresoModal
    isOpen={!!progresoEditar}
    onClose={() => setProgresoEditar(null)}
    materiaNombre={progresoEditar?.materia.nombre ?? ''}
    estadoActual={progresoEditar?.estado.nombre ?? 'Pendiente'}
    notaActual={progresoEditar?.nota ?? null}
    tipoActual={progresoEditar?.tipoAprobacion ?? null}
    onSave={(data) => {
        if (progresoEditar) actualizar(progresoEditar.progresoId, data);
    }}
    isSaving={isSaving}
/>
```

### 13.6 Carrera inactiva

Mantener el aviso actual. La vista correlativas se puede renderizar en modo **solo lectura**
(sin lápiz) para que el usuario igual pueda visualizar su recorrido:

- `onEditarProgreso={undefined}` si `carreraInactiva`.
- Click en card sigue abriendo `MateriaDetailModal`.

### 13.7 Loading y error

- `ProgresoSkeleton` actual se mantiene para la carga de progreso.
- La carga del plan en la vista correlativas usa un `Skeleton` dentro de la card.
- Error del plan: `QueryError` con `refetchPlan`.

---

## 14. Estilos (`index.css`)

Agregar dentro de `@layer components`:

```css
/* ---------- Mapa de correlativas ---------- */
.mapa-nodo {
    @apply flex flex-col rounded-card border p-3 text-left
        transition-all duration-150
        focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-primary
        focus-visible:ring-offset-2 focus-visible:ring-offset-bg-page;
}

.mapa-nodo--completada {
    @apply border-status-success/50 bg-status-success/[0.07]
        shadow-[0_0_0_1px_rgba(16,185,129,0.20),0_0_18px_-6px_rgba(16,185,129,0.55)];
}
.mapa-nodo--completada:hover {
    @apply border-status-success/80;
}

.mapa-nodo--proceso {
    @apply border-status-warning/50 bg-status-warning/[0.07]
        shadow-[0_0_0_1px_rgba(245,158,11,0.20),0_0_18px_-6px_rgba(245,158,11,0.55)];
}
.mapa-nodo--proceso:hover {
    @apply border-status-warning/80;
}

.mapa-nodo--pendiente {
    @apply border-status-danger/40 bg-status-danger/[0.05]
        shadow-[0_0_0_1px_rgba(239,68,68,0.15),0_0_16px_-8px_rgba(239,68,68,0.45)];
}
.mapa-nodo--pendiente:hover {
    @apply border-status-danger/70;
}

.mapa-arista {
    @apply fill-none stroke-accent-primary/35 transition-opacity duration-150;
}
```

**Justificación de colores:**

- Se reutilizan los tokens `status-success`, `status-warning` y `status-danger` para mantener
  coherencia con `StatusBadge` (Completada verde, En Proceso ámbar, Pendiente rojo).
- El glow es sutil (baja opacidad y `blur` amplio) para “iluminar” el recuadro sin saturar.
- Las flechas quedan en `accent-primary` para no competir con el estado de los nodos.

**Alternativa:** si se prefiere que “Pendiente” no sea rojo, usar `border-hairline` +
`bg-bg-surface-secondary` para ese estado y dejar el rojo solo para errores. La especificación
por defecto sigue la convención actual de la app.

---

## 15. Interacciones y accesibilidad

| Acción | Comportamiento |
|---|---|
| Click en card | Abre `MateriaDetailModal` |
| Click en lápiz (Progreso) | Abre `EditarProgresoModal` con el estado actual |
| Hover en card | Resalta la card y sus aristas conectadas (opcional) |
| Drag con mouse/touch | Desplaza el lienzo en X e Y |
| Rueda del mouse | Scroll vertical nativo |
| Teclado | Tab recorre cards; Enter/Espacio abre detalle; flechas del teclado sobre el contenedor pueden desplazar 80px (opcional) |
| Foco visible | `focus-visible:ring-2` en cada card |
| Lectores de pantalla | `aria-label` por card, `aria-hidden` en SVG, `role="tablist"` en el toggle |
| Leyenda | Siempre visible fuera del área de scroll |

**Prevención de clicks accidentales:** el `ref` `arrastre.current.movido` evita abrir el modal
cuando el usuario arrastró el lienzo y soltó sobre una card.

**Reduced motion:** si se agregan animaciones de entrada o transiciones de glow, respetar
`@media (prefers-reduced-motion: reduce)` (Tailwind: `motion-reduce:transition-none`).

---

## 16. Casos borde

| Caso | Comportamiento esperado |
|---|---|
| Plan sin materias | `MapaCorrelativas` muestra un mensaje “No hay materias para mostrar” (o se usa el mensaje vacío existente de la página) |
| Plan con materias pero sin correlativas | Se renderizan las columnas y cards; `aristas.length === 0`; leyenda “0 correlativas” |
| Materia sin correlativas ni dependientes | Nodo aislado, ubicado en su columna por `orden` |
| Correlativa que apunta a una materia fuera del plan | Arista omitida; `faltantes++`; chip de advertencia en la leyenda |
| Correlativa duplicada en datos | Deduplicada por `desde->hasta` |
| Auto-correlativa (`desde === hasta`) | Ignorada |
| Ciclo de correlativas | Imposible por validación del backend (requisito siempre en columna anterior). El layout por columnas no usa DFS, así que no hay riesgo de recursión infinita |
| Arista en la misma columna (dato inválido) | `pathArista` la curva por abajo en lugar de romper |
| Muchas materias (plan grande) | Scroll horizontal/vertical; `useMemo` evita recalcular en cada render; no se virtualiza |
| Carrera inactiva en Progreso | Grafo visible en modo lectura, sin lápiz de edición |
| Usuario no inscripto viendo el plan | Se muestra su progreso compartido (mismo comportamiento actual del plan) |
| Error al cargar el plan en Progreso | `QueryError` inline con reintento |
| Dos mapas en la misma página | IDs de `<marker>` únicos vía `useId()` |

---

## 17. Performance

- `construirGrafo` y `calcularLayout` son O(V + E + V log V) y se memoizan con `useMemo`.
- El layout no depende del scroll ni del hover, por lo que no se recalcula al interactuar.
- Las aristas se renderizan como `<path>` SVG; un plan de ~60 materias y ~80 correlativas genera
  ~80 paths, muy por debajo de cualquier límite problemático.
- Se usa un `ResizeObserver` acotado a los nodos para medir la altura real de cada card (los nombres largos envuelven y aumentan la altura) y recalcular el layout; las alturas no medidas usan `MAPA.CARD_H` (`104px`) como mínimo.
- Evitar `materias.find()` dentro del map de nodos: construir un `Map<number, MateriaPlanEstudios>`
  con `useMemo`.

---

## 18. Pruebas de verificación

No hay infraestructura de tests de frontend en el proyecto (solo `npm run build` y `npm run lint`).
La verificación es manual + build/lint.

| Escenario | Resultado esperado |
|---|---|
| `/carreras/:id` con plan cargado | Aparece “Vista correlativas” en el toggle |
| Cambiar a “Vista correlativas” | Se ve el grafo con columnas por año/cuatrimestre |
| Plan con correlativas encadenadas | Flechas de izquierda a derecha siguiendo el orden real |
| Materia Completada | Recuadro verde con glow y badge/dot verde |
| Materia En Proceso | Recuadro ámbar con glow |
| Materia Pendiente | Recuadro rojo con glow |
| Click en materia | Abre `MateriaDetailModal` con correlativas y estados |
| Drag horizontal | El lienzo se desplaza; no se abre ningún modal al soltar |
| Plan grande | Scroll horizontal y vertical; última columna alcanzable |
| Plan sin correlativas | No hay flechas; no hay errores |
| Correlativa fuera del plan | Chip de advertencia; el resto se ve normal |
| `/progreso` vista lista | Comportamiento actual sin cambios |
| `/progreso` vista correlativas | Grafo con los estados reales del usuario |
| Editar desde el grafo | Abre `EditarProgresoModal`; al guardar, se actualizan lista y grafo |
| Carrera inactiva | Grafo en solo lectura, sin lápiz |
| Cambiar de carrera activa | El grafo se actualiza a la carrera seleccionada |
| Persistencia de vista | Al recargar, se mantiene la última vista elegida (si se usa `useLocalStorage`) |

### Comandos

```bash
cd frontend && npm run lint
cd frontend && npm run build
```

> No se requieren tests ni build de backend porque no hay cambios en `backend/`.

---

## 19. Orden de implementación sugerido

| Paso | Tarea | Archivo |
|---|---|---|
| 1 | Crear tipos del grafo | `frontend/src/types/correlativas.types.ts` |
| 2 | Crear utilidades `construirGrafo`, `calcularLayout`, `pathArista` | `frontend/src/utils/grafoCorrelativas.ts` |
| 3 | Agregar clases CSS de nodos/aristas | `frontend/src/index.css` |
| 4 | Crear `SegmentedControl` | `frontend/src/components/ui/SegmentedControl.tsx` |
| 5 | Crear `NodoMateriaMapa` | `frontend/src/components/correlativas/NodoMateriaMapa.tsx` |
| 6 | Crear `LeyendaMapaCorrelativas` | `frontend/src/components/correlativas/LeyendaMapaCorrelativas.tsx` |
| 7 | Crear `MapaCorrelativas` (scroll, drag, SVG, nodos) | `frontend/src/components/correlativas/MapaCorrelativas.tsx` |
| 8 | Integrar tercera vista en el detalle del plan | `frontend/src/pages/CarreraDetailPage.tsx` |
| 9 | Exponer `progresosTodos` y `enabled` en hooks | `frontend/src/hooks/useProgreso.ts`, `frontend/src/hooks/usePlanEstudios.ts` |
| 10 | Integrar vista alternativa en Progreso + modales | `frontend/src/pages/ProgresoPage.tsx` |
| 11 | Verificar lint, build y checklist manual | `frontend/` |

---

## 20. Archivos afectados (resumen)

| Archivo | Acción |
|---|---|
| `frontend/src/types/correlativas.types.ts` | **Nuevo** |
| `frontend/src/utils/grafoCorrelativas.ts` | **Nuevo** |
| `frontend/src/components/ui/SegmentedControl.tsx` | **Nuevo** |
| `frontend/src/components/correlativas/MapaCorrelativas.tsx` | **Nuevo** |
| `frontend/src/components/correlativas/NodoMateriaMapa.tsx` | **Nuevo** |
| `frontend/src/components/correlativas/LeyendaMapaCorrelativas.tsx` | **Nuevo** |
| `frontend/src/index.css` | **Editar** (clases `.mapa-nodo*`, `.mapa-arista`) |
| `frontend/src/pages/CarreraDetailPage.tsx` | **Editar** (tercera vista + toggle) |
| `frontend/src/pages/ProgresoPage.tsx` | **Editar** (vista alternativa + modales) |
| `frontend/src/hooks/usePlanEstudios.ts` | **Editar** (parámetro `enabled`, opcional) |
| `frontend/src/hooks/useProgreso.ts` | **Editar** (`progresosTodos`) |
| `backend/**` | **Sin cambios** |

---

## 21. Mejoras opcionales (post-implementación)

- **Zoom / ajustar al ancho:** controles `− 100% +` y “Ajustar” con `transform: scale()` sobre el
  lienzo, ajustando el tamaño del wrapper para conservar el scroll.
- **Búsqueda con resaltado:** input que atenúa nodos no coincidentes y resalta coincidencias.
- **Filtro por año:** botones para colapsar/atenuar años enteros.
- **Colorear aristas según estado del requisito:** verde si la correlativa está completada, gris si
  no; ayuda a ver el “camino recorrido”.
- **Marcar materias disponibles para cursar:** aquellas Pendientes con todas sus correlativas
  Completadas, con un anillo `accent-cyan`.
- **Minimapa** para planes muy grandes.
- **Exportar como PNG/SVG** del grafo.
- **Persistir la vista** por página (ya contemplado con `useLocalStorage`).

---

## 22. Criterios de aceptación

1. `/carreras/:id` ofrece `Vista árbol`, `Vista tabla` y `Vista correlativas`.
2. `/progreso` ofrece `Vista lista` y `Vista correlativas`.
3. El grafo muestra **todas** las materias del plan exactamente una vez.
4. Cada correlativa se representa con **una flecha** desde el requisito hacia la dependiente.
5. Las columnas respetan el recorrido `Año → Cuatrimestre` de izquierda a derecha.
6. Los recuadros se iluminan según `Completada`, `En Proceso` o `Pendiente`, con leyenda.
7. Click en materia abre su detalle; en Progreso se puede editar el estado desde el grafo.
8. El drag-to-scroll funciona y no dispara clicks accidentales.
9. Planes sin correlativas, con correlativas faltantes y con muchas materias no rompen la vista.
10. `npm run lint` y `npm run build` pasan sin errores en `frontend/`.
11. Cada card con al menos una correlativa ofrece Focus de materia + vecinos directos; las aisladas no muestran el botón y el Focus se puede desactivar volviendo a pulsarlo. Ver secciones 23–25 para los criterios finales de layout, enrutado y Focus.

---

## 23. Correcciones de UI aplicadas

1. **Altura dinámica de cards:** `NodoMateriaMapa` ya no fija `height` ni usa `line-clamp-2`; el nombre se muestra completo con `break-words` y la altura mínima es `104px`. `MapaCorrelativas` mide cada `[data-mapa-nodo]` con `ResizeObserver` y pasa las alturas reales a `calcularLayout(grafo, alturas)`. `MAPA.ROW_GAP` ahora es `36`.
2. **Color de nota:** el chip usa los mismos umbrales que `MateriaProgresoRow`: `>= 9` → `nota-alta`, `>= 7` → `nota-media`, resto → `nota-baja`.
3. **Nota oculta en detalle del plan:** `MapaCorrelativas` recibe `mostrarNota` (por defecto `false`) y `NodoMateriaMapa` solo renderiza la nota si `mostrarNota` es verdadero. `CarreraDetailPage` no la muestra ni en el grafo ni en `MateriaDetailModal`; `ProgresoPage` pasa `mostrarNota`.
4. **Flechas sin converger:** `pathArista` acepta `yDesde`/`yHasta` opcionales. `MapaCorrelativas` distribuye los puntos de salida y entrada a lo largo del borde de cada card, ordenados por la posición vertical del nodo vecino.
5. **Separación vertical:** `ROW_GAP` aumentado de `20` a `36`.

---

## 24. Enrutado de aristas largas con gaps variables

Las aristas que cruzan columnas intermedias ya no usan una curva que atraviesa cards: se enrutan de forma ortogonal con esquinas redondeadas por los huecos verticales entre cards.

- `calcularLayout` asigna cada arista larga a un hueco de cada columna intermedia (`0` = arriba, `n` = abajo, `1..n-1` = entre cards) según la `y` ideal interpolada entre origen y destino.
- La altura de cada hueco es variable: `min = ROW_GAP`, `(cantidadDeAristas + 1) * LANE_SPACING`; los huecos externos solo ocupan espacio si tienen aristas. `LANE_SPACING = 16`.
- Las aristas que comparten un hueco se ordenan por `idealY` y reciben un carril distinto dentro del hueco (`carriles` en `LayoutMapa`).
- `calcularRutas` construye el path SVG: segmentos horizontales por los carriles, transiciones verticales dentro del espacio entre columnas (`COL_GAP`) y curvas `Q` de radio 14 en las esquinas. Todas las aristas hacia adelante (tanto adyacentes como largas) usan el mismo formato ortogonal redondeado; `pathArista` queda solo como fallback para datos fuera de orden.
- El layout, los gaps y las rutas se recalculan cuando `ResizeObserver` actualiza las alturas reales de las cards.

---

## 25. Botón Focus en las cards

Cada card tiene un botón `Focus` (ícono `focus`) junto al de edición. Al activarlo:

- Se conserva la materia enfocada y únicamente sus **vecinos directos** por correlativas (aristas entrantes y salientes, 1 salto); no se hace cierre transitivo, por lo que materias conectadas solo mediante cadenas largas no aparecen.
- El grafo visible es el subgrafo inducido por esas materias y sus flechas; las columnas sin materias visibles se eliminan y el layout se compacta. Las cards sin ninguna flecha (vértices aislados) no muestran botón Focus, de modo que el grafo enfocado siempre es conexo y sin vértices aislados.
- La card enfocada queda resaltada con `ring-accent-primary` y el botón con `aria-pressed`; volver a pulsarlo quita el focus y muestra el grafo completo.
- La leyenda muestra `X de Y materias` mientras hay focus activo. El botón ya no está en la leyenda: vive en cada card.

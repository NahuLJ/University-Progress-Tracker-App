# Rediseño UI/UX por página: «expediente académico vivo»

> **Estado:** **F0–F5** implementadas; cierre de brechas **W1–W9** completado (2026-12-30) y verificado con `npm run lint`/`npm run build` y QA manual cross-viewport validado y confirmado por el usuario (360/640/1024/1440, zoom 200 %, teclado, lectores de pantalla y flujos de regresión); ver [`plan-cierre-rediseno-ui-ux.md`](./plan-cierre-rediseno-ui-ux.md).
> **Alcance:** frontend y documentación. No requiere cambios de API ni de base de datos; los datos adicionales opcionales se detallan en la sección 10.
> **Base de la revisión:** `frontend/src`, `frontend/tailwind.config.ts`, `frontend/src/index.css`, `frontend/index.html` y la documentación existente de UI en `docs/`.

---

## 1. Resumen ejecutivo

La aplicación tiene una base sólida: tokens centralizados, componentes accesibles, foco visible, modales con focus trap, skeletons, estados vacíos y respeto por `prefers-reduced-motion`. El problema no es la prolijidad, sino la identidad y la jerarquía:

- Hoy se lee como un **dashboard SaaS oscuro genérico** (Inter + JetBrains Mono, indigo/cian, cards de 12 px, labels de 11 px en mayúsculas) y no como la herramienta personal de un estudiante.
- El **dashboard muestra analítica**, pero no responde primero la pregunta importante: «¿qué puedo cursar ahora?».
- El color **castiga lo pendiente**: casi todo el plan de estudios aparece en rojo, como si fuera un error.
- Varias páginas densas **no se adaptan al móvil** (grillas fijas de 12 columnas, checkbox de 24 px, calendario con panel lateral fijo).
- Hay problemas de sistema que se repiten en todas las páginas: padding duplicado en `Card`, acción principal compitiendo con acciones destructivas, navegación que pierde el ítem activo en rutas de detalle, falta de ancho máximo y ausencia de un patrón único de encabezado.

La propuesta es una **evolución, no un rediseño total**. La dirección visual elegida es **«expediente académico vivo»**: la secuencia del plan (años, cuatrimestres, correlativas) es el motivo central y la firma visual de la app.

---

## 2. Objetivo y alcance

### 2.1 Objetivo

Definir un sistema visual y una experiencia por página que:

1. Ponga la acción académica concreta por delante de la analítica decorativa.
2. Unifique tokens, tipografía, componentes y microcopy.
3. Haga usables todas las páginas en escritorio y móvil.
4. Refuerce la identidad del producto con una dirección visual propia, sin romper los flujos existentes.

### 2.2 Alcance

Incluye:

- Tokens de color, tipografía, espaciado, radios, foco y movimiento.
- Componentes base y patrones de interacción.
- Rediseño de las páginas existentes y de sus componentes asociados.
- Reglas responsive y de accesibilidad.
- Plan de implementación por fases y criterios de aceptación.

No incluye:

- Cambios de lógica de negocio, validaciones de backend o modelo de datos.
- Roles y permisos reales (la visibilidad de Admin depende de `RolesGuard`; ver sección 10).
- Nuevos módulos funcionales.

---

## 3. Diagnóstico

### 3.1 Lo que se conserva

- Arquitectura de componentes y hooks actual.
- Paleta oscura como base, pero recalibrada.
- Estados de materia: Completada, En Proceso, Pendiente y Completada en período.
- Vistas de árbol, tabla y correlativas.
- Patrones accesibles existentes: `Modal` con focus trap, `Accordion` con `inert`, `SegmentedControl` con teclado, `BackButton` con destino explícito, `Skip link` y bloqueo de scroll en overlays.
- Respeto por `prefers-reduced-motion`.

### 3.2 Problemas principales

| ID | Problema | Evidencia actual | Impacto |
|---|---|---|---|
| P-01 | El dashboard prioriza gráficos antes que la acción | 4 stat cards + barra de progreso + 4 bloques de gráficos; «Materias disponibles» es la cuarta métrica | El estudiante no ve qué hacer primero |
| P-02 | Pendiente comunica error | `StatusBadge`, `MateriaProgresoRow`, `Charts`, `mapa-nodo--pendiente` y `ActividadCreditoRow` usan rojo para Pendiente | La mayor parte del plan se ve «en falta» |
| P-03 | Contraste insuficiente en texto pequeño | `text-text-muted` `#64748b` sobre `#111520` = 3,83:1; sobre `#0a0c12` = 4,11:1; `accent-primary` `#6366f1` como texto = 4,08:1; blanco sobre `#6366f1` = 4,47:1 | Falla WCAG AA en textos de 11–12 px |
| P-04 | Labels de 11 px en mayúsculas por todos lados | `.label` se usa en métricas, encabezados de tablas, filtros y descripciones | Fatiga visual y menor legibilidad |
| P-05 | Hover falso en cards no interactivas | `Charts`, `CreditosResumenCard`, `CategoriaCreditosCard`, `SistemaCreditosCard` cambian el fondo al hover | Sugiere clic donde no ocurre nada |
| P-06 | Animación excesiva y repetida | Gráficos con `animationDuration` de 900–1200 ms + `animate-fade-in` en cada montaje | Ruido y reanimación al volver a una página |
| P-07 | `Card` duplica padding | `Card` agrega `p-4` interior y varias páginas usan `<Card className="p-6">` (Admin, edición de materia/carrera) | 40 px de inset, espaciados inconsistentes |
| P-08 | La navegación pierde el ítem activo en detalles | `NavLink` de `/planificaciones` no coincide con `/planificacion/:id`; `/trayectorias` no coincide con `/trayectoria/:id` | Desorientación en el sidebar |
| P-09 | No hay ancho máximo de contenido | `MainLayout` no limita el ancho de `main` | Cards y gráficos deformados en monitores anchos |
| P-10 | Acciones destructivas con demasiado peso | `PlanificacionPage` muestra Guardar, Editar, Eliminar, Excepción y Continuar en la misma fila; `CarreraDetailPage` muestra Desinscribirse y Eliminar junto a la acción principal | Riesgo de error y ruido visual |
| P-11 | Tablas y grillas fijas en móvil | `ProgresoGrid`, `ProgresoTree`, `MateriaProgresoRow`, `PlanEstudiosTabla` usan grilla de 12 columnas; `CalendarioSemanal` reserva 288 px al panel lateral y 600 px al calendario; `TrayectoriaPage` usa árbol horizontal con `overflow: hidden` en `body` | Vistas clave inutilizables en pantallas chicas |
| P-12 | Objetivos táctiles chicos | Botones de 24–32 px (`ActividadCreditoRow`, iconos de `MateriaProgresoRow`, acciones de `UsuarioDetailPage`) | Difícil de tocar y de enfocar con teclado |
| P-13 | Colores fuera de tokens | `text-slate-400`, `text-white`, `bg-slate-600` en `MateriaDetailPage`, `UsuarioDetailPage`, `Badge`, `StatusBadge`, `ActividadCreditoRow`, `CarreraSelector`, `CorrelativasEditor` | Se rompe la consistencia y el contraste |
| P-14 | Marca y fuentes inconsistentes | `<title>Uni-Tracker</title>` vs. «Seguimiento Universitario»; Google Fonts cargado por red en un ejecutable de escritorio | Identidad difusa y riesgo offline |
| P-15 | Encabezados de página ad-hoc | Cada página repite su `<h1>` con tamaños distintos (`text-lg`, `text-2xl`, `font-bold`); `CarrerasPage` usa `text-lg` | Jerarquía visual despareja |
| P-16 | No existe menú de acciones secundarias | Se usan filas de botones o iconos sueltos | No hay lugar limpio para acciones poco frecuentes o destructivas |
| P-17 | Accesibilidad de controles | Checkbox de créditos sin nombre accesible claro (solo `title`), acciones icon-only sin etiqueta visible en móvil | Lectores de pantalla y usuarios táctiles pierden contexto |

---

## 4. Dirección visual: «expediente académico vivo»

### 4.1 Concepto

La interfaz debe sentirse como un **expediente académico personal**, no como un panel de analítica. El motivo central es la **secuencia del plan**: año, cuatrimestre, materia, estado y nota. Ese «renglón de expediente» se reutiliza en Progreso, en el plan de estudios, en el dashboard y en la búsqueda.

Principios:

1. **La acción antes que el gráfico.** Cada página debe empezar por lo que el usuario puede hacer o decidir.
2. **Estructura que informa.** Las franjas de año/cuatrimestre, los conectores de correlativas y los renglones de materias codifican información real; no se usan números ni líneas decorativas.
3. **Una sola osadía visual.** El plan como columna vertebral. Todo lo demás (fondos, sombras, tipografía, movimiento) queda callado.
4. **Calma y densidad.** Más información útil por pantalla, pero con jerarquía clara y sin saturar de colores ni animaciones.
5. **Estados neutros para lo normal.** Lo pendiente no es un error.

### 4.2 Paleta propuesta

Se mantiene la base oscura, pero con un fondo tinta más profundo y un texto papel ligeramente cálido. El acento indigo se reserva para interacción y foco; el cian deja de ser un segundo acento decorativo.

| Token | Valor actual | Valor propuesto | Uso |
|---|---|---|---|
| `bg-page` | `#0a0c12` | `#0B0E14` | Fondo general |
| `bg-surface` | `#111520` | `#141B26` | Cards y superficies primarias |
| `bg-surface-secondary` | `#1a1f2e` | `#1C2533` | Inputs, encabezados de tabla, hover |
| `bg-sidebar` | `#0d0f18` | `#0E131C` | Sidebar |
| `text-default` | `#e2e8f0` | `#ECE9E2` | Texto principal |
| `text-subtle` | `#94a3b8` | `#B4BECC` | Texto secundario |
| `text-muted` | `#64748b` | `#8492A6` | Metadatos; 5,47:1 sobre surface y 4,88:1 sobre surface-secondary |
| `accent-primary` | `#6366f1` | `#4F46E5` | Rellenos de botones y controles |
| `accent-text` (nuevo) | — | `#A5B4FC` | Texto/íconos de acento; 8,67:1 sobre surface |
| `accent-hover` | — | `#4338CA` | Hover de botón primario; blanco encima = 7,90:1 |
| `accent-cyan` | `#22d3ee` | Se elimina como acento general | Solo si se necesita un dato puntual; no compite con el indigo |

Estados semánticos:

| Estado | Color | Uso |
|---|---|---|
| Aprobada / completada | `#34D399` | Materias aprobadas, actividades completas, confirmaciones |
| En proceso | `#FBBF24` | Cursando actualmente, advertencias suaves |
| Planificada / en período | `#38BDF8` | Materia planificada o completada en período |
| Pendiente | `#8B97A8` | Materia aún no cursada; estado normal, no error |
| Error / destructivo | `#F87171` | Errores, validaciones, acciones destructivas |
| Bloqueada / no disponible | `#64748B` con icono de candado y texto | Requisito no cumplido; nunca solo color |

Reglas:

- El color de estado siempre se acompaña de texto o icono.
- `#ef4444` deja de usarse para «Pendiente».
- Los rellenos de estado usan 12–15 % de opacidad; los bordes, 35–45 %.
- El fondo de un nodo del mapa no lleva glow neón; el estado se comunica con borde + etiqueta.

### 4.3 Tipografía

Se reemplaza la pareja Inter + JetBrains Mono por la familia **IBM Plex**, que tiene un tono académico-técnico y cubre interfaz, datos y títulos:

| Rol | Fuente | Escala | Uso |
|---|---|---|---|
| Título de página | `IBM Plex Serif` | 30–32 px / 1.2, semibold | `PageHeader`; en detalles compactos, 26–28 px |
| Sección | `IBM Plex Sans` | 20 px / 1.3, semibold | Títulos de sección y bloques principales |
| Card | `IBM Plex Sans` | 15 px / 1.4, semibold | Encabezados de card |
| Cuerpo | `IBM Plex Sans` | 14 px / 1.55 | Texto general y descripciones |
| Secundario | `IBM Plex Sans` | 13 px / 1.45 | Ayudas, subtextos, tablas compactas |
| Metadata | `IBM Plex Sans` o Mono | 12 px / 1.4 | Fechas, códigos, estados, labels |
| Label | `IBM Plex Mono` | 12 px, mayúsculas, tracking `0.08em` | Solo códigos, cifras y encabezados de columna; nunca párrafos |
| Datos / cifras | `IBM Plex Mono` | Según contexto, `tabular-nums` | Notas, créditos, porcentajes, contadores |

Reglas:

- Mínimo absoluto de texto: **12 px**. Se elimina el uso masivo de 11 px.
- Títulos y cuerpo en sentence case («Progreso académico», «Créditos por actividades», «Materias aprobadas»).
- Máximo de 80 caracteres por línea en descripciones; usar `max-w-prose`.
- Las fuentes se **empaquetan localmente** (subconjunto latino) en `frontend/src/assets/fonts` o equivalente; no depender de Google Fonts en runtime. Actualizar `index.html` y `tailwind.config.ts`.
- La carga de fuentes no debe bloquear el primer render: `font-display: swap`.

### 4.4 Layout, espaciado y radios

- **Contenedor:** `PageContainer` con `max-w-[1320px]`, centrado y padding horizontal `16 / 24 / 32 px` según breakpoint. Variante `bleed` para árbol, mapa y calendario.
- **Ritmo vertical:** 24 px entre secciones, 32 px entre bloques mayores.
- **Padding de card:** 20 px (`p-5`) estándar; 16 px en cards compactas; 24 px en cards destacadas.
- **Radios:** card `10px`, control `6px`, badge `4px`, avatar/pill completo. No usar el mismo radio en todo.
- **Ancho de lectura:** descripciones y textos de ayuda limitados con `max-w-prose`.
- **Encabezado:** `PageHeader` único, alineado a la izquierda; acciones a la derecha en escritorio y debajo a lo ancho en móvil.

### 4.5 Foco, movimiento y estados

- **Foco:** un solo estilo global: `outline` o `ring` de **2 px** con `offset` de 2 px en todos los interactivos. Se elimina el `ring-1`.
- **Hover:** solo en elementos realmente interactivos. Transiciones de 120–150 ms.
- **Movimiento:** una única entrada suave por carga de página como máximo; los gráficos animan una vez por sesión y no al revisitir. Nada de animaciones de 1200 ms.
- **Reduced motion:** se mantiene la regla global actual.
- **Estados:** hover, active, focus-visible, disabled, loading y error definidos por componente; disabled nunca depende solo de opacidad baja sin explicación.

### 4.6 Voz y microcopy

- Sentence case en títulos, botones y etiquetas («Iniciar sesión», «Guardar planificación», «Crear trayectoria»).
- Verbos concretos; el botón dice exactamente lo que hace y el resultado usa el mismo verbo («Guardar cambios» → «Cambios guardados»).
- Errores sin disculpas: qué pasó y cómo resolverlo.
- Vacíos con una acción siguiente, no solo un mensaje.
- Unificar la marca: usar **«Seguimiento Universitario»** en interfaz, `<title>`, login y metadatos; retirar «Uni-Tracker». El sidebar colapsado muestra un monograma (`SU` o isotipo).

---

## 5. Componentes del sistema

| Componente | Estado | Responsabilidad |
|---|---|---|
| `PageContainer` | Nuevo | Ancho máximo, padding responsive, variante `bleed` |
| `PageHeader` | Nuevo | Back/breadcrumb opcional, título, descripción corta, meta (carrera, período), acción primaria y `DropdownMenu` de secundarias; apilado en móvil |
| `Breadcrumb` | Nuevo | Reemplaza textos `Admin > ...`; `nav aria-label="Migas de pan"` |
| `Card` / `CardHeader` / `CardBody` / `CardFooter` | Refactor | Padding explícito; cards enlazadas mediante `to` y sin hover por defecto para superficies informativas |
| `Button` | Unificar | Una sola fuente de verdad; tamaños en escritorio (`sm:`) `sm` 32 px, `md` 36 px, `lg` 44 px; en móvil los tres usan mínimo táctil 44 px; focus ring 2 px con offset 2 px; CTA principal puede ser `w-full` en móvil cuando corresponde |
| `DropdownMenu` | Nuevo | Acciones secundarias y destructivas; teclado (flechas, Enter, Escape), cierre por clic externo, `aria-haspopup` |
| `StatusBadge` / `StatusDot` | Refactor | Nueva semántica de colores; texto + icono; nunca rojo para pendiente |
| `SubjectRow` | Nuevo | Renglón de expediente reutilizable: orden, código, nombre, créditos, estado, nota, tipo y acciones; desktop tabla, móvil ficha |
| `DataTable` / patrón responsive | Nuevo (W6) | Componente compartido `frontend/src/components/ui/DataTable.tsx`: `role="table"` + `aria-label`, `rowgroup`/`row`/`columnheader`/`cell`, encabezado `sticky top-0` en `lg+`, filas con hover, columna de acciones al final (`DropdownMenu`) y conversión a ficha apilada en móvil vía `renderMobileCard`; estado vacío con `EmptyState` vía `emptyState`; adoptado en Admin (Carreras, Materias, Usuarios, Categorías y Actividades de Créditos) |
| `Metric` | Nuevo | Cifra + label + subtexto, sin cajas de icono repetidas; variante serif para cifras-hito |
| `ProgressBar` | Refactor | Tokens de color; `aria-label` obligatorio; sin gradiente salvo uso puntual justificado |
| `EmptyState` | Refactor | Sin `rounded-xl` decorativo; título, descripción y acción; variante compacta |
| `Toolbar` | Nuevo (W6) | Componente compartido `frontend/src/components/ui/Toolbar.tsx`: `Toolbar` (título/subtítulo, `actions` y `children`) + `ToolbarSearch` (input `type="search"` con icono y `aria-label`); agrupación responsive de búsqueda, filtros y CTA en la misma zona, apilada en móvil y con `flex-wrap` desde `sm`; adoptado en Admin (Carreras, Materias, Usuarios, Categorías y Actividades de Créditos) |
| `Tabs` vs. `SegmentedControl` | Convención | `Tabs` subrayado para secciones de página (Admin); `SegmentedControl` para modos, vistas y filtros (Árbol / Tabla / Correlativas, período / trayectoria) |
| `Modal` | Refactor (W7) | Se conserva la accesibilidad (focus trap, Escape, restauración de foco, scroll lock); en `<640 px` ocupa toda la pantalla (`h-[100dvh]`, `rounded-none`) con scroll interno y header sticky; el foco inicial va al primer control del cuerpo (`data-modal-body`) y no al botón «Cerrar modal» |
| `ConfirmDialog` | Nuevo (W7) | Diálogo de confirmación reutilizable (`components/ui/ConfirmDialog.tsx`) sobre `Modal`: título, descripción, cancelar ghost y confirmar con variante (`danger`/`warning`/`primary`) y estado de carga; usado para cambios sin guardar y disponible para confirmaciones |
| `Snackbar` | Mantener/ajustar | `aria-live` para confirmaciones; tarjeta compacta con icono, texto y cierre táctil de 44 px, sin padding inferior/safe area interno; opción de «Deshacer» donde aplique |

---

## 6. Correcciones transversales

Estas correcciones aplican a todas las páginas y deben resolverse antes de los rediseños individuales.

### 6.1 Tokens y contraste

- Actualizar `tailwind.config.ts` e `index.css` con la paleta de la sección 4.2.
- Reemplazar todos los `text-slate-*`, `text-white`, `bg-slate-*` y colores hex sueltos por tokens.
- Verificar contraste mínimo 4,5:1 para texto normal y 3:1 para texto grande e iconos.
- `text-muted` solo sobre `bg-page`, `bg-surface` y `bg-surface-secondary`; nunca sobre imágenes o fondos translúcidos sin verificar.

### 6.2 Tipografía

- Cargar IBM Plex Sans, Serif y Mono localmente.
- Eliminar `.label` de 11 px; redefinir `.label` a 12 px y limitar su uso.
- Crear utilidades/clases de escala (`type-page-title`, `type-section-title`, `type-card-title`, `type-body`, `type-meta`) o componentes equivalentes.
- Quitar `font-bold` genérico de los `<h1>`; el peso y tamaño salen del sistema.

### 6.3 `Card`

- Quitar el `p-4` implícito del componente base.
- Exponer `padding` (`none`, `sm`, `md`, `lg`) y subcomponentes `CardHeader`, `CardBody`, `CardFooter`.
- `Card` solo aplica hover en enlaces mediante `to`; las superficies informativas no reciben hover. Los enlaces deben usar foco visible y semántica de navegación.
- Migrar `<Card className="p-6">` de `AdminPage`, `MateriaEditPage`, `CarreraEditPage`, `PlanEstudiosEditor`, `CorrelativasEditor` para eliminar el padding duplicado.

### 6.4 Navegación y shell

- Corregir el estado activo del sidebar con prefijos explícitos (`/planificacion/`, `/trayectoria/`, `/carreras/`, `/admin/`).
- Agrupar «Planificación» y «Trayectorias» en un único ítem «Planificación» (ver 7.7).
- Separar visualmente «Admin» del resto y, cuando exista rol, mostrarlo solo a administradores.
- Mostrar el nombre de la sección actual en la barra superior móvil en lugar del nombre del producto.
- `CarreraSelector`: etiqueta visible «Carrera activa» en escritorio; si hay cambios sin guardar en planificación, confirmar antes de cambiar de carrera (hoy se limpia el store sin aviso).
- Marca: `<title>Seguimiento Universitario</title>`, monograma en sidebar colapsado, favicon consistente.

### 6.5 Jerarquía de acciones

- Una sola acción primaria por pantalla.
- Acciones secundarias en `Button variant="outline"` o `ghost`.
- Acciones destructivas o poco frecuentes dentro de `DropdownMenu` con etiqueta completa y confirmación que explique el impacto.
- Nunca un botón destructivo al mismo nivel visual que la acción principal.
- Iconos solos solo cuando la acción es universal y siempre con `aria-label`, `title` y objetivo táctil de al menos 40×40 px.

### 6.6 Responsive

- Ninguna página debe generar scroll horizontal del documento a 360 px; el scroll horizontal solo se permite dentro de un componente acotado (mapa, calendario) y con indicador visible.
- Breakpoint de tablas densas: usar **`xl` (≥1280 px)** para tablas con encabezado semántico (`SubjectRow`/`ProgresoTableHeader` y `PlanEstudiosTabla`); por debajo de `xl` pasan a fichas apiladas. Usar `lg` para grillas de cards y layouts generales. En Admin, el patrón `DataTable` convierte filas a fichas en móvil.
- Objetivos táctiles mínimos: 40×40 px en escritorio, 44×44 px en móvil.
- Acciones que hoy aparecen solo con hover deben ser visibles o accesibles por menú en táctil.
- Reemplazar `min-h-screen`/`h-screen` por `min-h-dvh`/`h-dvh` donde corresponda.

### 6.7 Accesibilidad

- Checkbox de créditos: control real o `role="checkbox"` con `aria-checked`, nombre accesible y explicación del requisito.
- `ProgressBar`: agregar `aria-label` y texto asociado; no depender solo de la barra.
- Snackbars y guardado: `aria-live="polite"` cuando corresponda.
- Focus visible de 2 px en todos los interactivos; orden de tabulación lógico.
- En gráficos se mantiene la tabla `sr-only`; verificar que los colores de estado no sean el único canal.
- Formularios: `label` visible, `aria-describedby` para ayudas/errores, `autofocus` en el primer campo en login/registro.
- Probar zoom de texto al 200 % sin pérdida de contenido ni solapamientos.

---

## 7. Rediseño por página

Cada sección describe el estado actual, la propuesta y los criterios de aceptación específicos.

### 7.1 Dashboard (`DashboardPage`)

**Actual.** Cuatro stat cards iguales, barra de progreso general, pastel de estados, distribución de notas, progreso por año, créditos y «Mis carreras». «Materias disponibles» compite con métricas de solo lectura y los gráficos ocupan la mayor parte de la pantalla.

**Propuesta: «Tu próximo paso».**

1. **`PageHeader`** con carrera activa, año aproximado si está disponible y acción principal contextual («Registrar avance» → `/progreso`).
2. **Hero en dos columnas (2/3 + 1/3):**
   - Izquierda: **«Podés cursar ahora»**, lista completa de materias habilitadas (código, nombre y estado) derivada del plan de estudios con `usePlanEstudios`, y CTA para planificar o ir a Progreso. Si el plan aún no cargó, se muestra el contador `materiasDisponibles` (ver sección 10).
   - Derecha: **Créditos** separados en dos containers (cards) con cifra grande, barra y cuánto falta: **Créditos de materias** (`creditosObtenidos`/`creditosTotales` del plan) y **Créditos de actividades** (`creditosProgreso` del sistema de créditos), esta última con el botón «Ver créditos por actividades» → `/creditos`. Reemplaza la stat card y el gráfico de créditos duplicado. En el hero «Podés cursar ahora» no hay botón «Ver materias en Progreso» (duplicaba «Registrar avance»); queda solo «Planificar cuatrimestre».
3. **Franja de avance del plan:** promedio general, materias aprobadas `x/y`, avance `%` y materias restantes, en formato compacto de expediente con divisores entre métricas, sin cajas de iconos repetidas.
4. **«Avance por año»** en `Accordion` plegable (cerrado al cargar la página), debajo del hero.
5. **«Análisis»** en `Accordion` plegable (cerrado al cargar) con distribución de notas y estados; las animaciones se ejecutan una vez por sesión. Todos los botones/enlaces de acción comparten las clases base `.btn-*` y usan iconos de forma consistente.
6. **«Mis carreras»** solo visible si el usuario tiene más de una carrera; si tiene una, es información redundante con el selector.

**Criterios de aceptación.**

- La primera acción posible aparece antes que cualquier gráfico.
- No hay dos bloques distintos mostrando el mismo progreso de créditos.
- Ninguna card no interactiva cambia de fondo al hover.
- Con una sola carrera no se muestra la sección «Mis carreras».

### 7.2 Login y Registro (`LoginPage`, `RegisterPage`, `AuthLayout`)

**Actual.** Card centrada genérica con el nombre del producto y un formulario; el registro usa la misma estructura. El enlace de registro usa `<a href>` y el botón dice «Iniciar Sesión».

**Propuesta.**

- `AuthLayout` de dos columnas en escritorio:
  - Izquierda: formulario en columna de 400–420 px, título «Iniciar sesión» / «Crear cuenta», subtítulo corto y enlace a la otra pantalla con `Link` de React Router.
  - Derecha: panel visual con `AuthPreviewPanel` (reutilizable, con `SubjectRow` en vista ficha), más la frase principal: «Tu plan, tu progreso y tus planificaciones de cuatrimestres en un solo lugar». Debajo, tres datos breves: Plan, Correlativas y Planificaciones de cuatrimestres. No se mencionan trayectorias. En escritorio el layout ocupa el alto del viewport sin scroll; a alturas ≤ 700 px se oculta el `<aside>` completo (frase, `<dl>` y card) y en móvil queda solo la cabecera compacta de marca.
- En móvil el panel desaparece y queda una cabecera de marca compacta con monograma.
- Inputs con `autofocus` en email, errores con `aria-describedby`, botón full-width de 44 px.
- Copy en sentence case: «Iniciar sesión», «Crear cuenta», «¿No tenés cuenta? Registrate».
- No usar blobs, gradientes decorativos ni ilustraciones genéricas.

**Criterios de aceptación.**

- Login y registro comparten layout y marca.
- No hay recarga completa de página al navegar entre login y registro.
- El panel visual usa componentes reales y se oculta correctamente en móvil.

### 7.3 Carreras (`CarrerasPage`, `CarreraCard`)

**Actual.** Tres secciones apiladas (activas, desinscriptas, disponibles) con el mismo tipo de card y el mismo botón primario «Ver plan de estudios». Las carreras inscriptas no muestran avance y el catálogo no tiene búsqueda.

**Propuesta.**

- `PageHeader` «Carreras» y un `SegmentedControl` con dos modos: **«Mis carreras»** y **«Explorar»**. El modo inicial es «Mis carreras».
- **Mis carreras:**
  - Activas primero, en cards más ricas: nombre, estado, barra de avance, `x de y materias`, fecha de inicio y CTA principal **«Continuar progreso»** (va a Progreso) más enlace secundario **«Ver plan»**.
  - Desinscriptas en un bloque plegable «Desinscriptas (n)» con card más sobria y acción «Ver plan»; la reactivación se hace desde el detalle.
- **Explorar:**
  - Catálogo en lista o grilla más liviana: nombre, descripción de 2 líneas, duración y CTA «Ver plan».
  - Búsqueda por nombre y filtros si el backend lo permite; si no, búsqueda local sobre la página cargada con nota de alcance.
- Una card no usa un botón primario como única affordance; toda la card puede ser enlace con foco visible, o el botón primario se reserva para la acción principal.
- Estados vacíos con acción: «Explorá carreras disponibles» / «Creá tu primera inscripción».

**Criterios de aceptación.**

- El usuario distingue de un vistazo qué carrera cursa y cuál solo está explorando.
- Las carreras activas muestran progreso real.
- No hay tres grillas idénticas de cards con botones primarios repetidos.

**Implementación (W4, 2026-12-30).** `CarrerasPage` deriva las desinscriptas de `inactivas.data` (bug corregido: antes se filtraba `activasList`), con `inactivas` incluida en loading/error/retry/invalidaciones. Bloque plegable «Desinscriptas (n)» con `Accordion` cerrado por defecto y paginación propia. `CarreraCard` tiene variantes `activa` (barra `ProgressBar`, «x de y materias», badge, fecha, CTA «Continuar progreso» que setea `usuarioCarreraId` en `useCarreraStore`, enlace «Ver plan»; `Card` sin `to`, sin links anidados; progreso desde `useCarrerasResumen` con fallback a `insc.carrera`), `inactiva` (sobria, «Ver plan») y `explorar` (liviana, descripción a 2 líneas, duración y CTA «Ver plan»). Explorar muestra la nota de alcance «Buscás en las carreras disponibles cargadas.» asociada con `aria-describedby` y búsqueda local por nombre/código. Vacíos con CTA (`EmptyState`): «Explorá carreras disponibles», «Limpiar búsqueda», «Explorar carreras» y estado sin carreras disponibles. `CarrerasSkeleton` alineado a las cards nuevas.

### 7.4 Detalle de carrera (`CarreraDetailPage`)

**Actual.** Card de cabecera con nombre pequeño, descripción, badge, fecha y botones «Desinscribirse»/«Eliminar»; luego créditos, selector de vista alineado a la derecha y una card con el plan.

**Propuesta.**

- **Hero de carrera:**
  - `BackButton`, nombre como título de página, badge de estado y descripción breve.
  - Metadatos en fila: años, materias totales, créditos totales, fecha de inscripción.
  - Acción principal: **«Continuar progreso»** si está inscripto; **«Inscribirse a esta carrera»** si no.
  - Menú secundario (`DropdownMenu`): «Desinscribirse» y «Eliminar definitivamente» (solo según estado), con confirmación que explique la diferencia entre ambos y el impacto en el progreso. Las acciones destructivas no se muestran como botones sueltos.
- **Sistema de créditos:** resumen compacto plegable con total, obtenidos y progreso por categoría; enlace a `/creditos` si aplica. No competir con el plan.
- **Plan de estudios:**
  - Encabezado con título, conteo de materias y `SegmentedControl` de vistas (Árbol / Tabla / Correlativas) en la misma fila, envolviendo en móvil.
  - En tabla, toda la fila es clickeable (no solo el nombre) y en móvil se muestran columnas esenciales: materia, código, estado y nota; el resto se expande.
  - Los botones «Expandir todo / Contraer todo» se mantienen solo en la vista árbol.
  - Las vistas de mapa/correlativas usan `PageContainer bleed` o un contenedor con scroll propio.

**Criterios de aceptación.**

- Solo hay una acción primaria clara según el estado de inscripción.
- Las acciones destructivas requieren abrir un menú y confirmar con texto explicativo.
- La tabla del plan no desborda a 360 px.

**Implementación (W5, 2026-12-30).** `CarreraDetailPage` usa un `PageHeader` único como hero: `BackButton`, título, descripción, badge de estado (`Inscripto`/`Desinscripto`/`Disponible`), metadatos (años, materias, créditos totales, fecha de inscripción) y acciones. La primaria es «Continuar progreso» (setea `usuarioCarreraId` en `useCarreraStore` antes de navegar a `/progreso`) o «Inscribirse a esta carrera»/«Volver a inscribirse»; «Desinscribirse» y «Eliminar definitivamente» viven en `DropdownMenu` con confirmaciones que explican la diferencia (desinscribir conserva el progreso; eliminar lo borra). `PlanViewer` ubica el `SegmentedControl` en la misma fila del encabezado del plan (con título y conteo, `flex-wrap` en móvil), muestra Correlativas también en móvil y activa `PageContainer bleed` vía `LayoutBleedContext` cuando el mapa está visible; el mapa conserva su scroll propio e indicador. `PlanEstudiosTabla` usa `xl` como breakpoint, hace clickeable la fila completa con foco visible y Enter/Espacio, y en móvil muestra materia, código, estado y nota con un control accesible (`aria-expanded`/`aria-controls`) que expande orden, créditos, carga y tipo de aprobación; en escritorio agrega columnas Nota y Tipo. «Expandir todo / Contraer todo» sigue solo en vista árbol.

### 7.5 Progreso (`ProgresoPage`, `ProgresoTree`, `ProgresoGrid`, `MateriaProgresoRow`, `Filtros`)

**Actual.** Lista de carreras dentro de la página (duplicada con el selector del sidebar), card de distribución de estados, filtros y tabla de 12 columnas con encabezado fijo; en móvil las columnas se comprimen y los botones son de 24–32 px.

**Propuesta.**

1. **Cabecera:** `PageHeader` «Progreso académico» con carrera activa y estado de solo lectura si la carrera está inactiva (banner actual, integrado).
2. **Eliminar la lista de carreras de la página.** El selector del sidebar es la fuente de verdad; si se quiere acceso rápido en móvil, mostrar la carrera como subtítulo y un botón que abra el selector.
3. **Resumen = filtro:** reemplazar la card «Distribución de estados» por una barra de resumen con conteos que también filtra: `Todas 24 · Completadas 10 · En curso 2 · Pendientes 12`, más una barra de avance general. Reutiliza `totales` ya disponibles.
4. **Toolbar:** búsqueda, filtro de estado (si no quedó en el resumen), `SegmentedControl` Árbol / Tabla / Correlativas y acciones «Expandir / Contraer» solo en árbol. En móvil todo envuelve en dos filas.
5. **`SubjectRow` (renglón de expediente):**
   - Escritorio (desde `xl`): orden, código, nombre, créditos, estado, nota, tipo de aprobación y acciones, con separación amplia entre columnas y padding lateral. Encabezado de columnas semántico (`ProgresoTableHeader`).
   - Móvil: ficha apilada con nombre, código, estado, nota/tipo y acciones visibles; nada de grilla de 12 columnas.
   - Acción principal de fila: editar progreso (icono); detalle de materia y reiniciar también como botones de icono con `aria-label` (sin texto «Detalle»).
   - Botones táctiles de 40–44 px; iconos con `aria-label`.
   - Nota: el color de «Pendiente» pasa a neutro.
6. **Correlativas:** aplicar la nueva semántica de estados y reducir glows; mantener leyenda y focus.
7. **Vacío filtrado:** se mantiene el mensaje con «Limpiar filtros».

**Criterios de aceptación.**

- No hay dos selectores de carrera compitiendo en la misma pantalla.
- El resumen permite filtrar y muestra los mismos conteos que la lista.
- A 360 px no hay columnas cortadas ni scroll horizontal del documento.
- «Pendiente» no usa rojo.

**Implementación (W3, 2026-12-30).** Breakpoint `xl` aplicado en `SubjectRow`, `ProgresoTableHeader`, `ProgresoTable` y `ProgresoTree` (entre 1024 y 1279 px se muestran fichas apiladas, nunca una tabla sin columnas). Acciones de fila y de ficha icon-only de 44 px con `aria-label`/`title`; el reinicio se rotula «Reiniciar progreso» y usa el icono `restore` (no papelera); sin textos visibles «Editar»/«Ver detalle»/«Eliminar». Filtros sincronizados bidireccionalmente con la URL (`q` y `estado`), incluyendo atrás/adelante del navegador, sin loops; los cambios de filtro hacen push de historial. `FiltroBusqueda` expone `cancel()`/`focus()` y `limpiarFiltros` cancela el debounce pendiente antes de limpiar y enfoca el buscador. La vista Correlativas está disponible también en móvil: `MapaCorrelativas` usa contenedor con scroll horizontal/vertical propio (`overscroll-contain`) e indicador visible «Deslizá horizontalmente para recorrer el mapa» cuando hay desborde, sin scroll horizontal del documento. «Pendiente» es neutro en `StatusBadge`, ficha, mapa y leyenda; sin glows. Vacío filtrado con `EmptyState` + «Limpiar filtros».

### 7.6 Créditos (`CreditosPage`, `CreditosResumenCard`, `CategoriaCreditosCard`, `ActividadCreditoRow`, `SistemaCreditosCard`)

**Actual.** Card de resumen, grilla de dos columnas con categorías; cada actividad tiene un badge de créditos en una fila propia, el nombre y un checkbox de 24 px sin etiqueta accesible visible; las categorías cumplidas ocupan el mismo espacio que las pendientes.

**Propuesta.**

- **Cabecera y resumen:** `PageHeader` «Créditos por actividades», cifra grande `18/24`, barra, «faltan 6 créditos» y progreso por categoría como lista compacta.
- **Categorías:**
  - Cada categoría es desplegable (cerrada por defecto), con cabecera que resume nombre, mínimo/obtenidos, cantidad de actividades, badge de estado y barra de progreso. El badge es textual: «Cumplida» si la categoría está cumplida y «Pendiente» (neutro) si no lo está, siempre acompañado de la fracción `obtenidos/mínimo`.
  - Se muestran en una sola lista en orden estable: al alcanzar el mínimo, la categoría no se mueve ni desaparece, así no se pierde el contexto mientras se completan actividades.
- **Fila de actividad:**
  - Checkbox real a la izquierda, 40×44 px de área táctil, con nombre accesible («Marcar como completada: …»).
  - Título, requisitos como chips con estado, créditos alineados a la derecha.
  - Si faltan requisitos, el motivo se muestra inline («Completá antes: …») y la fila queda deshabilitada con explicación, no solo `title`.
  - Toda la fila alterna el estado cuando está habilitada (excepto enlaces/chips interactivos).
  - Completada: check verde + título en texto neutro, no todo el texto verde.
- `SistemaCreditosCard` en detalle de carrera se simplifica a resumen plegable.

**Criterios de aceptación.**

- El checkbox tiene nombre accesible y área táctil ≥ 40 px.
- Las categorías cumplidas no consumen el mismo espacio que las pendientes.
- Los créditos no aparecen en una fila propia dentro de cada actividad.

**Implementación (W3, 2026-12-30).** `CategoriaCreditosCard` muestra badge «Pendiente»/«Cumplida» + fracción, conserva orden estable y foco de 2 px con offset de 2 px (también en `Accordion`, ambos sin `ring-inset`). `ActividadCreditoRow` mantiene checkbox de 44×44 px con nombre accesible, motivo inline «Completa antes: …» y fila deshabilitada explicada. `CreditosPage` usa skeleton de una columna. `SistemaCreditosCard` es un `Accordion` plegable con enlace a `/creditos` en el detalle de carrera.

### 7.7 Hub de Planificación: `PlanificacionesPage` (con `/trayectorias` redirigido)

**Actual.** Dos páginas casi equivalentes, dos ítems en el sidebar, párrafos largos para explicar la diferencia y cards repetitivas. Las cards de trayectoria son un `Link` que contiene un `<span class="btn-primary">` falso.

**Propuesta implementada.**

- **Un solo hub «Planificación»** con `SegmentedControl`:
  - **«Período a período»**: lista de planificaciones independientes.
  - **«Trayectoria a largo plazo»**: lista de trayectorias encadenadas.
- Explicación en una línea debajo del control, a todo el ancho disponible, no en párrafos: «Organizá un cuatrimestre puntual o encadená varios períodos con correlativas que se desbloquean entre sí».
- El ítem «Trayectorias» deja de estar en el sidebar. `/trayectorias` redirige al hub en modo trayectorias (`/planificaciones?modo=trayectorias`); `TrayectoriasPage` se eliminó.
- **Card de planificación** (`PlanificacionCard`): nombre, año/instancia, cantidad de materias, horas semanales si están disponibles, estado «Sin horario» si no tiene bloques, fecha; toda la card es clickeable y sin botón falso; la acción visible es «Abrir».
- **Card de trayectoria** (`TrayectoriaCard`): nombre, cantidad de planificaciones, rango de períodos, materias cubiertas y fecha; sin `btn-primary` dentro del enlace; toda la card es clickeable.
- CTA principal del hub en el `PageHeader`: «Nueva planificación» o «Nueva trayectoria» según el modo activo.
- Vacíos distintos por modo; el CTA de creación queda solo en el `PageHeader` para no duplicarse dentro del `EmptyState`.

**Criterios de aceptación.**

- Existe un solo lugar mental y de navegación para planificar.
- Ninguna card-link contiene un botón simulado.
- Las cards muestran información para decidir sin abrirlas.

### 7.8 Detalle de planificación (`PlanificacionPage`, `CalendarioSemanal`, `BloqueHorarioCelda`, `MateriaDisponibleList`, `PlanificacionCard`)

**Actual.** Cabecera con hasta cinco botones; card con «Descartar cambios / Guardar»; banner de cambios sin guardar con `opacity-0` cuando no hay cambios (ocupa altura igual); panel lateral de materias de 288 px + grilla de mínimo 600 px; las 42 celdas vacías dicen «Vacío».

**Propuesta.**

1. **Cabecera:**
   - Breadcrumb (si pertenece a trayectoria) + `BackButton`, título `2026 · 1er cuatrimestre · Nombre`, subtítulo con carrera y, si aplica, chip de excepción activa.
   - Acciones: «Ver progreso del plan» como secundaria visible (`variant="outline"`), mostrada solo cuando la planificación pertenece a una trayectoria (sin trayectoria el backend rechaza la consulta, por eso se oculta); menú `DropdownMenu` con «Editar período», «Continuar» (si es trayectoria), «Excepción de correlativas» y «Eliminar período». La acción primaria es **«Guardar cambios»**, que vive en la barra sticky de cambios sin guardar y no se duplica en el `PageHeader` limpio.
2. **Barra de cambios sin guardar:**
   - Solo aparece cuando `dirty` es verdadero: barra sticky inferior o superior con «Cambios sin guardar», «Descartar» y «Guardar cambios».
   - Se elimina el banner con `opacity-0` que reserva espacio.
3. **Espacio de trabajo del calendario:**
   - Escritorio: panel lateral de materias disponibles de 320 px con búsqueda/scroll propio y `ResumenCarga` («18 h asignadas de 22 h planificadas»); calendario a la derecha. La página permite scroll vertical normal. El grid y los chips del calendario no se modificaron como parte de la carga semanal.
   - Celdas vacías: sin texto «Vacío». Mostrar un `+` tenue al hover o focus, borde punteado suave; al arrastrar, resaltar la celda destino.
   - Los chips del calendario mantienen el nombre con ajuste de varias líneas y el código dentro de un tag `codigo-chip`; `MateriaDisponibleList` y `ResumenCarga` también usan el tag de código.
   - Conservar drag & drop, clic para seleccionar materia y luego celda, y añadir ayuda breve de uso una sola vez (no repetida en cada card).
   - Móvil: ocultar el panel lateral fijo; un botón «Agregar materia» abre un `Modal` con la lista y el resumen de carga; el calendario se muestra por día (tabs Lunes–Sábado), nunca comprimiendo las columnas.
4. **Carga y conflicto:** mostrar un resumen de horas por materia y advertir solo cuando ya tiene al menos un bloque agregado. Cada materia usa un grid de tres filas: (1) código a la izquierda y horas asignadas/planificadas a la derecha, (2) nombre completo en toda la fila y (3) faltantes por asignar, también en toda la fila. Las materias tienen líneas divisorias entre sí y la línea final se elimina en el último elemento.
5. **Quitar materia:** mantener el modal de confirmación cuando la quita impacta planificaciones futuras; para quitas sin impacto futuro, mostrar Snackbar con acción «Deshacer».
6. **Eliminar período:** el modal de confirmación advierte que, si la planificación pertenece a una trayectoria, también se eliminarán todas las planificaciones que continúan después de esta en la cadena.

**Criterios de aceptación.**

- La barra de guardado solo existe cuando hay cambios.
- La cabecera tiene una acción primaria clara y las destructivas están en un menú.
- No aparece la palabra «Vacío» 42 veces.
- En 360 px se puede asignar una materia sin scroll horizontal del documento.

**Implementación (W8, 2026-12-30).** «Ver progreso del plan» usa `variant="outline"` y solo se muestra si la planificación pertenece a una trayectoria. Las acciones destructivas y de gestión siguen únicamente en el `DropdownMenu`; la barra sticky aparece solo con `dirty` (sin banner `opacity-0`). Al quitar una materia sin impacto futuro se muestra un Snackbar con acción «Deshacer» que restaura celdas, materias disponibles, `removidas` y `dirty`; si hubo otro cambio posterior, la acción no pisa ese cambio. El Snackbar se eleva sobre la barra sticky sin bloquear sus botones (contenedor `pointer-events-none`, cards `pointer-events-auto` y offset `bottom-24` en el contenedor, no por notificación; notificaciones apiladas con `gap-3` compacto). Si la quita impacta planificaciones futuras se conserva el modal de confirmación en cascada. Se revisó el calendario: celdas vacías con `+` tenue sin «Vacío», `codigo-chip`, `ResumenCarga` de tres filas, modal móvil «Agregar materia» y tabs por día; sin regresiones detectadas en código ni en QA visual final (validado 2026-12-30).

### 7.9 Detalle de trayectoria (`TrayectoriaPage`, `ArbolTrayectoria`)

**Estado histórico reemplazado.** Antes usaba `h-screen`, bloqueaba el scroll de `body` y repetía acciones de continuación dentro de cada nodo. Ya se reemplazó por lienzo fijo disponible por viewport, tabs de camino, cadena móvil vertical y acción «Abrir» en la card.

**Propuesta implementada.**

- **Toolbar:** `BackButton`, nombre de la trayectoria, carrera, cantidad de períodos y menú (`DropdownMenu`) con «Editar trayectoria» y «Eliminar trayectoria». No hay botón global «Nueva planificación»: las planificaciones se crean desde los conectores «Continuar desde acá» (y desde el estado vacío «Crear primera planificación»).
- **Altura del lienzo:** la página usa una altura fija al viewport disponible (descontando el padding del `MainLayout`) con `flex-col` y el árbol en `flex-1 min-h-0`; no crece con la cantidad de caminos, no genera scroll vertical exterior inadvertido y mantiene el título/meta de la trayectoria compactos. En PC el lienzo interno conserva pan/zoom y scroll propio sin que el header ocupe una parte excesiva de pantalla.
- **Línea de tiempo:**
  - Nodos de período alineados por año/cuatrimestre, con nombre, año/instancia, badge de excepción si aplica, horas si están disponibles, y **todas** las materias planificadas (sin recorte a 3 ni «+N»).
  - El botón **«Continuar desde acá»** vive en el conector entre nodos, no repetido dentro de cada card. La card solo tiene «Abrir» como affordance.
  - Conectores más limpios: líneas finas con un nodo; sin ramas innecesariamente largas.
  - Cabecera del canvas con leyenda y controles de **zoom** (Alejar / porcentaje / Acercar, de 50 % a 200 % en pasos de 25 %) que escalan tanto el árbol horizontal como el vertical.
- **Camino seleccionado:** en móvil se ofrecen tabs obligatorios de caminos cuando existen bifurcaciones. En escritorio se muestra «Árbol completo» por defecto y, si se elige, los tabs muestran una rama lineal desde la raíz hasta una hoja. En móvil la vista seleccionada es una cadena vertical sin zoom ni pan; en escritorio la rama seleccionada conserva zoom/pan y el árbol completo conserva todas las bifurcaciones. Las ramas nunca se mezclan dentro de un tab.
- Estado vacío: «Crear primera planificación».

**Criterios de aceptación.**

- El lienzo del árbol mantiene una altura fija disponible por viewport y el desplazamiento principal ocurre dentro de él. La página no debe cambiar de altura por la cantidad de caminos.
- «Continuar» no se repite dentro de cada card.
- En móvil la trayectoria se lee como una secuencia vertical.
- El árbol muestra todas las materias de cada período y permite acercar/alejar.

**Implementación (W8, 2026-12-30).** En escritorio el árbol se renderiza como una grilla estructural: una columna por cada año/instancia cronológica (con encabezado de período) y filas/carriles por rama, de modo que dos nodos del mismo año/cuatrimestre comparten columna aunque la rama salte períodos. Los conectores son líneas ortogonales SVG medidas con `ResizeObserver` sobre las cards reales; «Continuar desde acá» sigue fuera de la card, en el conector, y las cards solo muestran «Abrir». Se mantienen pan/arrastre, zoom 50–200 % en pasos de 25 %, tabs de caminos en escritorio y cadena vertical con tabs en móvil. En móvil los tabs de caminos tienen scroll horizontal propio (`overflow-x-auto`, `touch-pan-x`, `min-w-0`, botones `shrink-0 whitespace-nowrap`) con la barra oculta (`scrollbar-none`). El botón «Continuar desde acá» usa fondo opaco en hover (`hover:bg-bg-surface-secondary`) y el SVG de conectores queda detrás de nodos/botones (`isolate` en el lienzo, grilla `z-20`, botón `z-30`, SVG `-z-10`). `TrayectoriaPage` dejó de depender de `100dvh - 6.5rem` y ahora usa altura fija del contenedor con `flex-1 min-h-0` para evitar scroll exterior. Se eliminó `PlanificacionTabs.tsx` y `LeyendaHorarios` por no tener importadores.

### 7.10 Progreso simulado del plan (`ProgresoPlanificacionPage`)

**Actual.** Resumen con cuatro cajas, selector de vistas, árbol/tabla/correlativas y camino de planificaciones; comparte mucho con `CarreraDetailPage` pero con implementación propia.

**Propuesta.**

- Extraer un `PlanViewer` reutilizable (encabezado, `SegmentedControl`, vistas, estados vacíos) usado por `CarreraDetailPage` y `ProgresoPlanificacionPage`.
- Cabecera con badge «Progreso simulado» y explicación breve de que no modifica el progreso real.
- Resumen en franja compacta con **4 métricas**: completadas (incluye las completadas en período con la etiqueta «Completadas en período» como detalle), en proceso, pendientes y créditos; sin cuatro cajas idénticas ni una quinta métrica.
- Camino de planificaciones como timeline horizontal/vertical reutilizando el patrón de trayectoria.
- Aplicar la misma semántica de estados (completada en período = celeste) y el mismo responsive de tabla.
  - **Implementación:** `PlanEstudiosTabla` usa grilla semántica desde `xl` con la columna Estado dimensionada según el contenido (`minmax(11rem,max-content)`) para que etiquetas largas como «Completada en 2027 Verano» se lean completas; en móvil cada materia es una ficha apilada con la etiqueta de estado permitiendo envolver el texto.

**Criterios de aceptación.**

- Ambas páginas comparten el mismo componente de visualización y estados.
- El usuario entiende que el progreso es simulado sin leer un párrafo largo.

**Implementación (W8, 2026-12-30).** El resumen quedó con exactamente 4 métricas en una franja (`grid-cols-2` móvil, `sm:grid-cols-4`): **Completadas** (reales + completadas en período, con detalle «Completadas en período: N»), **En proceso**, **Pendientes** y **Créditos** (`completados/totales`, «al finalizar el período»). No se agregó una quinta métrica; `completadasEnPeriodo` se integra dentro de «Completadas» como detalle. En `PlanEstudiosTabla` la columna Estado tiene ancho fijo (`16rem`) en el mismo template de grilla para header y filas, evitando que etiquetas largas («Completada en 2027 Verano») desplacen las demás columnas.

### 7.11 Administración (`AdminPage`, `AdminTabs`, `TablaCarreras`, `TablaMaterias`, `TablaUsuarios`, `CreditosCatalogoTabs`, `CreditosCatalogoCategoriasTab`, `CreditosCatalogoActividadesTab`)

**Estado histórico reemplazado.** Antes envolvía secciones en cards con padding duplicado y acciones icon-only. Actualmente `AdminPage` usa `Card padding="none"`, paneles con `CardBody` explícito y `PageHeader`/tablas adaptadas.

**Propuesta.**

- `PageHeader` «Administración académica».
- `Tabs` con contadores por sección (Carreras, Materias, Créditos, Usuarios) usando los totales de las queries existentes, sin cambios de backend; si un total no está disponible se muestra el tab sin número (nunca `NaN`) y no bloquea la UI.
- Cada sección es un panel de trabajo, no una card dentro de otra: `Toolbar` compartido con búsqueda a la izquierda, filtros y CTA «Nueva carrera / Nueva materia» en la misma zona (sin títulos de sección redundantes con los tabs).
- **Patrón único de tabla/lista (`DataTable` compartido):** encabezado sticky, filas con hover, acciones en `DropdownMenu` al final, badge de estado `Activa`/`Inactiva` siempre visible cuando el dato exista (sin condicionarlo a `filtros.incluirInactivos`); en móvil cada fila se convierte en ficha con campos clave y el menú de acciones.
- **Usuarios:** mantener búsqueda y filtros; documentar que es la vista más densa y aplicar el patrón `DataTable` sin perder paginación, orden y límite.
- **Créditos:** conservar sub-tabs Categorías/Actividades con el mismo lenguaje visual; acciones de edición/borrado lógico dentro de menú, con confirmación que explique que el progreso no se borra; en móvil las filas de créditos admiten `flex-wrap`/layout vertical sin desborde a 360 px.
- Estado vacío con CTA contextual (`EmptyState`); error de carga con `QueryError` + reintento.

**Implementación (W6, 2026-12-30).** `AdminTabs` muestra contadores usando `total` de las respuestas paginadas (Carreras, Materias, Usuarios) y la suma de categorías + actividades, sin `NaN` cuando falta un dato. `AdminPage` mantiene `Card padding="none"` + `CardBody padding="none"`; la búsqueda (a la izquierda), los filtros y el CTA de cada sección viven en el `Toolbar` compartido (`Toolbar` + `ToolbarSearch`), sin títulos de sección redundantes con los tabs, y Créditos conserva sus sub-tabs Categorías/Actividades con un `Toolbar` en cada una. Las listas incluyen inactivas siempre (`incluirInactivos: true`) y `FiltrosModal` solo gestiona el ordenamiento. `TablaCarreras`, `TablaMaterias`, `TablaUsuarios` y ambos tabs de créditos usan `DataTable`: `role="table"` con `aria-label`, encabezado sticky en `lg+`, filas con hover, acciones al final en `DropdownMenu` con etiquetas completas y confirmación, y ficha apilada en móvil con `break-words`/`flex-wrap`. El badge `Activa/Inactiva` (y `Activo/Inactivo` en Usuarios) se muestra siempre que el dato exista, sin depender de `incluirInactivos`. Los vacíos usan `EmptyState` compacto con acción contextual («Nueva carrera/materia/categoría/actividad», «Limpiar filtros/búsqueda», «Actualizar», «Crear una categoría» si no hay categorías activas); `QueryError` + reintento se conserva. En Créditos se eliminaron `shrink-0` y las filas flex sin wrap; las confirmaciones de baja lógica explican que el progreso de los usuarios no se borra. Paginación, límite, orden y filtros de Usuarios quedan intactos.

**Criterios de aceptación.**

- No hay padding duplicado de 40 px.
- Las tablas no desbordan en móvil.
- Las acciones destructivas no son iconos sueltos sin texto visible en el menú.

### 7.12 Detalle de usuario y de materia (`UsuarioDetailPage`, `MateriaDetailPage`)

**Actual.** Breadcrumb escrito como texto `Admin > ...` junto a `BackButton` (redundante); `grid-cols-2` sin responsive; `MateriaDetailPage` usa `text-slate-400`, `text-white` y tablas sin adaptación; `UsuarioDetailPage` usa tres acciones icon-only.

**Propuesta.**

- `Breadcrumb` real arriba y `BackButton` solo si aporta (evitar doble navegación).
- Cabecera con título, badge de estado y acción primaria; acciones destructivas en menú con etiqueta y diálogo explicativo.
- Información general en grilla responsive (`grid-cols-1 sm:grid-cols-2`) con labels del sistema y valores; sin colores hardcodeados.
- En usuario: carreras activas e inactivas en bloques diferenciados o tabs con contador; acciones «Reactivar», «Desactivar», «Eliminar definitivamente» con texto visible en menú y confirmación.
- En materia: tabla de carreras como lista de fichas en móvil; correlativas en filas con enlace «Ver materia»; estados vacíos claros.

**Implementación (W7, 2026-12-30).** `UsuarioDetailPage` y `MateriaDetailPage` usan el componente `Breadcrumb` real (Admin → sección → nombre) y dejan solo esa navegación, sin `BackButton` duplicado. En `UsuarioDetailPage`, cada inscripción expone sus acciones en un `DropdownMenu` con etiquetas completas («Reactivar inscripción», «Desactivar inscripción», «Eliminar definitivamente»), «Reactivar» abre un modal de confirmación, «Inscribir en carrera» vive en `PageHeader.actions` y la card de inactivas muestra su contador en el título. En `MateriaDetailPage`, la descripción usa `sm:col-span-2` y las filas de correlativas tienen `min-w-0`, `flex-wrap`, `break-words`, badge de código y enlace «Ver materia»; la tabla de carreras mantiene fichas en móvil.

**Criterios de aceptación.**

- No quedan colores `slate`/`white` fuera de tokens.
- Las acciones destructivas tienen texto visible y confirmación.
- La información se lee en una columna en móvil.

### 7.13 Páginas de edición y formularios (`CarreraEditPage`, `MateriaEditPage`, modales de creación/edición)

**Propuesta.**

- `PageHeader` con `BackButton`, título y descripción del formulario.
- Contenedor alineado al inicio y a todo el ancho disponible (`w-full`) según feedback de diseño; no limitar con `max-w-*` ni centrar con `mx-auto`.
- Barra de acciones consistente: «Cancelar» ghost + acción primaria; sticky en formularios largos.
- Inputs con label, ayuda y error; foco inicial en el primer campo (no en el botón «Cerrar modal»); estado de carga en el botón; no cerrar modales con cambios sin confirmar.
- Confirmar cambios sin guardar (`dirty`) al cerrar/cancelar modales de creación y en el «Cancelar» de páginas de edición mediante un diálogo reutilizable; no se bloquea la navegación de ruta con `useBlocker`.
- En móvil (<640 px), modales a pantalla completa real con scroll interno y header sticky.

**Implementación (W7, 2026-12-30).** `CarreraEditPage` (con tabs) y `MateriaEditPage` usan su card a ancho completo (`w-full`, sin `mx-auto` ni `max-w-*`), barra de acciones sticky con «Cancelar» ghost + «Guardar cambios», enfocan el primer campo con `autoFocus` y confirman cambios sin guardar con `ConfirmDialog` antes de salir. `CrearCarreraModal` y `CrearMateriaModal` interceptan X/backdrop/Escape/«Cancelar» cuando `formState.isDirty`, confirman con el mismo diálogo y solo cierran si no hay cambios; `CrearMateriaModal` usa `grid-cols-1 sm:grid-cols-2`. `Modal` enfoca el primer control del cuerpo (`data-modal-body`) en vez del botón «Cerrar modal» y en `<640 px` ocupa toda la pantalla con scroll interno y header sticky. Las páginas de edición conservan `BackButton` y ya no muestran breadcrumb textual manual.

### 7.14 404, errores y estados vacíos (`NotFoundPage`, `QueryError`, `EmptyState`)

- 404: si el usuario está autenticado, mostrar dentro del shell con dos acciones («Volver al dashboard», «Ver mis carreras»); sin ocupar toda la ventana como pantalla aislada.
- `EmptyState` sin `rounded-xl` decorativo; icono más discreto, título en sentence case, descripción y acción concreta.
- Errores de consulta: mensaje claro + «Reintentar»; nunca una pantalla en blanco.
- Skeletons alineados con la nueva estructura de cada página (no reciclar el skeleton viejo del dashboard si cambia el layout).

---

## 8. Responsive y accesibilidad

### 8.1 Breakpoints de comportamiento

| Contexto | Comportamiento |
|---|---|
| `< 640 px` | Una columna; CTA principal full-width; tablas convertidas en fichas; navegación por drawer; toolbar en dos filas; modales a pantalla completa |
| `640–1023 px` | Dos columnas cuando aportan; sidebar visible desde `md`; gráficos apilados; tablas densas en fichas |
| `≥ 1024 px` (`lg`) | Layout principal con sidebar + contenido de hasta 1320 px; paneles laterales en planificación; grillas de cards; **las tablas densas de Progreso y Plan siguen en fichas** (1024–1279 px) |
| `≥ 1280 px` (`xl`) | Tablas densas con encabezado semántico (`SubjectRow`/`ProgresoTableHeader`, `PlanEstudiosTabla`) |
| `≥ 1440 px` | Contenido centrado con margen negativo amplio; no estirar tablas ni gráficos |

### 8.2 Checklist de accesibilidad

- [x] Contraste AA en todos los textos y controles validado visualmente.
- [x] Foco visible de 2 px con offset en todos los interactivos.
- [x] Navegación por teclado en sidebar, tabs, segmented, menús, modales y calendario; `SegmentedControl` admite flechas izquierda/derecha.
- [x] `aria-label` en botones icon-only; `aria-current` en navegación; `aria-checked` en checkbox de créditos.
- [x] Estados comunicados por texto/icono además de color.
- [x] `prefers-reduced-motion` respetado y sin animaciones largas.
- [x] Objetivos táctiles ≥ 40–44 px en móvil y controles secundarios consistentes.
- [x] Sin scroll horizontal del documento a 360 px; zoom 200 % utilizable.
- [x] Snackbars con `aria-live`; errores de formulario asociados con `aria-describedby`.
- [x] Tablas con `aria-label`/descripción `sr-only`, encabezados semánticos visuales y celdas asociadas por roles.

---

## 9. Plan de implementación

| Fase | Contenido | Esfuerzo | Depende de |
|---|---|---|---|
| **F0. Documento y base visual** ✅ | Este documento; tokens de color/tipografía; fuentes locales; `index.css`; `tailwind.config.ts`; marca y `<title>`; paleta, IBM Plex local, foco global y utilidades tipográficas implementadas | S–M | — |
| **F1. Shell y componentes** ✅ | `PageContainer`, `PageHeader`, `Card` + subcomponentes, `Button`, `StatusBadge`, `DropdownMenu`, `Breadcrumb`, `EmptyState`, foco y tamaños; navegación activa, títulos tipográficos y acciones secundarias unificadas | M | F0 |
| **F2. Páginas núcleo** ✅ | Dashboard, Login/Registro, Progreso + `SubjectRow`, Créditos; dashboard «Tu próximo paso», auth de dos columnas, resumen/filtros, fichas responsive y categorías con controles accesibles | L | F1 |
| **F3. Planificación** ✅ | Hub Planificación con redirect, `PlanificacionPage`, calendario, `TrayectoriaPage`, trayectoria vertical/horizontal y `PlanViewer`; rutas unificadas, timeline, zoom y vistas compartidas implementadas | L | F1 |
| **F4. Catálogo y admin** ✅ | Carreras, detalle de carrera, administración, edición y detalles; CRUD, `PageHeader`, `DropdownMenu`, cards/fichas responsive, tablas admin y detalle de materias/usuarios adaptado | L | F1 |
| **F5. Pasada móvil y QA** ✅ | Responsive y QA implementados: fichas en tablas densas de Progreso y Plan por debajo de `xl` (grillas de cards desde `lg`), buscadores/filtros apilables, objetivos táctiles, modales sheet/paginador, skip link, safe areas, `prefers-reduced-motion`, contraste, 360 px, zoom 200 % y recorrido por teclado/táctil. En trayectorias móviles se usa cadena vertical en lugar de lienzo arrastrable. QA manual cross-viewport re-ejecutado y validado tras W1–W9 (2026-12-30) | M | F2–F4 |

Notas de secuenciación:

- F0 está cerrada: tokens, tipografía local, paleta y utilidades visuales implementadas.
- F1 está cerrada: shell, componentes base, navegación activa y acciones secundarias unificadas.
- F2 está cerrada: Dashboard, Login/Registro, Progreso y Créditos implementados con sus componentes principales.
- F3 está cerrada: hub único, planificación, trayectorias y progreso simulado implementados.
- F4 está cerrada: catálogo, administración, detalles y ediciones migrados al sistema visual común.
- F5 está cerrada a nivel de implementación y cuenta con validación final documentada. El QA visual debe ejecutarse nuevamente después de cambios posteriores a la documentación.
- No se requieren cambios de backend, API o base de datos para completar el rediseño.




### 9.1 Ajustes posteriores al cierre F0–F5

- **Carga semanal:** `ResumenCarga` usa un grid de tres filas por materia: código y horas asignadas/planificadas en la fila superior, nombre completo en la segunda fila y faltantes solo cuando ya existe al menos un bloque asignado en la tercera. Las materias se separan con líneas divisorias y la última no muestra borde inferior.
- **Snackbar:** el contenedor usa posición fija compacta y el elemento tiene altura mínima de 56 px, padding horizontal 12 px, padding vertical 10 px, texto alineado al centro y botón de cierre táctil de 44 px. No agrega padding inferior/safe-area interno.
- **Calendario:** no se modificó el ancho ni la estructura del grid de planificación al ajustar la carga semanal.
- **Listado de materias disponibles:** no se modificó su estructura ni su visualización al implementar los ajustes de carga semanal.

### 9.2 Validación final completada

- Responsive visual validado a 360 px, 640 px, 1024 px y 1440 px (validación original F0–F5, 2026-12-27).
- Contraste AA validado en textos normales, textos grandes e iconos.
- Navegación por teclado validada en sidebar, tabs, segmented controls, dropdowns, modales y calendario.
- Zoom 200 % y desplazamiento táctil del árbol de trayectorias validados.
- Sin scroll horizontal del documento en las páginas principales.

> **Nota (2026-12-30):** tras aplicar W1–W9 (tokens/foco/tipografía, shell/auth/tabs/skeletons, Progreso/Créditos, Carreras, Detalle de carrera y visor de plan, Administración con `Toolbar`/`DataTable`, detalles de usuario/materia, edición y modales, Planificación/Trayectoria/Progreso simulado y cierre documental) se verificó `npm run lint` + `npm run build` y se validó el QA manual cross-viewport de §7.2 del plan de cierre (360/640/1024/1440, teclado, lectores de pantalla, zoom 200 %), confirmado por el usuario. El plan de cierre queda cerrado.

---

## 10. Dependencias, datos y riesgos

### 10.1 Datos opcionales que pueden requerir backend

| Necesidad | ¿Bloquea el rediseño? | Alternativa sin backend |
|---|---|---|
| Listado de materias habilitadas en el dashboard (nombre, código) | No | Implementado derivando el plan de estudios (`usePlanEstudios`) con sus correlativas y estados; fallback al contador `materiasDisponibles` mientras carga |
| Búsqueda/filtros del catálogo de carreras en «Explorar» | No | Búsqueda local sobre la página cargada, indicando el alcance; filtros quedan para una iteración posterior |
| Horas semanales totales en cards de planificación/trayectoria | No | Mostrar solo materias y estado; sumar horas cuando el payload lo permita |
| Fecha de última actualización de trayectoria | No | Mostrar `creadoEn` o cantidad de planificaciones |

### 10.2 Riesgos

- **Cambio de tipografía y tokens:** puede alterar alturas y envolver textos; conviene hacer una pasada visual por página y ajustar skeletons.
- **Fuentes locales:** suman peso al bundle; usar subconjunto latino y solo pesos necesarios (400, 500, 600 para Sans/Serif; 400, 500 para Mono).
- **Unificación de Planificación y Trayectorias:** requiere actualizar enlaces, breadcrumbs, `BackButton` y tests de navegación; mantener redirects.
- **Semántica de colores:** cambia el significado de estados en varios componentes y gráficos; actualizar también la tabla `sr-only` y leyendas para que no quede texto que diga “rojo = pendiente”.
- **Admin:** la visibilidad por rol no se resuelve solo con UI; depende de `RolesGuard` en backend. Hasta entonces, mantener el ítem Admin visible pero separado visualmente.

---

## 11. Criterios de aceptación globales

- [x] Todas las páginas usan `PageContainer`/`PageHeader` o una equivalencia tipográfica consistente; 404 y ErrorBoundary migraron sus títulos.
- [x] Todos los textos cumplen contraste AA y usan tokens; contraste validado manualmente por superficie.
- [x] Las fuentes se cargan localmente y están empaquetadas por IBM Plex.
- [x] «Pendiente» usa semántica neutra en componentes de progreso, créditos y mapa; el rojo queda reservado para errores/destructivos en el flujo implementado.
- [x] Las cards informativas no aplican hover; las cards enlazadas usan `Card to`, foco visible y semántica de navegación.
- [x] No hay padding duplicado inherente en `Card`; el componente expone padding explícito y subcomponentes.
- [x] El sidebar mantiene el ítem activo en rutas hijas de Carreras, Progreso, Créditos, Planificación, Trayectoria y Admin.
- [x] CarreraDetail usa acción primaria y menú secundario; MateriaDetail/UsuarioDetail usan fichas responsive y acciones accesibles.
- [x] No hay scroll horizontal del documento a 360 px; validado visualmente en las páginas principales.
- [x] Los checkboxes y acciones icon-only tienen nombre accesible y área táctil suficiente; validado con recorrido táctil y de teclado.
- [x] Los modales largos usan sheet responsive en móvil y header sticky.
- [x] La ruta 404 se muestra dentro del shell privado autenticado.
- [x] Las vistas semánticas de progreso y plan incluyen descripción oculta y labels asociados.
- [x] Login/Registro usan el nuevo layout y `Link` de React Router.
- [x] El proyecto compila con `npm run lint` y `npm run build` en `frontend/`.
- [x] La documentación de `AGENTS.md` refleja el estado real del rediseño y del plan de cierre (F0–F5 + W1–W9; QA manual cross-viewport validado 2026-12-30).

---

## 12. Archivos de referencia

| Área | Archivos principales |
|---|---|
| Tokens y estilos | `frontend/tailwind.config.ts`, `frontend/src/index.css`, `frontend/index.html` |
| Shell | `frontend/src/layouts/MainLayout.tsx`, `frontend/src/layouts/AuthLayout.tsx` |
| UI base | `frontend/src/components/ui/*` (`Card`, `Button`, `Badge`, `StatusBadge`, `ProgressBar`, `Tabs`, `SegmentedControl`, `Modal`, `ConfirmDialog`, `Toolbar`, `DataTable`, `EmptyState`, `Metric`, `SubjectRow`) |
| Dashboard | `frontend/src/pages/DashboardPage.tsx`, `frontend/src/components/dashboard/*`, `frontend/src/hooks/useChartAnimation.ts` |
| Auth | `frontend/src/pages/LoginPage.tsx`, `RegisterPage.tsx`, `frontend/src/components/auth/*` (`AuthPreviewPanel`), `frontend/src/layouts/AuthLayout.tsx` |
| Carreras | `frontend/src/components/carrera/CarrerasPage.tsx`, `frontend/src/components/carrera/CarreraCard.tsx`, `frontend/src/pages/CarreraDetailPage.tsx` |
| Progreso | `frontend/src/pages/ProgresoPage.tsx`, `frontend/src/components/progreso/*` (`ResumenProgreso`, `Filtros`, `ProgresoTree`, `MateriaProgresoRow`), `frontend/src/components/correlativas/*` |
| Créditos | `frontend/src/pages/CreditosPage.tsx`, `frontend/src/components/creditos/*` (`CreditosResumenCard`, `CategoriaCreditosCard`, `ActividadCreditoRow`, `SistemaCreditosCard`), `pages/CarreraDetailPage.tsx` |
| Planificación | `frontend/src/pages/PlanificacionesPage.tsx`, `PlanificacionPage.tsx`, `TrayectoriaPage.tsx`, `ProgresoPlanificacionPage.tsx`, `frontend/src/components/planificacion/*` |
| Admin | `frontend/src/pages/AdminPage.tsx`, `UsuarioDetailPage.tsx`, `MateriaDetailPage.tsx`, `frontend/src/components/admin/*` |
| Plan de cierre | `docs/implementaciones/plan-cierre-rediseno-ui-ux.md` (decisiones cerradas §2, workstreams W1–W9, QA §7) |

# AGENTS.md

## Estado del proyecto

Backend implementado en `backend/`. Frontend implementado en `frontend/` (React 19 + Vite 8, `npm run lint` con oxlint sin warnings y `npm run build` OK). Ejecutable de escritorio implementado en `desktop/` (Electron) que empaqueta frontend + backend en un único `.exe`; ver `docs/implementaciones/ejecutable-desktop-electron.md`. Ver `docs/backend-guide.md` y `docs/frontend-implementation-step-by-step.md` para el estado actual.

### Compilar el ejecutable de escritorio (rebuild)

```bash
cd backend  && npm run build && npm run package:exe   # backend/release/backend.exe (pkg)
cd frontend && npm run build                          # frontend/dist
cd desktop  && npm run dist                           # desktop/dist/AppUniversitaria-<version>.exe (portable)
```

> El backend empaquetado usa `dist/src/main.js` como entrypoint. En Windows sin admin ni Developer Mode, electron-builder puede fallar al extraer `winCodeSign` por symlinks; ver la sección 9 del doc para el workaround (pre-extraer la caché omitiendo `darwin`). La BD MariaDB es externa: recompilar no borra datos.

## Stack definido en la documentación

- **Backend:** NestJS, TypeScript, TypeORM, MariaDB 11.5, Express, Swagger, class-validator
- **Frontend (real):** React 19, Vite 8, Tailwind CSS 3, TypeScript 6, React Router 7, Axios, React Query 5, zustand 5, React Hook Form 7 + Zod 4, recharts 3, oxlint (no ESLint).
- **Módulo admin implementado:** página `/admin` (tabs Carreras/Materias/Plan/Correlativas) para gestión del catálogo académico. Backend sin `RolesGuard` aún (cualquier usuario autenticado puede usarla). Ver `docs/backend/admin-carreras-materias-module.md`.
- **Sistema de créditos por actividades (HECHO):** modelo de créditos por actividades (seminarios, proyectos, idiomas, etc.) con requisitos por carrera. Backend en `backend/src/modules/creditos/` (8 tablas: `sistema_creditos`, `categoria_credito`, `actividad_credito`, `carrera_categoria_credito`, `carrera_actividad_credito`, `carrera_actividad_requisito_materia`, `progreso_actividad`), endpoint `PUT /carreras/:id/creditos/actividades/:carreraActividadCreditoId/requisitos`, `GET /estadisticas/creditos-progreso`. Frontend: editor en pestaña Créditos de `/admin/carreras/:id` (tab persistido en localStorage); página `/creditos` rediseñada en F2 (cifra grande, barra, «faltan N créditos», progreso por categoría, categorías desplegables en orden estable, actividades con checkbox accesible de 44 px, requisitos como chips con estado y motivo inline); `SistemaCreditosCard` como resumen plegable en detalle de carrera; en el dashboard los créditos de materias y los de actividades se muestran por separado (sin `CreditosProgresoChart`). **Catálogo global gestionable en `/admin` → tab Créditos** (tabs Categorías/Actividades, edición y borrado lógico con `activo`; lo inactivo no aparece para usuarios y nunca se borra el progreso). Ver `docs/implementaciones/sistema-de-creditos.md` y `docs/implementaciones/creditos-admin-tabs-borrado-logico.md`.
- **Progreso simulado del plan desde trayectoria (HECHO):** endpoint `GET /planificacion/periodos/:id/progreso-plan` (solo lectura, sin notas/tipos, valida pertenencia del usuario con `403`, calcula ancestros por `planificacion_origen_id`, grilla actual y progreso real `Completada`; tests en `planificacion.service.spec.ts`) + página `/planificacion/:id/progreso` accesible desde `PlanificacionPage` con botón `Ver progreso del plan`, vistas árbol/tabla/correlativas, resumen y camino de planificaciones, estado celeste `CompletadaEnPeriodo`. Ver `docs/implementaciones/progreso-planificacion-trayectoria.md`.
- **Dashboard refactorizado (HECHO, actualizado en rediseño F2):** estilo Suizo + gráficos recharts, hook `useEstadisticas`, `ChartTooltip`, endpoints `notas-distribucion` y `progreso-por-anio`. Desde F2 el dashboard es «Tu próximo paso»: hero «Podés cursar ahora» con lista de materias habilitadas (calculada del plan de estudios), resumen separado de créditos de materias y créditos de actividades, franja de expediente con divisores, `ProgresoPorAnioChart` y «Análisis» plegables (`MateriasPorEstadoChart` + `NotasDistribucionChart` con animación una vez por sesión vía `useChartAnimation`) y «Mis carreras» solo con más de una carrera; se retiraron `StatCards` y `CreditosProgresoChart`. Ver `docs/implementaciones/refactor-dashboard-page.md` y `docs/implementaciones/rediseno-ui-ux-por-pagina.md`.
- **Gestión de usuarios en admin (HECHO):** tab "Usuarios" en `/admin` (listado paginado con búsqueda/filtros, edición de nombre, baja/restauración lógica con `activo`) + página de detalle `/admin/usuarios/:id` (perfil sanitizado, inscripciones activas/inactivas, inscribir/desactivar/reactivar/eliminar definitivo). La baja es efectiva de inmediato: el login rechaza inactivos (`403`) y `JwtStrategy` valida `activo` (`401`). El progreso nunca se borra. Ver `docs/implementaciones/tab-usuarios-admin.md`.
- **Vista de correlativas en árbol horizontal (HECHO):** tercera vista `Vista correlativas` en `/carreras/:id` y vista alternativa `Vista lista | Vista correlativas` en `/progreso`. Grafo horizontal agrupado por año/cuatrimestre con cards de altura dinámica, flechas ortogonales redondeadas con carriles en huecos variables, botón `Focus` por card (materia + vecinos directos), edición de progreso desde el grafo y notas con colores por rango (visibles en Progreso, ocultas en el detalle del plan). Ver `docs/implementaciones/vista-correlativas-arbol.md`.
- **Excepciones de correlativas (HECHO):** botón `Excepción` en la planificación que habilita materias a las que falta exactamente una correlativa por aprobar. Solo aplica a materias con dos o más correlativas (una sola correlativa debe aprobarse o estar planificada en un ancestro). Se persiste con `periodo_planificacion.excepcion_correlativas`; los endpoints `GET/POST/DELETE /planificacion/periodos/:id/excepcion` exponen el estado, activan y desactivan la excepción (desactivar quita de la planificación y de la lista las materias agregadas por excepción, e informa impacto en planificaciones futuras). El cálculo reutiliza progreso real + materias planificadas en períodos ancestros de la trayectoria; los forks hermanos no cuentan. No modifica el progreso ni las validaciones de `ProgresoService`. Ver `docs/implementaciones/excepciones-de-correlativas.md`.
- **Ejecutable de escritorio (HECHO):** proyecto `desktop/` (Electron + electron-builder) que empaqueta el frontend (`dist`) y lanza el backend (`backend/release/backend.exe`, generado con `@yao-pkg/pkg`) como proceso hijo en `localhost:3000`. Al abrir `desktop/dist/AppUniversitaria-<version>.exe` (portable) arranca todo. El ícono sale de `frontend/src/assets/Gemini_Generated_Image_w44jfhw44jfhw44j.jpeg` → `desktop/build/icon.ico`. La base MariaDB es externa (no se empaqueta; recompilar el `.exe` no borra datos). Ver `docs/implementaciones/ejecutable-desktop-electron.md`.
- **Revisión de UI y accesibilidad (HECHO):** `BackButton` reemplaza `navigate(-1)` con destinos explícitos; variantes consistentes (`Cancelar/Cerrar` ghost, `Editar` outline, excepción activa ámbar); `Modal` accesible con focus trap, `Escape`, restauración de foco y bloqueo/restauración de scroll de la página; `Accordion` con altura dinámica, `aria-controls`, `aria-hidden` e `inert`; `SegmentedControl` con navegación por teclado; `FiltroBusqueda` con limpieza y debounce cancelable; `ProgresoPage` con controles en dos filas y estado vacío filtrado; botones **Expandir todo / Contraer todo** solo en árboles reales (`CarreraDetailPage`, `ProgresoPage`, `ProgresoPlanificacionPage`), no en `TrayectoriaPage`/`ArbolTrayectoria`. Ver `docs/implementaciones/revision-ui-modales-accesibilidad.md`.
- **Rediseño UI/UX «expediente académico vivo»:** F0–F5 implementadas en código. Tokens nuevos (paleta tinta/papel, `accent-text`, estados semánticos con pendiente neutro), IBM Plex Sans/Serif/Mono empaquetadas localmente con `@fontsource` (sin Google Fonts), marca unificada «Seguimiento Universitario», foco global de 2 px, `PageContainer`, `PageHeader`, `Breadcrumb`, `DropdownMenu`, `Card` con subcomponentes y sin padding duplicado, `StatusBadge`/`EmptyState`/`ProgressBar` refactorizados, sidebar con Planificación+Trayectorias agrupados, estado activo por prefijo y ancho máximo de contenido. F2: Dashboard «Tu próximo paso» (lista completa de materias habilitadas, créditos de materias y de actividades en cards separadas con botón propio en actividades, franja con divisores, «Avance por año» y «Análisis» plegables cerrados al cargar, botones unificados); `AuthLayout` de dos columnas sin scroll en escritorio con `AuthPreviewPanel` reutilizable («Tu plan, tu progreso y tus planificaciones de cuatrimestres en un solo lugar», sin trayectorias) y `Link` de React Router; Progreso con `ResumenProgreso` filtrable (sincronizado con `estado` en la URL), vistas Lista/Tabla/Correlativas, `SubjectRow` semántico en escritorio (desde `xl`) con columnas aireadas y ficha apilada en móvil, acciones de 40–44 px solo con iconos (detalle sin texto) y toolbar con búsqueda/Expandir-Contraer; Créditos con resumen + categorías desplegables en orden estable (sin saltos al completar) + `ActividadCreditoRow` con checkbox accesible. F3: hub único de Planificación con `SegmentedControl` («Período a período» / «Trayectoria a largo plazo»), `/trayectorias` redirige a `/planificaciones?modo=trayectorias` (se eliminó `TrayectoriasPage`), cards enteramente clickeables con `Abrir`, CTA único en `PageHeader` (sin duplicar en estados vacíos) y descripción a todo el ancho; `PlanificacionPage` con `PageHeader` + `DropdownMenu`, barra sticky solo cuando hay cambios, modal de eliminar período que avisa la eliminación en cadena de las planificaciones que continúan, `ResumenCarga`, panel de materias de 320 px con búsqueda y calendario responsive (modal «Agregar materia» y tabs por día en móvil, celdas sin «Vacío»; ambos cards de escritorio con alto máximo 660 px coincidente y scroll interno, chips con nombre completo y código como tag `codigo-chip`); `TrayectoriaPage` sin scroll de página (alto fijo al viewport, overflow de `html`/`body` bloqueado y barras ocultas), árbol a pantalla completa con pan por arrastre en ambos ejes y barras ocultas, zoom 50–200 % (pasos de 25 %), «Continuar desde acá» en conectores, sin botón global «Nueva planificación», todas las materias visibles por card y timeline vertical en móvil; `PlanViewer` reutilizable (`PlanEstudiosTree`/`PlanEstudiosTabla` responsive con etiquetas de estado sin recorte/`MapaCorrelativas` + modal de detalle) compartido por `CarreraDetailPage` y `ProgresoPlanificacionPage` (badge «Progreso simulado», resumen en franja compacta con créditos y camino de planificaciones como timeline). F4: Catálogo y admin (careras, materias, créditos, usuarios) con CRUD completo, modales, tablas con paginación/filtros, detalle de inscripción/inscripto y 404.orio (desde `xl`) con columnas aireadas y ficha apilada en móvil, acciones de 40–44 px solo con iconos (detalle sin texto) y toolbar con búsqueda/Expandir-Contraer; Créditos con resumen + categorías desplegables en orden estable (sin saltos al completar) + `ActividadCreditoRow` con checkbox accesible. F3: hub único de Planificación con `SegmentedControl` («Período a período» / «Trayectoria a largo plazo»), `/trayectorias` redirige a `/planificaciones?modo=trayectorias` (se eliminó `TrayectoriasPage`), cards enteramente clickeables con `Abrir`, CTA único en `PageHeader` (sin duplicar en estados vacíos) y descripción a todo el ancho; `PlanificacionPage` con `PageHeader` + `DropdownMenu`, barra sticky solo cuando hay cambios, modal de eliminar período que avisa la eliminación en cadena de las planificaciones que continúan, `ResumenCarga`, panel de materias de 320 px con búsqueda y calendario responsive (modal «Agregar materia» y tabs por día en móvil, celdas sin «Vacío»; ambos cards de escritorio con alto máximo 660 px coincidente y scroll interno, chips con nombre completo y código como tag `codigo-chip`); `TrayectoriaPage` sin scroll de página (alto fijo al viewport, overflow de `html`/`body` bloqueado y barras ocultas), árbol a pantalla completa con pan por arrastre en ambos ejes y barras ocultas, zoom 50–200 % (pasos de 25 %), «Continuar desde acá» en conectores, sin botón global «Nueva planificación», todas las materias visibles por card y timeline vertical en móvil; `PlanViewer` reutilizable (`PlanEstudiosTree`/`PlanEstudiosTabla` responsive con etiquetas de estado sin recorte/`MapaCorrelativas` + modal de detalle) compartido por `CarreraDetailPage` y `ProgresoPlanificacionPage` (badge «Progreso simulado», resumen en franja compacta con créditos y camino de planificaciones como timeline). QA manual visual final pendiente. Ver `docs/implementaciones/rediseno-ui-ux-por-pagina.md`.
- **Package manager:** npm (todos)
- **Node:** 20 LTS

## Dónde arrancar

1. Leer `docs/database-design.md` — modelo de datos completo con 11 tablas, relaciones M:N, correlativas auto-referenciadas, bloques horarios fijos.
2. Leer `docs/backend-guide.md` — estructura modular de NestJS, configuración de TypeORM, validación, swagger.
3. Leer `docs/frontend-guide.md` — estructura de páginas, store (zustand + React Query), rutas, componentes reutilizables.
4. Los archivos en `docs/backend/`, `docs/frontend/` y `docs/security/` tienen especificaciones detalladas por módulo/página.
5. Para el ejecutable de escritorio (Electron + `@yao-pkg/pkg`), leer `docs/implementaciones/ejecutable-desktop-electron.md`.

## Reglas de negocio clave (documentadas en `docs/`)

- **Nota:** INT entre 4 y 10, obligatoria solo cuando estado = Completada.
- **Tipo aprobación:** ENUM('Final', 'Promocion'), obligatorio con Completada.
- **Correlativas:** validar antes de permitir "En Proceso" o "Completada".
- **Bloques horarios:** 7 bloques fijos de 2h (08-10, 10-12, ..., 20-22). Lunes a Sábado.
- **Periodos de planificación:** Verano, 1er Cuatrimestre, 2do Cuatrimestre. Múltiples variantes por período (campo `nombre`).

## Convenciones del modelo de datos

- PK: `{tabla}_id` INT AUTO_INCREMENT.
- FK: nombre explícito, NOT NULL, con índice.
- Tablas pivote para M:N: `usuario_carrera`, `carrera_materia`, `correlativa`.
- `estado_materia` es tabla catálogo (no ENUM) con valores: Pendiente (1), En Proceso (2), Completada (3).

## Documentación referenciada

| Archivo | Contenido |
|---|---|
| `docs/database-design.md` | ERD Mermaid, 11 tablas, consultas SQL de estadísticas |
| `docs/backend-guide.md` | Estructura NestJS por módulos, TypeORM relations, validation pipe, swagger setup |
| `docs/backend-implementation-step-by-step.md` | Backend: guía de implementación paso a paso |
| `docs/frontend-implementation-step-by-step.md` | Frontend: guía de implementación paso a paso |
| `docs/api-endpoints.md` | Referencia de endpoints REST del backend para el frontend |
| `docs/frontend-guide.md` | Estructura React, rutas, store, hooks, componentes, formularios |
| `docs/backend/auth-module.md` | Endpoints, DTOs, JwtAuthGuard, JwtStrategy |
| `docs/backend/users-module.md` | Perfil, inscripción a carreras |
| `docs/backend/carreras-materias-module.md` | Plan de estudios, correlativas auto-referenciadas |
| `docs/backend/admin-carreras-materias-module.md` | Módulo admin backend: carreras, materias, plan, correlativas |
| `docs/backend/progreso-module.md` | Estados, notas, validación de correlativas |
| `docs/backend/planificacion-horarios-module.md` | Periodos, bloques, conflictos horarios |
| `docs/backend/estadisticas-module.md` | Promedio, cuatrimestres restantes, queries SQL |
| `docs/backend/trayectoria-module.md` | Trayectoria entity, endpoints, fork validation, árbol de bifurcaciones |
| `docs/frontend/login-registro-page.md` | Formularios, validación Zod, barra de fortaleza |
| `docs/frontend/dashboard-page.md` | Tarjetas, gráficos, selector multi-carrera |
| `docs/frontend/plan-estudios-page.md` | Detalle de carrera: vistas árbol, tabla y correlativas (grafo horizontal, Focus, modal sin nota) |
| `docs/frontend/progreso-academico-page.md` | Progreso: vistas lista y correlativas (grafo editable, Focus) |
| `docs/frontend/planificador-horarios-page.md` | Calendario drag & drop, store zustand |
| `docs/frontend/admin-page.md` | Módulo admin: carreras, materias, plan, correlativas, chips neon-cyan |
| `docs/frontend/trayectorias-page.md` | Hub de planificación (modo trayectorias), TrayectoriaPage sin scroll, ArbolTrayectoria con pan y zoom |
| `docs/security/jwt-auth-specification.md` | Payload JWT, Passport strategy, Axios interceptor, PrivateRoute |
| `docs/implementaciones/refactor-dashboard-page.md` | Dashboard final: StatCards, gráficos recharts, useEstadisticas, ChartTooltip, fixes UX, animaciones |
| `docs/implementaciones/refactor-css-estilo-suizo.md` | Design tokens Suizo, migración de componentes, secciones 7.10/7.11 (Charts/StatCards) |
| `docs/implementaciones/sistema-de-creditos.md` | Créditos por actividades: 8 tablas, requisitos por carrera, CreditosEditor, página `/creditos`, CreditosProgresoChart |
| `docs/implementaciones/refactor-admin-module.md` | Refactor módulo admin: tabs, persistencia en localStorage, chips neon-cyan |
| `docs/implementaciones/editar-plan-estudios.md` | Edición de posición de materias en el plan de estudios |
| `docs/implementaciones/planificacionesSucesivas.md` | Planificaciones sucesivas, fork de trayectorias |
| `docs/implementaciones/progreso-compartido-entre-carreras.md` | Progreso compartido entre carreras |
| `docs/implementaciones/arbol-horizontal-trayectoria.md` | Árbol de trayectoria horizontal con cards, drag-to-scroll |
| `docs/implementaciones/vista-correlativas-arbol.md` | Vista de correlativas en árbol horizontal: grafo, layout dinámico, flechas ortogonales, Focus, integración en CarreraDetail y Progreso |
| `docs/implementaciones/creditos-admin-tabs-borrado-logico.md` | Catálogo global de créditos en `/admin` (tabs Categorías/Actividades), edición y borrado lógico con `activo`, el progreso nunca se borra |
| `docs/implementaciones/tab-usuarios-admin.md` | Tab Usuarios en `/admin` + página de detalle `/admin/usuarios/:id`: listado paginado, edición, baja/restauración lógica, hardening de auth (`activo`) |
| `docs/implementaciones/progreso-planificacion-trayectoria.md` | Progreso simulado del plan desde trayectoria |
| `docs/implementaciones/ejecutable-desktop-electron.md` | Ejecutable único de Windows con Electron + `@yao-pkg/pkg`: build del backend a `.exe`, protocolo `app://`, `extraResources`, ícono, flujo de actualización y BD externa |
| `docs/implementaciones/revision-ui-modales-accesibilidad.md` | Revisión de UI: `BackButton`, variantes de botones, `Modal` accesible con bloqueo de scroll, `Accordion`, `SegmentedControl`, filtros cancelables, layout de `ProgresoPage` y alcance de Expandir/Contraer |
| `docs/implementaciones/rediseno-ui-ux-por-pagina.md` | Rediseño UI/UX «expediente académico vivo»: tokens, tipografía IBM Plex local, componentes nuevos, rediseño por página, fases F0–F5 y criterios de aceptación |

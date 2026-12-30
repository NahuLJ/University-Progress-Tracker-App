# AGENTS.md

## Estado del proyecto

Backend `backend/`. Frontend `frontend/` (React 19, Vite 8; `npm run lint` oxlint sin warnings; `npm run build` OK). Escritorio `desktop/` (Electron) empaqueta frontend + backend en único `.exe`; ver `docs/implementaciones/ejecutable-desktop-electron.md`. Estado: `docs/backend-guide.md` y `docs/frontend-implementation-step-by-step.md`.

### Compilar el ejecutable de escritorio (rebuild)

```bash
cd backend  && npm run build && npm run package:exe   # backend/release/backend.exe (pkg)
cd frontend && npm run build                          # frontend/dist
cd desktop  && npm run dist                           # desktop/dist/AppUniversitaria-<version>.exe (portable)
```

> Backend empaquetado usa `dist/src/main.js` entrypoint. Windows sin admin ni Developer Mode: electron-builder puede fallar al extraer `winCodeSign` por symlinks; ver sección 9 doc, workaround pre-extraer caché omitiendo `darwin`. BD MariaDB externa: recompilar no borra datos.

## Stack definido en la documentación

- **Backend:** NestJS, TypeScript, TypeORM, MariaDB 11.5, Express, Swagger, class-validator
- **Frontend (real):** React 19, Vite 8, Tailwind CSS 3, TypeScript 6, React Router 7, Axios, React Query 5, zustand 5, React Hook Form 7 + Zod 4, recharts 3, oxlint (no ESLint).
- **Módulo admin implementado:** página `/admin` (tabs Carreras/Materias/Plan/Correlativas) gestión catálogo académico. Backend sin `RolesGuard` aún (cualquier usuario autenticado puede usarla). Ver `docs/backend/admin-carreras-materias-module.md`.
- **Sistema de créditos por actividades (HECHO):** modelo créditos (seminarios, proyectos, idiomas, etc.) requisitos por carrera. Backend `backend/src/modules/creditos/` (8 tablas: `sistema_creditos`, `categoria_credito`, `actividad_credito`, `carrera_categoria_credito`, `carrera_actividad_credito`, `carrera_actividad_requisito_materia`, `progreso_actividad`), endpoint `PUT /carreras/:id/creditos/actividades/:carreraActividadCreditoId/requisitos`, `GET /estadisticas/creditos-progreso`. Frontend: editor pestaña Créditos `/admin/carreras/:id` (tab localStorage); página `/creditos` F2 (cifra grande, barra, «faltan N créditos», progreso categoría, categorías desplegables orden estable, actividades checkbox accesible 44 px, requisitos chips estado y motivo inline); `SistemaCreditosCard` resumen plegable detalle carrera; dashboard separa créditos materias y actividades (sin `CreditosProgresoChart`). **Catálogo global `/admin` → tab Créditos** (tabs Categorías/Actividades, edición y borrado lógico `activo`; inactivo no aparece usuarios, nunca borra progreso). Ver `docs/implementaciones/sistema-de-creditos.md` y `docs/implementaciones/creditos-admin-tabs-borrado-logico.md`.
- **Progreso simulado del plan desde trayectoria (HECHO):** endpoint `GET /planificacion/periodos/:id/progreso-plan` (solo lectura, sin notas/tipos, valida pertenencia usuario `403`, calcula ancestros `planificacion_origen_id`, grilla actual y progreso real `Completada`; tests `planificacion.service.spec.ts`) + página `/planificacion/:id/progreso` accesible `PlanificacionPage` botón `Ver progreso del plan`, vistas árbol/tabla/correlativas, resumen y camino planificaciones, estado celeste `CompletadaEnPeriodo`. Ver `docs/implementaciones/progreso-planificacion-trayectoria.md`.
- **Dashboard refactorizado (HECHO, actualizado rediseño F2):** estilo Suizo + gráficos recharts, hook `useEstadisticas`, `ChartTooltip`, endpoints `notas-distribucion` y `progreso-por-anio`. Desde F2 dashboard «Tu próximo paso»: hero «Podés cursar ahora» materias habilitadas (plan estudios), resumen separado créditos materias y actividades, franja expediente divisores, `ProgresoPorAnioChart` y «Análisis» plegables (`MateriasPorEstadoChart` + `NotasDistribucionChart` animación una vez sesión vía `useChartAnimation`) y «Mis carreras» solo con más de una carrera; retirados `StatCards` y `CreditosProgresoChart`. Ver `docs/implementaciones/refactor-dashboard-page.md` y `docs/implementaciones/rediseno-ui-ux-por-pagina.md`.
- **Gestión de usuarios en admin (HECHO):** tab "Usuarios" `/admin` (listado paginado búsqueda/filtros, edición nombre, baja/restauración lógica `activo`) + página detalle `/admin/usuarios/:id` (perfil sanitizado, inscripciones activas/inactivas, inscribir/desactivar/reactivar/eliminar definitivo). Baja efectiva inmediata: login rechaza inactivos (`403`) y `JwtStrategy` valida `activo` (`401`). Progreso nunca se borra. Ver `docs/implementaciones/tab-usuarios-admin.md`.
- **Vista de correlativas en árbol horizontal (HECHO):** tercera vista `Vista correlativas` `/carreras/:id` y alternativa `Árbol | Tabla | Correlativas` `/progreso`. Grafo horizontal agrupado año/cuatrimestre, cards altura dinámica, flechas ortogonales redondeadas carriles huecos variables, botón `Focus` por card (materia + vecinos directos), edición progreso grafo y notas colores por rango (visibles Progreso, ocultas detalle plan). Ver `docs/implementaciones/vista-correlativas-arbol.md`.
- **Excepciones de correlativas (HECHO):** botón `Excepción` planificación habilita materias faltando exactamente una correlativa por aprobar. Solo materias con dos o más correlativas (una sola correlativa debe aprobarse o estar planificada ancestro). Persiste `periodo_planificacion.excepcion_correlativas`; endpoints `GET/POST/DELETE /planificacion/periodos/:id/excepcion` exponen estado, activan y desactivan excepción (desactivar quita planificación y lista materias agregadas excepción, informa impacto planificaciones futuras). Cálculo reutiliza progreso real + materias planificadas períodos ancestros trayectoria; forks hermanos no cuentan. No modifica progreso ni validaciones `ProgresoService`. Ver `docs/implementaciones/excepciones-de-correlativas.md`.
- **Ejecutable de escritorio (HECHO):** proyecto `desktop/` (Electron + electron-builder) empaqueta frontend (`dist`) y lanza backend (`backend/release/backend.exe`, generado `@yao-pkg/pkg`) proceso hijo `localhost:3000`. Abrir `desktop/dist/AppUniversitaria-<version>.exe` (portable) arranca todo. Ícono sale `frontend/src/assets/Gemini_Generated_Image_w44jfhw44jfhw44j.jpeg` → `desktop/build/icon.ico`. BD MariaDB externa (no empaqueta; recompilar `.exe` no borra datos). Ver `docs/implementaciones/ejecutable-desktop-electron.md`.
- **Revisión de UI y accesibilidad (HECHO):** `BackButton` reemplaza `navigate(-1)` destinos explícitos; variantes consistentes (`Cancelar/Cerrar` ghost, `Editar` outline, excepción activa ámbar); `Modal` accesible focus trap, `Escape`, restauración foco y bloqueo/restauración scroll página; `Accordion` altura dinámica, `aria-controls`, `aria-hidden` e `inert`; `SegmentedControl` navegación teclado; `FiltroBusqueda` limpieza debounce cancelable; `ProgresoPage` controles dos filas y estado vacío filtrado; botones **Expandir todo / Contraer todo** solo árboles reales (`CarreraDetailPage`, `ProgresoPage`, `ProgresoPlanificacionPage`), no `TrayectoriaPage`/`ArbolTrayectoria`. Ver `docs/implementaciones/revision-ui-modales-accesibilidad.md`.
- **Rediseño UI/UX «expediente académico vivo»:** F0–F5 hechas + cierre de brechas W1–W6 (2026-12-30; W7–W9 y QA manual final cross-viewport pendientes, ver `docs/implementaciones/plan-cierre-rediseno-ui-ux.md`). Tokens tinta/papel, `accent-text`, estados semánticos pendiente neutro; IBM Plex Sans/Serif/Mono locales `@fontsource` (sin Google Fonts); marca «Seguimiento Universitario»; foco global 2 px con offset 2 px; `PageContainer`, `PageHeader`, `Breadcrumb`, `DropdownMenu`, `Card` subcomponentes sin padding duplicado; `StatusBadge`/`EmptyState`/`ProgressBar` refactorizados; sidebar Planificación+Trayectorias agrupados, activo prefijo, ancho máximo. F2: Dashboard «Tu próximo paso» (materias habilitadas; créditos materias y actividades cards separadas botón actividades; franja divisores; «Avance por año» y «Análisis» plegables cerrados al cargar; botones unificados); `AuthLayout` dos columnas sin scroll escritorio con `AuthPreviewPanel` («Tu plan, tu progreso y tus planificaciones de cuatrimestres en un solo lugar», sin trayectorias; `<aside>` completo oculto a alturas ≤700 px; autofocus en email) y `Link` React Router; Progreso `ResumenProgreso` filtrable (sincronizado `estado`/`q` con URL bidireccional incl. atrás/adelante; limpiar filtros cancela debounce y enfoca buscador), vistas Árbol/Tabla/Correlativas (Correlativas también en móvil con scroll interno e indicador visible), `SubjectRow` semántico escritorio desde `xl` (fichas apiladas por debajo de `xl`), acciones icon-only 44 px con `aria-label`/`title` (detalle sin texto; reinicio «Reiniciar progreso» con icono `restore`), toolbar búsqueda/Expandir-Contraer; Créditos resumen, categorías desplegables orden estable (sin saltos al completar), badge textual «Pendiente»/«Cumplida» + fracción, `ActividadCreditoRow` checkbox accesible 44 px, foco 2 px offset en `Accordion`/`CategoriaCreditosCard`. F3: hub único Planificación `SegmentedControl` («Período a período» / «Trayectoria a largo plazo»), `/trayectorias` redirige `/planificaciones?modo=trayectorias` (eliminó `TrayectoriasPage`), cards clickeables `Abrir`, CTA único `PageHeader` (sin duplicar vacíos), descripción todo ancho; `PlanificacionPage` `PageHeader` + `DropdownMenu`, barra sticky solo cambios (no duplica «Guardar cambios» en el header), modal eliminar período avisa eliminación cadena planificaciones continúan, `ResumenCarga`, panel materias 320 px búsqueda calendario responsive (modal «Agregar materia», tabs día móvil, celdas sin «Vacío»; ambos cards escritorio alto máximo 660 px coincidente scroll interno, chips nombre completo código tag `codigo-chip`); `TrayectoriaPage` sin scroll página (alto fijo viewport, overflow `html`/`body` bloqueado, barras ocultas), árbol pantalla completa pan arrastre ambos ejes barras ocultas, zoom 50–200 % (pasos 25 %), «Continuar desde acá» conectores, sin botón global «Nueva planificación», todas materias visibles por card timeline vertical móvil; `PlanViewer` reutilizable (`PlanEstudiosTree`/`PlanEstudiosTabla` responsive etiquetas estado sin recorte/`MapaCorrelativas` + modal detalle) compartido `CarreraDetailPage` y `ProgresoPlanificacionPage` (badge «Progreso simulado», resumen franja compacta créditos camino planificaciones timeline). F4: Catálogo y admin (carreras, materias, créditos, usuarios) CRUD completo, modales, tablas paginación/filtros, detalle inscripción/inscripto y 404. W3/W4 (2026-12-30): Carreras deriva desinscriptas de `inactivas.data` en bloque plegable «Desinscriptas (n)» (`Accordion`), `CarreraCard` con variantes activa/inactiva/explorar (barra `ProgressBar`, «x de y materias», «Continuar progreso» setea `usuarioCarreraId` en `useCarreraStore`, «Ver plan», sin links anidados; progreso vía `useCarrerasResumen` con fallback), explorar liviano con nota de alcance local, vacíos con CTA y `CarrerasSkeleton` alineado. W5 (2026-12-30): `CarreraDetailPage` hero único `PageHeader` (estado, metadatos, primaria «Continuar progreso»/«Inscribirse»/«Volver a inscribirse», destructivas solo en `DropdownMenu` con confirmación que explica impacto), `PlanViewer` selector de vistas en el encabezado del plan, Correlativas también en móvil con `PageContainer bleed` vía `LayoutBleedContext` y scroll propio con indicador, `PlanEstudiosTabla` breakpoint `xl`, fila completa clickeable con foco y teclado, columnas Nota/Tipo y expansión accesible de detalles (orden, créditos, carga, tipo) en móvil. W6 (2026-12-30): componentes compartidos `Toolbar`/`ToolbarSearch` y `DataTable` (`frontend/src/components/ui/`); Admin con `Card padding="none"` + `CardBody padding="none"`, `Toolbar` por sección (búsqueda a la izquierda, filtros y CTA a la derecha, sin títulos redundantes con los tabs), `DataTable` semántico (`role="table"`/`row`/`columnheader`/`cell`, encabezado sticky en `lg+`, cabecera de acciones `sr-only`, acciones al final en `DropdownMenu`, ficha apilada en móvil) en Carreras, Materias, Usuarios y Créditos (categorías/actividades); listas siempre con inactivas (`incluirInactivos: true`) y `FiltrosModal` solo de ordenamiento; badge `Activa/Inactiva` (`Activo/Inactivo`) siempre visible; vacíos con `EmptyState` compacto + CTA contextual; créditos sin `shrink-0` y con `flex-wrap`/fichas en móvil; confirmaciones de baja lógica explican que el progreso no se borra; `AdminTabs` con totales reales. W1/W2: foco 2 px offset 2 px, tamaños de botón 32/36/44 escritorio y 44 móvil, `Tabs` accesibles (roving/aria), contadores `AdminTabs`, skeletons alineados. QA: lint/build OK; QA visual móvil de Progreso a 425 px OK; QA manual cross-viewport pendiente. Ver `docs/implementaciones/rediseno-ui-ux-por-pagina.md` y `docs/implementaciones/plan-cierre-rediseno-ui-ux.md`.
- **Package manager:** npm (todos)
- **Node:** 20 LTS

## Dónde arrancar

1. Leer `docs/database-design.md` — modelo datos completo: 11 tablas, relaciones M:N, correlativas auto-referenciadas, bloques horarios fijos.
2. Leer `docs/backend-guide.md` — estructura modular NestJS, config TypeORM, validación, swagger.
3. Leer `docs/frontend-guide.md` — estructura páginas, store (zustand + React Query), rutas, componentes reutilizables.
4. Archivos `docs/backend/`, `docs/frontend/` y `docs/security/` especificaciones detalladas por módulo/página.
5. Para ejecutable escritorio (Electron + `@yao-pkg/pkg`), leer `docs/implementaciones/ejecutable-desktop-electron.md`.

## Reglas de negocio clave (documentadas en `docs/`)

- **Nota:** INT entre 4 y 10, obligatoria solo cuando estado = Completada.
- **Tipo aprobación:** ENUM('Final', 'Promocion'), obligatorio con Completada.
- **Correlativas:** validar antes de permitir "En Proceso" o "Completada".
- **Bloques horarios:** 7 bloques fijos de 2h (08-10, 10-12, ..., 20-22). Lunes a Sábado.
- **Periodos de planificación:** Verano, 1er Cuatrimestre, 2do Cuatrimestre. Múltiples variantes por período (campo `nombre`).

## Convenciones del modelo de datos

- PK: `{tabla}_id` INT AUTO_INCREMENT.
- FK: nombre explícito, NOT NULL, con índice.
- Tablas pivote M:N: `usuario_carrera`, `carrera_materia`, `correlativa`.
- `estado_materia` tabla catálogo (no ENUM) valores: Pendiente (1), En Proceso (2), Completada (3).

## Documentación referenciada

| Archivo | Contenido |
|---|---|
| `docs/database-design.md` | ERD Mermaid, 11 tablas, SQL estadísticas |
| `docs/backend-guide.md` | Estructura NestJS módulos, TypeORM relations, validation pipe, swagger setup |
| `docs/backend-implementation-step-by-step.md` | Backend: guía implementación paso a paso |
| `docs/frontend-implementation-step-by-step.md` | Frontend: guía implementación paso a paso |
| `docs/api-endpoints.md` | Referencia endpoints REST backend frontend |
| `docs/frontend-guide.md` | Estructura React, rutas, store, hooks, componentes, formularios |
| `docs/backend/auth-module.md` | Endpoints, DTOs, JwtAuthGuard, JwtStrategy |
| `docs/backend/users-module.md` | Perfil, inscripción carreras |
| `docs/backend/carreras-materias-module.md` | Plan estudios, correlativas auto-referenciadas |
| `docs/backend/admin-carreras-materias-module.md` | Módulo admin backend: carreras, materias, plan, correlativas |
| `docs/backend/progreso-module.md` | Estados, notas, validación correlativas |
| `docs/backend/planificacion-horarios-module.md` | Periodos, bloques, conflictos horarios |
| `docs/backend/estadisticas-module.md` | Promedio, cuatrimestres restantes, queries SQL |
| `docs/backend/trayectoria-module.md` | Trayectoria entity, endpoints, fork validation, árbol bifurcaciones |
| `docs/frontend/login-registro-page.md` | Formularios, validación Zod, barra fortaleza |
| `docs/frontend/dashboard-page.md` | Tarjetas, gráficos, selector multi-carrera |
| `docs/frontend/plan-estudios-page.md` | Detalle carrera: vistas árbol, tabla y correlativas (grafo horizontal, Focus, modal sin nota) |
| `docs/frontend/progreso-academico-page.md` | Progreso: vistas lista y correlativas (grafo editable, Focus) |
| `docs/frontend/planificador-horarios-page.md` | Calendario drag & drop, store zustand |
| `docs/frontend/admin-page.md` | Módulo admin: carreras, materias, plan, correlativas, chips neon-cyan |
| `docs/frontend/trayectorias-page.md` | Hub planificación (modo trayectorias), TrayectoriaPage sin scroll, ArbolTrayectoria pan zoom |
| `docs/security/jwt-auth-specification.md` | Payload JWT, Passport strategy, Axios interceptor, PrivateRoute |
| `docs/implementaciones/refactor-dashboard-page.md` | Dashboard final: StatCards, gráficos recharts, useEstadisticas, ChartTooltip, fixes UX, animaciones |
| `docs/implementaciones/refactor-css-estilo-suizo.md` | Design tokens Suizo, migración componentes, secciones 7.10/7.11 (Charts/StatCards) |
| `docs/implementaciones/sistema-de-creditos.md` | Créditos por actividades: 8 tablas, requisitos carrera, CreditosEditor, página `/creditos`, CreditosProgresoChart |
| `docs/implementaciones/refactor-admin-module.md` | Refactor módulo admin: tabs, persistencia localStorage, chips neon-cyan |
| `docs/implementaciones/editar-plan-estudios.md` | Edición posición materias plan estudios |
| `docs/implementaciones/planificacionesSucesivas.md` | Planificaciones sucesivas, fork trayectorias |
| `docs/implementaciones/progreso-compartido-entre-carreras.md` | Progreso compartido entre carreras |
| `docs/implementaciones/arbol-horizontal-trayectoria.md` | Árbol trayectoria horizontal cards, drag-to-scroll |
| `docs/implementaciones/vista-correlativas-arbol.md` | Vista correlativas árbol horizontal: grafo, layout dinámico, flechas ortogonales, Focus, integración CarreraDetail y Progreso |
| `docs/implementaciones/creditos-admin-tabs-borrado-logico.md` | Catálogo global créditos `/admin` (tabs Categorías/Actividades), edición y borrado lógico `activo`, progreso nunca se borra |
| `docs/implementaciones/tab-usuarios-admin.md` | Tab Usuarios `/admin` + página detalle `/admin/usuarios/:id`: listado paginado, edición, baja/restauración lógica, hardening auth (`activo`) |
| `docs/implementaciones/progreso-planificacion-trayectoria.md` | Progreso simulado plan desde trayectoria |
| `docs/implementaciones/ejecutable-desktop-electron.md` | Ejecutable único Windows Electron + `@yao-pkg/pkg`: build backend `.exe`, protocolo `app://`, `extraResources`, ícono, flujo actualización BD externa |
| `docs/implementaciones/revision-ui-modales-accesibilidad.md` | Revisión UI: `BackButton`, variantes botones, `Modal` accesible bloqueo scroll, `Accordion`, `SegmentedControl`, filtros cancelables, layout `ProgresoPage` alcance Expandir/Contraer |
| `docs/implementaciones/rediseno-ui-ux-por-pagina.md` | Rediseño UI/UX «expediente académico vivo»: tokens, tipografía IBM Plex local, componentes nuevos, rediseño página, fases F0–F5 criterios aceptación |
| `docs/implementaciones/plan-cierre-rediseno-ui-ux.md` | Plan de cierre de brechas UI/UX: decisiones cerradas §2, workstreams W1–W9, QA §7 (W1–W4 hechos; W5–W9 y QA final pendientes) |

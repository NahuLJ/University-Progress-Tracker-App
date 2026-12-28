# AGENTS.md

## Estado del proyecto

Backend en `backend/`. Frontend en `frontend/` (React 19 + Vite 8, `npm run lint` con oxlint sin warnings y `npm run build` OK). Ejecutable escritorio en `desktop/` (Electron): empaqueta frontend + backend en un único `.exe`; ver `docs/implementaciones/ejecutable-desktop-electron.md`. Estado actual: `docs/backend-guide.md` y `docs/frontend-implementation-step-by-step.md`.

### Compilar el ejecutable de escritorio (rebuild)

```bash
cd backend  && npm run build && npm run package:exe   # backend/release/backend.exe (pkg)
cd frontend && npm run build                          # frontend/dist
cd desktop  && npm run dist                           # desktop/dist/AppUniversitaria-<version>.exe (portable)
```

> Backend empaquetado usa `dist/src/main.js` como entrypoint. En Windows sin admin ni Developer Mode, electron-builder puede fallar al extraer `winCodeSign` por symlinks; ver sección 9 del doc para workaround (pre-extraer caché omitiendo `darwin`). BD MariaDB externa: recompilar no borra datos.

## Stack definido en la documentación

- **Backend:** NestJS, TypeScript, TypeORM, MariaDB 11.5, Express, Swagger, class-validator
- **Frontend (real):** React 19, Vite 8, Tailwind CSS 3, TypeScript 6, React Router 7, Axios, React Query 5, zustand 5, React Hook Form 7 + Zod 4, recharts 3, oxlint (no ESLint).
- **Módulo admin implementado:** página `/admin` (tabs Carreras/Materias/Plan/Correlativas) para gestión catálogo académico. Backend sin `RolesGuard` aún (cualquier usuario autenticado puede usarla). Ver `docs/backend/admin-carreras-materias-module.md`.
- **Sistema de créditos por actividades (HECHO):** modelo créditos (seminarios, proyectos, idiomas, etc.) con requisitos por carrera. Backend en `backend/src/modules/creditos/` (8 tablas: `sistema_creditos`, `categoria_credito`, `actividad_credito`, `carrera_categoria_credito`, `carrera_actividad_credito`, `carrera_actividad_requisito_materia`, `progreso_actividad`), endpoint `PUT /carreras/:id/creditos/actividades/:carreraActividadCreditoId/requisitos`, `GET /estadisticas/creditos-progreso`. Frontend: editor en pestaña Créditos de `/admin/carreras/:id` (tab persistido localStorage); página `/creditos` rediseñada F2 (cifra grande, barra, «faltan N créditos», progreso por categoría, categorías desplegables en orden estable, actividades con checkbox accesible 44 px, requisitos como chips con estado y motivo inline); `SistemaCreditosCard` resumen plegable en detalle carrera; dashboard separa créditos materias y actividades (sin `CreditosProgresoChart`). **Catálogo global gestionable en `/admin` → tab Créditos** (tabs Categorías/Actividades, edición y borrado lógico con `activo`; inactivo no aparece para usuarios, nunca borra progreso). Ver `docs/implementaciones/sistema-de-creditos.md` y `docs/implementaciones/creditos-admin-tabs-borrado-logico.md`.
- **Progreso simulado del plan desde trayectoria (HECHO):** endpoint `GET /planificacion/periodos/:id/progreso-plan` (solo lectura, sin notas/tipos, valida pertenencia usuario con `403`, calcula ancestros por `planificacion_origen_id`, grilla actual y progreso real `Completada`; tests en `planificacion.service.spec.ts`) + página `/planificacion/:id/progreso` accesible desde `PlanificacionPage` con botón `Ver progreso del plan`, vistas árbol/tabla/correlativas, resumen y camino planificaciones, estado celeste `CompletadaEnPeriodo`. Ver `docs/implementaciones/progreso-planificacion-trayectoria.md`.
- **Dashboard refactorizado (HECHO, actualizado en rediseño F2):** estilo Suizo + gráficos recharts, hook `useEstadisticas`, `ChartTooltip`, endpoints `notas-distribucion` y `progreso-por-anio`. Desde F2 dashboard es «Tu próximo paso»: hero «Podés cursar ahora» con lista materias habilitadas (calculada del plan estudios), resumen separado créditos materias y actividades, franja expediente con divisores, `ProgresoPorAnioChart` y «Análisis» plegables (`MateriasPorEstadoChart` + `NotasDistribucionChart` con animación una vez por sesión vía `useChartAnimation`) y «Mis carreras» solo con más de una carrera; se retiraron `StatCards` y `CreditosProgresoChart`. Ver `docs/implementaciones/refactor-dashboard-page.md` y `docs/implementaciones/rediseno-ui-ux-por-pagina.md`.
- **Gestión de usuarios en admin (HECHO):** tab "Usuarios" en `/admin` (listado paginado con búsqueda/filtros, edición nombre, baja/restauración lógica con `activo`) + página detalle `/admin/usuarios/:id` (perfil sanitizado, inscripciones activas/inactivas, inscribir/desactivar/reactivar/eliminar definitivo). Baja efectiva inmediata: login rechaza inactivos (`403`) y `JwtStrategy` valida `activo` (`401`). Progreso nunca se borra. Ver `docs/implementaciones/tab-usuarios-admin.md`.
- **Vista de correlativas en árbol horizontal (HECHO):** tercera vista `Vista correlativas` en `/carreras/:id` y vista alternativa `Vista lista | Vista correlativas` en `/progreso`. Grafo horizontal agrupado por año/cuatrimestre con cards altura dinámica, flechas ortogonales redondeadas con carriles en huecos variables, botón `Focus` por card (materia + vecinos directos), edición progreso desde grafo y notas con colores por rango (visibles en Progreso, ocultas en detalle plan). Ver `docs/implementaciones/vista-correlativas-arbol.md`.
- **Excepciones de correlativas (HECHO):** botón `Excepción` en planificación habilita materias a las que falta exactamente una correlativa por aprobar. Solo aplica a materias con dos o más correlativas (una sola correlativa debe aprobarse o estar planificada en un ancestro). Se persiste con `periodo_planificacion.excepcion_correlativas`; endpoints `GET/POST/DELETE /planificacion/periodos/:id/excepcion` exponen estado, activan y desactivan excepción (desactivar quita de planificación y lista materias agregadas por excepción, e informa impacto en planificaciones futuras). Cálculo reutiliza progreso real + materias planificadas en períodos ancestros trayectoria; forks hermanos no cuentan. No modifica progreso ni validaciones `ProgresoService`. Ver `docs/implementaciones/excepciones-de-correlativas.md`.
- **Ejecutable de escritorio (HECHO):** proyecto `desktop/` (Electron + electron-builder) empaqueta frontend (`dist`) y lanza backend (`backend/release/backend.exe`, generado con `@yao-pkg/pkg`) como proceso hijo en `localhost:3000`. Al abrir `desktop/dist/AppUniversitaria-<version>.exe` (portable) arranca todo. Ícono sale de `frontend/src/assets/Gemini_Generated_Image_w44jfhw44jfhw44j.jpeg` → `desktop/build/icon.ico`. BD MariaDB externa (no empaqueta; recompilar `.exe` no borra datos). Ver `docs/implementaciones/ejecutable-desktop-electron.md`.
- **Revisión de UI y accesibilidad (HECHO):** `BackButton` reemplaza `navigate(-1)` con destinos explícitos; variantes consistentes (`Cancelar/Cerrar` ghost, `Editar` outline, excepción activa ámbar); `Modal` accesible con focus trap, `Escape`, restauración foco y bloqueo/restauración scroll página; `Accordion` con altura dinámica, `aria-controls`, `aria-hidden` e `inert`; `SegmentedControl` con navegación teclado; `FiltroBusqueda` con limpieza y debounce cancelable; `ProgresoPage` con controles en dos filas y estado vacío filtrado; botones **Expandir todo / Contraer todo** solo en árboles reales (`CarreraDetailPage`, `ProgresoPage`, `ProgresoPlanificacionPage`), no en `TrayectoriaPage`/`ArbolTrayectoria`. Ver `docs/implementaciones/revision-ui-modales-accesibilidad.md`.
- **Rediseño UI/UX «expediente académico vivo»:** F0–F5 implementadas. Tokens nuevos (paleta tinta/papel, `accent-text`, estados semánticos con pendiente neutro), IBM Plex Sans/Serif/Mono locales con `@fontsource` (sin Google Fonts), marca «Seguimiento Universitario», foco global 2 px, `PageContainer`, `PageHeader`, `Breadcrumb`, `DropdownMenu`, `Card` con subcomponentes y sin padding duplicado, `StatusBadge`/`EmptyState`/`ProgressBar` refactorizados, sidebar Planificación+Trayectorias agrupados, estado activo por prefijo, ancho máximo contenido. F2: Dashboard «Tu próximo paso» (lista completa materias habilitadas, créditos materias y actividades en cards separadas con botón propio actividades, franja con divisores, «Avance por año» y «Análisis» plegables cerrados al cargar, botones unificados); `AuthLayout` dos columnas sin scroll escritorio con `AuthPreviewPanel` reutilizable («Tu plan, tu progreso y tus planificaciones de cuatrimestres en un solo lugar», sin trayectorias) y `Link` React Router; Progreso con `ResumenProgreso` filtrable (sincronizado con `estado` en URL), vistas Lista/Tabla/Correlativas, `SubjectRow` semántico escritorio (desde `xl`) con columnas aireadas y ficha apilada móvil, acciones 40–44 px solo iconos (detalle sin texto), toolbar búsqueda/Expandir-Contraer; Créditos resumen + categorías desplegables orden estable (sin saltos al completar) + `ActividadCreditoRow` checkbox accesible. F3: hub único Planificación con `SegmentedControl` («Período a período» / «Trayectoria a largo plazo»), `/trayectorias` redirige a `/planificaciones?modo=trayectorias` (eliminó `TrayectoriasPage`), cards clickeables con `Abrir`, CTA único en `PageHeader` (sin duplicar en estados vacíos), descripción todo ancho; `PlanificacionPage` con `PageHeader` + `DropdownMenu`, barra sticky solo con cambios, modal eliminar período avisa eliminación en cadena planificaciones que continúan, `ResumenCarga`, panel materias 320 px con búsqueda y calendario responsive (modal «Agregar materia», tabs por día móvil, celdas sin «Vacío»; ambos cards escritorio alto máximo 660 px coincidente y scroll interno, chips nombre completo y código tag `codigo-chip`); `TrayectoriaPage` sin scroll página (alto fijo viewport, overflow `html`/`body` bloqueado y barras ocultas), árbol pantalla completa con pan por arrastre ambos ejes y barras ocultas, zoom 50–200 % (pasos 25 %), «Continuar desde acá» en conectores, sin botón global «Nueva planificación», todas materias visibles por card y timeline vertical móvil; `PlanViewer` reutilizable (`PlanEstudiosTree`/`PlanEstudiosTabla` responsive con etiquetas estado sin recorte/`MapaCorrelativas` + modal detalle) compartido por `CarreraDetailPage` y `ProgresoPlanificacionPage` (badge «Progreso simulado», resumen franja compacta con créditos y camino planificaciones como timeline). F4: Catálogo y admin (careras, materias, créditos, usuarios) con CRUD completo, modales, tablas paginación/filtros, detalle inscripción/inscripto y 404.orio (desde `xl`) con columnas aireadas y ficha apilada móvil, acciones 40–44 px solo iconos (detalle sin texto), toolbar búsqueda/Expandir-Contraer; Créditos resumen + categorías desplegables orden estable (sin saltos al completar) + `ActividadCreditoRow` checkbox accesible. F3: hub único Planificación con `SegmentedControl` («Período a período» / «Trayectoria a largo plazo»), `/trayectorias` redirige a `/planificaciones?modo=trayectorias` (eliminó `TrayectoriasPage`), cards clickeables con `Abrir`, CTA único en `PageHeader` (sin duplicar en estados vacíos), descripción todo ancho; `PlanificacionPage` con `PageHeader` + `DropdownMenu`, barra sticky solo con cambios, modal eliminar período avisa eliminación en cadena planificaciones que continúan, `ResumenCarga`, panel materias 320 px con búsqueda y calendario responsive (modal «Agregar materia», tabs por día móvil, celdas sin «Vacío»; ambos cards escritorio alto máximo 660 px coincidente y scroll interno, chips nombre completo y código tag `codigo-chip`); `TrayectoriaPage` sin scroll página (alto fijo viewport, overflow `html`/`body` bloqueado y barras ocultas), árbol pantalla completa con pan por arrastre ambos ejes y barras ocultas, zoom 50–200 % (pasos 25 %), «Continuar desde acá» en conectores, sin botón global «Nueva planificación», todas materias visibles por card y timeline vertical móvil; `PlanViewer` reutilizable (`PlanEstudiosTree`/`PlanEstudiosTabla` responsive con etiquetas estado sin recorte/`MapaCorrelativas` + modal detalle) compartido por `CarreraDetailPage` y `ProgresoPlanificacionPage` (badge «Progreso simulado», resumen franja compacta con créditos y camino planificaciones como timeline). QA manual visual final pendiente. Ver `docs/implementaciones/rediseno-ui-ux-por-pagina.md`.
- **Package manager:** npm (todos)
- **Node:** 20 LTS

## Dónde arrancar

1. Leer `docs/database-design.md` — modelo datos completo: 11 tablas, relaciones M:N, correlativas auto-referenciadas, bloques horarios fijos.
2. Leer `docs/backend-guide.md` — estructura modular NestJS, config TypeORM, validación, swagger.
3. Leer `docs/frontend-guide.md` — estructura páginas, store (zustand + React Query), rutas, componentes reutilizables.
4. Archivos en `docs/backend/`, `docs/frontend/` y `docs/security/` tienen especificaciones detalladas por módulo/página.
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
- Tablas pivote para M:N: `usuario_carrera`, `carrera_materia`, `correlativa`.
- `estado_materia` tabla catálogo (no ENUM) con valores: Pendiente (1), En Proceso (2), Completada (3).

## Documentación referenciada

| Archivo | Contenido |
|---|---|
| `docs/database-design.md` | ERD Mermaid, 11 tablas, consultas SQL estadísticas |
| `docs/backend-guide.md` | Estructura NestJS por módulos, TypeORM relations, validation pipe, swagger setup |
| `docs/backend-implementation-step-by-step.md` | Backend: guía implementación paso a paso |
| `docs/frontend-implementation-step-by-step.md` | Frontend: guía implementación paso a paso |
| `docs/api-endpoints.md` | Referencia endpoints REST backend para frontend |
| `docs/frontend-guide.md` | Estructura React, rutas, store, hooks, componentes, formularios |
| `docs/backend/auth-module.md` | Endpoints, DTOs, JwtAuthGuard, JwtStrategy |
| `docs/backend/users-module.md` | Perfil, inscripción a carreras |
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
| `docs/frontend/trayectorias-page.md` | Hub planificación (modo trayectorias), TrayectoriaPage sin scroll, ArbolTrayectoria con pan y zoom |
| `docs/security/jwt-auth-specification.md` | Payload JWT, Passport strategy, Axios interceptor, PrivateRoute |
| `docs/implementaciones/refactor-dashboard-page.md` | Dashboard final: StatCards, gráficos recharts, useEstadisticas, ChartTooltip, fixes UX, animaciones |
| `docs/implementaciones/refactor-css-estilo-suizo.md` | Design tokens Suizo, migración componentes, secciones 7.10/7.11 (Charts/StatCards) |
| `docs/implementaciones/sistema-de-creditos.md` | Créditos por actividades: 8 tablas, requisitos por carrera, CreditosEditor, página `/creditos`, CreditosProgresoChart |
| `docs/implementaciones/refactor-admin-module.md` | Refactor módulo admin: tabs, persistencia localStorage, chips neon-cyan |
| `docs/implementaciones/editar-plan-estudios.md` | Edición posición materias en plan estudios |
| `docs/implementaciones/planificacionesSucesivas.md` | Planificaciones sucesivas, fork trayectorias |
| `docs/implementaciones/progreso-compartido-entre-carreras.md` | Progreso compartido entre carreras |
| `docs/implementaciones/arbol-horizontal-trayectoria.md` | Árbol trayectoria horizontal con cards, drag-to-scroll |
| `docs/implementaciones/vista-correlativas-arbol.md` | Vista correlativas en árbol horizontal: grafo, layout dinámico, flechas ortogonales, Focus, integración en CarreraDetail y Progreso |
| `docs/implementaciones/creditos-admin-tabs-borrado-logico.md` | Catálogo global créditos en `/admin` (tabs Categorías/Actividades), edición y borrado lógico con `activo`, progreso nunca se borra |
| `docs/implementaciones/tab-usuarios-admin.md` | Tab Usuarios en `/admin` + página detalle `/admin/usuarios/:id`: listado paginado, edición, baja/restauración lógica, hardening auth (`activo`) |
| `docs/implementaciones/progreso-planificacion-trayectoria.md` | Progreso simulado plan desde trayectoria |
| `docs/implementaciones/ejecutable-desktop-electron.md` | Ejecutable único Windows con Electron + `@yao-pkg/pkg`: build backend a `.exe`, protocolo `app://`, `extraResources`, ícono, flujo actualización y BD externa |
| `docs/implementaciones/revision-ui-modales-accesibilidad.md` | Revisión UI: `BackButton`, variantes botones, `Modal` accesible con bloqueo scroll, `Accordion`, `SegmentedControl`, filtros cancelables, layout `ProgresoPage` y alcance Expandir/Contraer |
| `docs/implementaciones/rediseno-ui-ux-por-pagina.md` | Rediseño UI/UX «expediente académico vivo»: tokens, tipografía IBM Plex local, componentes nuevos, rediseño por página, fases F0–F5 y criterios aceptación |

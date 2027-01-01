# Frontend — University Progress Tracker App

![React](https://img.shields.io/badge/React-19-61DAFB?style=flat&logo=react&logoColor=black)
![Vite](https://img.shields.io/badge/Vite-8-646CFF?style=flat&logo=vite&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-6-3178C6?style=flat&logo=typescript&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind%20CSS-3-06B6D4?style=flat&logo=tailwindcss&logoColor=white)
![React Router](https://img.shields.io/badge/React%20Router-7-CA4245?style=flat&logo=reactrouter&logoColor=white)

Interfaz web de la aplicación de seguimiento académico universitario. Construida con **React 19**, **Vite 8**, **TypeScript**, **Tailwind CSS 3** y **React Router 7**. Consume la API REST del backend NestJS.

## Funcionalidades

- Registro e inicio de sesión con validación de formularios y sesión persistida.
- Catálogo de carreras, inscripción, baja lógica y visualización del plan de estudios.
- Vistas de plan de estudios: árbol por año/cuatrimestre, tabla y grafo horizontal de correlativas.
- Seguimiento de progreso por materia con edición de estado, nota y tipo de aprobación.
- Dashboard con próximas materias habilitadas, estadísticas y gráficos.
- Créditos por actividades con categorías y requisitos de materias.
- Planificación de períodos en calendario semanal con drag & drop.
- Trayectorias con árbol de planificaciones, bifurcaciones y progreso simulado.
- Excepción de correlativas por período.
- Módulo de administración de carreras, materias, plan, correlativas, créditos y usuarios.

## Stack

| Área | Tecnología |
|---|---|
| Librería UI | ![React](https://img.shields.io/badge/React-19-61DAFB?style=flat&logo=react&logoColor=black) |
| Bundler | ![Vite](https://img.shields.io/badge/Vite-8-646CFF?style=flat&logo=vite&logoColor=white) (`npm run dev` en puerto 5173) |
| Lenguaje | ![TypeScript](https://img.shields.io/badge/TypeScript-6-3178C6?style=flat&logo=typescript&logoColor=white) (`tsc -b` en build) |
| Estilos | ![Tailwind CSS](https://img.shields.io/badge/Tailwind%20CSS-3-06B6D4?style=flat&logo=tailwindcss&logoColor=white) ![PostCSS](https://img.shields.io/badge/PostCSS-pipeline-DD3A0A?style=flat&logo=postcss&logoColor=white) |
| Ruteo | ![React Router](https://img.shields.io/badge/React%20Router%20DOM-7-CA4245?style=flat&logo=reactrouter&logoColor=white) |
| Estado global | ![zustand](https://img.shields.io/badge/zustand-5-2C2C2C?style=flat) |
| Estado servidor | ![React Query](https://img.shields.io/badge/React%20Query-5-FF4154?style=flat&logo=reactquery&logoColor=white) |
| HTTP | ![Axios](https://img.shields.io/badge/Axios-HTTP-5A29E4?style=flat&logo=axios&logoColor=white) |
| Formularios | ![React Hook Form](https://img.shields.io/badge/React%20Hook%20Form-7-EC5990?style=flat) ![Zod](https://img.shields.io/badge/Zod-4-3E67B1?style=flat&logo=zod&logoColor=white) |
| Gráficos | ![recharts](https://img.shields.io/badge/recharts-3-22B5BF?style=flat) |
| Animaciones | ![motion](https://img.shields.io/badge/motion-15-0055FF?style=flat) |
| Iconos | ![lucide-react](https://img.shields.io/badge/lucide--react-icons-F56565?style=flat) |
| Tipografía | ![IBM Plex](https://img.shields.io/badge/IBM%20Plex-Sans%20%C2%B7%20Serif%20%C2%B7%20Mono-054ADA?style=flat) |
| Lint | ![oxlint](https://img.shields.io/badge/oxlint-lint-3E8EED?style=flat) |
| Utilidades CSS | ![clsx](https://img.shields.io/badge/clsx-css-000000?style=flat) ![tailwind-merge](https://img.shields.io/badge/tailwind--merge-css-38B2AC?style=flat) |

## Estructura del proyecto

```text
frontend/
├── .env                     # VITE_API_URL (por defecto /api)
├── index.html
├── postcss.config.js
├── tailwind.config.ts
├── vite.config.ts           # Alias @ -> src, proxy /api -> localhost:3000
├── tsconfig*.json
└── src/
    ├── main.tsx             # Entrypoint: fuentes, estilos, locale Zod, App
    ├── App.tsx              # QueryClient, MotionConfig, ErrorBoundary, AuthProvider, Router
    ├── routes/
    │   ├── index.tsx        # Definición de rutas
    │   ├── lazy-pages.tsx   # Carga diferida y SuspenseWrapper
    │   └── PrivateRoute.tsx # Guard de autenticación
    ├── layouts/
    │   ├── AuthLayout.tsx   # Layout de login/registro
    │   ├── MainLayout.tsx   # Layout principal con sidebar y selector de carrera
    │   └── LayoutBleedContext.tsx
    ├── pages/               # Páginas por ruta
    ├── components/
    │   ├── ui/              # Componentes base reutilizables
    │   ├── common/          # EmptyState, ErrorBoundary, QueryError, LoadingSpinner
    │   ├── admin/           # Tabs, tablas, editores y modales de administración
    │   ├── auth/            # LoginForm, RegisterForm, AuthPreviewPanel
    │   ├── carrera/         # Cards, plan de estudios, correlativas, inscripción
    │   ├── correlativas/    # Mapa horizontal de correlativas
    │   ├── creditos/        # Cards y filas del sistema de créditos
    │   ├── dashboard/       # Charts, ChartTooltip, CarrerasResumenList
    │   ├── layout/          # PageContainer, PageHeader, CarreraSelector
    │   ├── motion/          # Primitivas de animación
    │   ├── planificacion/   # Calendario, trayectorias, periodos, chips
    │   └── progreso/        # Tablas, árbol, filtros y modales de progreso
    ├── context/             # AuthContext y hooks de contexto
    ├── hooks/               # Hooks de datos y utilidades
    ├── services/            # Cliente Axios y servicios por dominio
    ├── store/               # Stores zustand
    ├── types/               # Interfaces TypeScript por dominio
    ├── lib/                 # Configuración de motion y locale Zod
    ├── styles/              # Estilos y tokens
    ├── utils/               # Formato, constantes, grafo de correlativas, fortaleza
    └── assets/              # Recursos estáticos (logo, etc.)
```

## Arquitectura y funcionamiento

### Arranque de la aplicación

`src/main.tsx`:

1. Importa las fuentes locales IBM Plex (`@fontsource`), sin pedir fuentes a Google.
2. Importa estilos globales y `lib/zodLocale` (mensajes de validación en español).
3. Monta `App` en modo `StrictMode`.

`src/App.tsx` envuelve la aplicación con:

1. `QueryClientProvider`: `staleTime` de 5 minutos y `retry: 1`.
2. `MotionConfig reducedMotion="never"`: las animaciones se muestran siempre, incluso si el sistema operativo tiene reducción de movimiento activada (decisión explícita del proyecto).
3. `ErrorBoundary`.
4. `AuthProvider`: al montar, si hay token vigente, consulta `GET /auth/perfil` y actualiza el usuario; si falla, cierra sesión.
5. `RouterProvider` con el router de `createBrowserRouter`.

### Ruteo

Las páginas se cargan de forma diferida con `React.lazy` y `SuspenseWrapper` (`routes/lazy-pages.tsx`).

| Ruta | Página | Acceso |
|---|---|---|
| `/login` | `LoginPage` | Público (layout auth) |
| `/registro` | `RegisterPage` | Público (layout auth) |
| `/`, `/index.html` | Redirección a `/dashboard` | Privado |
| `/dashboard` | `DashboardPage` | Privado |
| `/carreras` | `CarrerasPage` | Privado |
| `/carreras/:id` | `CarreraDetailPage` | Privado |
| `/progreso` | `ProgresoPage` | Privado |
| `/creditos` | `CreditosPage` | Privado |
| `/planificaciones` | `PlanificacionesPage` (hub; `?modo=trayectorias`) | Privado |
| `/planificacion/:id` | `PlanificacionPage` | Privado |
| `/planificacion/:id/progreso` | `ProgresoPlanificacionPage` | Privado |
| `/trayectorias` | Redirección a `/planificaciones?modo=trayectorias` | Privado |
| `/trayectoria/:id` | `TrayectoriaPage` | Privado |
| `/admin` | `AdminPage` | Privado |
| `/admin/carreras/:id/editar` | `CarreraEditPage` | Privado |
| `/admin/materias/:id` | `MateriaDetailPage` | Privado |
| `/admin/materias/:id/editar` | `MateriaEditPage` | Privado |
| `/admin/usuarios/:id` | `UsuarioDetailPage` | Privado |
| `*` | `NotFoundPage` | Privado |

`PrivateRoute` verifica que exista token y que su `exp` no haya vencido (decodificando el payload del JWT). Si no es válido, redirige a `/login` guardando el origen en el state de la ruta.

> El módulo `/admin` no tiene control de roles en el backend ni en el frontend: cualquier usuario autenticado puede acceder a las pantallas y endpoints de administración.

### Estado y datos

| Tipo de estado | Herramienta | Ubicación |
|---|---|---|
| Sesión (`token`, `usuario`) | zustand + `persist` | `store/auth.store.ts` (localStorage `auth-storage`) |
| Carrera activa (`usuarioCarreraId`) | zustand + `persist` | `store/carrera.store.ts` (localStorage `carrera-activa-storage`) |
| Planificación en edición | zustand + `persist` + devtools | `store/planificacion.store.ts` |
| Trayectoria activa | zustand | `store/trayectoria.store.ts` |
| Sidebar | zustand | `store/sidebar.store.ts` |
| Notificaciones / snackbar | zustand | `store/notification.store.ts` |
| Contexto de auth | React Context | `context/AuthContext.tsx` |
| Datos del servidor | React Query | `hooks/use*.ts` |

Reglas de manejo de datos:

- Todas las llamadas HTTP pasan por `services/api.ts`.
- El interceptor de request inyecta `Authorization: Bearer <token>` desde `useAuthStore`.
- El interceptor de response detecta `401` con mensajes de token inválido/expirado y ejecuta `logout()` redirigiendo a `/login`.
- Cada dominio tiene su servicio (`auth`, `carreras`, `progreso`, `planificacion`, `estadisticas`, `creditos`, `usuarios`, `materiasAdmin`) y sus hooks de React Query con invalidaciones por clave.
- El `usuarioCarreraId` activo se persiste para que Dashboard, Progreso, Créditos y Planificación trabajen sobre la misma carrera; `CarreraCard` lo actualiza al pulsar «Continuar progreso».
- Los formularios de autenticación usan React Hook Form + Zod con `useAuthForm`; los errores de servidor se muestran como error raíz del formulario y los campos inválidos aplican animación de sacudida (`useFieldErrorShake`).

### Cliente HTTP y configuración

`frontend/.env`:

```env
VITE_API_URL=/api
```

- En desarrollo, Vite expone el puerto `5173` con host `0.0.0.0` y proxy de `/api` hacia `http://localhost:3000`.
- En el ejecutable Electron el frontend se sirve bajo `app://`; por eso el cliente Axios usa `http://localhost:3000/api` cuando `VITE_API_URL` es `/api` (o no está definido) y el protocolo de la ventana es `app:`. En navegador usa `/api` y aprovecha el proxy de Vite.
- `VITE_API_URL` se inyecta en tiempo de build; se puede definir una URL absoluta distinta si el backend corre en otro host/puerto.
- Todas las respuestas de error del backend siguen el formato `{ message, statusCode }`.

### Sistema de diseño y UI

- Identidad visual «expediente académico vivo»: tokens de tinta y papel, superficies claras/oscuras y bordes finos (`hairline`).
- Fuentes locales IBM Plex Sans (texto), Serif (títulos) y Mono (códigos/datos).
- Componentes base en `components/ui/`: `Button`, `ButtonLink`, `Card` (con subcomponentes), `Modal`, `Input`, `PasswordInput`, `Select`, `Checkbox`, `Badge`, `StatusBadge`, `Alert`, `Skeleton`, `ProgressBar`, `Accordion`, `Tabs`, `SegmentedControl`, `Toolbar`, `DataTable`, `Paginador`, `DropdownMenu`, `ConfirmDialog`, `Snackbar`, `Breadcrumb`, `BackButton`, `Metric`, `SubjectRow`, `FieldError`.
- Layout compartido: `PageContainer` (ancho máximo 1320 px o `bleed` para árboles/mapas/calendario), `PageHeader` con acciones y metadatos, `LayoutBleedContext`.
- Animaciones con `motion/react`: primitivas `PageReveal`, `RevealSection`, `FilterReveal` y `ViewTransition`; tokens en `lib/motion.ts`; gráficos con `useChartAnimation`.
- Accesibilidad: foco visible global de 2 px con offset de 2 px, controles táctiles de 44 px en móvil, `Modal` con focus trap/Escape/restauración de foco/bloqueo de scroll, `Accordion` con `aria-controls` e `inert`, `SegmentedControl` y `Tabs` navegables por teclado, etiquetas `aria-label` en acciones icon-only, `EmptyState` y `QueryError` con reintento.
- Responsive: sidebar colapsable en móvil, tablas convertidas en fichas apiladas, calendario y mapa de correlativas con scroll propio en pantallas chicas.

## Instalación y desarrollo

### Requisitos

- ![Node.js](https://img.shields.io/badge/Node.js-20%20LTS-339933?style=flat&logo=nodedotjs&logoColor=white)
- ![Backend](https://img.shields.io/badge/Backend-NestJS%2011-E0234E?style=flat&logo=nestjs&logoColor=white) corriendo en `http://localhost:3000` (ver `../backend/README.md`).

### Pasos

```bash
cd frontend
npm install
npm run dev
```

Abrir `http://localhost:5173`.

Variables de entorno (`.env`):

| Variable | Default | Uso |
|---|---|---|
| `VITE_API_URL` | `/api` | Base URL de la API. En desarrollo `/api` usa el proxy de Vite |

### Scripts

| Script | Descripción |
|---|---|
| `npm run dev` | Servidor de desarrollo Vite en puerto 5173 |
| `npm run build` | `tsc -b && vite build`; genera `dist/` |
| `npm run lint` | oxlint |
| `npm run preview` | Sirve el build de `dist/` localmente |

No hay suite de tests automatizados en el frontend actualmente. La verificación se realiza con `npm run lint` y `npm run build`.

## Reglas de negocio reflejadas en la interfaz

### Autenticación

- Registro con nombre, email, contraseña y confirmación.
- Contraseña de 8 a 50 caracteres con mayúscula, minúscula, dígito y carácter especial; barra de fortaleza calculada localmente.
- La sesión vencida se limpia automáticamente (`PrivateRoute`, `AuthProvider`, interceptor 401).
- Los usuarios desactivados no pueden iniciar sesión y sus tokens dejan de ser válidos en el backend.

### Carreras y plan de estudios

- `/carreras` muestra carreras activas, inscriptas y desinscriptas (bloque plegable «Desinscriptas»), y carreras disponibles para explorar.
- «Continuar progreso» fija la carrera activa (`usuarioCarreraId`); «Inscribirse» y «Volver a inscribirse» abren modales con confirmación.
- Las acciones destructivas (desinscribir, eliminar definitivamente) viven en `DropdownMenu` con modales de confirmación que explican el impacto. Las bajas lógicas no borran progreso; la eliminación definitiva de una inscripción sí borra planificaciones y trayectorias, pero conserva el progreso del usuario.
- `CarreraDetailPage` usa `PlanViewer` con vistas Árbol, Tabla y Correlativas; el detalle de materia muestra correlativas, materias dependientes, créditos y carga horaria.
- La vista Correlativas es un grafo horizontal agrupado por año/cuatrimestre con flechas ortogonales, foco por materia y modal de detalle; es editable desde Progreso y de solo lectura en el plan.

### Progreso

- `ProgresoPage` muestra resumen filtrable por estado y búsqueda, persistido en URL; vistas Árbol, Tabla y Correlativas; acciones para expandir/contraer.
- Editar una materia permite `Pendiente`, `En Proceso` o `Completada`.
- Al completar, el modal exige nota (4-10) y tipo de aprobación (`Final` o `Promocion`). El backend aplica además la nota mínima 7 para promoción y la validación de correlativas.
- Las materias bloqueadas por correlativas no se pueden pasar a En Proceso o Completada; el backend rechaza el cambio con `400`.
- En las vistas de progreso/plan se muestran estados, notas y colores por rango; la edición de estado también está disponible desde el grafo de correlativas.

### Planificación y trayectorias

- `/planificaciones` es el hub único con `SegmentedControl`: «Período a período» y «Trayectoria a largo plazo». `/trayectorias` redirige al modo trayectorias.
- El calendario semanal tiene 7 bloques de 2 horas (08-10 a 20-22) y días lunes a sábado.
- Drag & drop de materias disponibles a celdas; una celda solo admite una materia y una materia no puede superar `ceil(cargaHoraria / 2)` bloques (2 horas por bloque). El store local valida conflictos y horas antes de guardar.
- La barra sticky solo aparece con cambios sin guardar; guardar crea y elimina materias planificadas según el estado local. Hay snackbar con acción «Deshacer» para quitas sin impacto futuro.
- Eliminar un período advierte que se elimina la cadena de planificaciones descendientes; eliminar una materia planificada admite modo simple o cascada con confirmación.
- En una trayectoria se muestran caminos jerárquicos y bifurcaciones; «Continuar desde acá» crea un período hijo.
- La excepción de correlativas se activa/desactiva desde el período; solo habilita materias con dos o más correlativas y una faltante, y al desactivarla informa el impacto en planes futuros.
- `ProgresoPlanificacionPage` muestra el progreso simulado del plan al finalizar la planificación: completadas reales, completadas en período, en proceso, pendientes, créditos y camino de planificaciones ancestro. Es solo lectura y sin notas.

### Créditos

- `/creditos` muestra cifra grande de obtenidos, barra de progreso, créditos faltantes, progreso por categoría y actividades agrupadas en categorías desplegables.
- Marcar/desmarcar actividades actualiza el progreso; si faltan materias requisito, la UI muestra los chips de requisitos y el motivo inline, y el backend rechaza la operación.
- Las categorías y actividades inactivas no aparecen para el usuario y nunca se borra el progreso histórico.
- En el dashboard, los créditos de materias y los de actividades se muestran separados; `SistemaCreditosCard` resume el sistema en el detalle de carrera.

### Administración

- `/admin` tiene tabs de Carreras, Materias, Usuarios, Créditos (Categorías/Actividades) y gestión del plan/correlativas por carrera.
- Listados paginados con búsqueda, filtros de ordenamiento y acciones en `DropdownMenu`; se consultan con `incluirInactivos: true` para mostrar activos e inactivos con badge.
- Bajas lógicas con confirmaciones que aclaran que el progreso no se borra; restauración de entidades inactivas.
- `CarreraEditPage`/`MateriaEditPage` muestran barra sticky «Cancelar» + «Guardar cambios» y confirmación de cambios sin guardar con `ConfirmDialog`.
- `UsuarioDetailPage` permite editar nombre, baja/restauración lógica y administrar inscripciones (inscribir, desactivar, reactivar, eliminar definitivamente).
- Los editores `PlanEstudiosEditor`, `CorrelativasEditor` y `CreditosEditor` consumen los endpoints de catálogo y configuración; las validaciones de orden, período de correlativas y mínimos de créditos las aplica el backend y se muestran como errores de formulario.

## Build de producción y escritorio

```bash
cd frontend
npm run build
```

Genera `frontend/dist/`, consumido por el paquete `desktop/` (Electron) mediante el protocolo `app://`. Para regenerar el ejecutable completo:

```bash
cd backend && npm run build && npm run package:exe
cd ../frontend && npm run build
cd ../desktop && npm run dist
```

Resultado en `desktop/dist/AppUniversitaria-<version>.exe`.

## Documentación relacionada

- [`../README.md`](../README.md) — instalación general y ejecutable
- [`../docs/frontend-guide.md`](../docs/frontend-guide.md) — guía de arquitectura frontend
- [`../docs/api-endpoints.md`](../docs/api-endpoints.md) — endpoints consumidos
- [`../docs/frontend/login-registro-page.md`](../docs/frontend/login-registro-page.md)
- [`../docs/frontend/dashboard-page.md`](../docs/frontend/dashboard-page.md)
- [`../docs/frontend/plan-estudios-page.md`](../docs/frontend/plan-estudios-page.md)
- [`../docs/frontend/progreso-academico-page.md`](../docs/frontend/progreso-academico-page.md)
- [`../docs/frontend/planificador-horarios-page.md`](../docs/frontend/planificador-horarios-page.md)
- [`../docs/frontend/trayectorias-page.md`](../docs/frontend/trayectorias-page.md)
- [`../docs/frontend/admin-page.md`](../docs/frontend/admin-page.md)
- [`../docs/implementaciones/rediseno-ui-ux-por-pagina.md`](../docs/implementaciones/rediseno-ui-ux-por-pagina.md)
- [`../docs/implementaciones/animaciones-ui-motion.md`](../docs/implementaciones/animaciones-ui-motion.md)
- [`../docs/implementaciones/ejecutable-desktop-electron.md`](../docs/implementaciones/ejecutable-desktop-electron.md)

---
name: verify-changes
description: Revisa en modo solo lectura la implementación de cambios no pusheados o de funcionalidades específicas (nuevas o viejas) en busca de errores e inconsistencias lógicas, y reporta hallazgos sin modificar código, docs ni tests y sin pushear. Usada cuando el usuario quiera pushear cambios o pida una revisión de una o más funcionalidades de frontend, backend o ambos.
---

# verify changes

Revisión **solo lectura** de funcionalidades o cambios no pusheados para detectar errores e inconsistencias lógicas.

## Entradas

- **Sector** (obligatorio): `frontend`, `backend` o `ambos` (frontend y backend). Define qué código, lint y tests se revisan.
- **Alcance** (opcional): funcionalidad/es específicas, o cambios no pusheados si no se indica nada.

## Límites (no negociables)

- **NO** modificar archivos de código, documentación ni tests. No usar herramientas de edición ni comandos que auto-corrijan archivos.
  - Backend: **no** ejecutar `npm run lint` (su script incluye `--fix`). Usar `npx eslint "{src,apps,libs,test}/**/*.ts"` desde `backend/`.
  - Frontend: `npm run lint` (oxlint) es seguro, no corrige.
  - Evitar builds que escriban artefactos (`npm run build`); si se necesita chequeo de tipos usar `npx tsc --noEmit` (si no escribe `tsbuildinfo`; si lo hiciera, descartar el archivo generado).
- **NO** completar implementaciones que estén al 100% terminadas; si están incompletas, reportarlo como hallazgo.
- **NO** pushear cambios, ni siquiera si la revisión salió limpia. Si se encontraron errores o inconsistencias, advertir explícitamente que no se debe pushear hasta resolverlos.

## Procedimiento

1. **Determinar el alcance**
   - Si el usuario nombró funcionalidades: identificar los archivos y docs involucrados.
   - Si se revisan cambios no pusheados: inspeccionar `git status`, `git diff @{u}...HEAD`, `git diff`, y commits no pusheados (`git log @{u}..HEAD --oneline`). Si la rama no tiene upstream, usar el diff contra la base correspondiente (por ejemplo `main`/`origin/main`).
   - Acotar los archivos según el sector pedido (`frontend/` y/o `backend/`).
2. **Sintaxis / lint**
   - Backend: `npx eslint "{src,apps,libs,test}/**/*.ts"` en `backend/` (sin `--fix`).
   - Frontend: `npm run lint` en `frontend/`.
   - Registrar errores y warnings. Reportar como hallazgo si el lint del proyecto falla.
3. **Leer documentación asociada**
   - Buscar en `docs/` (incluye `docs/backend/`, `docs/frontend/`, `docs/security/`) y `docs/implementaciones/` (ver tabla de documentación en `AGENTS.md`) los documentos que describen la/s funcionalidad/es. Leer también `AGENTS.md` para reglas de negocio y convenciones actuales.
   - Identificar objetivos de la funcionalidad, endpoints, campos, validaciones, estados, flujos de UI, permisos, persistencia y tests asociados. Si no hay documentación o está incompleta, reportarlo como hallazgo.
4. **Contrastar implementación con documentación**
   - Verificar que lo implementado cumpla el objetivo deseado por la documentación (endpoints, campos, validaciones, estados, flujos de UI, permisos, persistencia).
   - Revisar **todos los casos de borde** posibles: datos vacíos/nulos, límites de rangos, usuarios sin permisos/ajenos, registros inactivos o lógicos, correlativas/excepciones, duplicados, concurrencia, estado inicial/final, errores de red, etc., según corresponda a la funcionalidad.
   - Detectar implementación parcial (endpoints sin UI, UI sin endpoint, tests faltantes respecto a lo documentado, TODOs, lógica sin conectar).
5. **Analizar funcionalidades relacionadas**
   - Buscar impactos colaterales en servicios, componentes, hooks, queries o pantallas que consuman lo modificado (por ejemplo estadísticas, progreso, planificación, créditos, admin, auth). Revisar si los cambios introducen errores nuevos o rompen supuestos existentes.
6. **Validar tests asociados**
   - Backend: `npm test` en `backend/` (jest; tests `src/**/*.spec.ts`, y `npm run test:e2e` si el sector/scoping lo amerita). Si el entorno requiere BD externa y no está disponible, informarlo.
   - Frontend: si existe script/runner de tests configurado, ejecutarlo. Hoy `frontend/package.json` no define `test`; si no hay tests configurados, reportarlo como observación (no inventar configuración).
   - Si hay tests relacionados a la funcionalidad, confirmar que existan y cubran los casos de borde relevantes; correr los que correspondan aunque no se haya tocado todo el proyecto.
7. **Redactar el reporte** con el formato de salida, sin aplicar arreglos.

## Formato de salida

Repetir un bloque por cada funcionalidad revisada (o un bloque único si es una revisión general):

```md
- funcionalidad: <nombre>
- estado: <OK | Con errores | Con inconsistencias | Incompleta | Con errores e inconsistencias>
- objetivo deseado y cumplimiento del mismo: <qué busca la doc/feature y en qué medida se cumple, con referencias a archivos/rutas>
- errores encontrados:
  - <descripción, archivo:línea, cómo reproducir/impacto>
  - <o "Ninguno">
- inconsistencias encontradas:
  - <descripción, doc vs implementación, archivo:línea>
  - <o "Ninguna">
- soluciones propuestas:
  - <qué se debería cambiar conceptualmente, dónde y por qué; sin aplicar cambios>
  - <o "Ninguna">
```

Al final incluir un apartado breve con **resultados de lint y tests** (comandos ejecutados y resultado) y, si se encontraron errores/inconsistencias, la advertencia de **no pushear** hasta resolverlos.

Referenciar siempre archivos y líneas concretas para facilitar la corrección. Describir las soluciones propuestas sin editar archivos.

# Correcciones de JWT en el backend (hardening de autenticación)

> **Estado:** Propuesta (pendiente de implementar). Fecha: 2026-12-20.
> Solo documenta cambios a realizar en `backend/`; no se modificó código en esta tarea.

## 1. Objetivo

Corregir los puntos débiles detectados en la implementación actual de JWT (módulo `backend/src/modules/auth/`) para dejar la autenticación configurable, consistente y con cobertura de tests, sin romper el flujo actual del frontend.

## 2. Resumen de hallazgos

| # | Hallazgo | Archivo(s) | Prioridad |
|---|---|---|---|
| 1 | `expiresIn` hardcodeado en `'7d'`; `JWT_EXPIRES_IN` del `.env` no se usa | `auth.module.ts:16`, `auth.service.ts:75` | Alta |
| 2 | `JWT_SECRET` no se valida al arrancar y se lee directo de `process.env` (incluso en `JwtStrategy`) | `auth.module.ts:15`, `jwt.strategy.ts:13` | Alta |
| 3 | Usuario borrado definitivamente devuelve **404** en vez de **401** (el error sale de `obtenerPerfil` dentro de `validate`) | `jwt.strategy.ts:18`, `usuarios.service.ts:36-42` | Alta |
| 4 | `handleRequest` ignora `info`/`status`: siempre responde `'Token inválido o expirado'` | `auth.guard.ts:25-30` | Media |
| 5 | No existe `RolesGuard` ni roles: cualquier usuario autenticado puede usar endpoints de admin | `app.module.ts:33-38` | Alta (requiere cambio de modelo) |
| 6 | No hay tests de auth (ni unitarios ni e2e); `test/app.e2e-spec.ts` es boilerplate desactualizado | `backend/` | Media |
| 7 | Sin refresh token, revocación explícita ni cookies (token único de 7 días) | `auth.service.ts`, `jwt.strategy.ts` | Media (fase 2) |
| 8 | El empaquetado desktop copia `backend/.env` con `JWT_SECRET` y `DB_PASSWORD` dentro del `.exe` | `docs/implementaciones/ejecutable-desktop-electron.md:387` | Informativa (hardening) |

## 3. Cambios propuestos

### 3.1 Configuración centralizada de JWT y validación de entorno

**Problema**

- `AuthModule` registra `JwtModule` con `secret: process.env.JWT_SECRET` y `signOptions: { expiresIn: '7d' }`.
- `AuthService.generarToken` vuelve a pasar `{ expiresIn: '7d' }`, pisando cualquier valor del módulo.
- `JWT_EXPIRES_IN` existe en `backend/.env.example:7` pero no se lee en ningún archivo de `src`.
- Si `JWT_SECRET` falta, no hay error explícito al arrancar.

**Solución**

1. Hacer global y validado `ConfigModule` en `backend/src/app.module.ts`:

```ts
ConfigModule.forRoot({
  isGlobal: true,
  validate: (config) => {
    const secret = config.JWT_SECRET;
    if (!secret || secret.length < 32) {
      throw new Error('JWT_SECRET es obligatorio y debe tener al menos 32 caracteres');
    }
    const expira = config.JWT_EXPIRES_IN;
    if (expira && !/^\d+[smhd]$/.test(expira)) {
      throw new Error('JWT_EXPIRES_IN debe tener formato de duración (ej: 15m, 12h, 7d)');
    }
    return config;
  },
}),
```

2. Inyectar `ConfigService` en `JwtModule.registerAsync` (`backend/src/modules/auth/auth.module.ts`):

```ts
JwtModule.registerAsync({
  inject: [ConfigService],
  useFactory: (config: ConfigService) => ({
    secret: config.getOrThrow<string>('JWT_SECRET'),
    signOptions: {
      expiresIn: config.get<string>('JWT_EXPIRES_IN', '7d') as StringValue,
    },
  }),
}),
```

> Nota de tipos: `signOptions.expiresIn` de `@nestjs/jwt` v11 usa `number | StringValue` (de `ms`). Si no se quiere depender de `ms` directamente, convertir la duración a segundos con un helper propio o castear con `as never`/`as StringValue` importado de `ms`; lo importante es no volver a hardcodear `'7d'`.

3. Inyectar `ConfigService` en `JwtStrategy` (`backend/src/modules/auth/jwt.strategy.ts`) y usar `config.getOrThrow<string>('JWT_SECRET')` en lugar de `process.env.JWT_SECRET!`.

4. Eliminar el override en `AuthService.generarToken` (`auth.service.ts:70-76`):

```ts
private generarToken(usuario: Usuario): string {
  const payload: JwtPayload = {
    sub: usuario.usuarioId,
    email: usuario.email,
  };
  return this.jwtService.sign(payload);
}
```

5. Mantener `JWT_EXPIRES_IN=7d` en `.env.example` como valor por defecto documentado (o actualizarlo si se adopta 3.6).

**Archivos a tocar:** `backend/src/app.module.ts`, `backend/src/modules/auth/auth.module.ts`, `backend/src/modules/auth/auth.service.ts`, `backend/src/modules/auth/jwt.strategy.ts`.

### 3.2 Usuario inexistente → 401 en lugar de 404

**Problema**

`JwtStrategy.validate` llama a `UsuariosService.obtenerPerfil(payload.sub)`, que lanza `NotFoundException('Usuario no encontrado')` si el usuario fue eliminado definitivamente (`usuarios.service.ts:36-42`). Ese 404 se propaga a través de `handleRequest` (`throw err`), por lo que un token válido de un usuario borrado responde **404** y no **401**.

**Solución**

1. Agregar en `UsuariosService` un método null-safe, por ejemplo:

```ts
async buscarPorId(id: number): Promise<Usuario | null> {
  return this.usuarioRepo.findOne({ where: { usuarioId: id } });
}
```

Sin modificar `obtenerPerfil` (lo siguen usando otros módulos que sí esperan 404).

2. En `JwtStrategy.validate`:

```ts
async validate(payload: JwtPayload) {
  const usuario = await this.usuariosService.buscarPorId(payload.sub);
  if (!usuario) {
    throw new UnauthorizedException('Token inválido o usuario inexistente');
  }
  if (!usuario.activo) {
    throw new UnauthorizedException('Cuenta desactivada');
  }
  return {
    usuarioId: usuario.usuarioId,
    email: usuario.email,
    // Si se implementa 3.4: rol: usuario.rol,
  };
}
```

> El mensaje para usuario inexistente incluye `'Token'` e `'inválido'` para seguir siendo detectado por el interceptor de Axios del frontend, que hace logout ante 401 cuyo mensaje contenga `expirado`, `inválido`, `Token` o `No autorizado`. Ver también 3.3.

### 3.3 Diferenciar mensajes en `JwtAuthGuard.handleRequest`

**Problema**

`handleRequest(err, user)` ignora `info` y `status` (`auth.guard.ts:25-30`), por lo que un token expirado, malformado o ausente produce siempre `'Token inválido o expirado'`.

**Solución propuesta**

Recibir `info` y distinguir el caso expirado:

```ts
handleRequest(err: any, user: any, info: any): any {
  if (err || !user) {
    if (info?.name === 'TokenExpiredError') {
      throw new UnauthorizedException('Token expirado');
    }
    throw err || new UnauthorizedException('Token inválido');
  }
  return user;
}
```

Mantener las palabras clave `Token`, `inválido`/`expirado` para no romper el interceptor del frontend. Como mejora adicional en frontend (`frontend/src/services/api.ts`), conviene hacer `logout()` ante cualquier 401 de una ruta protegida (evitando depender de substrings), para cubrir mensajes como `'Cuenta desactivada'`.

### 3.4 `RolesGuard` y roles para las rutas de administración

**Problema**

No existe `RolesGuard` ni decorador `@Roles()`. Cualquier usuario autenticado puede usar el catálogo admin (`/admin`), tal como se indica en `AGENTS.md`.

**Solución (requiere decisión de producto y cambio de modelo)**

1. Agregar columna a `usuario` en `backend/src/modules/usuarios/entities/usuario.entity.ts`:

```ts
@Column({ type: 'enum', enum: ['usuario', 'admin'], default: 'usuario' })
rol: 'usuario' | 'admin';
```

Actualizar la migración/script de inicialización (`backend/scripts/init-db.ts`) y asignar `admin` al usuario correspondiente (por ejemplo, con un script de administración o SQL manual). No exponer la edición de `rol` en los DTOs públicos de perfil.

2. Crear `backend/src/modules/auth/decorators/roles.decorator.ts`:

```ts
export const ROLES_KEY = 'roles';
export const Roles = (...roles: string[]) => SetMetadata(ROLES_KEY, roles);
```

3. Crear `backend/src/modules/auth/roles.guard.ts`:

```ts
@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const roles = this.reflector.getAllAndOverride<string[]>(ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (!roles || roles.length === 0) return true;

    const { user } = context.switchToHttp().getRequest();
    if (!user?.rol || !roles.includes(user.rol)) {
      throw new ForbiddenException('No tenés permisos para realizar esta acción');
    }
    return true;
  }
}
```

4. Registrar `RolesGuard` como `APP_GUARD` **después** de `JwtAuthGuard` en `backend/src/app.module.ts` (el orden de los providers importa: primero autentica, luego autoriza):

```ts
providers: [
  { provide: APP_GUARD, useClass: JwtAuthGuard },
  { provide: APP_GUARD, useClass: RolesGuard },
],
```

5. Como `JwtStrategy.validate` ya consulta la BD en cada request, devolver `rol: usuario.rol` en `req.user` (no hace falta incluirlo en el payload del JWT; así un cambio de rol aplica de inmediato y no queda "congelado" en el token de 7 días).

6. Aplicar `@Roles('admin')` en los controladores/endpoints del catálogo admin (carreras, materias, plan, correlativas, créditos globales, gestión de usuarios). Definir junto con producto el listado exacto de endpoints. Las rutas de usuario común (progreso, trayectoria, planificación, estadísticas, perfil) quedan sin `@Roles` (solo requieren JWT).

**Archivos a tocar:** entidad `usuario` + esquema/seed, `auth/roles.guard.ts` (nuevo), `auth/decorators/roles.decorator.ts` (nuevo), `auth/jwt.strategy.ts`, `app.module.ts`, controladores admin.

### 3.5 Tests de autenticación

No existe ningún test de auth. Agregar:

- `backend/src/modules/auth/auth.service.spec.ts`
  - `register`: contraseñas no coinciden → 400; email existente → 409; éxito → hash bcrypt y token con `sub`/`email`.
  - `login`: email inexistente → 401; contraseña incorrecta → 401; usuario inactivo → 403; éxito → token + usuario sin `passwordHash`.
  - `generarToken`: el token firmado usa `JWT_EXPIRES_IN` (sin override hardcodeado).
- `backend/src/modules/auth/jwt.strategy.spec.ts`
  - payload válido con usuario activo → devuelve `{ usuarioId, email }`.
  - usuario inexistente → `UnauthorizedException` (401), no `NotFoundException`.
  - usuario inactivo → `UnauthorizedException('Cuenta desactivada')`.
- `backend/src/modules/auth/auth.guard.spec.ts`
  - ruta `@Public()` → deja pasar sin token.
  - ruta protegida sin token / token inválido / token expirado → 401 con el mensaje correspondiente.
- `backend/test/auth.e2e-spec.ts`
  - `POST /api/auth/register` y `POST /api/auth/login` devuelven token.
  - `GET /api/auth/perfil` sin Bearer → 401; con Bearer válido → 200.
  - Ruta inexistente o usuario borrado con token viejo → 401.
- Actualizar `backend/test/app.e2e-spec.ts` (hoy espera `'Hello World!'` de `GET /`, pero `AppController` redirige a `/api/docs`).

Comandos de verificación: `cd backend && npm test` y `npm run test:e2e`. Si los e2e requieren BD real, documentar el requisito o mockear el repositorio.

### 3.6 Refresh token y revocación (fase 2, opcional)

Situación actual: un único access token con vigencia de 7 días, sin refresh ni lista de revocación. La consulta a BD en `JwtStrategy.validate` ya logra que desactivar o eliminar un usuario invalide el acceso en la siguiente request, pero un token robado sigue siendo válido hasta su expiración si la cuenta permanece activa.

Propuesta si se decide endurecer:

- Access token corto (`JWT_EXPIRES_IN=15m` o `1h`).
- Refresh token aleatorio guardado **hasheado** en una tabla `refresh_token` (con `usuario_id`, `expira_en`, `revocado_en`, opcional rotación), entregado en cookie `HttpOnly`/`Secure`/`SameSite` o en el body según decida el frontend.
- Endpoints `POST /api/auth/refresh` (emite nuevo access token y rota el refresh) y `POST /api/auth/logout` (revoca el refresh actual).
- El interceptor de Axios del frontend intenta refrescar una vez ante 401 por token expirado antes de hacer logout.
- No es necesario blacklist de access tokens si son de corta duración; si se exige revocación inmediata, almacenar `jti` revocados en BD/Redis.

Si no se implementa, dejar explícita la decisión (token único de 7 días, revocación efectiva solo por `activo`/borrado) en `docs/security/jwt-auth-specification.md`.

### 3.7 Nota de hardening del ejecutable desktop

`docs/implementaciones/ejecutable-desktop-electron.md:387` advierte que `extraResources` copia `backend/.env` (con `DB_PASSWORD` y `JWT_SECRET`) dentro del `.exe`. No es parte del flujo JWT en sí, pero conviene al menos documentar el riesgo y, como mejora futura, permitir configurar `JWT_SECRET`/credenciales por archivo externo o variables de entorno en tiempo de ejecución en lugar de embeberlas.

## 4. Orden de implementación sugerido

1. **3.1** Config centralizada + validación de `JWT_SECRET`/`JWT_EXPIRES_IN` (bajo riesgo).
2. **3.2** Usuario inexistente → 401 + **3.3** mensajes de error coherentes (bajo riesgo; revisar interceptor del frontend).
3. **3.5** Tests unitarios y e2e que cubran 3.1–3.3.
4. **3.4** Roles y `RolesGuard` (requiere migración de BD y definir endpoints admin).
5. **3.6** Refresh tokens (si se aprueba; fase separada).
6. **3.7** Nota/plan de secretos del ejecutable.

## 5. Criterios de aceptación

- [ ] Cambiar `JWT_EXPIRES_IN` en `.env` cambia la expiración real de los tokens emitidos, sin tocar código.
- [ ] El backend no arranca si `JWT_SECRET` falta o tiene menos de 32 caracteres, con un error claro.
- [ ] `JWT_SECRET` se obtiene siempre vía `ConfigService` (sin `process.env.JWT_SECRET` disperso en `src`).
- [ ] Un token de un usuario eliminado definitivamente devuelve 401, no 404.
- [ ] Token ausente, inválido y expirado devuelven 401 con mensajes diferenciados y compatibles con el logout del frontend.
- [ ] Si se implementa 3.4: una ruta con `@Roles('admin')` devuelve 403 a un usuario común y 200 a un admin; un cambio de rol aplica en la siguiente request sin re-login.
- [ ] `npm test` y `npm run test:e2e` en `backend/` pasan e incluyen tests de auth.
- [ ] `npm run build` en `backend/` compila sin errores; no se rompe el flujo de login/registro ni el interceptor del frontend.

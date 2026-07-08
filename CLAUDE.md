# CLAUDE.md

Este archivo brinda orientación a Claude Code (claude.ai/code) al trabajar con código en este repositorio.

## Descripción general del proyecto

Sistema de votación electrónica multicliente (B2B) desarrollado para el curso de Base de Datos II. Es un proyecto **centrado en Oracle Database**: las reglas de negocio, la integridad del voto y la prevención de voto duplicado viven en PL/SQL, no en la aplicación. La aplicación (backend Node/Express + frontend React) es solo una interfaz delgada sobre la base de datos, con autenticación y control de acceso por rol añadidos en la capa de aplicación.

```
Oracle Database (tablas + restricciones + secuencias/triggers + pkg_vote_processing)
        ↑
   python-oracledb / node-oracledb
        ↑
Backend Node/Express/TypeScript (backend/)
        ↑
Frontend React/TypeScript (frontend/)
```

El modelo funcional es: `client_organization → election_type → election_process → candidate/voting_option → voter_roll/voter → electronic_vote → audit_record → election_result`.

Es un servicio multicliente real: cada `client_organization` contrata el servicio, tiene su propio administrador (`ORG_ADMIN`) que gestiona sus propios procesos, candidatos/opciones y padrón de votantes, y opcionalmente su propio auditor (`AUDITOR`) de solo lectura. Una `PLATFORM_ADMIN` (la empresa dueña de la plataforma) crea las organizaciones, aprueba sus solicitudes de proceso electoral y ve todo de forma transversal.

**Nota histórica**: existió una versión anterior de la aplicación como un app Flask/Jinja2 de un solo administrador (`APP/`), que fue el entregable original de una etapa previa del curso. Fue reemplazada por completo por el stack Node/React descrito aquí y eliminada del repositorio — ya no se usa ni se mantiene.

## Estructura del repositorio

Cada carpeta de nivel superior relacionada con la base de datos es un conjunto autocontenido de scripts SQL numerados, cada uno con un driver `00_run_all_*.sql` que ejecuta el resto en orden. Para entender un subsistema, leer los scripts de la carpeta en orden numérico.

| Carpeta | Propósito |
|---|---|
| `ADMIN/` | Crea y valida el usuario Oracle `BD_VOTING`. |
| `DDL/` | Modelo físico: tablas, PK/FK, restricciones `CHECK`/`UNIQUE`, secuencias, triggers. |
| `PL_SQL/` | El package `pkg_vote_processing` (spec + body) — toda la lógica del voto. |
| `DML/` | Datos base/demo. `04_insert_votes_results_fees_audit.sql` es data demo opcional y **no** se ejecuta desde `00_run_all_dml.sql` — los votos deben venir de la app, no de datos semilla. |
| `SECURITY/` | Perfiles, roles, usuarios, privilegios sobre objetos (dividido en scripts que corren como `SYSTEM` vs. como `BD_VOTING`). |
| `AUDIT/` | Scripts de validación de auditoría/transacciones. |
| `CONCURRENCY/` | Pruebas manuales de bloqueo con dos sesiones (simulan voto concurrente sobre la misma fila de votante). |
| `OPTIMIZATION/` | Scripts de `EXPLAIN PLAN` y validación de índices. |
| `SQL_INJECTION/` | Evidencia de que el SQL estático / parámetros del package resisten inyección. |
| `BACKUP_RESTORE/` | Scripts de export/import con Data Pump y su validación. |
| `TEST/` | Pruebas funcionales de BD — varias disparan errores intencionalmente (ver abajo). |
| `VALIDATION/` | Validaciones finales de esquema/seguridad/índices/PL-SQL/calidad de datos. |
| `backend/` | API Node/Express/TypeScript (ver abajo). |
| `frontend/` | Aplicación web React/TypeScript (ver abajo). |
| `MODEL/` | Diagramas del modelo de datos conceptual/lógico/físico (PDF/PNG), no código. |

## Orden de instalación de la base de datos

La base de datos debe reconstruirse en este orden exacto (cada paso ejecutado por el usuario Oracle indicado, por ejemplo vía SQL*Plus/SQLcl):

```sql
-- 1. Como SYSTEM
@ADMIN/00_run_all_admin.sql

-- 2. Como BD_VOTING
@DDL/00_run_all_ddl.sql

-- 3. Como BD_VOTING
@PL_SQL/00_run_all_plsql.sql

-- 4. Como BD_VOTING
@DML/00_run_all_dml.sql

-- 5. Como SYSTEM
@SECURITY/00_run_as_system.sql

-- 6. Como BD_VOTING
@SECURITY/00_run_as_bd_voting.sql

-- 7. Como BD_VOTING
@VALIDATION/00_run_all_validation.sql

-- 8. Como BD_VOTING
@TEST/00_run_all_tests.sql
```

Las cadenas de conexión tienen la forma `system/change_me@//localhost:1521/FREEPDB1` (Oracle en Docker, PDB `FREEPDB1`).

Después de compilar el PL/SQL, validar con:

```sql
SHOW ERRORS PACKAGE pkg_vote_processing;
SHOW ERRORS PACKAGE BODY pkg_vote_processing;

SELECT object_name, object_type, status
FROM user_objects
WHERE object_name = 'PKG_VOTE_PROCESSING'
ORDER BY object_type;
-- ambas filas deben mostrar STATUS = VALID
```

**Errores esperados durante `TEST/00_run_all_tests.sql`**: `ORA-00001` (UNIQUE), `ORA-02290`/`ORA-02291` (CHECK/FK), `ORA-20003` (voto duplicado lanzado desde PL/SQL). Son intencionales — las pruebas demuestran que las restricciones y reglas de negocio funcionan, no representan fallas que haya que corregir.

## Roles y control de acceso

Cuatro roles, todos verificados end-to-end (curl + Playwright, incluyendo aislamiento cross-org que devuelve 404/403 correctamente):

1. **Votante** — sin login. Accede exclusivamente a través de un enlace directo por proceso electoral (`/procesos/:processCode` y sus variantes `/votar`, `/verificar`, `/resultados`) que la organización contratante le entrega (correo, cartel, código QR). **No existe ningún listado público que muestre procesos de distintas organizaciones mezclados** — cada organización distribuye un único enlace por elección, y esa página se adapta sola según el estado del proceso (activo → permite votar; cerrado → muestra resultados). Autenticación de segundo factor: DNI/código + token de acceso emitido por su organización (ver más abajo).
2. **ORG_ADMIN** (`/empresa/*`) — gestiona únicamente los procesos, candidatos/opciones, padrón de votantes y consolidación de su propia `client_organization`. Sube votantes uno por uno o por CSV, y ve/reimprime el token de acceso de cualquier votante de su padrón.
3. **AUDITOR** (`/auditor/*`) — solo lectura, acotado a su propia organización. Ruta de nivel superior propia, no anidada bajo la del org admin.
4. **PLATFORM_ADMIN** (`/plataforma/*`) — ve y gestiona todo: crea organizaciones, aprueba solicitudes de proceso electoral, tiene vista de auditoría transversal.

Reglas de negocio duras (confirmadas explícitamente con el usuario, no asumidas):
- **El alta de organizaciones es controlada por la plataforma, no autoservicio.** Solo `PLATFORM_ADMIN` crea una `client_organization` y su primer `ORG_ADMIN`. Modela un servicio B2B contratado, no un SaaS de registro público.
- **Todo proceso electoral requiere aprobación de la plataforma.** `ORG_ADMIN` solo puede crear un `election_request` (`PENDING`); `PLATFORM_ADMIN` debe aprobarlo antes de que se genere el `election_process` + `voter_roll`.
- **`election_type` es un catálogo compartido/global**, no por organización (la tabla no tiene columna de dueño y no se permiten cambios de esquema). Cualquier `ORG_ADMIN` puede crear un tipo nuevo, pero queda visible para todas las organizaciones.
- **`AUDITOR` está acotado por organización**, no es transversal (solo `PLATFORM_ADMIN` ve todo).
- **Ningún endpoint ni página pública puede listar procesos de distintas organizaciones a un usuario no identificado.** Cualquier ruta pública debe tomar un `processCode` explícito desde un enlace directo, nunca desde un selector/listado. Este principio aplica a cualquier funcionalidad pública futura que se agregue.

**Token de acceso del votante — segundo factor sin tabla nueva.** `backend/src/utils/voterToken.ts` calcula el token de forma *stateless*: `HMAC-SHA256(VOTER_TOKEN_SECRET, voterRollId:documentNumber:voterCode)`, codificado en Base32 a un código de 8 caracteres `XXXX-XXXX`. Se recalcula bajo demanda, nunca se guarda en ninguna tabla — esto evita cambios de esquema y da compatibilidad automática con cualquier votante ya registrado. `/public/vote` exige el token y funde "votante no encontrado" con "token incorrecto" en un solo mensaje genérico para no permitir enumerar DNIs de un padrón. Hay rate limiting (`express-rate-limit`, 10 req/10min por IP) compartido entre `/vote` y `/verify` como defensa adicional contra fuerza bruta.

## Ejecutar la aplicación (backend + frontend)

Requiere la base de datos completamente instalada (pasos anteriores) — no hay capa de migraciones/ORM.

```powershell
# Oracle (Docker)
docker start oracle-xe

# Backend — Node/Express/TypeScript, puerto 4000
cd backend
npm install
copy .env.example .env      # editar DB_USER, DB_PASSWORD, DB_HOST, DB_PORT, DB_SERVICE, JWT_SECRET, VOTER_TOKEN_SECRET, PLATFORM_ADMIN_*
npm run dev

# Frontend — React/Vite, puerto 5173 (salta a 5174+ si el puerto está ocupado)
cd frontend
npm install
npm run dev
```

No existe una suite de pruebas automatizada; "probar" la app significa recorrerla manualmente desde el navegador contra una instancia Oracle activa (ver el flujo más abajo), o con un script Playwright puntual si hace falta capturar pantallas (ver notas de entorno local si existen en memoria/documentación de sesión).

## Notas de arquitectura

**Backend (`backend/src/`)**:
- Todo el acceso a BD pasa por `withConnection()` (`config/db.ts`), que envuelve un pool de `oracledb` — siempre usarlo así para que la conexión se libere correctamente al pool.
- Rutas organizadas por rol: `routes/public.routes.ts` (votante, sin auth), `routes/auth.routes.ts` (login), `routes/orgAdmin.routes.ts`, `routes/auditor.routes.ts`, `routes/platformAdmin.routes.ts`. `middleware/auth.ts` protege las rutas autenticadas vía JWT y valida el rol.
- **La emisión de votos siempre pasa por el package PL/SQL**, nunca por INSERTs directos: `POST /public/vote` llama a `pkg_vote_processing.cast_electronic_vote` mediante un bloque PL/SQL anónimo. No replicar la lógica de inserción de voto en TypeScript — agregarla al package en su lugar.
- `pkg_vote_processing` (definido en `PL_SQL/`) expone: `is_voter_authorized`, `has_voter_already_voted`, `cast_electronic_vote(p_process_code, p_voter_code, p_candidate_code, p_option_code)`, `consolidate_election_results(p_process_code)`. Candidato y opción son mutuamente excluyentes.
- `utils/oracleErrors.ts` (`getFriendlyVoteError`) traduce códigos `ORA-*` a mensajes en español — extender ahí al agregar nuevos códigos de error desde PL/SQL.
- `utils/orgScope.ts` centraliza el aislamiento por organización (`findProcessScopedToOrg`) y las reglas de lifecycle (`isWritableProcessStatus`: solo `DRAFT`/`SCHEDULED` admite altas de candidatos/opciones/votantes; `isConsolidatableProcessStatus`: solo `CLOSED` admite consolidar).

**Frontend (`frontend/src/`)**:
- Rutas definidas en `App.tsx`. Estructura de alto nivel:
  - `/` — landing comercial (`pages/landing/LandingPage.tsx`).
  - `/procesos/:processCode`, `/votar/:processCode`, `/verificar/:processCode`, `/resultados/:processCode` — flujo público del votante, sin login, todo parametrizado por proceso (ver regla de "no listados públicos" arriba).
  - `/login` — compartido por los tres roles con cuenta, redirige según `roleCode`.
  - `/empresa/*` (ORG_ADMIN), `/auditor/*` (AUDITOR), `/plataforma/*` (PLATFORM_ADMIN) — protegidas por `auth/RequireRole.tsx`.
- `auth/AuthContext.tsx` guarda el JWT y el usuario autenticado; `api/client.ts` (`apiRequest`) es el único punto de llamadas HTTP al backend.
- Varios formularios admin (creación de cliente, tipo de elección, etc.) siguen el patrón de inspeccionar metadatos de columnas/constraints en el backend para poblar dropdowns a partir de las restricciones `CHECK` reales del DDL, en vez de hardcodear valores enum en el frontend — preferir este patrón al agregar formularios nuevos.
- Diseño visual: estética "papel/tinta/sello institucional" (`index.css`) — fondo cálido, un solo acento oxblood (`--color-accent`), tipografía Fraunces (display) + Inter (cuerpo) + IBM Plex Mono (todos los códigos). Evitar el look genérico "SaaS azul". El componente `.stamp` en la confirmación de voto es el único momento visual deliberadamente llamativo.
- Todos los textos de la interfaz están en español.

## Flujo de verificación manual de extremo a extremo

Como no hay suite de pruebas automatizada para la app, verificar un cambio significa recorrer este camino contra una BD activa:

1. Iniciar sesión en `/login` como `PLATFORM_ADMIN`, crear una organización y su `ORG_ADMIN`.
2. Iniciar sesión como ese `ORG_ADMIN` en `/empresa`, crear una solicitud de proceso electoral (`/empresa/solicitudes`).
3. Volver como `PLATFORM_ADMIN` y aprobar la solicitud (`/plataforma/solicitudes`) — esto genera el `election_process` + `voter_roll`.
4. Como `ORG_ADMIN`, agregar candidatos/opciones y cargar votantes (uno por uno o por CSV) en el detalle del proceso (`/empresa/procesos/:processCode`).
5. Copiar el "enlace para votantes" que se muestra ahí (`/procesos/:processCode`) y usarlo para votar, verificar participación o ver resultados según el estado del proceso.
6. Consolidar resultados una vez `CLOSED` y revisarlos en el mismo enlace.
7. Revisar `/plataforma/auditoria` (o `/auditor/auditoria` para el auditor de esa organización) para el rastro de operaciones.

## Cosas a tener en cuenta

- Nunca commitear `backend/.env`, `frontend/.env`, `node_modules/`, `*.dmp`, ni archivos comprimidos — nunca se debe subir data real de votantes/PII (usar datos ficticios de demo).
- La pantalla de auditoría (`audit_record`) intencionalmente nunca expone por quién/qué votó cada persona — preservar esto al tocar queries o plantillas de auditoría.
- La prevención de voto duplicado se aplica en varias capas (restricción `UNIQUE` en BD, validación de estado en PL/SQL, bloqueo de filas) — ver `CONCURRENCY/` para la prueba de bloqueo con dos sesiones que lo demuestra; no "arreglar" errores de voto duplicado relajando las restricciones.
- No modificar `ADMIN/`, `DDL/`, `PL_SQL/`, `SECURITY/`, `DML/` a menos que se pida explícitamente — la capa de aplicación (`backend/`, `frontend/`) es donde vive el trabajo normal.

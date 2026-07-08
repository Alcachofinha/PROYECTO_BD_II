# Proyecto BD II - Sistema de Votación Electrónica

Sistema de votación electrónica multicliente desarrollado para el curso de **Base de Datos II**.

El proyecto integra una base de datos **Oracle Database** con una aplicación web desarrollada en **Python + Flask**. El sistema permite registrar organizaciones, crear procesos electorales, cargar padrones, emitir votos electrónicos, verificar participación, auditar operaciones y consolidar resultados.

---

## 1. Objetivo del proyecto

El objetivo principal del proyecto es implementar una solución de votación electrónica basada en una base de datos relacional robusta, aplicando conceptos propios de Base de Datos II.

El proyecto demuestra el uso de:

- Modelamiento físico.
- Integridad referencial.
- Restricciones de negocio.
- Secuencias y triggers.
- PL/SQL.
- Transacciones.
- Auditoría.
- Seguridad.
- Concurrencia.
- Optimización.
- Backup y restauración.
- Aplicación web conectada a base de datos.

---

## 2. Descripción general

El sistema permite administrar procesos de votación electrónica para distintos tipos de organizaciones:

- Universidades.
- Colegios.
- Municipalidades.
- Empresas.
- Asociaciones.
- Comités internos.
- Procesos de consulta.
- Referéndums institucionales.

La estructura funcional del sistema es:

```text
Cliente / organización
        ↓
Tipo de elección
        ↓
Proceso electoral
        ↓
Candidatos u opciones
        ↓
Padrón electoral
        ↓
Votación electrónica
        ↓
Auditoría
        ↓
Consolidación de resultados
```

El administrador configura el proceso electoral y los votantes participan desde una interfaz pública usando un identificador real, como DNI, código de estudiante, código de empleado o código de socio.

---

## 3. Arquitectura general

La arquitectura del proyecto combina Oracle Database, PL/SQL y una aplicación Flask.

```text
Usuario administrador / votante
        ↓
Aplicación Flask
        ↓
python-oracledb
        ↓
Oracle Database
        ↓
Tablas + restricciones + triggers + package PL/SQL
```

La lógica crítica del voto se ejecuta principalmente en Oracle mediante el package:

```text
pkg_vote_processing
```

Este package centraliza reglas importantes como:

- Validar que el votante exista en el padrón.
- Validar que el votante esté autorizado.
- Evitar voto duplicado.
- Registrar el voto electrónico.
- Actualizar el estado del votante.
- Generar constancia.
- Registrar auditoría.

---

## 4. Tecnologías utilizadas

```text
Base de datos: Oracle Database
Lenguaje BD: SQL / PL/SQL
Aplicación web: Python + Flask
Conector Oracle: python-oracledb
Variables de entorno: python-dotenv
Servidor WSGI: Waitress
Contenedor BD: Docker Oracle
Demo remota: Cloudflare Tunnel
Control de versiones: Git / GitHub
```

---

## 5. Estructura del proyecto

```text
Proyecto_BD_II/
├── ADMIN/
├── APP/
├── AUDIT/
├── BACKUP_RESTORE/
├── CONCURRENCY/
├── DDL/
├── DML/
├── EXPORT/
├── MODEL/
├── OPTIMIZATION/
├── PL_SQL/
├── SECURITY/
├── SQL_INJECTION/
├── TEST/
├── VALIDATION/
├── DEPLOYMENT/
├── .env.example
├── .gitignore
└── README.md
```

### Descripción de carpetas

| Carpeta | Descripción |
|---|---|
| `ADMIN` | Scripts para crear y validar el usuario Oracle del proyecto. |
| `DDL` | Modelo físico, tablas, claves, restricciones, secuencias y triggers. |
| `DML` | Datos base y datos demo iniciales. |
| `PL_SQL` | Package principal de procesamiento del voto. |
| `SECURITY` | Perfiles, roles, usuarios, privilegios y validaciones de seguridad. |
| `AUDIT` | Scripts relacionados con auditoría. |
| `CONCURRENCY` | Pruebas relacionadas con concurrencia. |
| `OPTIMIZATION` | Índices, consultas y evidencia de optimización. |
| `SQL_INJECTION` | Pruebas de prevención de inyección SQL. |
| `BACKUP_RESTORE` | Scripts para backup, restauración y validación. |
| `EXPORT` | Evidencia y documentación de exportación/restauración. |
| `TEST` | Pruebas funcionales de base de datos. |
| `VALIDATION` | Validaciones finales del esquema. |
| `APP` | Aplicación web Flask conectada a Oracle. |
| `DEPLOYMENT` | Documentación de demo remota y despliegue temporal. |
| `MODEL` | Evidencias del modelo de datos. |

---

## 6. Módulos principales del sistema

### 6.1 Módulo administrador

El administrador puede:

- Iniciar sesión en el panel administrativo.
- Registrar clientes u organizaciones.
- Crear tipos de elección.
- Crear procesos electorales.
- Registrar candidatos.
- Registrar opciones de votación.
- Agregar votantes manualmente.
- Cargar padrón electoral mediante CSV.
- Visualizar el padrón electoral.
- Ver detalle administrativo del proceso.
- Consolidar resultados.
- Consultar auditoría.

### 6.2 Módulo público

El usuario público puede:

- Ver procesos electorales.
- Emitir voto desde `/vote`.
- Verificar participación desde `/verificar`.
- Consultar resultados desde `/results`.

### 6.3 Módulo de base de datos

La base de datos controla:

- Integridad referencial.
- Restricciones de negocio.
- Generación de identificadores mediante secuencias y triggers.
- Procesamiento transaccional del voto.
- Auditoría.
- Consolidación de resultados.
- Validaciones y pruebas.

---

## 7. Modelo de datos

Las tablas principales del sistema son:

```text
client_organization
election_type
election_request
election_process
voter_roll
voter
candidate
voting_option
electronic_vote
election_result
audit_record
service_fee
currency
```

El modelo aplica:

- Claves primarias.
- Claves foráneas.
- Restricciones `CHECK`.
- Restricciones `UNIQUE`.
- Secuencias.
- Triggers.
- Índices.

---

## 8. Orden oficial de instalación de la base de datos

Para reconstruir la base de datos desde cero, ejecutar los scripts en el siguiente orden:

| Paso | Usuario Oracle | Script |
|---|---|---|
| 1 | `SYSTEM` | `ADMIN/00_run_all_admin.sql` |
| 2 | `BD_VOTING` | `DDL/00_run_all_ddl.sql` |
| 3 | `BD_VOTING` | `PL_SQL/00_run_all_plsql.sql` |
| 4 | `BD_VOTING` | `DML/00_run_all_dml.sql` |
| 5 | `SYSTEM` | `SECURITY/00_run_as_system.sql` |
| 6 | `BD_VOTING` | `SECURITY/00_run_as_bd_voting.sql` |
| 7 | `BD_VOTING` | `VALIDATION/00_run_all_validation.sql` |
| 8 | `BD_VOTING` | `TEST/00_run_all_tests.sql` |

---

## 9. Reconstrucción desde cero

### 9.1 Crear usuario del proyecto

Conectarse como `SYSTEM`:

```sql
CONNECT system/change_me@//localhost:1521/FREEPDB1
```

Ejecutar:

```sql
@ADMIN/00_run_all_admin.sql
```

Este script crea y valida el usuario:

```text
BD_VOTING
```

---

### 9.2 Crear estructura física

Conectarse como `BD_VOTING`:

```sql
CONNECT bd_voting/change_me@//localhost:1521/FREEPDB1
```

Ejecutar:

```sql
@DDL/00_run_all_ddl.sql
```

Este paso crea:

- Tablas.
- Primary keys.
- Foreign keys.
- Restricciones `CHECK`.
- Restricciones `UNIQUE`.
- Secuencias.
- Triggers.

---

### 9.3 Compilar PL/SQL

Ejecutar como `BD_VOTING`:

```sql
@PL_SQL/00_run_all_plsql.sql
```

Este paso compila el package:

```text
pkg_vote_processing
```

Validación recomendada:

```sql
SHOW ERRORS PACKAGE pkg_vote_processing;
SHOW ERRORS PACKAGE BODY pkg_vote_processing;

SELECT object_name, object_type, status
FROM user_objects
WHERE object_name = 'PKG_VOTE_PROCESSING'
ORDER BY object_type;
```

Resultado esperado:

```text
PKG_VOTE_PROCESSING    PACKAGE         VALID
PKG_VOTE_PROCESSING    PACKAGE BODY    VALID
```

---

### 9.4 Cargar datos base

Ejecutar como `BD_VOTING`:

```sql
@DML/00_run_all_dml.sql
```

Este script carga datos base y demo sin votos precargados.

El archivo:

```text
DML/04_insert_votes_results_fees_audit.sql
```

queda como demo opcional para pruebas avanzadas y no se ejecuta automáticamente desde `00_run_all_dml.sql`.

La lógica actual del proyecto es:

```text
Los procesos, candidatos, opciones y votantes pueden existir como demo base.
Los votos deben generarse desde la aplicación web.
Los resultados deben consolidarse desde el panel administrador.
```

---

### 9.5 Configurar seguridad

Primero como `SYSTEM`:

```sql
CONNECT system/change_me@//localhost:1521/FREEPDB1
@SECURITY/00_run_as_system.sql
```

Luego como `BD_VOTING`:

```sql
CONNECT bd_voting/change_me@//localhost:1521/FREEPDB1
@SECURITY/00_run_as_bd_voting.sql
```

---

### 9.6 Ejecutar validaciones

Como `BD_VOTING`:

```sql
@VALIDATION/00_run_all_validation.sql
```

---

### 9.7 Ejecutar pruebas

Como `BD_VOTING`:

```sql
@TEST/00_run_all_tests.sql
```

Algunas pruebas generan errores esperados, por ejemplo:

```text
ORA-00001
ORA-02290
ORA-02291
ORA-20003
```

Estos errores forman parte de la validación de restricciones y reglas de negocio.

---

## 10. Aplicación web

La aplicación está ubicada en:

```text
APP/
```

Para instrucciones completas de instalación, configuración y ejecución, revisar:

```text
APP/README.md
```

### Resumen rápido

Entrar a la carpeta:

```powershell
cd APP
```

Crear entorno virtual:

```powershell
python -m venv .venv
```

Activar entorno virtual:

```powershell
.\.venv\Scripts\activate
```

Instalar dependencias:

```powershell
pip install -r requirements.txt
```

Configurar variables de entorno:

```powershell
copy .env.example .env
```

Ejemplo de `APP/.env`:

```env
DB_USER=bd_voting
DB_PASSWORD=change_me
DB_HOST=localhost
DB_PORT=1521
DB_SERVICE=FREEPDB1

ADMIN_PASSWORD=change_me
FLASK_SECRET_KEY=change_me
```

Ejecutar en modo desarrollo:

```powershell
python app.py
```

Ejecutar con Waitress:

```powershell
waitress-serve --listen=127.0.0.1:5000 app:app
```

Abrir:

```text
http://127.0.0.1:5000
```

---

## 11. Rutas principales de la aplicación

### Rutas públicas

| Ruta | Descripción |
|---|---|
| `/` | Página de inicio. |
| `/processes` | Lista de procesos electorales. |
| `/vote` | Página pública para emitir voto. |
| `/verificar` | Verificación de participación. |
| `/results` | Consulta pública de resultados. |

### Rutas administrativas

| Ruta | Descripción |
|---|---|
| `/admin-login` | Inicio de sesión del administrador. |
| `/admin-logout` | Cierre de sesión del administrador. |
| `/admin` | Panel principal administrativo. |
| `/admin/register-client` | Registrar cliente u organización. |
| `/admin/create-election-type` | Crear tipo de elección. |
| `/admin/create-process` | Crear proceso electoral. |
| `/admin/create-candidate` | Registrar candidato. |
| `/admin/create-option` | Registrar opción de votación. |
| `/admin/register-voter` | Agregar votante manualmente. |
| `/admin/upload-voter-roll` | Cargar padrón desde CSV. |
| `/admin/voter-roll` | Ver padrón electoral. |
| `/admin/process-detail` | Ver detalle administrativo del proceso. |
| `/admin/consolidate-results` | Consolidar resultados. |
| `/audit` | Revisar auditoría. |

---

## 12. Flujo recomendado de prueba

1. Levantar Oracle Database.
2. Ejecutar scripts SQL en el orden oficial.
3. Configurar `APP/.env`.
4. Levantar Flask o Waitress.
5. Entrar como administrador.
6. Crear o seleccionar un proceso electoral.
7. Registrar candidatos u opciones.
8. Cargar votantes al padrón.
9. Emitir voto desde `/vote`.
10. Verificar participación desde `/verificar`.
11. Consolidar resultados desde `/admin/consolidate-results`.
12. Consultar resultados desde `/results`.
13. Revisar auditoría desde `/audit`.

---

## 13. Formato CSV para padrón electoral

La aplicación permite cargar votantes desde CSV.

Archivo demo incluido:

```text
APP/sample_data/padron_demo.csv
```

Formato esperado:

```csv
document_type,document_number,full_name,email
DNI,90000001,Prueba Uno,prueba1@test.com
DNI,90000002,Prueba Dos,prueba2@test.com
```

Campos:

| Campo | Obligatorio | Descripción |
|---|---|---|
| `document_type` | Sí | Tipo de documento o identificador. |
| `document_number` | Sí | Número de documento, código de estudiante o código de empleado. |
| `full_name` | Sí | Nombre completo del votante. |
| `email` | No | Correo electrónico del votante. |

---

## 14. Procesamiento del voto

El flujo de emisión de voto es:

```text
Votante ingresa documento o identificador
        ↓
Flask busca al votante en el padrón
        ↓
Flask obtiene el voter_code interno
        ↓
Flask llama a pkg_vote_processing
        ↓
Oracle registra el voto
        ↓
Oracle actualiza estado del votante
        ↓
Sistema muestra confirmación o constancia
```

El sistema evita votos duplicados mediante:

- Validación de estado del votante.
- Restricciones de base de datos.
- Lógica transaccional en PL/SQL.

---

## 15. Auditoría

El sistema registra operaciones relevantes en:

```text
audit_record
```

La auditoría permite revisar:

- Tabla afectada.
- Registro afectado.
- Tipo de operación.
- Fecha y hora.
- Valor anterior.
- Valor nuevo.

Esto proporciona trazabilidad sobre las operaciones del sistema sin revelar la opción elegida por el votante en pantallas públicas.

---

## 16. Resultados

Los votos se almacenan en:

```text
electronic_vote
```

Luego el administrador puede consolidar resultados desde:

```text
/admin/consolidate-results
```

Los resultados consolidados se almacenan en:

```text
election_result
```

Y pueden consultarse desde:

```text
/results
```

---

## 17. Backup y restauración

La carpeta:

```text
EXPORT/
```

documenta el proceso de exportación y restauración usando Oracle Data Pump.

El archivo `.dmp` no se incluye en GitHub por seguridad y peso.

Pueden conservarse logs de evidencia:

```text
bd_voting_export.log
bd_voting_restored.log
```

La validación de restauración se encuentra en:

```text
BACKUP_RESTORE/
```

---

## 18. Demo remota

La carpeta:

```text
DEPLOYMENT/
```

incluye la guía:

```text
README_REMOTE_DEMO.md
```

La demo remota permite exponer temporalmente la aplicación Flask usando Cloudflare Tunnel.

Flujo:

```text
Oracle local en Docker
        ↓
Flask / Waitress local
        ↓
Cloudflare Tunnel
        ↓
Usuario externo vota desde navegador o celular
        ↓
Voto queda registrado en Oracle local
```

Importante:

- No se expone Oracle.
- No se abre el puerto `1521`.
- Solo se expone la aplicación web.
- El túnel es temporal y se usa para demostración académica.

---

## 19. Consultas útiles de verificación

### 19.1 Últimos votos

```sql
SELECT
    ev.electronic_vote_id,
    ep.process_name,
    v.document_type,
    v.document_number,
    v.full_name,
    NVL(c.candidate_name, vo.option_name) AS selected_alternative,
    ev.vote_timestamp,
    ev.vote_status,
    ev.vote_receipt_code
FROM electronic_vote ev
JOIN election_process ep
    ON ep.election_process_id = ev.election_process_id
JOIN voter v
    ON v.voter_id = ev.voter_id
LEFT JOIN candidate c
    ON c.candidate_id = ev.candidate_id
LEFT JOIN voting_option vo
    ON vo.voting_option_id = ev.voting_option_id
ORDER BY ev.electronic_vote_id DESC
FETCH FIRST 10 ROWS ONLY;
```

### 19.2 Padrón electoral

```sql
SELECT
    v.voter_id,
    v.voter_code,
    v.document_type,
    v.document_number,
    v.full_name,
    v.email,
    v.is_authorized,
    v.vote_status,
    ep.process_name
FROM voter v
JOIN voter_roll vr
    ON vr.voter_roll_id = v.voter_roll_id
JOIN election_process ep
    ON ep.election_process_id = vr.election_process_id
ORDER BY v.voter_id DESC
FETCH FIRST 20 ROWS ONLY;
```

### 19.3 Resultados

```sql
SELECT
    ep.process_name,
    NVL(c.candidate_name, vo.option_name) AS alternative_name,
    er.total_votes,
    er.vote_percentage,
    er.result_rank,
    er.is_winner
FROM election_result er
JOIN election_process ep
    ON ep.election_process_id = er.election_process_id
LEFT JOIN candidate c
    ON c.candidate_id = er.candidate_id
LEFT JOIN voting_option vo
    ON vo.voting_option_id = er.voting_option_id
ORDER BY ep.election_process_id DESC, er.result_rank;
```

### 19.4 Auditoría

```sql
SELECT
    audit_record_id,
    affected_table_name,
    affected_record_id,
    operation_type,
    operation_timestamp,
    old_value,
    new_value
FROM audit_record
ORDER BY audit_record_id DESC
FETCH FIRST 20 ROWS ONLY;
```

---

## 20. Archivos que no deben subirse

El repositorio no debe incluir:

```text
APP/.env
APP/.venv/
APP/__pycache__/
*.pyc
*.dmp
*.zip
*.rar
*.7z
```

El archivo `.gitignore` controla estas exclusiones.

Sí deben subirse:

```text
APP/.env.example
APP/app.py
APP/requirements.txt
APP/README.md
APP/templates/
APP/sample_data/
DEPLOYMENT/
README.md
DDL/
DML/
PL_SQL/
SECURITY/
TEST/
VALIDATION/
```

---

## 21. Estado del proyecto

El proyecto incluye:

- Base de datos Oracle funcional.
- Modelo físico completo.
- Scripts DDL.
- Scripts DML limpios.
- Secuencias y triggers.
- Package PL/SQL para procesamiento de voto.
- Seguridad y validaciones.
- Auditoría.
- Pruebas de restricciones y reglas de negocio.
- Aplicación web Flask.
- Panel administrativo protegido.
- Votación pública.
- Carga de padrón por CSV.
- Verificación de participación.
- Consolidación de resultados.
- Resultados públicos.
- Documentación de demo remota.
- CSV demo para pruebas.

---

## 22. Integrantes

Agregar los integrantes del equipo:

```text
- ALVARO MATIAS SALAZAR ZAPATA - 24200205
- DIEGO ALEJANDRO SOTELO ATUNCAR -24200208
- ALEXIS ORLANDO GONZALES HERNANDEZ -24200201
- PAOLO ALONSO VILLAVICENCIO MERELLA - 24200210
- ANDRE ZAPATA LLAXA - 
```

---

## 23. Notas finales

Este proyecto fue desarrollado con fines académicos para demostrar el uso integral de Oracle Database junto con una aplicación web conectada a la base de datos.

Para un entorno productivo real se requeriría:

- HTTPS formal.
- Servidor dedicado.
- Pool de conexiones.
- Backups programados.
- Monitoreo.
- Hardening adicional.
- Gestión segura de secretos.
- Políticas de privacidad.
- Pruebas de carga.

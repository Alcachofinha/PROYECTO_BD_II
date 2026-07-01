# Proyecto Base de Datos II  
## Generador de Sistemas de Votación Electoral Electrónica

Este proyecto implementa una base de datos relacional en Oracle Database para gestionar procesos de votación electrónica. El sistema permite registrar organizaciones clientes, solicitudes electorales, procesos electorales, candidatos, opciones de votación, padrones, votantes, votos electrónicos, resultados, tarifas de servicio, usuarios del sistema y registros de auditoría.

El proyecto fue desarrollado aplicando conceptos del curso Base de Datos II: DDL, DML, restricciones de integridad, índices, secuencias, triggers, PL/SQL, packages, funciones, procedimientos, excepciones, transacciones, concurrencia, bloqueos, seguridad, roles, privilegios, auditoría, optimización, validación, backup, restauración y prevención de inyección SQL.

---

## 1. Objetivo del proyecto

Diseñar e implementar una base de datos Oracle para un sistema de votación electrónica que garantice:

- Integridad de datos.
- Control de votos duplicados.
- Validación de votantes autorizados.
- Registro seguro de votos electrónicos.
- Consolidación de resultados.
- Auditoría de operaciones.
- Control de acceso mediante roles y privilegios.
- Validación final del esquema.
- Respaldo y restauración del sistema.
- Integración futura con una aplicación web.

---

## 2. Tecnologías utilizadas

- Oracle Database 23ai Free.
- Oracle SQL Developer.
- Oracle SQL Developer Data Modeler.
- SQL.
- PL/SQL.
- Docker.
- Oracle Data Pump.
- Git y GitHub.
- Python y Flask para la futura interfaz.

---

## 3. Estructura del proyecto

```text
Proyecto_BD_II/
├── .gitignore
├── .env.example
├── README.md
├── MODELO_FISICO.png
├── ADMIN/
│   ├── 00_run_all_admin.sql
│   ├── 01_create_bd_voting_user.sql
│   └── 02_validate_bd_voting_user.sql
├── DDL/
│   ├── 00_run_all_ddl.sql
│   ├── 01_physical_model_ddl.sql
│   └── 02_create_sequences_triggers.sql
├── DML/
│   ├── 00_run_all_dml.sql
│   ├── 01_insert_catalogs.sql
│   ├── 02_insert_clients_requests_processes.sql
│   ├── 03_insert_candidates_options_voters.sql
│   └── 04_insert_votes_results_fees_audit.sql
├── PL_SQL/
│   ├── 00_run_all_plsql.sql
│   ├── 01_pkg_vote_processing_spec.sql
│   └── 02_pkg_vote_processing_body.sql
├── SECURITY/
│   ├── 00_run_as_system.sql
│   ├── 01_create_security_profile.sql
│   ├── 02_create_security_roles_users.sql
│   ├── 03_validate_security_as_system.sql
│   ├── 04_grant_object_privileges_as_bd_voting.sql
│   └── 05_validate_security_as_bd_voting.sql
├── CONCURRENCY/
│   ├── 01_session_1_lock_voter.sql
│   ├── 02_session_2_try_locked_vote.sql
│   ├── 03_session_1_release_lock.sql
│   └── 04_check_voter_vote_status.sql
├── OPTIMIZATION/
│   ├── 01_prepare_explain_plan.sql
│   ├── 02_explain_vote_by_process.sql
│   ├── 03_explain_results_by_process.sql
│   ├── 04_explain_voter_roll_lookup.sql
│   ├── 05_explain_result_consolidation.sql
│   └── 06_validate_indexes.sql
├── TEST/
│   ├── 00_run_all_tests.sql
│   ├── 01_test_objects_and_data.sql
│   ├── 02_test_unique_vote.sql
│   ├── 03_test_check_constraint.sql
│   ├── 04_test_foreign_key.sql
│   ├── 05_test_plsql_vote_duplicate.sql
│   ├── 06_test_valid_vote_with_rollback.sql
│   ├── 07_test_invalid_vote_without_target.sql
│   └── 08_test_audit_vote_with_rollback.sql
├── VALIDATION/
│   ├── 00_run_all_validation.sql
│   ├── 01_validate_schema.sql
│   ├── 02_validate_security.sql
│   ├── 03_validate_indexes.sql
│   ├── 04_validate_plsql.sql
│   └── 05_validate_data_quality.sql
├── SQL_INJECTION/
│   ├── 00_run_all_sql_injection_tests.sql
│   ├── 01_injection_risk_notes.sql
│   ├── 02_test_static_sql_injection_attempt.sql
│   ├── 03_test_package_input_injection_attempt.sql
│   └── 04_dynamic_sql_prevention_notes.sql
├── AUDIT/
│   ├── 00_run_all_audit_validation.sql
│   ├── 01_transaction_audit_validation.sql
│   ├── 02_database_audit_template_as_system.sql
│   └── 03_database_audit_validation_as_system.sql
├── BACKUP_RESTORE/
│   ├── 00_run_as_system.sql
│   ├── 01_validate_data_pump_directory_as_system.sql
│   ├── 02_expdp_backup_command.txt
│   ├── 03_create_restored_user_as_system.sql
│   ├── 04_impdp_restore_command.txt
│   └── 05_restore_validation.sql
├── EXPORT/
│   ├── README.md
│   ├── bd_voting_export.dmp
│   ├── bd_voting_export.log
│   └── bd_voting_restored.log
├── DISTRIBUTED/
│   ├── 01_distributed_design_notes.sql
│   ├── 02_database_link_template.sql
│   └── 03_distributed_query_examples.sql
├── MODEL/
└── APP/
```

---

## 4. Descripción de carpetas

### ADMIN

Contiene scripts administrativos para crear y validar el usuario Oracle `BD_VOTING`.

Este usuario funciona como esquema propietario del proyecto. Dentro de este esquema se crean las tablas, restricciones, índices, secuencias, triggers y paquetes PL/SQL.

Conceptos aplicados:

- Usuarios Oracle.
- Esquemas.
- Tablespace por defecto.
- Tablespace temporal.
- Cuotas.
- Privilegios de sistema.
- Diccionario de datos.

---

### DDL

Contiene la definición física de la base de datos.

Aquí se crean:

- Tablas.
- Claves primarias.
- Claves foráneas.
- Restricciones `UNIQUE`.
- Restricciones `CHECK`.
- Índices.
- Secuencias.
- Triggers `BEFORE INSERT`.

Objetos principales creados:

- `client_organization`
- `election_request`
- `election_type`
- `election_process`
- `candidate`
- `voting_option`
- `voter_roll`
- `voter`
- `electronic_vote`
- `election_result`
- `system_user`
- `audit_record`
- `currency`
- `service_fee`

---

### DML

Contiene la carga inicial de datos.

Se insertan:

- Monedas.
- Tipos de elección.
- Organizaciones clientes.
- Solicitudes electorales.
- Procesos electorales.
- Candidatos.
- Opciones de votación.
- Padrones.
- Votantes.
- Votos electrónicos.
- Resultados.
- Tarifas.
- Auditorías iniciales.

La carga se divide en varios archivos para respetar las dependencias entre claves foráneas.

---

### PL_SQL

Contiene el paquete principal del sistema:

```sql
pkg_vote_processing
```

Este paquete implementa la lógica de negocio mediante funciones y procedimientos.

Incluye:

- `is_voter_authorized`
- `has_voter_already_voted`
- `cast_electronic_vote`
- `consolidate_election_results`

El procedimiento `cast_electronic_vote` valida al votante, controla voto duplicado, registra el voto, actualiza el estado del votante y genera auditoría automática.

También incorpora bloqueo explícito con:

```sql
FOR UPDATE NOWAIT
```

para controlar concurrencia sobre el votante durante la emisión del voto.

---

### SECURITY

Contiene la configuración de seguridad Oracle.

Se crean:

- Perfil de seguridad.
- Roles.
- Usuarios funcionales de prueba.
- Privilegios de objeto.

Roles definidos:

```text
ROLE_VOTING_READER
ROLE_VOTING_OPERATOR
ROLE_VOTING_AUDITOR
ROLE_VOTING_ADMIN
```

Usuarios de prueba:

```text
VOTING_READER
VOTING_OPERATOR
VOTING_AUDITOR
VOTING_ADMIN
```

La seguridad se basa en el principio de mínimo privilegio:

- `VOTING_READER`: solo lectura.
- `VOTING_OPERATOR`: lectura operativa y ejecución del paquete de votación.
- `VOTING_AUDITOR`: lectura para auditoría.
- `VOTING_ADMIN`: administración de datos.

---

### CONCURRENCY

Contiene scripts para simular concurrencia usando dos sesiones.

La prueba consiste en:

1. Bloquear la fila de un votante desde una sesión.
2. Intentar registrar un voto para el mismo votante desde otra sesión.
3. Verificar que Oracle rechaza la operación con un error controlado.
4. Liberar el bloqueo con `ROLLBACK`.

Esto demuestra:

- Bloqueo de filas.
- `SELECT FOR UPDATE`.
- `NOWAIT`.
- Aislamiento.
- Control de concurrencia.
- Prevención de inconsistencias.

---

### OPTIMIZATION

Contiene scripts para analizar consultas críticas usando:

```sql
EXPLAIN PLAN
DBMS_XPLAN.DISPLAY
```

Se analizan consultas como:

- Votos por proceso electoral.
- Resultados por proceso.
- Búsqueda de votante en padrón.
- Consolidación de resultados.
- Validación de índices.

Esto permite justificar el uso de índices y revisar el comportamiento del optimizador de Oracle.

---

### TEST

Contiene pruebas funcionales y de integridad.

Algunas pruebas generan errores de manera intencional para validar restricciones y reglas de negocio.

Errores esperados:

- `ORA-00001`: voto duplicado.
- `ORA-02290`: violación de restricción `CHECK`.
- `ORA-02291`: violación de clave foránea.
- `ORA-20001`: voto sin candidato ni opción.
- `ORA-20003`: votante ya emitió voto.

También incluye pruebas con:

- `SAVEPOINT`
- `ROLLBACK`
- voto válido controlado
- auditoría con rollback

---

### VALIDATION

Contiene la validación final del proyecto.

A diferencia de `TEST`, esta carpeta no busca provocar errores. Su objetivo es comprobar que todo quedó correctamente implementado.

Valida:

- Objetos del esquema.
- Restricciones.
- Triggers.
- Secuencias.
- Índices.
- Package PL/SQL.
- Privilegios de seguridad.
- Calidad de datos.
- Ausencia de inconsistencias.

---

### SQL_INJECTION

Contiene pruebas controladas para demostrar prevención de inyección SQL.

Se prueban entradas maliciosas como:

```text
' OR '1'='1
```

El sistema no concatena estos valores en SQL dinámico dentro del package principal, por lo que las entradas se interpretan como texto literal y no como instrucciones SQL.

También se valida que `PKG_VOTE_PROCESSING` no utiliza:

```sql
EXECUTE IMMEDIATE
DBMS_SQL
```

Esto demuestra que la lógica de votación se implementa con SQL estático y validaciones controladas.

---

### AUDIT

Contiene scripts para validar la auditoría del sistema.

El proyecto implementa dos enfoques:

1. Auditoría transaccional propia mediante la tabla `audit_record`.
2. Plantillas de auditoría de base de datos Oracle para uso con `SYSTEM`.

La auditoría transaccional registra operaciones como consolidación de resultados y emisión de votos desde el package PL/SQL.

Esto permite demostrar trazabilidad, control de operaciones y apoyo al principio de no repudio.

---

### BACKUP_RESTORE

Contiene scripts y comandos para respaldar y restaurar el esquema `BD_VOTING`.

Se utiliza Oracle Data Pump mediante:

```text
expdp
impdp
```

La exportación genera un archivo `.dmp` con el respaldo del esquema y archivos `.log` como evidencia del proceso.

La restauración se realiza en un esquema separado llamado `BD_VOTING_RESTORED`, usando `remap_schema`, para no afectar la base original.

Luego se valida que el esquema restaurado conserve tablas, datos, índices, secuencias, triggers y objetos PL/SQL.

---

### EXPORT

Contiene la evidencia de exportación y restauración de la base de datos.

Archivos principales:

```text
bd_voting_export.dmp
bd_voting_export.log
bd_voting_restored.log
```

El archivo `.dmp` corresponde al respaldo real generado con Oracle Data Pump.  
Los archivos `.log` documentan la ejecución de la exportación y restauración.

Si el archivo `.dmp` es muy pesado, puede no subirse a GitHub y entregarse por un medio externo, según indique el docente.

---

### DISTRIBUTED

Contiene una propuesta documental de extensión distribuida del sistema.

Se plantea cómo el sistema podría dividirse en nodos:

- Nodo de administración electoral.
- Nodo de operación de votación.
- Nodo de auditoría y reportes.

También se incluyen plantillas de `DATABASE LINK` y ejemplos de consultas distribuidas.

Estos scripts no modifican la base principal y solo funcionan como propuesta técnica alineada al tema de bases de datos distribuidas.

---

### MODEL

Contendrá los archivos relacionados con el modelado de la base de datos.

Puede incluir:

- Modelo conceptual.
- Modelo lógico.
- Modelo físico.
- Imágenes del modelo.
- Archivos fuente del modelador utilizado.

Esta carpeta sirve como evidencia del proceso de diseño previo a la implementación física en Oracle.

---

### APP

Contendrá una interfaz mínima con backend conectado a Oracle.

El objetivo es demostrar el flujo:

```text
Formulario web → Backend → Package PL/SQL → Base de Datos Oracle
```

La aplicación permitirá consultar procesos electorales, emitir un voto mediante `PKG_VOTE_PROCESSING` y visualizar resultados o auditoría básica.

Esta capa se agregará como demostración de integración entre la base de datos y una aplicación.

---

## 5. Configuración de entorno

El archivo `.env.example` muestra una plantilla de conexión.

```env
DB_USER=bd_voting
DB_PASSWORD=change_me
DB_HOST=localhost
DB_PORT=1521
DB_SERVICE=FREEPDB1
```

El archivo `.env` real no debe subirse a GitHub. Cada usuario debe crear su propio `.env` local si desea documentar sus credenciales.

El archivo `.gitignore` evita subir archivos sensibles o temporales.

---

## 6. Orden de ejecución desde cero

### Paso 1: Crear usuario Oracle

Ejecutar con conexión `SYSTEM` o `SYSTEM_26AI`.

Antes de ejecutar, reemplazar `change_me` por una contraseña local.

```text
ADMIN/01_create_bd_voting_user.sql
ADMIN/02_validate_bd_voting_user.sql
```

---

### Paso 2: Crear objetos del esquema

Ejecutar con conexión `BD_VOTING`.

```text
DDL/00_run_all_ddl.sql
```

---

### Paso 3: Cargar datos iniciales

Ejecutar con conexión `BD_VOTING`.

```text
DML/00_run_all_dml.sql
```

---

### Paso 4: Compilar PL/SQL

Ejecutar con conexión `BD_VOTING`.

```text
PL_SQL/00_run_all_plsql.sql
```

---

### Paso 5: Configurar seguridad

Primero ejecutar con `SYSTEM` o `SYSTEM_26AI`:

```text
SECURITY/00_run_as_system.sql
```

Luego ejecutar con `BD_VOTING`:

```text
SECURITY/04_grant_object_privileges_as_bd_voting.sql
SECURITY/05_validate_security_as_bd_voting.sql
```

---

### Paso 6: Ejecutar pruebas

Ejecutar con conexión `BD_VOTING`.

```text
TEST/00_run_all_tests.sql
```

Algunos errores son esperados porque forman parte de las pruebas de integridad.

---

### Paso 7: Ejecutar validación final

Ejecutar con conexión `BD_VOTING`.

```text
VALIDATION/00_run_all_validation.sql
```

---

### Paso 8: Ejecutar pruebas de inyección SQL

Ejecutar con conexión `BD_VOTING`.

```text
SQL_INJECTION/00_run_all_sql_injection_tests.sql
```

---

### Paso 9: Validar auditoría

Ejecutar auditoría transaccional con conexión `BD_VOTING`.

```text
AUDIT/00_run_all_audit_validation.sql
```

Opcionalmente, validar configuración de auditoría de base de datos con conexión `SYSTEM`.

```text
AUDIT/03_database_audit_validation_as_system.sql
```

---

### Paso 10: Backup y restauración

Primero ejecutar con conexión `SYSTEM`:

```text
BACKUP_RESTORE/00_run_as_system.sql
BACKUP_RESTORE/03_create_restored_user_as_system.sql
```

Luego ejecutar desde PowerShell o terminal los comandos documentados en:

```text
BACKUP_RESTORE/02_expdp_backup_command.txt
BACKUP_RESTORE/04_impdp_restore_command.txt
```

Finalmente, validar la restauración con conexión `BD_VOTING_RESTORED`:

```text
BACKUP_RESTORE/05_restore_validation.sql
```

---

## 7. Resultados esperados de validación

La validación final debe mostrar aproximadamente:

```text
TABLE         14
INDEX         50
SEQUENCE      14
TRIGGER       14
PACKAGE        1
PACKAGE BODY   1
```

Restricciones:

```text
C   111
P    14
R    20
U    17
```

Datos cargados:

```text
currency              3
election_type         3
client_organization   3
election_request      3
election_process      3
candidate             4
voting_option         4
voter_roll            3
voter                12
system_user           4
electronic_vote      10
election_result       7
service_fee           3
audit_record          4
```

El package debe estar válido:

```text
PKG_VOTE_PROCESSING PACKAGE      VALID
PKG_VOTE_PROCESSING PACKAGE BODY VALID
```

---

## 8. Simulación del sistema

Para simular el sistema se puede seguir este flujo:

1. Consultar procesos electorales.
2. Consultar candidatos u opciones.
3. Consultar padrón electoral.
4. Validar si el votante está autorizado.
5. Validar si ya votó.
6. Registrar voto mediante `pkg_vote_processing.cast_electronic_vote`.
7. Consolidar resultados con `pkg_vote_processing.consolidate_election_results`.
8. Consultar resultados.
9. Consultar auditoría.

Ejemplo:

```sql
BEGIN
    pkg_vote_processing.cast_electronic_vote(
        p_process_code   => 'PROC-ATC-COMMITTEE-2026',
        p_voter_code     => 'VOT-ATC-004',
        p_candidate_code => 'CAND-ATC-002',
        p_option_code    => NULL
    );
END;
/
```

---

## 9. Conceptos aplicados del curso

Este proyecto aplica los siguientes temas de Base de Datos II:

- Modelo relacional.
- Diseño físico.
- DDL.
- DML.
- Restricciones de integridad.
- Claves primarias.
- Claves foráneas.
- Restricciones `UNIQUE`.
- Restricciones `CHECK`.
- Índices.
- Secuencias.
- Triggers.
- PL/SQL.
- Bloques, funciones y procedimientos.
- Packages.
- Manejo de excepciones.
- `RAISE_APPLICATION_ERROR`.
- Transacciones.
- `COMMIT`.
- `ROLLBACK`.
- `SAVEPOINT`.
- Control de concurrencia.
- Bloqueos.
- `SELECT FOR UPDATE`.
- `NOWAIT`.
- Seriabilidad.
- Optimización de consultas.
- `EXPLAIN PLAN`.
- `DBMS_XPLAN`.
- Usuarios Oracle.
- Esquemas.
- Roles.
- Privilegios de sistema.
- Privilegios de objeto.
- Perfiles.
- Auditoría.
- Control de acceso.
- Prevención de inyección SQL.
- Backup y restore.
- Oracle Data Pump.
- Bases de datos distribuidas.
- Validación mediante diccionario de datos.

---

## 10. Consideraciones de seguridad

Las credenciales reales no deben subirse al repositorio.

Se utiliza:

```text
.env.example
```

como plantilla pública, y se recomienda crear localmente:

```text
.env
```

pero este archivo debe permanecer ignorado por Git.

Además, los scripts de creación de usuarios usan:

```sql
IDENTIFIED BY change_me
```

o contraseñas de ejemplo. Cada usuario debe reemplazar esos valores antes de ejecutar el proyecto en un entorno real.

El archivo `.dmp` generado por Oracle Data Pump puede ser pesado y contener datos del esquema, por lo que puede omitirse de GitHub y entregarse por un medio externo si el docente lo solicita.

---

## 11. Estado del proyecto

La capa de base de datos se encuentra implementada y validada.

Incluye:

- Esquema físico completo.
- Datos de prueba.
- Package PL/SQL.
- Seguridad.
- Auditoría.
- Concurrencia.
- Optimización.
- Pruebas.
- Validación final.
- Backup y restore.
- Propuesta distribuida.
- Preparación para una interfaz web mínima.

---

## 12. Autores

Proyecto desarrollado para el curso Base de Datos II.

Universidad Nacional Mayor de San Marcos.
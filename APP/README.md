# Aplicación Web - Sistema de Votación Electrónica

Esta carpeta contiene la aplicación web del proyecto `BD_VOTING`.

La aplicación fue desarrollada con **Python + Flask** y se conecta a **Oracle Database** para administrar procesos electorales, registrar votantes, cargar padrones, emitir votos electrónicos, verificar participación, consolidar resultados y revisar auditoría.

---

## 1. Rol de la aplicación dentro del proyecto

La base principal del sistema es **Oracle Database**.

La aplicación Flask funciona como una interfaz web para operar la base de datos de forma más amigable.

```text
Oracle Database
        ↓
Tablas, restricciones, secuencias y triggers
        ↓
Package PL/SQL pkg_vote_processing
        ↓
Aplicación Flask
        ↓
Administrador / Votante
```

La lógica crítica del voto no depende únicamente de Flask.
El procesamiento del voto se realiza mediante el package PL/SQL:

```text
pkg_vote_processing
```

Este package permite:

```text
Validar votante.
Validar proceso electoral.
Evitar voto duplicado.
Registrar voto electrónico.
Actualizar estado del votante.
Generar constancia.
Registrar auditoría.
```

---

## 2. Requisitos previos

Antes de ejecutar la aplicación, se requiere tener listo lo siguiente:

```text
1. Oracle Database en ejecución.
2. Esquema BD_VOTING creado.
3. Tablas creadas.
4. Secuencias y triggers creados.
5. Package PL/SQL compilado.
6. Datos base cargados.
7. Archivo APP/.env configurado.
8. Dependencias Python instaladas.
```

---

## 3. Tecnologías utilizadas

```text
Python
Flask
python-oracledb
python-dotenv
Waitress
Oracle Database
SQL
PL/SQL
HTML
CSS
Cloudflare Tunnel
```

---

## 4. Estructura de la carpeta APP

```text
APP/
├── templates/
│   ├── admin.html
│   ├── admin_login.html
│   ├── audit.html
│   ├── base.html
│   ├── cast_vote.html
│   ├── consolidate_results.html
│   ├── create_candidate.html
│   ├── create_election_type.html
│   ├── create_option.html
│   ├── create_process.html
│   ├── index.html
│   ├── process_detail.html
│   ├── processes.html
│   ├── public_vote.html
│   ├── register_client.html
│   ├── register_voter.html
│   ├── results.html
│   ├── upload_voter_roll.html
│   ├── verify_participation.html
│   └── voter_roll.html
│
├── .env.example
├── .gitignore
├── app.py
├── README.md
└── requirements.txt
```

El archivo `.env` debe existir localmente, pero no debe subirse a GitHub.

---

## 5. Orden completo antes de levantar la aplicación

Antes de ejecutar `python app.py`, la base de datos debe estar construida.

El orden recomendado desde la raíz del proyecto es:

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
| 9 | Local | `APP/app.py` |

---

## 6. Secuencia detallada de base de datos

### 6.1 Crear y validar usuario `BD_VOTING`

Conectarse como `SYSTEM`.

Ejemplo usando SQL*Plus o SQLcl:

```sql
CONNECT system/change_me@//localhost:1521/FREEPDB1
@ADMIN/00_run_all_admin.sql
```

Este script ejecuta:

```text
ADMIN/01_create_bd_voting_user.sql
ADMIN/02_validate_bd_voting_user.sql
```

Objetivo:

```text
Crear el usuario BD_VOTING.
Asignar privilegios base.
Validar que el usuario exista.
```

---

### 6.2 Crear modelo físico

Conectarse como `BD_VOTING`:

```sql
CONNECT bd_voting/change_me@//localhost:1521/FREEPDB1
@DDL/00_run_all_ddl.sql
```

Este script ejecuta:

```text
DDL/01_physical_model_ddl.sql
DDL/02_create_sequences_triggers.sql
```

Objetivo:

```text
Crear tablas.
Crear primary keys.
Crear foreign keys.
Crear restricciones CHECK.
Crear restricciones UNIQUE.
Crear secuencias.
Crear triggers.
```

---

### 6.3 Compilar package PL/SQL

Conectado como `BD_VOTING`:

```sql
@PL_SQL/00_run_all_plsql.sql
```

Este script compila:

```text
PL_SQL/01_pkg_vote_processing_spec.sql
PL_SQL/02_pkg_vote_processing_body.sql
```

El package principal es:

```text
pkg_vote_processing
```

Después de compilar, se puede validar con:

```sql
SHOW ERRORS PACKAGE pkg_vote_processing;
SHOW ERRORS PACKAGE BODY pkg_vote_processing;
```

También se puede consultar:

```sql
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

### 6.4 Cargar datos base

Conectado como `BD_VOTING`:

```sql
@DML/00_run_all_dml.sql
```

Este script ejecuta:

```text
DML/01_insert_catalogs.sql
DML/02_insert_clients_requests_processes.sql
DML/03_insert_candidates_options_voters.sql
```

Este archivo está preparado para cargar una base limpia de demostración.

No ejecuta automáticamente:

```text
DML/04_insert_votes_results_fees_audit.sql
```

Ese archivo queda como carga opcional para pruebas avanzadas.

La lógica actual del proyecto es:

```text
Los procesos, candidatos, opciones y votantes pueden existir como demo base.
Los votos deben generarse desde la aplicación web.
Los resultados deben consolidarse desde el panel administrador.
```

---

### 6.5 Configurar seguridad

Primero conectarse como `SYSTEM`:

```sql
CONNECT system/change_me@//localhost:1521/FREEPDB1
@SECURITY/00_run_as_system.sql
```

Luego conectarse como `BD_VOTING`:

```sql
CONNECT bd_voting/change_me@//localhost:1521/FREEPDB1
@SECURITY/00_run_as_bd_voting.sql
```

Objetivo:

```text
Crear configuración de seguridad.
Crear roles o usuarios relacionados.
Otorgar privilegios sobre objetos.
Validar configuración de seguridad.
```

---

### 6.6 Ejecutar validaciones finales

Conectado como `BD_VOTING`:

```sql
@VALIDATION/00_run_all_validation.sql
```

Este script valida:

```text
Estructura del esquema.
Restricciones.
Índices.
Package PL/SQL.
Calidad de datos.
```

---

### 6.7 Ejecutar pruebas

Conectado como `BD_VOTING`:

```sql
@TEST/00_run_all_tests.sql
```

Algunas pruebas generan errores esperados.

Ejemplos:

```text
ORA-00001  → prueba de restricción UNIQUE.
ORA-02290  → prueba de restricción CHECK.
ORA-02291  → prueba de foreign key.
ORA-20003  → prueba de voto duplicado.
```

Estos errores no significan que el sistema esté mal. Son parte de las pruebas para demostrar que las reglas de negocio funcionan.

---

## 7. Verificación rápida de Oracle antes de abrir Flask

Antes de levantar la aplicación, se recomienda ejecutar estas consultas como `BD_VOTING`:

```sql
SELECT table_name
FROM user_tables
ORDER BY table_name;
```

```sql
SELECT object_name, object_type, status
FROM user_objects
WHERE status <> 'VALID'
ORDER BY object_type, object_name;
```

```sql
SELECT process_code, process_name, status
FROM election_process
ORDER BY election_process_id;
```

```sql
SELECT voter_code, document_type, document_number, full_name, vote_status
FROM voter
FETCH FIRST 10 ROWS ONLY;
```

Si estas consultas devuelven datos y no hay objetos inválidos importantes, la aplicación ya puede conectarse.

---

## 8. Configurar entorno Python

Entrar a la carpeta de la aplicación:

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

Verificar instalación:

```powershell
python --version
pip list
```

---

## 9. Configurar archivo `.env`

Dentro de `APP/`, copiar el archivo de ejemplo:

```powershell
copy .env.example .env
```

Editar `APP/.env`:

```env
DB_USER=bd_voting
DB_PASSWORD=change_me
DB_HOST=localhost
DB_PORT=1521
DB_SERVICE=FREEPDB1

ADMIN_PASSWORD=change_me
FLASK_SECRET_KEY=change_me
```

Variables:

| Variable | Descripción |
|---|---|
| `DB_USER` | Usuario Oracle de la aplicación. |
| `DB_PASSWORD` | Contraseña del usuario Oracle. |
| `DB_HOST` | Host donde corre Oracle. |
| `DB_PORT` | Puerto Oracle. Normalmente `1521`. |
| `DB_SERVICE` | Servicio Oracle. En Docker suele ser `FREEPDB1`. |
| `ADMIN_PASSWORD` | Contraseña para entrar al panel admin Flask. |
| `FLASK_SECRET_KEY` | Clave usada por Flask para sesiones. |

El archivo `.env` no debe subirse a GitHub.

---

## 10. Probar que `app.py` compila

Antes de ejecutar el servidor:

```powershell
python -m py_compile app.py
```

Si no muestra errores, la sintaxis de Python está correcta.

---

## 11. Levantar aplicación en modo desarrollo

Desde `APP/` y con el entorno virtual activo:

```powershell
python app.py
```

Abrir en navegador:

```text
http://127.0.0.1:5000
```

Este modo sirve para desarrollo local.

No es el recomendado para una demo con varias personas votando al mismo tiempo.

---

## 12. Levantar aplicación con Waitress

Waitress es un servidor WSGI más estable para ejecutar la app localmente.

Desde `APP/`:

```powershell
waitress-serve --listen=127.0.0.1:5000 app:app
```

Abrir:

```text
http://127.0.0.1:5000
```

Para permitir acceso desde otros dispositivos de la misma red local:

```powershell
waitress-serve --listen=0.0.0.0:5000 app:app
```

Luego se debe obtener la IP local de la computadora.

En Windows:

```powershell
ipconfig
```

Buscar la IPv4, por ejemplo:

```text
192.168.1.35
```

Entonces otras personas en la misma red Wi-Fi pueden entrar a:

```text
http://192.168.1.35:5000
```

Importante:

```text
La computadora que ejecuta Flask debe estar encendida.
Oracle debe estar corriendo.
El firewall debe permitir conexiones al puerto 5000.
Todos deben estar en la misma red.
```

---

## 13. Permitir que voten varias personas

Para que varias personas puedan votar durante una demo, hay tres opciones.

---

### Opción 1: Un solo equipo local

Uso:

```text
Solo el dueño del proyecto prueba la app en su navegador.
```

Comando:

```powershell
python app.py
```

URL:

```text
http://127.0.0.1:5000
```

---

### Opción 2: Varias personas en la misma red Wi-Fi

Uso:

```text
Compañeros conectados al mismo Wi-Fi votan desde sus laptops o celulares.
```

Comando recomendado:

```powershell
waitress-serve --listen=0.0.0.0:5000 app:app
```

URL para compartir:

```text
http://IP_LOCAL_DEL_EQUIPO:5000
```

Ejemplo:

```text
http://192.168.1.35:5000
```

Recomendaciones:

```text
Usar Waitress.
No cerrar la terminal.
No apagar Oracle.
Revisar firewall de Windows.
Cargar previamente el padrón electoral.
```

---

### Opción 3: Personas fuera de la red usando Cloudflare Tunnel

Uso:

```text
Personas externas votan desde otra red, por ejemplo desde celular con datos móviles.
```

Primero levantar Flask o Waitress localmente:

```powershell
waitress-serve --listen=127.0.0.1:5000 app:app
```

Luego abrir otra terminal y ejecutar:

```powershell
cloudflared tunnel --url http://localhost:5000
```

Cloudflare generará una URL pública temporal.

Ejemplo:

```text
https://ejemplo-random.trycloudflare.com
```

Compartir a los votantes:

```text
https://ejemplo-random.trycloudflare.com/vote
```

Importante:

```text
No se expone Oracle.
No se abre el puerto 1521.
Solo se expone la aplicación web.
El túnel es temporal.
Si se cierra la terminal, el enlace deja de funcionar.
```

---

## 14. Flujo de uso administrador

Entrar a:

```text
http://127.0.0.1:5000/admin-login
```

Ingresar la contraseña definida en:

```text
APP/.env → ADMIN_PASSWORD
```

Desde el panel administrador se puede:

```text
Registrar cliente u organización.
Crear tipo de elección.
Crear proceso electoral.
Crear candidato.
Crear opción de votación.
Agregar votante manualmente.
Cargar padrón desde CSV.
Ver padrón electoral.
Ver detalle del proceso.
Consolidar resultados.
Revisar auditoría.
```

---

## 15. Flujo de uso votante

El votante entra a:

```text
/vote
```

Luego debe:

```text
Seleccionar proceso electoral.
Ingresar su identificador.
Elegir candidato u opción.
Confirmar voto.
Guardar o visualizar la constancia.
```

El identificador puede ser:

```text
DNI.
Código de estudiante.
Código de empleado.
Código de socio.
Otro identificador registrado en el padrón.
```

El votante no necesita conocer el `voter_code` interno.

La aplicación convierte el documento real al código interno del votante y luego llama al package PL/SQL.

---

## 16. Carga manual de votantes

Desde el panel admin:

```text
/admin/register-voter
```

Permite registrar un votante individualmente.

Campos principales:

```text
Proceso electoral.
Tipo de documento.
Número de documento.
Nombre completo.
Correo.
```

El sistema registra al votante como:

```text
Autorizado: Y
Estado de voto: PENDING
Método de autenticación: DOCUMENT
```

---

## 17. Carga masiva de padrón por CSV

Desde el panel admin:

```text
/admin/upload-voter-roll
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
| `document_number` | Sí | Número de documento o código del votante. |
| `full_name` | Sí | Nombre completo. |
| `email` | No | Correo electrónico. |

Recomendaciones:

```text
Usar UTF-8.
No repetir document_number dentro del mismo proceso.
Validar que el proceso tenga padrón creado.
No cargar votantes reales si el proyecto se subirá a GitHub.
Usar datos ficticios para demo.
```

---

## 18. Verificación de participación

El votante puede entrar a:

```text
/verificar
```

Esta pantalla permite consultar:

```text
Si está registrado en el padrón.
Si está autorizado.
Si todavía está pendiente.
Si ya registró participación.
```

Por seguridad, no muestra por quién votó.

---

## 19. Consolidación de resultados

Después de emitir votos, el administrador debe entrar a:

```text
/admin/consolidate-results
```

Seleccionar el proceso electoral y ejecutar la consolidación.

Luego los resultados se pueden consultar en:

```text
/results
```

Si no se consolidan los resultados, la pantalla pública puede no mostrar totales actualizados.

---

## 20. Auditoría

El administrador puede revisar auditoría en:

```text
/audit
```

La auditoría registra operaciones relevantes como:

```text
Tabla afectada.
Registro afectado.
Tipo de operación.
Fecha y hora.
Valor anterior.
Valor nuevo.
```

---

## 21. Rutas públicas

| Ruta | Descripción |
|---|---|
| `/` | Inicio. |
| `/processes` | Lista de procesos electorales. |
| `/vote` | Votación pública. |
| `/verificar` | Verificación de participación. |
| `/results` | Resultados públicos. |

---

## 22. Rutas administrativas

| Ruta | Descripción |
|---|---|
| `/admin-login` | Login administrador. |
| `/admin-logout` | Cierre de sesión. |
| `/admin` | Panel administrativo. |
| `/admin/register-client` | Registrar cliente. |
| `/admin/create-election-type` | Crear tipo de elección. |
| `/admin/create-process` | Crear proceso electoral. |
| `/admin/create-candidate` | Crear candidato. |
| `/admin/create-option` | Crear opción. |
| `/admin/register-voter` | Registrar votante manual. |
| `/admin/upload-voter-roll` | Cargar padrón CSV. |
| `/admin/voter-roll` | Ver padrón electoral. |
| `/admin/process-detail` | Ver detalle del proceso. |
| `/admin/consolidate-results` | Consolidar resultados. |
| `/audit` | Ver auditoría. |

---

## 23. Flujo completo recomendado para demo

```text
1. Encender Oracle.
2. Verificar que BD_VOTING exista.
3. Ejecutar scripts SQL si es una instalación nueva.
4. Entrar a APP.
5. Activar entorno virtual.
6. Instalar dependencias.
7. Configurar .env.
8. Ejecutar python -m py_compile app.py.
9. Levantar app con Waitress.
10. Entrar como admin.
11. Crear o seleccionar proceso.
12. Cargar padrón.
13. Compartir enlace /vote.
14. Emitir votos.
15. Verificar participación.
16. Consolidar resultados.
17. Consultar resultados.
18. Revisar auditoría.
```

---

## 24. Comandos rápidos para demo local

Desde la raíz del proyecto:

```powershell
cd APP
.\.venv\Scripts\activate
python -m py_compile app.py
waitress-serve --listen=127.0.0.1:5000 app:app
```

Abrir:

```text
http://127.0.0.1:5000
```

---

## 25. Comandos rápidos para demo en red local

Desde `APP/`:

```powershell
.\.venv\Scripts\activate
waitress-serve --listen=0.0.0.0:5000 app:app
```

Obtener IP:

```powershell
ipconfig
```

Compartir:

```text
http://IP_LOCAL:5000/vote
```

Ejemplo:

```text
http://192.168.1.35:5000/vote
```

---

## 26. Comandos rápidos para demo remota

Terminal 1:

```powershell
cd APP
.\.venv\Scripts\activate
waitress-serve --listen=127.0.0.1:5000 app:app
```

Terminal 2:

```powershell
cloudflared tunnel --url http://localhost:5000
```

Compartir:

```text
URL_GENERADA/vote
```

Ejemplo:

```text
https://random.trycloudflare.com/vote
```

---

## 27. Consultas útiles para verificar votos

Como `BD_VOTING`:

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

---

## 28. Consultas útiles para verificar padrón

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

---

## 29. Consultas útiles para verificar resultados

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

---

## 30. Consultas útiles para auditoría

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

## 31. Errores comunes

### Error: no se puede conectar a Oracle

Revisar:

```text
Oracle está encendido.
Puerto 1521 está activo.
DB_SERVICE es correcto.
Usuario y contraseña son correctos.
Docker está corriendo.
```

Comprobar Docker:

```powershell
docker ps
```

---

### Error: ORA-01017 invalid username/password

Causa probable:

```text
Credenciales incorrectas en APP/.env.
Usuario BD_VOTING no fue creado.
Contraseña distinta a la usada en ADMIN.
```

---

### Error: package no encontrado

Causa probable:

```text
No se ejecutó PL_SQL/00_run_all_plsql.sql.
El package quedó inválido.
```

Solución:

```sql
@PL_SQL/00_run_all_plsql.sql
SHOW ERRORS PACKAGE BODY pkg_vote_processing;
```

---

### Error: no aparecen procesos electorales

Causa probable:

```text
No se ejecutó DML/00_run_all_dml.sql.
No se creó ningún proceso desde el panel admin.
```

---

### Error: el votante no puede votar

Revisar:

```text
El votante está en el padrón del proceso.
document_number coincide.
is_authorized = Y.
vote_status = PENDING.
El proceso está activo o en estado permitido.
El candidato u opción está activo.
```

---

### Error: ya votó

Esto puede ser correcto.

El sistema evita voto duplicado.

El votante puede revisar su estado en:

```text
/verificar
```

---

## 32. Archivos que no se deben subir

No subir:

```text
APP/.env
APP/.venv/
APP/__pycache__/
*.pyc
*.dmp
*.zip
```

Sí subir:

```text
APP/.env.example
APP/app.py
APP/requirements.txt
APP/README.md
APP/templates/
```

---

## 33. Recomendaciones para exposición

Para una exposición académica, se recomienda preparar:

```text
Un proceso electoral demo.
Tres o cuatro votantes demo.
Dos candidatos u opciones.
Un CSV pequeño de padrón.
Una terminal con Waitress.
Una terminal con Cloudflare Tunnel si habrá voto externo.
Una consulta SQL para mostrar que el voto llegó a Oracle.
La pantalla de auditoría.
La pantalla de resultados.
```

Flujo recomendado en vivo:

```text
1. Mostrar panel admin.
2. Mostrar padrón.
3. Compartir enlace de voto.
4. Emitir voto desde celular.
5. Verificar participación.
6. Consultar voto en Oracle.
7. Consolidar resultados.
8. Mostrar resultados.
9. Mostrar auditoría.
```

---

## 34. Limitaciones de la demo

Esta aplicación está preparada para demostración académica.

Para producción real se requeriría:

```text
HTTPS formal.
Servidor dedicado.
Pool de conexiones.
Hardening de seguridad.
Monitoreo.
Backups programados.
Protección de datos personales.
Política formal de privacidad.
Pruebas de carga.
```

---

## 35. Resumen rápido

```text
Base de datos lista
        ↓
APP/.env configurado
        ↓
Dependencias instaladas
        ↓
python -m py_compile app.py
        ↓
waitress-serve --listen=127.0.0.1:5000 app:app
        ↓
Admin configura proceso y padrón
        ↓
Votantes ingresan a /vote
        ↓
Admin consolida resultados
        ↓
Resultados y auditoría disponibles
```

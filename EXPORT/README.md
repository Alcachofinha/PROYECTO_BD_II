# Exportación y Restauración de Base de Datos

Esta carpeta contiene la documentación y evidencia del proceso de exportación y restauración del esquema `BD_VOTING` usando Oracle Data Pump.

El archivo `.dmp` no se incluye en el repositorio por seguridad y peso, pero puede generarse localmente siguiendo los comandos documentados.

---

## Archivos incluidos

```text
bd_voting_export.log
bd_voting_restored.log
README.md
---

## Descripción

El archivo `bd_voting_export.dmp` es el respaldo real del esquema `BD_VOTING`.

Contiene:

- Tablas.
- Datos.
- Restricciones.
- Índices.
- Secuencias.
- Triggers.
- Objetos PL/SQL.

El archivo `bd_voting_export.log` registra el resultado del proceso de exportación realizado con `expdp`.

El archivo `bd_voting_restored.log` registra el resultado del proceso de restauración realizado con `impdp`.

---

## Exportación

Comando usado para exportar el esquema:

```text
docker exec -it oracle_23ai expdp bd_voting/change_me@//localhost:1521/FREEPDB1 schemas=BD_VOTING directory=DATA_PUMP_DIR dumpfile=bd_voting_export.dmp logfile=bd_voting_export.log
```

Donde:

```text
bd_voting/change_me
```

debe reemplazarse por el usuario y contraseña reales del esquema `BD_VOTING`.

---

## Restauración

La restauración se realizó en el esquema `BD_VOTING_RESTORED`, para no afectar el esquema original.

Comando usado para restaurar:

```text
docker exec -it oracle_23ai impdp system/change_me@//localhost:1521/FREEPDB1 schemas=BD_VOTING remap_schema=BD_VOTING:BD_VOTING_RESTORED directory=DATA_PUMP_DIR dumpfile=bd_voting_export.dmp logfile=bd_voting_restored.log table_exists_action=replace
```

Donde:

```text
system/change_me
```

debe reemplazarse por el usuario y contraseña reales de `SYSTEM`.

La parte más importante del comando es:

```text
remap_schema=BD_VOTING:BD_VOTING_RESTORED
```

Esto indica que los objetos exportados desde `BD_VOTING` se restauran dentro del esquema `BD_VOTING_RESTORED`.

---

## Validación

Después de restaurar, se ejecutó:

```text
BACKUP_RESTORE/05_restore_validation.sql
```

La validación confirmó que el esquema restaurado conserva los objetos y datos principales del esquema original.

Se espera una salida similar a:

```text
TABLE         14
INDEX         50
SEQUENCE      14
TRIGGER       14
PACKAGE        1
PACKAGE BODY   1
```

También se validan los conteos principales de las tablas del sistema.

---

## Nota sobre GitHub

El archivo `.dmp` puede ser pesado y contener una copia completa del esquema.

Por esa razón, se recomienda agregar al `.gitignore`:

```gitignore
*.dmp
```

Los archivos `.log` sí pueden subirse como evidencia de exportación y restauración.
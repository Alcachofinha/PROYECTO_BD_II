@'
# Datos de ejemplo para la aplicación

Esta carpeta contiene archivos de ejemplo para probar funcionalidades de la aplicación Flask.

---

## Archivo incluido

```text
padron_demo.csv
```

Este archivo sirve para probar la carga masiva de votantes desde:

```text
/admin/upload-voter-roll
```

---

## Formato esperado

```csv
document_type,document_number,full_name,email
DNI,90000001,Prueba Uno,prueba1@test.com
DNI,90000002,Prueba Dos,prueba2@test.com
```

---

## Columnas

| Columna | Obligatorio | Descripción |
|---|---|---|
| `document_type` | Sí | Tipo de documento o identificador. |
| `document_number` | Sí | Número de documento, código de estudiante o código de empleado. |
| `full_name` | Sí | Nombre completo del votante. |
| `email` | No | Correo electrónico del votante. |

---

## Uso recomendado

1. Iniciar sesión como administrador.
2. Entrar a `/admin/upload-voter-roll`.
3. Seleccionar un proceso electoral.
4. Subir `padron_demo.csv`.
5. Verificar los votantes en `/admin/voter-roll`.
6. Probar votación desde `/vote`.

---

## Nota

Los datos incluidos son ficticios y se usan solo para demostración académica.

No se recomienda subir datos personales reales al repositorio.
'@ | Set-Content -Encoding UTF8 APP\sample_data\README.md
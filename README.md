@'
# Proyecto BD II - Sistema de Votación Electrónica

Sistema de votación electrónica multicliente desarrollado para el curso de Base de Datos II.

El proyecto integra una base de datos Oracle con una aplicación web en Flask. Permite registrar organizaciones, crear procesos electorales, cargar padrones, emitir votos electrónicos, auditar operaciones y consolidar resultados.

---

## 1. Objetivo del proyecto

El objetivo es implementar una solución de votación electrónica basada en una base de datos relacional robusta, aplicando conceptos de:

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
- Aplicación conectada a base de datos.

---

## 2. Descripción general

El sistema permite administrar votaciones para diferentes tipos de organizaciones:

- Universidades.
- Colegios.
- Municipalidades.
- Empresas.
- Asociaciones.
- Comités internos.
- Procesos de consulta o referéndum.

La estructura funcional es:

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
Votación
        ↓
Auditoría
        ↓
Consolidación de resultados
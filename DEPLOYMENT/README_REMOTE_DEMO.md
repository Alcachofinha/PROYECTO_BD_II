@'
# Demo Remota - Sistema de Votación Electrónica

Esta guía explica cómo exponer temporalmente la aplicación Flask para que otros usuarios puedan votar desde otro dispositivo, celular o red externa.

La demo remota se realiza usando:

```text
Oracle Database local
        ↓
Aplicación Flask / Waitress local
        ↓
Cloudflare Tunnel
        ↓
Usuario externo
        ↓
Voto registrado en Oracle local
```

---

## 1. Objetivo

Permitir que una o más personas externas puedan acceder a la ruta pública de votación:

```text
/vote
```

sin exponer directamente la base de datos Oracle.

Importante:

```text
No se expone el puerto 1521 de Oracle.
Solo se expone la aplicación web.
El túnel es temporal.
El enlace cambia cada vez que se reinicia Cloudflare Tunnel.
```

---

## 2. Requisitos previos

Antes de iniciar la demo remota, verificar:

```text
1. Oracle Database está encendido.
2. El esquema BD_VOTING existe.
3. Los scripts SQL ya fueron ejecutados.
4. El package pkg_vote_processing está VALID.
5. APP/.env está configurado.
6. La aplicación Flask funciona localmente.
7. El padrón electoral tiene votantes registrados.
8. El proceso electoral tiene candidatos u opciones activas.
```

---

## 3. Verificar Oracle

Como usuario `BD_VOTING`, se puede ejecutar:

```sql
SELECT process_code, process_name, status
FROM election_process
ORDER BY election_process_id;
```

También verificar votantes:

```sql
SELECT
    v.document_type,
    v.document_number,
    v.full_name,
    v.vote_status,
    ep.process_name
FROM voter v
JOIN voter_roll vr
    ON vr.voter_roll_id = v.voter_roll_id
JOIN election_process ep
    ON ep.election_process_id = vr.election_process_id
ORDER BY v.voter_id DESC
FETCH FIRST 10 ROWS ONLY;
```

---

## 4. Levantar la aplicación con Waitress

Entrar a la carpeta `APP`:

```powershell
cd APP
```

Activar entorno virtual:

```powershell
.\.venv\Scripts\activate
```

Compilar para verificar sintaxis:

```powershell
python -m py_compile app.py
```

Levantar la aplicación con Waitress:

```powershell
waitress-serve --listen=127.0.0.1:5000 app:app
```

Probar localmente:

```text
http://127.0.0.1:5000
```

---

## 5. Levantar Cloudflare Tunnel

Abrir una segunda terminal.

Desde cualquier ubicación ejecutar:

```powershell
cloudflared tunnel --url http://localhost:5000
```

Cloudflare generará una URL pública temporal similar a:

```text
https://random-name.trycloudflare.com
```

---

## 6. URL para compartir con votantes

Compartir directamente la ruta de votación:

```text
https://random-name.trycloudflare.com/vote
```

También se pueden compartir estas rutas:

```text
/verificar
/results
```

Ejemplo:

```text
https://random-name.trycloudflare.com/verificar
https://random-name.trycloudflare.com/results
```

---

## 7. Flujo recomendado para la demo

```text
1. El administrador inicia sesión en /admin-login.
2. Verifica que existe un proceso electoral.
3. Verifica candidatos u opciones.
4. Carga votantes al padrón.
5. Levanta Waitress.
6. Levanta Cloudflare Tunnel.
7. Comparte el enlace /vote.
8. El votante ingresa su documento o identificador.
9. El votante elige una alternativa.
10. El voto queda registrado en Oracle.
11. El votante verifica participación en /verificar.
12. El administrador consolida resultados.
13. Se consultan resultados en /results.
14. Se revisa auditoría en /audit.
```

---

## 8. Consultar votos registrados

Después de que un usuario externo vote, se puede validar en Oracle:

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

## 9. Recomendaciones para varios votantes

Antes de compartir el enlace:

```text
Cargar previamente el padrón.
Usar datos ficticios.
Verificar que cada votante tenga document_number distinto.
Confirmar que vote_status esté en PENDING.
Confirmar que is_authorized esté en Y.
Usar Waitress en lugar de python app.py.
No cerrar la terminal de Waitress.
No cerrar la terminal de Cloudflare Tunnel.
No apagar Docker ni Oracle.
```

---

## 10. Problemas comunes

### El enlace de Cloudflare no abre

Revisar:

```text
Waitress sigue ejecutándose.
La app funciona en http://127.0.0.1:5000.
Cloudflare Tunnel sigue abierto.
No se cerró la terminal.
```

---

### El votante no aparece autorizado

Revisar en Oracle:

```sql
SELECT document_type, document_number, full_name, is_authorized, vote_status
FROM voter
WHERE document_number = 'DOCUMENTO_A_BUSCAR';
```

---

### El usuario ya votó

Esto puede ser correcto.

El sistema evita votos duplicados.
El votante puede verificar su participación en:

```text
/verificar
```

---

### No aparecen resultados

El administrador debe consolidar resultados desde:

```text
/admin/consolidate-results
```

Luego revisar:

```text
/results
```

---

## 11. Seguridad de la demo

Durante la demo:

```text
No compartir credenciales de APP/.env.
No exponer Oracle.
No abrir el puerto 1521 al público.
No subir datos reales a GitHub.
No dejar el túnel abierto después de la exposición.
```

Al terminar:

```text
Cerrar terminal de Cloudflare Tunnel.
Cerrar Waitress.
Cerrar sesión admin.
```

---

## 12. Comandos rápidos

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

---

## 13. Evidencia recomendada

Para documentar la demo remota, guardar capturas de:

```text
Terminal con Waitress activo.
Terminal con Cloudflare Tunnel activo.
Celular o navegador externo en /vote.
Voto confirmado.
Consulta SQL mostrando el voto en Oracle.
Pantalla /verificar.
Pantalla /results.
Pantalla /audit.
```

---

## 14. Limitación

Esta configuración es para demostración académica.

Para producción real se requeriría:

```text
Servidor dedicado.
HTTPS formal.
Dominio propio.
Pool de conexiones.
Backups programados.
Monitoreo.
Gestión segura de secretos.
Pruebas de carga.
Hardening de seguridad.
```
'@ | Set-Content -Encoding UTF8 DEPLOYMENT\README_REMOTE_DEMO.md

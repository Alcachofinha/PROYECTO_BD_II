import os
import re
import csv
import io
from contextlib import contextmanager
from datetime import datetime

import oracledb
from dotenv import load_dotenv
from functools import wraps
from flask import Flask, render_template, request, redirect, url_for, flash, session


load_dotenv()

app = Flask(__name__)
app.secret_key = os.getenv("FLASK_SECRET_KEY", "dev_secret_key")
ADMIN_PASSWORD = os.getenv("ADMIN_PASSWORD", "admin123")


STATUS_LABELS = {
    "DRAFT": "Borrador",
    "PENDING": "Pendiente",
    "REQUESTED": "Solicitado",
    "APPROVED": "Aprobado",
    "REJECTED": "Rechazado",
    "PLANNED": "Planificado",
    "SCHEDULED": "Programado",
    "CONFIGURED": "Configurado",
    "OPEN": "Abierto",
    "ACTIVE": "Activo",
    "RUNNING": "En ejecución",
    "IN_PROGRESS": "En proceso",
    "LOADED": "Cargado",
    "VALIDATED": "Validado",
    "LOCKED": "Bloqueado",
    "CLOSED": "Cerrado",
    "COMPLETED": "Completado",
    "FINISHED": "Finalizado",
    "CANCELLED": "Cancelado",
}


PROCESS_STATUS_PRIORITY = [
    "OPEN",
    "ACTIVE",
    "RUNNING",
    "IN_PROGRESS",
    "SCHEDULED",
    "PLANNED",
    "CONFIGURED",
    "DRAFT",
    "CLOSED",
    "COMPLETED",
    "FINISHED",
    "CANCELLED",
]


REQUEST_STATUS_PRIORITY = [
    "APPROVED",
    "ACCEPTED",
    "PENDING",
    "REQUESTED",
    "DRAFT",
    "CLOSED",
    "CANCELLED",
]


ROLL_STATUS_PRIORITY = [
    "OPEN",
    "ACTIVE",
    "VALIDATED",
    "LOADED",
    "DRAFT",
    "CREATED",
    "PENDING",
    "LOCKED",
    "CLOSED",
]


def get_dsn():
    host = os.getenv("DB_HOST", "localhost")
    port = int(os.getenv("DB_PORT", "1521"))
    service = os.getenv("DB_SERVICE", "FREEPDB1")
    return oracledb.makedsn(host, port, service_name=service)


@contextmanager
def get_connection():
    conn = None
    try:
        conn = oracledb.connect(
            user=os.getenv("DB_USER", "bd_voting"),
            password=os.getenv("DB_PASSWORD", "change_me"),
            dsn=get_dsn(),
        )
        yield conn
    finally:
        if conn is not None:
            conn.close()


def normalize_value(value):
    if isinstance(value, oracledb.LOB):
        return value.read()
    return value


def fetch_all_dict(cursor):
    columns = [col[0].lower() for col in cursor.description]
    rows = []

    for row in cursor.fetchall():
        normalized_row = [normalize_value(value) for value in row]
        rows.append(dict(zip(columns, normalized_row)))

    return rows


def get_constraint_values(cur, constraint_name):
    cur.execute("""
        SELECT search_condition_vc
        FROM user_constraints
        WHERE constraint_name = :constraint_name
    """, constraint_name=constraint_name.upper())

    row = cur.fetchone()

    if row is None or row[0] is None:
        return []

    condition = row[0]
    values = re.findall(r"'([^']+)'", condition)

    return list(dict.fromkeys(values))


def choose_status(allowed_values, preferred_values, fallback=None):
    for preferred in preferred_values:
        if preferred in allowed_values:
            return preferred

    if allowed_values:
        return allowed_values[0]

    return fallback


def build_status_options(allowed_values, priority_values):
    sorted_values = list(allowed_values)

    sorted_values.sort(
        key=lambda value: priority_values.index(value)
        if value in priority_values
        else 999
    )

    return [
        {
            "status": status,
            "label": STATUS_LABELS.get(status, status)
        }
        for status in sorted_values
    ]


def get_table_columns(cur, table_name):
    cur.execute("""
        SELECT column_name
        FROM user_tab_columns
        WHERE table_name = :table_name
    """, table_name=table_name.upper())

    return {row[0].lower() for row in cur.fetchall()}


def get_column_check_values(cur, table_name, column_name):
    cur.execute("""
        SELECT search_condition_vc
        FROM user_constraints
        WHERE table_name = :table_name
          AND constraint_type = 'C'
          AND search_condition_vc IS NOT NULL
    """, table_name=table_name.upper())

    values = []

    for row in cur.fetchall():
        condition = row[0]

        if condition and column_name.upper() in condition.upper():
            found_values = re.findall(r"'([^']+)'", condition)
            values.extend(found_values)

    return list(dict.fromkeys(values))


def generate_type_code(type_name):
    clean_name = re.sub(r"[^A-Z0-9]+", "_", type_name.upper()).strip("_")

    if not clean_name:
        clean_name = "CUSTOM"

    clean_name = clean_name[:12]
    suffix = datetime.now().strftime("%Y%m%d%H%M%S")

    return f"ET-{clean_name}-{suffix}"


def generate_voter_code(cur):
    cur.execute("""
        SELECT NVL(MAX(voter_id), 0) + 1
        FROM voter
    """)

    next_number = cur.fetchone()[0]
    return f"VOT-{int(next_number):06d}"


def generate_suffix():
    return datetime.now().strftime("%Y%m%d%H%M%S%f")


def parse_datetime_value(value):
    if not value:
        return None

    return datetime.fromisoformat(value)


def get_returning_number(var):
    value = var.getvalue()

    if isinstance(value, list):
        return int(value[0])

    return int(value)


def admin_required(view_function):
    @wraps(view_function)
    def wrapped_view(*args, **kwargs):
        if not session.get("is_admin"):
            flash("Debe iniciar sesión como administrador.", "error")
            return redirect(url_for("admin_login"))

        return view_function(*args, **kwargs)

    return wrapped_view


def get_friendly_vote_error(exc):
    error_text = str(exc).upper()

    if "ORA-00001" in error_text or "UK_EV_PROCESS_VOTER" in error_text:
        return "Ya existe un voto registrado para este identificador en el proceso seleccionado."

    if "ORA-00054" in error_text or "NOWAIT" in error_text:
        return "El voto está siendo procesado en otra sesión. Espere unos segundos e intente verificar su participación."

    if "ORA-01403" in error_text or "NO DATA FOUND" in error_text:
        return "No se encontró información suficiente para procesar el voto. Verifique que esté registrado en el padrón."

    if "ORA-200" in error_text:
        return "No se pudo registrar el voto. Es posible que el identificador no esté habilitado, que el proceso no esté disponible o que ya haya votado."

    return "No se pudo registrar el voto en este momento. Consulte con el administrador electoral."


def get_public_allowed_processes(cur, voter_identifier):
    cur.execute("""
        SELECT
            ep.process_code,
            ep.process_name,
            ep.status,
            v.voter_code,
            v.full_name,
            v.document_type,
            v.document_number,
            v.vote_status,
            v.is_authorized
        FROM voter v
        JOIN voter_roll vr
            ON vr.voter_roll_id = v.voter_roll_id
        JOIN election_process ep
            ON ep.election_process_id = vr.election_process_id
        WHERE UPPER(v.document_number) = UPPER(:voter_identifier)
          AND v.is_authorized = 'Y'
          AND ep.status IN (
              'OPEN',
              'ACTIVE',
              'RUNNING',
              'IN_PROGRESS',
              'SCHEDULED',
              'CONFIGURED'
          )
        ORDER BY ep.election_process_id DESC
    """, voter_identifier=voter_identifier)

    return fetch_all_dict(cur)


def get_public_voter_for_process(cur, voter_identifier, process_code):
    cur.execute("""
        SELECT
            ep.process_code,
            ep.process_name,
            ep.status,
            v.voter_code,
            v.full_name,
            v.document_type,
            v.document_number,
            v.vote_status,
            v.is_authorized
        FROM voter v
        JOIN voter_roll vr
            ON vr.voter_roll_id = v.voter_roll_id
        JOIN election_process ep
            ON ep.election_process_id = vr.election_process_id
        WHERE UPPER(v.document_number) = UPPER(:voter_identifier)
          AND ep.process_code = :process_code
          AND v.is_authorized = 'Y'
          AND ep.status IN (
              'OPEN',
              'ACTIVE',
              'RUNNING',
              'IN_PROGRESS',
              'SCHEDULED',
              'CONFIGURED'
          )
    """, {
        "voter_identifier": voter_identifier,
        "process_code": process_code,
    })

    row = cur.fetchone()

    if row is None:
        return None

    return {
        "process_code": row[0],
        "process_name": row[1],
        "status": row[2],
        "voter_code": row[3],
        "full_name": row[4],
        "document_type": row[5],
        "document_number": row[6],
        "vote_status": row[7],
        "is_authorized": row[8],
    }


def get_public_alternatives_for_process(cur, process_code):
    alternatives = []

    cur.execute("""
        SELECT
            'CANDIDATE' AS alternative_type,
            c.candidate_code AS alternative_code,
            c.candidate_name AS alternative_name
        FROM candidate c
        JOIN election_process ep
            ON ep.election_process_id = c.election_process_id
        WHERE ep.process_code = :process_code
          AND c.status = 'ACTIVE'
        ORDER BY c.display_order, c.candidate_name
    """, process_code=process_code)

    alternatives.extend(fetch_all_dict(cur))

    cur.execute("""
        SELECT
            'OPTION' AS alternative_type,
            vo.option_code AS alternative_code,
            CASE
                WHEN UPPER(vo.option_name) = 'BLANK VOTE'
                    THEN 'Voto en blanco'
                WHEN UPPER(vo.option_name) = 'YES'
                    THEN 'Sí'
                WHEN UPPER(vo.option_name) = 'NO'
                    THEN 'No'
                ELSE vo.option_name
            END AS alternative_name
        FROM voting_option vo
        JOIN election_process ep
            ON ep.election_process_id = vo.election_process_id
        WHERE ep.process_code = :process_code
          AND vo.status = 'ACTIVE'
        ORDER BY vo.display_order, vo.option_name
    """, process_code=process_code)

    alternatives.extend(fetch_all_dict(cur))

    return alternatives


@app.route("/")
def index():
    return render_template("index.html")


@app.route("/admin-login", methods=["GET", "POST"])
def admin_login():
    if request.method == "POST":
        password = request.form.get("password")

        if password == ADMIN_PASSWORD:
            session["is_admin"] = True
            flash("Sesión de administrador iniciada correctamente.", "success")
            return redirect(url_for("admin"))

        flash("Clave de administrador incorrecta.", "error")
        return redirect(url_for("admin_login"))

    return render_template("admin_login.html")


@app.route("/admin-logout")
def admin_logout():
    session.pop("is_admin", None)
    flash("Sesión de administrador cerrada.", "success")
    return redirect(url_for("index"))


@app.route("/processes")
def processes():
    if not session.get("is_admin"):
        return redirect(url_for("public_vote"))

    with get_connection() as conn:
        cur = conn.cursor()

        cur.execute("""
            SELECT
                process_code,
                process_name,
                status,
                start_timestamp,
                end_timestamp
            FROM election_process
            ORDER BY election_process_id
        """)

        rows = fetch_all_dict(cur)

    return render_template("processes.html", processes=rows)


@app.route("/admin")
@admin_required
def admin():
    with get_connection() as conn:
        cur = conn.cursor()

        cur.execute("""
            SELECT 'Clientes u organizaciones' AS label, COUNT(*) AS total FROM client_organization
            UNION ALL
            SELECT 'Tipos de elección', COUNT(*) FROM election_type
            UNION ALL
            SELECT 'Procesos electorales', COUNT(*) FROM election_process
            UNION ALL
            SELECT 'Candidatos', COUNT(*) FROM candidate
            UNION ALL
            SELECT 'Opciones de votación', COUNT(*) FROM voting_option
            UNION ALL
            SELECT 'Votantes', COUNT(*) FROM voter
            UNION ALL
            SELECT 'Votos electrónicos', COUNT(*) FROM electronic_vote
            UNION ALL
            SELECT 'Registros de auditoría', COUNT(*) FROM audit_record
        """)

        summary = fetch_all_dict(cur)

    return render_template("admin.html", summary=summary)


@app.route("/admin/register-client", methods=["GET", "POST"])
@admin_required
def register_client():
    with get_connection() as conn:
        cur = conn.cursor()

        client_columns = get_table_columns(cur, "CLIENT_ORGANIZATION")

        organization_type_values = get_column_check_values(
            cur,
            "CLIENT_ORGANIZATION",
            "ORGANIZATION_TYPE"
        )

        status_values = get_column_check_values(
            cur,
            "CLIENT_ORGANIZATION",
            "STATUS"
        )

        if not organization_type_values and "organization_type" in client_columns:
            cur.execute("""
                SELECT DISTINCT organization_type
                FROM client_organization
                WHERE organization_type IS NOT NULL
                ORDER BY organization_type
            """)
            organization_type_values = [row[0] for row in cur.fetchall()]

        if request.method == "POST":
            legal_name = request.form.get("legal_name")
            trade_name = request.form.get("trade_name")
            tax_identifier = request.form.get("tax_identifier")
            organization_type = request.form.get("organization_type")
            country_code = request.form.get("country_code") or "PE"
            contact_email = request.form.get("contact_email")
            address_text = request.form.get("address_text")
            sdg_alignment_code = request.form.get("sdg_alignment_code")
            social_responsibility_goal = request.form.get("social_responsibility_goal")

            if not legal_name or not tax_identifier:
                flash("Debe ingresar nombre legal e identificador único.", "error")
                return redirect(url_for("register_client"))

            client_status = choose_status(
                status_values,
                ["ACTIVE", "ENABLED", "VALIDATED", "APPROVED", "REGISTERED"],
                fallback="ACTIVE"
            )

            field_values = {
                "legal_name": legal_name,
                "trade_name": trade_name,
                "tax_identifier": tax_identifier,
                "organization_type": organization_type,
                "country_code": country_code,
                "contact_email": contact_email,
                "email": contact_email,
                "address": address_text,
                "address_line": address_text,
                "status": client_status,
                "sdg_alignment_code": sdg_alignment_code,
                "social_responsibility_goal": social_responsibility_goal,
            }

            insert_columns = []
            bind_values = {}

            for column_name, value in field_values.items():
                if column_name in client_columns and value not in (None, ""):
                    insert_columns.append(column_name)
                    bind_values[column_name] = value

            if "legal_name" not in insert_columns:
                flash("La tabla CLIENT_ORGANIZATION no tiene la columna LEGAL_NAME esperada.", "error")
                return redirect(url_for("register_client"))

            if "tax_identifier" not in insert_columns:
                flash("La tabla CLIENT_ORGANIZATION no tiene la columna TAX_IDENTIFIER esperada.", "error")
                return redirect(url_for("register_client"))

            if "country_code" in client_columns and "country_code" not in insert_columns:
                insert_columns.append("country_code")
                bind_values["country_code"] = "PE"

            if "status" in client_columns and "status" not in insert_columns:
                insert_columns.append("status")
                bind_values["status"] = client_status

            try:
                column_sql = ", ".join(insert_columns)
                bind_sql = ", ".join([":" + column for column in insert_columns])

                cur.execute(f"""
                    INSERT INTO client_organization (
                        {column_sql}
                    ) VALUES (
                        {bind_sql}
                    )
                """, bind_values)

                conn.commit()
                flash("Cliente u organización registrado correctamente.", "success")
                return redirect(url_for("register_client"))

            except oracledb.DatabaseError as exc:
                conn.rollback()
                flash(f"Error al registrar cliente u organización: {exc}", "error")
                return redirect(url_for("register_client"))

    return render_template(
        "register_client.html",
        organization_type_values=organization_type_values,
        has_organization_type=("organization_type" in client_columns),
    )


@app.route("/admin/create-election-type", methods=["GET", "POST"])
@admin_required
def create_election_type():
    with get_connection() as conn:
        cur = conn.cursor()

        election_type_columns = get_table_columns(cur, "ELECTION_TYPE")

        voting_modality_values = get_column_check_values(
            cur,
            "ELECTION_TYPE",
            "VOTING_MODALITY"
        )

        if not voting_modality_values and "voting_modality" in election_type_columns:
            cur.execute("""
                SELECT DISTINCT voting_modality
                FROM election_type
                WHERE voting_modality IS NOT NULL
                ORDER BY voting_modality
            """)
            voting_modality_values = [row[0] for row in cur.fetchall()]

        if request.method == "POST":
            type_name = request.form.get("type_name")
            type_description = request.form.get("type_description")
            voting_modality = request.form.get("voting_modality")
            max_choices_per_vote_text = request.form.get("max_choices_per_vote")
            allow_blank_vote = request.form.get("allow_blank_vote") or "N"

            if not type_name:
                flash("Debe ingresar el nombre del tipo de elección.", "error")
                return redirect(url_for("create_election_type"))

            if "voting_modality" in election_type_columns and not voting_modality:
                flash("Debe seleccionar la modalidad de votación.", "error")
                return redirect(url_for("create_election_type"))

            if allow_blank_vote not in ("Y", "N"):
                flash("El valor de voto en blanco debe ser Sí o No.", "error")
                return redirect(url_for("create_election_type"))

            try:
                max_choices_per_vote = int(max_choices_per_vote_text or 1)

                if max_choices_per_vote <= 0:
                    flash("La cantidad máxima de alternativas por voto debe ser mayor que cero.", "error")
                    return redirect(url_for("create_election_type"))

                type_code = generate_type_code(type_name)

                field_values = {
                    "type_code": type_code,
                    "type_name": type_name,
                    "description": type_description,
                    "voting_modality": voting_modality,
                    "max_choices_per_vote": max_choices_per_vote,
                    "allow_blank_vote": allow_blank_vote,
                    "is_active": "Y",
                }

                insert_columns = []
                bind_values = {}

                for column_name, value in field_values.items():
                    if column_name in election_type_columns and value not in (None, ""):
                        insert_columns.append(column_name)
                        bind_values[column_name] = value

                if "type_code" not in insert_columns:
                    flash("La tabla ELECTION_TYPE no tiene la columna TYPE_CODE esperada.", "error")
                    return redirect(url_for("create_election_type"))

                if "type_name" not in insert_columns:
                    flash("La tabla ELECTION_TYPE no tiene la columna TYPE_NAME esperada.", "error")
                    return redirect(url_for("create_election_type"))

                column_sql = ", ".join(insert_columns)
                bind_sql = ", ".join([":" + column for column in insert_columns])

                cur.execute(f"""
                    INSERT INTO election_type (
                        {column_sql}
                    ) VALUES (
                        {bind_sql}
                    )
                """, bind_values)

                conn.commit()
                flash("Tipo de elección creado correctamente.", "success")
                return redirect(url_for("create_election_type"))

            except ValueError:
                flash("La cantidad máxima de alternativas debe ser un número válido.", "error")
                return redirect(url_for("create_election_type"))

            except oracledb.DatabaseError as exc:
                conn.rollback()
                flash(f"Error al crear tipo de elección: {exc}", "error")
                return redirect(url_for("create_election_type"))

    return render_template(
        "create_election_type.html",
        voting_modality_values=voting_modality_values,
        has_voting_modality=("voting_modality" in election_type_columns),
    )


@app.route("/admin/create-process", methods=["GET", "POST"])
@admin_required
def create_process():
    with get_connection() as conn:
        cur = conn.cursor()

        if request.method == "POST":
            client_organization_id = request.form.get("client_organization_id")
            election_type_id = request.form.get("election_type_id")
            process_name = request.form.get("process_name")
            start_timestamp_text = request.form.get("start_timestamp")
            end_timestamp_text = request.form.get("end_timestamp")
            estimated_voter_count_text = request.form.get("estimated_voter_count")
            social_impact_statement = request.form.get("social_impact_statement")
            process_status = request.form.get("process_status")

            if not client_organization_id or not election_type_id or not process_name:
                flash("Debe seleccionar organización, tipo de elección y nombre del proceso.", "error")
                return redirect(url_for("create_process"))

            try:
                start_timestamp = parse_datetime_value(start_timestamp_text)
                end_timestamp = parse_datetime_value(end_timestamp_text)
                estimated_voter_count = int(estimated_voter_count_text or 0)

                process_status_values = get_constraint_values(cur, "CK_ELECTION_PROCESS_STATUS")
                request_status_values = get_constraint_values(cur, "CK_ELECTION_REQUEST_STATUS")
                roll_status_values = get_constraint_values(cur, "CK_VOTER_ROLL_STATUS")

                valid_process_status = choose_status(
                    process_status_values,
                    PROCESS_STATUS_PRIORITY,
                    fallback=process_status or "OPEN"
                )

                if process_status and process_status in process_status_values:
                    valid_process_status = process_status

                request_status = choose_status(
                    request_status_values,
                    REQUEST_STATUS_PRIORITY,
                    fallback="APPROVED"
                )

                roll_status = choose_status(
                    roll_status_values,
                    ROLL_STATUS_PRIORITY,
                    fallback="ACTIVE"
                )

                generated_suffix = generate_suffix()
                request_code = "REQ-APP-" + generated_suffix
                process_code = "PROC-APP-" + generated_suffix
                roll_code = "ROLL-APP-" + generated_suffix

                election_request_id_var = cur.var(oracledb.NUMBER)
                election_process_id_var = cur.var(oracledb.NUMBER)

                cur.execute("""
                    INSERT INTO election_request (
                        client_organization_id,
                        requested_election_type_id,
                        request_code,
                        request_title,
                        requested_start_date,
                        requested_end_date,
                        estimated_voter_count,
                        status,
                        requested_at
                    ) VALUES (
                        :client_organization_id,
                        :requested_election_type_id,
                        :request_code,
                        :request_title,
                        :requested_start_date,
                        :requested_end_date,
                        :estimated_voter_count,
                        :status,
                        SYSTIMESTAMP
                    )
                    RETURNING election_request_id INTO :election_request_id
                """, {
                    "client_organization_id": client_organization_id,
                    "requested_election_type_id": election_type_id,
                    "request_code": request_code,
                    "request_title": process_name,
                    "requested_start_date": start_timestamp,
                    "requested_end_date": end_timestamp,
                    "estimated_voter_count": estimated_voter_count,
                    "status": request_status,
                    "election_request_id": election_request_id_var,
                })

                election_request_id = get_returning_number(election_request_id_var)

                cur.execute("""
                    INSERT INTO election_process (
                        election_request_id,
                        election_type_id,
                        process_code,
                        process_name,
                        start_timestamp,
                        end_timestamp,
                        status,
                        social_impact_statement,
                        paper_saving_estimate
                    ) VALUES (
                        :election_request_id,
                        :election_type_id,
                        :process_code,
                        :process_name,
                        :start_timestamp,
                        :end_timestamp,
                        :status,
                        :social_impact_statement,
                        :paper_saving_estimate
                    )
                    RETURNING election_process_id INTO :election_process_id
                """, {
                    "election_request_id": election_request_id,
                    "election_type_id": election_type_id,
                    "process_code": process_code,
                    "process_name": process_name,
                    "start_timestamp": start_timestamp,
                    "end_timestamp": end_timestamp,
                    "status": valid_process_status,
                    "social_impact_statement": social_impact_statement or "Proceso creado desde el panel de administración web.",
                    "paper_saving_estimate": estimated_voter_count,
                    "election_process_id": election_process_id_var,
                })

                election_process_id = get_returning_number(election_process_id_var)

                cur.execute("""
                    INSERT INTO voter_roll (
                        election_process_id,
                        roll_code,
                        roll_name,
                        authorized_voter_count,
                        status
                    ) VALUES (
                        :election_process_id,
                        :roll_code,
                        :roll_name,
                        :authorized_voter_count,
                        :status
                    )
                """, {
                    "election_process_id": election_process_id,
                    "roll_code": roll_code,
                    "roll_name": "Padrón principal - " + process_name,
                    "authorized_voter_count": estimated_voter_count,
                    "status": roll_status,
                })

                conn.commit()
                flash("Proceso electoral creado correctamente con su solicitud y padrón.", "success")
                return redirect(url_for("create_process"))

            except ValueError:
                conn.rollback()
                flash("Formato de fecha o cantidad de votantes inválido.", "error")
                return redirect(url_for("create_process"))

            except oracledb.DatabaseError as exc:
                conn.rollback()
                flash(f"Error al crear proceso electoral: {exc}", "error")
                return redirect(url_for("create_process"))

        cur.execute("""
            SELECT
                client_organization_id,
                NVL(trade_name, legal_name) AS organization_name
            FROM client_organization
            ORDER BY client_organization_id
        """)

        organizations = fetch_all_dict(cur)

        cur.execute("""
            SELECT
                election_type_id,
                type_name
            FROM election_type
            WHERE is_active = 'Y'
            ORDER BY election_type_id
        """)

        election_types = fetch_all_dict(cur)

        process_status_values = get_constraint_values(cur, "CK_ELECTION_PROCESS_STATUS")
        process_statuses = build_status_options(process_status_values, PROCESS_STATUS_PRIORITY)

        default_process_status = choose_status(
            process_status_values,
            PROCESS_STATUS_PRIORITY,
            fallback=process_status_values[0] if process_status_values else None
        )

    return render_template(
        "create_process.html",
        organizations=organizations,
        election_types=election_types,
        process_statuses=process_statuses,
        default_process_status=default_process_status,
    )


@app.route("/admin/create-candidate", methods=["GET", "POST"])
@admin_required
def create_candidate():
    with get_connection() as conn:
        cur = conn.cursor()

        if request.method == "POST":
            process_code = request.form.get("process_code")
            candidate_name = request.form.get("candidate_name")
            candidate_list_name = request.form.get("candidate_list_name")
            profile_summary = request.form.get("profile_summary")

            if not process_code or not candidate_name:
                flash("Debe seleccionar un proceso e ingresar el nombre del candidato.", "error")
                return redirect(url_for("create_candidate"))

            try:
                cur.execute("""
                    SELECT election_process_id
                    FROM election_process
                    WHERE process_code = :process_code
                """, process_code=process_code)

                row = cur.fetchone()

                if row is None:
                    flash("No se encontró el proceso electoral seleccionado.", "error")
                    return redirect(url_for("create_candidate"))

                election_process_id = row[0]

                cur.execute("""
                    SELECT NVL(MAX(display_order), 0) + 1
                    FROM candidate
                    WHERE election_process_id = :election_process_id
                """, election_process_id=election_process_id)

                display_order = cur.fetchone()[0]
                candidate_code = "CAND-APP-" + generate_suffix()

                cur.execute("""
                    INSERT INTO candidate (
                        election_process_id,
                        candidate_code,
                        candidate_name,
                        candidate_list_name,
                        profile_summary,
                        display_order,
                        status
                    ) VALUES (
                        :election_process_id,
                        :candidate_code,
                        :candidate_name,
                        :candidate_list_name,
                        :profile_summary,
                        :display_order,
                        'ACTIVE'
                    )
                """, {
                    "election_process_id": election_process_id,
                    "candidate_code": candidate_code,
                    "candidate_name": candidate_name,
                    "candidate_list_name": candidate_list_name,
                    "profile_summary": profile_summary,
                    "display_order": display_order,
                })

                conn.commit()
                flash("Candidato creado correctamente.", "success")
                return redirect(url_for("create_candidate"))

            except oracledb.DatabaseError as exc:
                conn.rollback()
                flash(f"Error al crear candidato: {exc}", "error")
                return redirect(url_for("create_candidate"))

        cur.execute("""
            SELECT
                process_code,
                process_name
            FROM election_process
            ORDER BY election_process_id
        """)

        processes = fetch_all_dict(cur)

    return render_template("create_candidate.html", processes=processes)


@app.route("/admin/create-option", methods=["GET", "POST"])
@admin_required
def create_option():
    with get_connection() as conn:
        cur = conn.cursor()

        if request.method == "POST":
            process_code = request.form.get("process_code")
            option_name = request.form.get("option_name")
            option_description = request.form.get("option_description")
            is_blank_option = request.form.get("is_blank_option", "N")

            if not process_code or not option_name:
                flash("Debe seleccionar un proceso e ingresar el nombre de la opción.", "error")
                return redirect(url_for("create_option"))

            try:
                cur.execute("""
                    SELECT election_process_id
                    FROM election_process
                    WHERE process_code = :process_code
                """, process_code=process_code)

                row = cur.fetchone()

                if row is None:
                    flash("No se encontró el proceso electoral seleccionado.", "error")
                    return redirect(url_for("create_option"))

                election_process_id = row[0]

                cur.execute("""
                    SELECT NVL(MAX(display_order), 0) + 1
                    FROM voting_option
                    WHERE election_process_id = :election_process_id
                """, election_process_id=election_process_id)

                display_order = cur.fetchone()[0]
                option_code = "OPT-APP-" + generate_suffix()

                cur.execute("""
                    INSERT INTO voting_option (
                        election_process_id,
                        option_code,
                        option_name,
                        option_description,
                        display_order,
                        is_blank_option,
                        status
                    ) VALUES (
                        :election_process_id,
                        :option_code,
                        :option_name,
                        :option_description,
                        :display_order,
                        :is_blank_option,
                        'ACTIVE'
                    )
                """, {
                    "election_process_id": election_process_id,
                    "option_code": option_code,
                    "option_name": option_name,
                    "option_description": option_description,
                    "display_order": display_order,
                    "is_blank_option": is_blank_option,
                })

                conn.commit()
                flash("Opción de votación creada correctamente.", "success")
                return redirect(url_for("create_option"))

            except oracledb.DatabaseError as exc:
                conn.rollback()
                flash(f"Error al crear opción: {exc}", "error")
                return redirect(url_for("create_option"))

        cur.execute("""
            SELECT
                process_code,
                process_name
            FROM election_process
            ORDER BY election_process_id
        """)

        processes = fetch_all_dict(cur)

    return render_template("create_option.html", processes=processes)


@app.route("/admin/register-voter", methods=["GET", "POST"])
@app.route("/register-voter", methods=["GET", "POST"])
@admin_required
def register_voter():
    with get_connection() as conn:
        cur = conn.cursor()

        if request.method == "POST":
            process_code = request.form.get("process_code")
            document_type = request.form.get("document_type")
            document_number = request.form.get("document_number")
            full_name = request.form.get("full_name")
            email = request.form.get("email")

            if not process_code or not document_type or not document_number or not full_name:
                flash("Debe completar proceso, tipo de identificador, identificador y nombre completo.", "error")
                return redirect(url_for("register_voter"))

            try:
                cur.execute("""
                    SELECT vr.voter_roll_id
                    FROM voter_roll vr
                    JOIN election_process ep
                        ON ep.election_process_id = vr.election_process_id
                    WHERE ep.process_code = :process_code
                """, process_code=process_code)

                row = cur.fetchone()

                if row is None:
                    flash("No existe padrón electoral para el proceso seleccionado.", "error")
                    return redirect(url_for("register_voter"))

                voter_roll_id = row[0]

                cur.execute("""
                    SELECT COUNT(*)
                    FROM voter
                    WHERE voter_roll_id = :voter_roll_id
                      AND document_type = :document_type
                      AND document_number = :document_number
                """, {
                    "voter_roll_id": voter_roll_id,
                    "document_type": document_type,
                    "document_number": document_number,
                })

                already_exists = cur.fetchone()[0]

                if already_exists > 0:
                    flash("Este identificador ya existe en el padrón del proceso seleccionado.", "error")
                    return redirect(url_for("register_voter"))

                voter_code = generate_voter_code(cur)

                cur.execute("""
                    INSERT INTO voter (
                        voter_roll_id,
                        voter_code,
                        document_type,
                        document_number,
                        full_name,
                        email,
                        authentication_method,
                        is_authorized,
                        vote_status
                    ) VALUES (
                        :voter_roll_id,
                        :voter_code,
                        :document_type,
                        :document_number,
                        :full_name,
                        :email,
                        'DOCUMENT',
                        'Y',
                        'PENDING'
                    )
                """, {
                    "voter_roll_id": voter_roll_id,
                    "voter_code": voter_code,
                    "document_type": document_type,
                    "document_number": document_number,
                    "full_name": full_name,
                    "email": email,
                })

                conn.commit()
                flash(f"Votante agregado al padrón correctamente. Código interno generado: {voter_code}", "success")
                return redirect(url_for("register_voter"))

            except oracledb.DatabaseError as exc:
                conn.rollback()
                flash(f"Error al agregar votante al padrón: {exc}", "error")
                return redirect(url_for("register_voter"))

        cur.execute("""
            SELECT process_code, process_name
            FROM election_process
            ORDER BY election_process_id DESC
        """)

        process_rows = fetch_all_dict(cur)

    return render_template("register_voter.html", processes=process_rows)


@app.route("/cast-vote", methods=["GET", "POST"])
@admin_required
def cast_vote():
    selected_process = request.args.get("process_code")

    with get_connection() as conn:
        cur = conn.cursor()

        if request.method == "POST":
            process_code = request.form.get("process_code")
            voter_code = request.form.get("voter_code")
            vote_target = request.form.get("vote_target")

            candidate_code = None
            option_code = None

            if not vote_target:
                flash("Debe seleccionar una alternativa de voto.", "error")
                return redirect(url_for("cast_vote", process_code=process_code))

            try:
                target_type, target_code = vote_target.split("|", 1)
            except ValueError:
                flash("Alternativa de voto inválida.", "error")
                return redirect(url_for("cast_vote", process_code=process_code))

            if target_type == "C":
                candidate_code = target_code
            elif target_type == "O":
                option_code = target_code
            else:
                flash("Alternativa de voto inválida.", "error")
                return redirect(url_for("cast_vote", process_code=process_code))

            try:
                cur.execute("""
                    BEGIN
                        pkg_vote_processing.cast_electronic_vote(
                            p_process_code   => :process_code,
                            p_voter_code     => :voter_code,
                            p_candidate_code => :candidate_code,
                            p_option_code    => :option_code
                        );
                    END;
                """, {
                    "process_code": process_code,
                    "voter_code": voter_code,
                    "candidate_code": candidate_code,
                    "option_code": option_code,
                })

                conn.commit()
                flash("Voto registrado correctamente.", "success")
                return redirect(url_for("cast_vote", process_code=process_code))

            except oracledb.DatabaseError as exc:
                conn.rollback()
                flash(f"Error al emitir voto: {exc}", "error")
                return redirect(url_for("cast_vote", process_code=process_code))

        cur.execute("""
            SELECT process_code, process_name
            FROM election_process
            ORDER BY election_process_id
        """)

        processes = fetch_all_dict(cur)
        alternatives = []

        if selected_process:
            cur.execute("""
                SELECT
                    'C' AS target_type,
                    c.candidate_code AS target_code,
                    c.candidate_name AS target_label
                FROM candidate c
                JOIN election_process ep
                    ON ep.election_process_id = c.election_process_id
                WHERE ep.process_code = :process_code
                  AND c.status = 'ACTIVE'
                ORDER BY c.display_order, c.candidate_name
            """, process_code=selected_process)

            alternatives.extend(fetch_all_dict(cur))

            cur.execute("""
                SELECT
                    'O' AS target_type,
                    vo.option_code AS target_code,
                    CASE
                        WHEN UPPER(vo.option_name) = 'BLANK VOTE'
                            THEN 'Voto en blanco'
                        WHEN UPPER(vo.option_name) = 'YES'
                            THEN 'Sí'
                        WHEN UPPER(vo.option_name) = 'NO'
                            THEN 'No'
                        ELSE vo.option_name
                    END AS target_label
                FROM voting_option vo
                JOIN election_process ep
                    ON ep.election_process_id = vo.election_process_id
                WHERE ep.process_code = :process_code
                  AND vo.status = 'ACTIVE'
                ORDER BY vo.display_order, vo.option_name
            """, process_code=selected_process)

            alternatives.extend(fetch_all_dict(cur))

    return render_template(
        "cast_vote.html",
        processes=processes,
        selected_process=selected_process,
        alternatives=alternatives,
    )


@app.route("/vote", methods=["GET", "POST"])
def public_vote():
    step = "identify"
    voter_identifier = ""
    allowed_processes = []
    selected_process = None
    process_info = None
    alternatives = []
    vote_receipt = None

    with get_connection() as conn:
        cur = conn.cursor()

        if request.method == "GET":
            return render_template(
                "public_vote.html",
                step=step,
                voter_identifier=voter_identifier,
                allowed_processes=allowed_processes,
                selected_process=selected_process,
                process_info=process_info,
                alternatives=alternatives,
                vote_receipt=vote_receipt,
            )

        action = request.form.get("action")
        voter_identifier = (request.form.get("voter_identifier") or "").strip()

        if not voter_identifier:
            flash("Ingrese su DNI, código de estudiante, empleado o miembro registrado en el padrón.", "error")
            return redirect(url_for("public_vote"))

        if action == "identify":
            allowed_processes = get_public_allowed_processes(cur, voter_identifier)

            if not allowed_processes:
                flash("No estás habilitado para ningún proceso electoral activo.", "error")
                return redirect(url_for("public_vote"))

            if len(allowed_processes) == 1:
                selected_process = allowed_processes[0]["process_code"]

                process_info = get_public_voter_for_process(
                    cur,
                    voter_identifier,
                    selected_process
                )

                alternatives = get_public_alternatives_for_process(
                    cur,
                    selected_process
                )

                if not alternatives:
                    flash("El proceso electoral no tiene alternativas activas configuradas.", "error")
                    return redirect(url_for("public_vote"))

                return render_template(
                    "public_vote.html",
                    step="ballot",
                    voter_identifier=voter_identifier,
                    allowed_processes=allowed_processes,
                    selected_process=selected_process,
                    process_info=process_info,
                    alternatives=alternatives,
                    vote_receipt=vote_receipt,
                )

            return render_template(
                "public_vote.html",
                step="select_process",
                voter_identifier=voter_identifier,
                allowed_processes=allowed_processes,
                selected_process=selected_process,
                process_info=process_info,
                alternatives=alternatives,
                vote_receipt=vote_receipt,
            )

        if action == "select_process":
            selected_process = request.form.get("process_code")

            if not selected_process:
                flash("Debe seleccionar un proceso electoral.", "error")
                return redirect(url_for("public_vote"))

            process_info = get_public_voter_for_process(
                cur,
                voter_identifier,
                selected_process
            )

            if process_info is None:
                flash("No estás habilitado para participar en ese proceso electoral.", "error")
                return redirect(url_for("public_vote"))

            alternatives = get_public_alternatives_for_process(
                cur,
                selected_process
            )

            if not alternatives:
                flash("El proceso electoral no tiene alternativas activas configuradas.", "error")
                return redirect(url_for("public_vote"))

            return render_template(
                "public_vote.html",
                step="ballot",
                voter_identifier=voter_identifier,
                allowed_processes=allowed_processes,
                selected_process=selected_process,
                process_info=process_info,
                alternatives=alternatives,
                vote_receipt=vote_receipt,
            )

        if action == "cast_vote":
            selected_process = request.form.get("process_code")
            selected_alternative = request.form.get("selected_alternative")

            if not selected_process:
                flash("Debe seleccionar un proceso electoral.", "error")
                return redirect(url_for("public_vote"))

            process_info = get_public_voter_for_process(
                cur,
                voter_identifier,
                selected_process
            )

            if process_info is None:
                flash("No estás habilitado para participar en ese proceso electoral.", "error")
                return redirect(url_for("public_vote"))

            if process_info["vote_status"] == "VOTED":
                flash("Su participación ya figura como registrada. Puede confirmarlo en Verificar participación.", "error")
                return redirect(url_for("verify_participation"))

            if not selected_alternative:
                alternatives = get_public_alternatives_for_process(
                    cur,
                    selected_process
                )

                flash("Debe elegir una alternativa antes de registrar su voto.", "error")

                return render_template(
                    "public_vote.html",
                    step="ballot",
                    voter_identifier=voter_identifier,
                    allowed_processes=allowed_processes,
                    selected_process=selected_process,
                    process_info=process_info,
                    alternatives=alternatives,
                    vote_receipt=vote_receipt,
                )

            try:
                alternative_type, alternative_code = selected_alternative.split("|", 1)
            except ValueError:
                flash("La alternativa seleccionada no es válida.", "error")
                return redirect(url_for("public_vote"))

            candidate_code = None
            option_code = None

            if alternative_type == "CANDIDATE":
                candidate_code = alternative_code
            elif alternative_type == "OPTION":
                option_code = alternative_code
            else:
                flash("La alternativa seleccionada no es válida.", "error")
                return redirect(url_for("public_vote"))

            try:
                cur.execute("""
                    BEGIN
                        pkg_vote_processing.cast_electronic_vote(
                            p_process_code   => :process_code,
                            p_voter_code     => :voter_code,
                            p_candidate_code => :candidate_code,
                            p_option_code    => :option_code
                        );
                    END;
                """, {
                    "process_code": selected_process,
                    "voter_code": process_info["voter_code"],
                    "candidate_code": candidate_code,
                    "option_code": option_code,
                })

                conn.commit()

                cur.execute("""
                    SELECT
                        ev.vote_receipt_code,
                        ev.vote_timestamp
                    FROM electronic_vote ev
                    JOIN election_process ep
                        ON ep.election_process_id = ev.election_process_id
                    JOIN voter v
                        ON v.voter_id = ev.voter_id
                    WHERE ep.process_code = :process_code
                      AND v.voter_code = :voter_code
                    ORDER BY ev.electronic_vote_id DESC
                    FETCH FIRST 1 ROWS ONLY
                """, {
                    "process_code": selected_process,
                    "voter_code": process_info["voter_code"],
                })

                receipt_row = cur.fetchone()

                if receipt_row:
                    vote_receipt = {
                        "receipt_code": receipt_row[0],
                        "vote_timestamp": receipt_row[1],
                        "voter_full_name": process_info["full_name"],
                        "process_name": process_info["process_name"],
                    }

                flash("Su voto fue registrado correctamente.", "success")

                return render_template(
                    "public_vote.html",
                    step="success",
                    voter_identifier=voter_identifier,
                    allowed_processes=allowed_processes,
                    selected_process=selected_process,
                    process_info=process_info,
                    alternatives=[],
                    vote_receipt=vote_receipt,
                )

            except oracledb.DatabaseError as exc:
                conn.rollback()
                flash(get_friendly_vote_error(exc), "error")
                return redirect(url_for("public_vote"))

        flash("Acción no válida.", "error")
        return redirect(url_for("public_vote"))


@app.route("/results")
def results():
    selected_process = request.args.get("process_code")
    results_data = []
    process_summary = None

    with get_connection() as conn:
        cur = conn.cursor()

        cur.execute("""
            SELECT
                ep.process_code,
                ep.process_name,
                COUNT(ev.electronic_vote_id) AS total_votes
            FROM election_process ep
            LEFT JOIN electronic_vote ev
                ON ev.election_process_id = ep.election_process_id
            GROUP BY
                ep.process_code,
                ep.process_name,
                ep.election_process_id
            ORDER BY ep.election_process_id DESC
        """)

        processes = fetch_all_dict(cur)

        if selected_process:
            cur.execute("""
                SELECT
                    ep.process_name,
                    COUNT(DISTINCT v.voter_id) AS total_registered_voters,
                    COUNT(DISTINCT ev.electronic_vote_id) AS total_votes_cast
                FROM election_process ep
                LEFT JOIN voter_roll vr
                    ON vr.election_process_id = ep.election_process_id
                LEFT JOIN voter v
                    ON v.voter_roll_id = vr.voter_roll_id
                LEFT JOIN electronic_vote ev
                    ON ev.election_process_id = ep.election_process_id
                WHERE ep.process_code = :process_code
                GROUP BY ep.process_name
            """, process_code=selected_process)

            row = cur.fetchone()

            if row:
                process_summary = {
                    "process_name": row[0],
                    "total_registered_voters": row[1],
                    "total_votes_cast": row[2],
                }

            cur.execute("""
                SELECT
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
                WHERE ep.process_code = :process_code
                ORDER BY
                    er.result_rank,
                    alternative_name
            """, process_code=selected_process)

            results_data = fetch_all_dict(cur)

    return render_template(
        "results.html",
        processes=processes,
        selected_process=selected_process,
        process_summary=process_summary,
        results=results_data,
    )


@app.route("/audit")
@admin_required
def audit():
    with get_connection() as conn:
        cur = conn.cursor()

        cur.execute("""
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
            FETCH FIRST 20 ROWS ONLY
        """)

        rows = fetch_all_dict(cur)

    return render_template("audit.html", audit_rows=rows)


@app.route("/admin/consolidate-results", methods=["GET", "POST"])
@admin_required
def consolidate_results():
    with get_connection() as conn:
        cur = conn.cursor()

        if request.method == "POST":
            process_code = request.form.get("process_code")

            if not process_code:
                flash("Debe seleccionar un proceso electoral.", "error")
                return redirect(url_for("consolidate_results"))

            try:
                cur.execute("""
                    BEGIN
                        pkg_vote_processing.consolidate_election_results(
                            p_process_code => :process_code
                        );
                    END;
                """, {
                    "process_code": process_code,
                })

                conn.commit()
                flash("Resultados consolidados correctamente.", "success")
                return redirect(url_for("consolidate_results"))

            except oracledb.DatabaseError as exc:
                conn.rollback()
                flash(f"Error al consolidar resultados: {exc}", "error")
                return redirect(url_for("consolidate_results"))

        cur.execute("""
            SELECT
                ep.process_code,
                ep.process_name,
                COUNT(ev.electronic_vote_id) AS total_votes
            FROM election_process ep
            LEFT JOIN electronic_vote ev
                ON ev.election_process_id = ep.election_process_id
            GROUP BY
                ep.process_code,
                ep.process_name,
                ep.election_process_id
            ORDER BY ep.election_process_id DESC
        """)

        processes = fetch_all_dict(cur)

    return render_template(
        "consolidate_results.html",
        processes=processes,
    )


@app.route("/verificar", methods=["GET", "POST"])
def verify_participation():
    verification_result = None

    with get_connection() as conn:
        cur = conn.cursor()

        cur.execute("""
            SELECT process_code, process_name
            FROM election_process
            ORDER BY election_process_id DESC
        """)

        processes = fetch_all_dict(cur)

        if request.method == "POST":
            process_code = request.form.get("process_code")
            voter_identifier = request.form.get("voter_identifier")

            if not process_code or not voter_identifier:
                flash("Debe seleccionar un proceso e ingresar su identificador.", "error")
                return redirect(url_for("verify_participation"))

            cur.execute("""
                SELECT
                    ep.process_name,
                    v.document_type,
                    v.document_number,
                    v.is_authorized,
                    v.vote_status,
                    CASE
                        WHEN EXISTS (
                            SELECT 1
                            FROM electronic_vote ev
                            WHERE ev.election_process_id = ep.election_process_id
                              AND ev.voter_id = v.voter_id
                        )
                        THEN 'Y'
                        ELSE 'N'
                    END AS has_vote
                FROM voter v
                JOIN voter_roll vr
                    ON vr.voter_roll_id = v.voter_roll_id
                JOIN election_process ep
                    ON ep.election_process_id = vr.election_process_id
                WHERE ep.process_code = :process_code
                  AND UPPER(v.document_number) = UPPER(:voter_identifier)
            """, {
                "process_code": process_code,
                "voter_identifier": voter_identifier,
            })

            row = cur.fetchone()

            if row is None:
                verification_result = {
                    "status": "not_found",
                    "title": "No encontrado en el padrón",
                    "message": "El identificador ingresado no se encuentra registrado en el padrón de este proceso electoral."
                }
            else:
                process_name = row[0]
                document_type = row[1]
                document_number = row[2]
                is_authorized = row[3]
                vote_status = row[4]
                has_vote = row[5]

                if is_authorized != "Y":
                    verification_result = {
                        "status": "not_authorized",
                        "title": "Votante no autorizado",
                        "message": "El identificador existe en el padrón, pero no está autorizado para votar en este proceso."
                    }
                elif has_vote == "Y" or vote_status == "VOTED":
                    verification_result = {
                        "status": "voted",
                        "title": "Participación registrada",
                        "message": "Su voto ya fue registrado correctamente para este proceso electoral."
                    }
                else:
                    verification_result = {
                        "status": "pending",
                        "title": "Habilitado para votar",
                        "message": "Su identificador está registrado y autorizado. Aún no figura un voto emitido para este proceso."
                    }

                verification_result["process_name"] = process_name
                verification_result["document_type"] = document_type
                verification_result["document_number"] = document_number

    return render_template(
        "verify_participation.html",
        processes=processes,
        verification_result=verification_result,
    )


@app.route("/admin/voter-roll")
@admin_required
def view_voter_roll():
    selected_process = request.args.get("process_code")
    voters = []

    with get_connection() as conn:
        cur = conn.cursor()

        cur.execute("""
            SELECT
                ep.process_code,
                ep.process_name,
                COUNT(v.voter_id) AS total_voters
            FROM election_process ep
            LEFT JOIN voter_roll vr
                ON vr.election_process_id = ep.election_process_id
            LEFT JOIN voter v
                ON v.voter_roll_id = vr.voter_roll_id
            GROUP BY
                ep.process_code,
                ep.process_name,
                ep.election_process_id
            ORDER BY ep.election_process_id DESC
        """)

        processes = fetch_all_dict(cur)

        if selected_process:
            cur.execute("""
                SELECT
                    v.voter_id,
                    v.voter_code,
                    v.document_type,
                    v.document_number,
                    v.full_name,
                    v.email,
                    v.is_authorized,
                    v.vote_status,
                    CASE
                        WHEN EXISTS (
                            SELECT 1
                            FROM electronic_vote ev
                            JOIN election_process ep2
                                ON ep2.election_process_id = ev.election_process_id
                            WHERE ev.voter_id = v.voter_id
                              AND ep2.process_code = :process_code
                        )
                        THEN 'Y'
                        ELSE 'N'
                    END AS has_vote
                FROM voter v
                JOIN voter_roll vr
                    ON vr.voter_roll_id = v.voter_roll_id
                JOIN election_process ep
                    ON ep.election_process_id = vr.election_process_id
                WHERE ep.process_code = :process_code
                ORDER BY v.voter_id DESC
            """, process_code=selected_process)

            voters = fetch_all_dict(cur)

    return render_template(
        "voter_roll.html",
        processes=processes,
        selected_process=selected_process,
        voters=voters,
    )


@app.route("/admin/upload-voter-roll", methods=["GET", "POST"])
@admin_required
def upload_voter_roll():
    upload_summary = None

    with get_connection() as conn:
        cur = conn.cursor()

        cur.execute("""
            SELECT
                ep.process_code,
                ep.process_name,
                vr.voter_roll_id
            FROM election_process ep
            JOIN voter_roll vr
                ON vr.election_process_id = ep.election_process_id
            ORDER BY ep.election_process_id DESC
        """)

        processes = fetch_all_dict(cur)

        if request.method == "POST":
            process_code = request.form.get("process_code")
            csv_file = request.files.get("csv_file")

            if not process_code:
                flash("Debe seleccionar un proceso electoral.", "error")
                return redirect(url_for("upload_voter_roll"))

            if not csv_file or csv_file.filename == "":
                flash("Debe seleccionar un archivo CSV.", "error")
                return redirect(url_for("upload_voter_roll"))

            if not csv_file.filename.lower().endswith(".csv"):
                flash("El archivo debe tener extensión .csv.", "error")
                return redirect(url_for("upload_voter_roll"))

            cur.execute("""
                SELECT vr.voter_roll_id
                FROM voter_roll vr
                JOIN election_process ep
                    ON ep.election_process_id = vr.election_process_id
                WHERE ep.process_code = :process_code
            """, process_code=process_code)

            row = cur.fetchone()

            if row is None:
                flash("El proceso seleccionado no tiene padrón electoral asociado.", "error")
                return redirect(url_for("upload_voter_roll"))

            voter_roll_id = row[0]

            try:
                csv_content = csv_file.stream.read().decode("utf-8-sig")
                reader = csv.DictReader(io.StringIO(csv_content))

                if reader.fieldnames is None:
                    flash("El archivo CSV está vacío o no tiene cabecera.", "error")
                    return redirect(url_for("upload_voter_roll"))

                normalized_headers = {
                    header.strip().lower()
                    for header in reader.fieldnames
                    if header
                }

                required_headers = {"document_type", "document_number", "full_name"}

                if not required_headers.issubset(normalized_headers):
                    flash(
                        "El CSV debe tener las columnas: document_type, document_number, full_name. La columna email es opcional.",
                        "error"
                    )
                    return redirect(url_for("upload_voter_roll"))

                inserted_count = 0
                duplicate_count = 0
                error_count = 0
                errors = []

                for line_number, row in enumerate(reader, start=2):
                    normalized_row = {
                        key.strip().lower(): (value or "").strip()
                        for key, value in row.items()
                        if key
                    }

                    document_type = normalized_row.get("document_type", "").upper()
                    document_number = normalized_row.get("document_number", "")
                    full_name = normalized_row.get("full_name", "")
                    email = normalized_row.get("email", "")

                    if not document_type or not document_number or not full_name:
                        error_count += 1
                        errors.append(
                            f"Línea {line_number}: faltan document_type, document_number o full_name."
                        )
                        continue

                    cur.execute("""
                        SELECT COUNT(*)
                        FROM voter
                        WHERE voter_roll_id = :voter_roll_id
                          AND UPPER(document_number) = UPPER(:document_number)
                    """, {
                        "voter_roll_id": voter_roll_id,
                        "document_number": document_number,
                    })

                    already_exists = cur.fetchone()[0]

                    if already_exists > 0:
                        duplicate_count += 1
                        continue

                    voter_code = generate_voter_code(cur)

                    cur.execute("""
                        INSERT INTO voter (
                            voter_roll_id,
                            voter_code,
                            document_type,
                            document_number,
                            full_name,
                            email,
                            authentication_method,
                            is_authorized,
                            vote_status
                        ) VALUES (
                            :voter_roll_id,
                            :voter_code,
                            :document_type,
                            :document_number,
                            :full_name,
                            :email,
                            'DOCUMENT',
                            'Y',
                            'PENDING'
                        )
                    """, {
                        "voter_roll_id": voter_roll_id,
                        "voter_code": voter_code,
                        "document_type": document_type,
                        "document_number": document_number,
                        "full_name": full_name,
                        "email": email if email else None,
                    })

                    inserted_count += 1

                conn.commit()

                upload_summary = {
                    "inserted_count": inserted_count,
                    "duplicate_count": duplicate_count,
                    "error_count": error_count,
                    "errors": errors,
                }

                flash("Carga masiva de padrón procesada correctamente.", "success")

            except UnicodeDecodeError:
                conn.rollback()
                flash("No se pudo leer el archivo. Guarde el CSV en formato UTF-8.", "error")
                return redirect(url_for("upload_voter_roll"))

            except Exception as exc:
                conn.rollback()
                flash(f"Error al procesar el CSV: {exc}", "error")
                return redirect(url_for("upload_voter_roll"))

    return render_template(
        "upload_voter_roll.html",
        processes=processes,
        upload_summary=upload_summary,
    )


@app.route("/admin/process-detail")
@admin_required
def process_detail():
    selected_process = request.args.get("process_code")
    process_detail_data = None
    process_stats = None

    with get_connection() as conn:
        cur = conn.cursor()

        cur.execute("""
            SELECT
                process_code,
                process_name
            FROM election_process
            ORDER BY election_process_id DESC
        """)

        processes = fetch_all_dict(cur)

        if selected_process:
            cur.execute("""
                SELECT
                    ep.election_process_id,
                    ep.process_code,
                    ep.process_name,
                    ep.status,
                    ep.start_timestamp,
                    ep.end_timestamp,
                    ep.social_impact_statement,
                    co.legal_name,
                    co.trade_name,
                    co.tax_identifier,
                    co.organization_type,
                    et.type_name,
                    et.voting_modality,
                    et.max_choices_per_vote,
                    et.allow_blank_vote
                FROM election_process ep
                JOIN election_request er
                    ON er.election_request_id = ep.election_request_id
                JOIN client_organization co
                    ON co.client_organization_id = er.client_organization_id
                JOIN election_type et
                    ON et.election_type_id = ep.election_type_id
                WHERE ep.process_code = :process_code
            """, process_code=selected_process)

            row = cur.fetchone()

            if row:
                election_process_id = row[0]

                process_detail_data = {
                    "election_process_id": row[0],
                    "process_code": row[1],
                    "process_name": row[2],
                    "status": row[3],
                    "start_timestamp": row[4],
                    "end_timestamp": row[5],
                    "social_impact_statement": row[6],
                    "legal_name": row[7],
                    "trade_name": row[8],
                    "tax_identifier": row[9],
                    "organization_type": row[10],
                    "type_name": row[11],
                    "voting_modality": row[12],
                    "max_choices_per_vote": row[13],
                    "allow_blank_vote": row[14],
                }

                cur.execute("""
                    SELECT
                        COUNT(DISTINCT v.voter_id) AS total_voters,
                        COUNT(DISTINCT CASE WHEN v.is_authorized = 'Y' THEN v.voter_id END) AS authorized_voters,
                        COUNT(DISTINCT CASE WHEN v.vote_status = 'PENDING' THEN v.voter_id END) AS pending_voters,
                        COUNT(DISTINCT CASE WHEN v.vote_status = 'VOTED' THEN v.voter_id END) AS voted_voters
                    FROM voter_roll vr
                    LEFT JOIN voter v
                        ON v.voter_roll_id = vr.voter_roll_id
                    WHERE vr.election_process_id = :election_process_id
                """, election_process_id=election_process_id)

                voter_stats = cur.fetchone()

                cur.execute("""
                    SELECT COUNT(*)
                    FROM electronic_vote
                    WHERE election_process_id = :election_process_id
                """, election_process_id=election_process_id)

                total_votes = cur.fetchone()[0]

                cur.execute("""
                    SELECT COUNT(*)
                    FROM candidate
                    WHERE election_process_id = :election_process_id
                """, election_process_id=election_process_id)

                total_candidates = cur.fetchone()[0]

                cur.execute("""
                    SELECT COUNT(*)
                    FROM voting_option
                    WHERE election_process_id = :election_process_id
                """, election_process_id=election_process_id)

                total_options = cur.fetchone()[0]

                cur.execute("""
                    SELECT COUNT(*)
                    FROM election_result
                    WHERE election_process_id = :election_process_id
                """, election_process_id=election_process_id)

                total_results = cur.fetchone()[0]

                process_stats = {
                    "total_voters": voter_stats[0],
                    "authorized_voters": voter_stats[1],
                    "pending_voters": voter_stats[2],
                    "voted_voters": voter_stats[3],
                    "total_votes": total_votes,
                    "total_candidates": total_candidates,
                    "total_options": total_options,
                    "total_results": total_results,
                }

    return render_template(
        "process_detail.html",
        processes=processes,
        selected_process=selected_process,
        process_detail=process_detail_data,
        process_stats=process_stats,
    )


if __name__ == "__main__":
    app.run(debug=True)
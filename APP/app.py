import os
import re
from contextlib import contextmanager
from datetime import datetime

import oracledb
from dotenv import load_dotenv
from flask import Flask, render_template, request, redirect, url_for, flash


load_dotenv()

app = Flask(__name__)
app.secret_key = os.getenv("FLASK_SECRET_KEY", "dev_secret_key")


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


@app.route("/")
def index():
    return render_template("index.html")


@app.route("/processes")
def processes():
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


@app.route("/register-voter", methods=["GET", "POST"])
def register_voter():
    with get_connection() as conn:
        cur = conn.cursor()

        if request.method == "POST":
            process_code = request.form.get("process_code")
            voter_code = request.form.get("voter_code")
            document_type = request.form.get("document_type")
            document_number = request.form.get("document_number")
            full_name = request.form.get("full_name")
            email = request.form.get("email")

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
                flash("Votante registrado correctamente.", "success")
                return redirect(url_for("register_voter"))

            except oracledb.DatabaseError as exc:
                conn.rollback()
                flash(f"Error al registrar votante: {exc}", "error")
                return redirect(url_for("register_voter"))

        cur.execute("""
            SELECT process_code, process_name
            FROM election_process
            ORDER BY election_process_id
        """)

        process_rows = fetch_all_dict(cur)

    return render_template("register_voter.html", processes=process_rows)


@app.route("/cast-vote", methods=["GET", "POST"])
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


@app.route("/results")
def results():
    with get_connection() as conn:
        cur = conn.cursor()

        cur.execute("""
            SELECT
                ep.process_code,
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
            ORDER BY ep.process_code, er.result_rank
        """)

        rows = fetch_all_dict(cur)

    return render_template("results.html", results=rows)


@app.route("/audit")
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


@app.route("/admin")
def admin():
    with get_connection() as conn:
        cur = conn.cursor()

        cur.execute("""
            SELECT 'Clientes u organizaciones' AS label, COUNT(*) AS total FROM client_organization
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

        if not status_values and "status" in client_columns:
            cur.execute("""
                SELECT DISTINCT status
                FROM client_organization
                WHERE status IS NOT NULL
                ORDER BY status
            """)
            status_values = [row[0] for row in cur.fetchall()]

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

            if not type_name:
                flash("Debe ingresar el nombre del tipo de elección.", "error")
                return redirect(url_for("create_election_type"))

            if "voting_modality" in election_type_columns and not voting_modality:
                flash("Debe seleccionar la modalidad de votación.", "error")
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

                if "voting_modality" in election_type_columns and "voting_modality" not in insert_columns:
                    flash("La modalidad de votación es obligatoria.", "error")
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
                conn.rollback()
                flash("La cantidad máxima de opciones debe ser numérica.", "error")
                return redirect(url_for("create_election_type"))

            except oracledb.DatabaseError as exc:
                conn.rollback()
                flash(f"Error al crear tipo de elección: {exc}", "error")
                return redirect(url_for("create_election_type"))

        cur.execute("""
            SELECT
                type_code,
                type_name,
                voting_modality,
                max_choices_per_vote,
                is_active
            FROM election_type
            ORDER BY election_type_id DESC
        """)

        election_types = fetch_all_dict(cur)

    return render_template(
        "create_election_type.html",
        election_types=election_types,
        voting_modality_values=voting_modality_values,
        has_voting_modality=("voting_modality" in election_type_columns),
    )


@app.route("/admin/create-process", methods=["GET", "POST"])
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
            process_status = request.form.get("process_status")
            social_impact_statement = request.form.get("social_impact_statement")

            if not client_organization_id or not election_type_id:
                flash("Debe seleccionar organización cliente y tipo de elección.", "error")
                return redirect(url_for("create_process"))

            if not process_name or not start_timestamp_text or not end_timestamp_text:
                flash("Debe completar los datos obligatorios del proceso electoral.", "error")
                return redirect(url_for("create_process"))

            try:
                start_timestamp = datetime.fromisoformat(start_timestamp_text)
                end_timestamp = datetime.fromisoformat(end_timestamp_text)
                estimated_voter_count = int(estimated_voter_count_text or 0)

                if start_timestamp >= end_timestamp:
                    flash("La fecha de inicio debe ser menor que la fecha de cierre.", "error")
                    return redirect(url_for("create_process"))

                process_status_values = get_constraint_values(cur, "CK_ELECTION_PROCESS_STATUS")
                request_status_values = get_constraint_values(cur, "CK_ELECTION_REQUEST_STATUS")
                roll_status_values = get_constraint_values(cur, "CK_VOTER_ROLL_STATUS")

                valid_process_status = choose_status(
                    process_status_values,
                    PROCESS_STATUS_PRIORITY,
                    fallback=process_status
                )

                if process_status in process_status_values:
                    valid_process_status = process_status

                request_status = choose_status(
                    request_status_values,
                    REQUEST_STATUS_PRIORITY,
                    fallback="APPROVED"
                )

                roll_status = choose_status(
                    roll_status_values,
                    ROLL_STATUS_PRIORITY,
                    fallback=None
                )

                if valid_process_status is None:
                    flash("No se pudo determinar un estado válido para el proceso electoral.", "error")
                    return redirect(url_for("create_process"))

                if request_status is None:
                    flash("No se pudo determinar un estado válido para la solicitud electoral.", "error")
                    return redirect(url_for("create_process"))

                if roll_status is None:
                    flash("No se pudo determinar un estado válido para el padrón electoral.", "error")
                    return redirect(url_for("create_process"))

                generated_suffix = datetime.now().strftime("%Y%m%d%H%M%S%f")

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

                election_request_id = int(election_request_id_var.getvalue()[0])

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

                election_process_id = int(election_process_id_var.getvalue()[0])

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
def create_candidate():
    with get_connection() as conn:
        cur = conn.cursor()

        if request.method == "POST":
            process_code = request.form.get("process_code")
            candidate_name = request.form.get("candidate_name")
            candidate_list_name = request.form.get("candidate_list_name")
            profile_summary = request.form.get("profile_summary")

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

                candidate_code = "CAND-APP-" + datetime.now().strftime("%Y%m%d%H%M%S%f")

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
def create_option():
    with get_connection() as conn:
        cur = conn.cursor()

        if request.method == "POST":
            process_code = request.form.get("process_code")
            option_name = request.form.get("option_name")
            option_description = request.form.get("option_description")
            is_blank_option = request.form.get("is_blank_option", "N")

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

                option_code = "OPT-APP-" + datetime.now().strftime("%Y%m%d%H%M%S%f")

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


if __name__ == "__main__":
    app.run(debug=True)
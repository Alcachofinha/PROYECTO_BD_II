export function getFriendlyVoteError(error: unknown): string {
    const text = String(error instanceof Error ? error.message : error).toUpperCase();

    if (text.includes("ORA-00001") || text.includes("UK_EV_PROCESS_VOTER")) {
        return "Ya existe un voto registrado para este identificador en el proceso seleccionado.";
    }

    if (text.includes("ORA-00054") || text.includes("NOWAIT")) {
        return "El voto está siendo procesado en otra sesión. Espere unos segundos e intente verificar su participación.";
    }

    if (text.includes("ORA-01403") || text.includes("NO DATA FOUND")) {
        return "No se encontró información suficiente para procesar el voto. Verifique que esté registrado en el padrón.";
    }

    if (text.includes("ORA-200")) {
        return "No se pudo registrar el voto. Es posible que el identificador no esté habilitado, que el proceso no esté disponible o que ya haya votado.";
    }

    return "No se pudo registrar el voto en este momento. Consulte con el administrador electoral.";
}

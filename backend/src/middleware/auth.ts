import { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";
import { env } from "../config/env";
import { AuthTokenPayload, RoleCode } from "../types/domain";

export function requireAuth(req: Request, res: Response, next: NextFunction): void {
    const header = req.headers.authorization;

    if (!header || !header.startsWith("Bearer ")) {
        res.status(401).json({ error: "Falta el token de autenticación." });
        return;
    }

    const token = header.slice("Bearer ".length);

    try {
        const payload = jwt.verify(token, env.jwtSecret) as AuthTokenPayload;
        req.user = payload;
        next();
    } catch {
        res.status(401).json({ error: "Token inválido o expirado." });
    }
}

export function requireRole(...allowedRoles: RoleCode[]) {
    return (req: Request, res: Response, next: NextFunction): void => {
        if (!req.user) {
            res.status(401).json({ error: "Falta el token de autenticación." });
            return;
        }

        if (!allowedRoles.includes(req.user.roleCode)) {
            res.status(403).json({ error: "No tiene permisos para esta acción." });
            return;
        }

        next();
    };
}

/**
 * PLATFORM_ADMIN ve todo (retorna null = sin filtro).
 * ORG_ADMIN/AUDITOR quedan atados a su propia organización.
 */
export function resolveOrganizationScope(req: Request): number | null {
    if (!req.user) {
        throw new Error("resolveOrganizationScope called without authenticated user");
    }

    if (req.user.roleCode === "PLATFORM_ADMIN") {
        return null;
    }

    if (req.user.clientOrganizationId === null) {
        throw new Error("User has no client_organization_id assigned");
    }

    return req.user.clientOrganizationId;
}

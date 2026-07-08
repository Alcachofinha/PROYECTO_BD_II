import { Router } from "express";
import jwt, { SignOptions } from "jsonwebtoken";
import { withConnection } from "../config/db";
import { env } from "../config/env";
import { requireAuth } from "../middleware/auth";
import { comparePassword } from "../utils/password";
import { AuthTokenPayload, RoleCode } from "../types/domain";

export const authRouter = Router();

interface SystemUserRow {
    SYSTEM_USER_ID: number;
    USERNAME: string;
    PASSWORD_HASH: string;
    FULL_NAME: string;
    EMAIL: string;
    ROLE_CODE: RoleCode;
    CLIENT_ORGANIZATION_ID: number | null;
    USER_STATUS: string;
}

authRouter.post("/login", async (req, res) => {
    const { username, password } = req.body as { username?: string; password?: string };

    if (!username || !password) {
        res.status(400).json({ error: "Usuario y contraseña son obligatorios." });
        return;
    }

    try {
        const user = await withConnection(async (connection) => {
            const result = await connection.execute<SystemUserRow>(
                `SELECT
                    system_user_id,
                    username,
                    password_hash,
                    full_name,
                    email,
                    role_code,
                    client_organization_id,
                    user_status
                FROM system_user
                WHERE username = :username`,
                { username }
            );

            return result.rows?.[0] ?? null;
        });

        if (!user) {
            res.status(401).json({ error: "Usuario o contraseña incorrectos." });
            return;
        }

        if (user.USER_STATUS !== "ACTIVE") {
            res.status(403).json({ error: "La cuenta no está activa. Contacte al administrador de la plataforma." });
            return;
        }

        const passwordMatches = await comparePassword(password, user.PASSWORD_HASH);

        if (!passwordMatches) {
            res.status(401).json({ error: "Usuario o contraseña incorrectos." });
            return;
        }

        const payload: AuthTokenPayload = {
            systemUserId: user.SYSTEM_USER_ID,
            username: user.USERNAME,
            roleCode: user.ROLE_CODE,
            clientOrganizationId: user.CLIENT_ORGANIZATION_ID,
        };

        const token = jwt.sign(payload, env.jwtSecret, {
            expiresIn: env.jwtExpiresIn,
        } as SignOptions);

        res.json({
            token,
            user: {
                fullName: user.FULL_NAME,
                email: user.EMAIL,
                username: user.USERNAME,
                roleCode: user.ROLE_CODE,
                clientOrganizationId: user.CLIENT_ORGANIZATION_ID,
            },
        });
    } catch (error) {
        console.error("Error en login:", error);
        res.status(500).json({ error: "No se pudo procesar el inicio de sesión." });
    }
});

authRouter.get("/me", requireAuth, (req, res) => {
    res.json({ user: req.user });
});

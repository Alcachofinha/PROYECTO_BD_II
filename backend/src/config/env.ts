import { config as loadEnv } from "dotenv";

loadEnv();

function required(name: string, fallback?: string): string {
    const value = process.env[name] ?? fallback;
    if (value === undefined) {
        throw new Error(`Missing required environment variable: ${name}`);
    }
    return value;
}

export const env = {
    dbUser: required("DB_USER", "bd_voting"),
    dbPassword: required("DB_PASSWORD", "change_me"),
    dbHost: required("DB_HOST", "localhost"),
    dbPort: Number(required("DB_PORT", "1521")),
    dbService: required("DB_SERVICE", "FREEPDB1"),

    port: Number(process.env.PORT ?? "4000"),
    jwtSecret: required("JWT_SECRET", "change_me"),
    jwtExpiresIn: process.env.JWT_EXPIRES_IN ?? "8h",
    voterTokenSecret: required("VOTER_TOKEN_SECRET", "change_me"),

    platformAdminUsername: process.env.PLATFORM_ADMIN_USERNAME ?? "platform_admin",
    platformAdminPassword: process.env.PLATFORM_ADMIN_PASSWORD ?? "change_me",
    platformAdminEmail: process.env.PLATFORM_ADMIN_EMAIL ?? "platform_admin@bdvoting.local",
};

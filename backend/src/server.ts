import express from "express";
import cors from "cors";
import { env } from "./config/env";
import { initPool, closePool } from "./config/db";
import { authRouter } from "./routes/auth.routes";
import { publicRouter } from "./routes/public.routes";
import { orgAdminRouter } from "./routes/orgAdmin.routes";
import { platformAdminRouter } from "./routes/platformAdmin.routes";
import { auditorRouter } from "./routes/auditor.routes";

const app = express();

app.use(cors());
app.use(express.json());

app.get("/api/health", (_req, res) => {
    res.json({ status: "ok" });
});

app.use("/api/auth", authRouter);
app.use("/api/public", publicRouter);
app.use("/api/org", orgAdminRouter);
app.use("/api/platform", platformAdminRouter);
app.use("/api/auditor", auditorRouter);

app.use((_req, res) => {
    res.status(404).json({ error: "Ruta no encontrada." });
});

async function main() {
    await initPool();
    app.listen(env.port, () => {
        console.log(`API escuchando en http://localhost:${env.port}`);
    });
}

process.on("SIGINT", async () => {
    await closePool();
    process.exit(0);
});

main().catch((error) => {
    console.error("No se pudo iniciar el servidor:", error);
    process.exit(1);
});

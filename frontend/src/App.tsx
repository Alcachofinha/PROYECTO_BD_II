import { Routes, Route } from "react-router-dom";
import { LandingLayout } from "./layouts/LandingLayout";
import { PublicLayout } from "./layouts/PublicLayout";
import { AuthLayout } from "./layouts/AuthLayout";
import { DashboardLayout } from "./layouts/DashboardLayout";
import { RequireRole } from "./auth/RequireRole";

import { LandingPage } from "./pages/landing/LandingPage";
import { ElectionHomePage } from "./pages/public/ElectionHomePage";
import { VotePage } from "./pages/public/VotePage";
import { VerifyPage } from "./pages/public/VerifyPage";
import { ResultsPage } from "./pages/public/ResultsPage";
import { LoginPage } from "./pages/auth/LoginPage";

import { OrgDashboardPage } from "./pages/org/OrgDashboardPage";
import { OrgRequestsPage } from "./pages/org/OrgRequestsPage";
import { OrgProcessDetailPage } from "./pages/org/OrgProcessDetailPage";

import { PlatformDashboardPage } from "./pages/platform/PlatformDashboardPage";
import { PlatformOrganizationsPage } from "./pages/platform/PlatformOrganizationsPage";
import { PlatformRequestsPage } from "./pages/platform/PlatformRequestsPage";
import { PlatformProcessesPage } from "./pages/platform/PlatformProcessesPage";
import { PlatformAuditPage } from "./pages/platform/PlatformAuditPage";

import { AuditorProcessesPage } from "./pages/auditor/AuditorProcessesPage";
import { AuditorResultsPage } from "./pages/auditor/AuditorResultsPage";
import { AuditorAuditPage } from "./pages/auditor/AuditorAuditPage";

const empresaNavItems = [
    { to: "/empresa", label: "Panel", end: true },
    { to: "/empresa/solicitudes", label: "Solicitudes" },
];

const platformNavItems = [
    { to: "/plataforma", label: "Panel", end: true },
    { to: "/plataforma/organizaciones", label: "Organizaciones" },
    { to: "/plataforma/solicitudes", label: "Solicitudes" },
    { to: "/plataforma/procesos", label: "Procesos" },
    { to: "/plataforma/auditoria", label: "Auditoría" },
];

const auditorNavItems = [
    { to: "/auditor", label: "Procesos", end: true },
    { to: "/auditor/auditoria", label: "Auditoría" },
];

function App() {
    return (
        <Routes>
            <Route element={<LandingLayout />}>
                <Route path="/" element={<LandingPage />} />
            </Route>

            <Route element={<PublicLayout />}>
                <Route path="/procesos/:processCode" element={<ElectionHomePage />} />
                <Route path="/votar/:processCode" element={<VotePage />} />
                <Route path="/verificar/:processCode" element={<VerifyPage />} />
                <Route path="/resultados/:processCode" element={<ResultsPage />} />
            </Route>

            <Route element={<AuthLayout />}>
                <Route path="/login" element={<LoginPage />} />
            </Route>

            <Route element={<RequireRole roles={["ORG_ADMIN"]} />}>
                <Route element={<DashboardLayout title="Mi organización" navItems={empresaNavItems} />}>
                    <Route path="/empresa" element={<OrgDashboardPage />} />
                    <Route path="/empresa/solicitudes" element={<OrgRequestsPage />} />
                    <Route path="/empresa/procesos/:processCode" element={<OrgProcessDetailPage />} />
                </Route>
            </Route>

            <Route element={<RequireRole roles={["PLATFORM_ADMIN"]} />}>
                <Route element={<DashboardLayout title="Plataforma" navItems={platformNavItems} />}>
                    <Route path="/plataforma" element={<PlatformDashboardPage />} />
                    <Route path="/plataforma/organizaciones" element={<PlatformOrganizationsPage />} />
                    <Route path="/plataforma/solicitudes" element={<PlatformRequestsPage />} />
                    <Route path="/plataforma/procesos" element={<PlatformProcessesPage />} />
                    <Route path="/plataforma/auditoria" element={<PlatformAuditPage />} />
                </Route>
            </Route>

            <Route element={<RequireRole roles={["AUDITOR"]} />}>
                <Route element={<DashboardLayout title="Auditoría" navItems={auditorNavItems} />}>
                    <Route path="/auditor" element={<AuditorProcessesPage />} />
                    <Route path="/auditor/procesos/:processCode" element={<AuditorResultsPage />} />
                    <Route path="/auditor/auditoria" element={<AuditorAuditPage />} />
                </Route>
            </Route>
        </Routes>
    );
}

export default App;

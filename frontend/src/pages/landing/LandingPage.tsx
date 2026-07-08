import { Link } from "react-router-dom";
import { SealMark } from "../../components/SealMark";

const AUDIENCES = ["Universidades", "Colegios", "Municipalidades", "Empresas", "Asociaciones y gremios"];

const STEPS = [
    {
        title: "La organización contrata el servicio",
        body: "La plataforma habilita la cuenta de la organización y a su administrador. No hay alta autoservicio: cada cliente se incorpora de forma controlada.",
    },
    {
        title: "El administrador arma el proceso",
        body: "Se define el tipo de elección, los candidatos u opciones, y se carga el padrón de votantes habilitados.",
    },
    {
        title: "La plataforma aprueba la solicitud",
        body: "Todo proceso electoral requiere aprobación antes de quedar activo — ninguna organización lo activa por sí sola.",
    },
    {
        title: "Los votantes emiten su voto",
        body: "Cada votante recibe un token de acceso de su organización y vota con su documento de identidad, sin crear una cuenta.",
    },
    {
        title: "Resultados y auditoría",
        body: "Los resultados se consolidan al cierre del proceso y cada operación queda en un rastro de auditoría, sin exponer el sentido del voto de nadie.",
    },
];

export function LandingPage() {
    return (
        <div className="landing">
            <section className="landing-hero">
                <span className="landing-hero-seal"><SealMark size={40} /></span>
                <h1>Votación electrónica con el respaldo de una base de datos institucional</h1>
                <p className="page-subtitle landing-hero-subtitle">
                    Plataforma multicliente para gestionar procesos electorales de universidades, colegios,
                    municipalidades, empresas y asociaciones — con la integridad del voto y la prevención
                    de voto duplicado garantizadas por la base de datos, no por la aplicación.
                </p>
                <div className="landing-cta-row">
                    <Link to="/login" className="btn">Acceso para organizaciones</Link>
                    <a href="#como-funciona" className="btn btn-secondary">Cómo funciona</a>
                </div>
            </section>

            <section className="landing-section">
                <h2>Para quién es</h2>
                <div className="landing-audiences">
                    {AUDIENCES.map((audience) => (
                        <span key={audience} className="badge badge-neutral landing-audience">
                            {audience}
                        </span>
                    ))}
                </div>
            </section>

            <section className="landing-section" id="como-funciona">
                <h2>Cómo funciona</h2>
                <ol className="landing-steps">
                    {STEPS.map((step, index) => (
                        <li key={step.title} className="landing-step">
                            <span className="landing-step-number mono">{String(index + 1).padStart(2, "0")}</span>
                            <div>
                                <h3>{step.title}</h3>
                                <p>{step.body}</p>
                            </div>
                        </li>
                    ))}
                </ol>
            </section>

            <section className="landing-section landing-closing">
                <h2>¿Es usted votante?</h2>
                <p className="page-subtitle">
                    Cada proceso electoral tiene su propio enlace de acceso, compartido directamente por la
                    organización que lo convoca (correo, cartel o código QR). No existe un listado público de
                    procesos: use el enlace que le entregaron para votar, verificar su participación o ver
                    resultados.
                </p>
            </section>
        </div>
    );
}

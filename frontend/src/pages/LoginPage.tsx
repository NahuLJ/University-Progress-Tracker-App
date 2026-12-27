import { LoginForm } from '../components/auth/LoginForm';

export function LoginPage() {
    return (
        <div>
            <h1 className="type-page-title">Iniciar sesión</h1>
            <p className="type-body mt-1.5 max-w-prose text-text-muted">
                Entrá para seguir tu avance académico y tus planificaciones de cuatrimestres.
            </p>
            <div className="mt-8">
                <LoginForm />
            </div>
        </div>
    );
}

export default LoginPage;

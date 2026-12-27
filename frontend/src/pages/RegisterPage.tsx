import { RegisterForm } from '../components/auth/RegisterForm';

export function RegisterPage() {
    return (
        <div>
            <h1 className="type-page-title">Crear cuenta</h1>
            <p className="type-body mt-1.5 max-w-prose text-text-muted">
                Empezá a organizar tu plan, tus correlativas, tus planificaciones de cuatrimestres
                y tus créditos.
            </p>
            <div className="mt-8">
                <RegisterForm />
            </div>
        </div>
    );
}

export default RegisterPage;

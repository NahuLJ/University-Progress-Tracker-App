import { Link } from 'react-router-dom';

export function NotFoundPage() {
    return (
        <div className="min-h-screen flex items-center justify-center px-4">
            <div className="text-center space-y-4">
                <p className="text-6xl font-bold text-text-default font-mono">404</p>
                <h1 className="text-lg font-semibold text-text-default">Página no encontrada</h1>
                <p className="text-text-muted">
                    La página que buscás no existe o fue movida.
                </p>
                <Link to="/dashboard" className="btn-primary">
                    Volver al inicio
                </Link>
            </div>
        </div>
    );
}

export default NotFoundPage;

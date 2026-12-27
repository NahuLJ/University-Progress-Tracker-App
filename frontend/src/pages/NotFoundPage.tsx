import { Link } from 'react-router-dom';
import { Button } from '../components/ui/Button';

export function NotFoundPage() {
    return (
        <div className="flex min-h-[calc(100dvh-8rem)] items-center justify-center px-4">
            <div className="text-center space-y-4">
                <p className="text-6xl font-bold text-text-default font-mono">404</p>
                <h1 className="type-page-title">Página no encontrada</h1>
                <p className="text-text-muted">
                    La página que buscás no existe o fue movida.
                </p>
                <Link to="/dashboard">
                    <Button size="sm">Volver al inicio</Button>
                </Link>
            </div>
        </div>
    );
}

export default NotFoundPage;

import { ButtonLink } from '../components/ui/ButtonLink';
import { PageReveal } from '../components/motion/PageReveal';

export function NotFoundPage() {
    return (
        <PageReveal className="flex min-h-[calc(100dvh-8rem)] items-center justify-center px-4">
            <div className="text-center space-y-4">
                <p className="text-6xl font-bold text-text-default font-mono">404</p>
                <h1 className="type-page-title">Página no encontrada</h1>
                <p className="text-text-muted">
                    La página que buscás no existe o fue movida.
                </p>
                <div className="flex flex-col justify-center gap-2 sm:flex-row">
                    <ButtonLink to="/dashboard" size="sm">
                        Volver al dashboard
                    </ButtonLink>
                    <ButtonLink to="/carreras" variant="outline" size="sm">
                        Ver mis carreras
                    </ButtonLink>
                </div>
            </div>
        </PageReveal>
    );
}

export default NotFoundPage;

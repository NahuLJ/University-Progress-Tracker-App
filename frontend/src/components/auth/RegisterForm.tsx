import { useRegisterForm } from '../../hooks/useAuthForm';
import { Input } from '../ui/Input';
import { PasswordInput } from '../ui/PasswordInput';
import { Button } from '../ui/Button';
import { Alert } from '../ui/Alert';
import { calcularFortaleza } from '../../utils/fortaleza';

export function RegisterForm() {
    const { form, mutation } = useRegisterForm();
    const { register, handleSubmit, watch, formState: { errors } } = form;

    const passwordValue = watch('password') || '';
    const fortaleza = calcularFortaleza(passwordValue);
    const nivelFortaleza =
        fortaleza >= 80 ? { label: 'Fuerte', color: 'bg-status-success', text: 'text-status-success' }
        : fortaleza >= 60 ? { label: 'Buena', color: 'bg-accent-primary', text: 'text-accent-primary' }
        : fortaleza >= 40 ? { label: 'Media', color: 'bg-status-warning', text: 'text-status-warning' }
        : { label: 'Débil', color: 'bg-status-danger', text: 'text-status-danger' };

    return (
        <form onSubmit={handleSubmit((data) => mutation.mutate(data))} noValidate className="space-y-4">
            {errors.root && (
                <Alert variant="error">{errors.root.message}</Alert>
            )}

            <Input
                label="Nombre completo"
                autoComplete="name"
                placeholder="Juan Pérez"
                error={errors.nombre?.message}
                {...register('nombre')}
            />

            <Input
                label="Email"
                type="email"
                autoComplete="email"
                inputMode="email"
                spellCheck={false}
                placeholder="tu@email.com"
                error={errors.email?.message}
                {...register('email')}
            />

            <PasswordInput
                label="Contraseña"
                autoComplete="new-password"
                placeholder="••••••••"
                error={errors.password?.message}
                {...register('password')}
            />

            {passwordValue && (
                <div className="space-y-1">
                    <div
                        className="h-2 w-full bg-bg-surface-secondary rounded-full overflow-hidden"
                        role="progressbar"
                        aria-label="Fortaleza de la contraseña"
                        aria-valuemin={0}
                        aria-valuemax={100}
                        aria-valuenow={fortaleza}
                    >
                        <div
                            className={`h-full transition-[width] ${nivelFortaleza.color}`}
                            style={{ width: `${fortaleza}%` }}
                        />
                    </div>
                    <p className={`text-xs ${nivelFortaleza.text}`} aria-live="polite">
                        Fortaleza: {nivelFortaleza.label}
                    </p>
                </div>
            )}

            <PasswordInput
                label="Confirmar contraseña"
                autoComplete="new-password"
                placeholder="••••••••"
                error={errors.confirmarPassword?.message}
                {...register('confirmarPassword')}
            />

            <Button type="submit" loading={mutation.isPending} className="w-full">
                Crear Cuenta
            </Button>

            <p className="text-center text-sm text-text-muted">
                ¿Ya tenés cuenta?{' '}
                <a href="/login" className="text-accent-primary hover:underline">Iniciá sesión</a>
            </p>
        </form>
    );
}

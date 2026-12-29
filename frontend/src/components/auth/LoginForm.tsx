import { Link } from 'react-router-dom';
import { useLoginForm } from '../../hooks/useAuthForm';
import { Input } from '../ui/Input';
import { PasswordInput } from '../ui/PasswordInput';
import { Button } from '../ui/Button';
import { Alert } from '../ui/Alert';

export function LoginForm() {
    const { form, mutation } = useLoginForm();
    const { register, handleSubmit, formState: { errors } } = form;

    return (
        <form onSubmit={handleSubmit((data) => mutation.mutate(data))} noValidate className="space-y-4">
            {errors.root && (
                <Alert variant="error">{errors.root.message}</Alert>
            )}

            <Input
                id="login-email"
                label="Email"
                type="email"
                autoComplete="email"
                inputMode="email"
                spellCheck={false}
                placeholder="tu@email.com…"
                autoFocus
                error={errors.email?.message}
                {...register('email')}
            />

            <PasswordInput
                id="login-password"
                label="Contraseña"
                autoComplete="current-password"
                placeholder="••••••••…"
                error={errors.password?.message}
                {...register('password')}
            />

            <Button type="submit" size="lg" loading={mutation.isPending} className="w-full">
                Iniciar sesión
            </Button>

            <p className="text-center text-sm text-text-muted">
                ¿No tenés cuenta?{' '}
                <Link
                    to="/registro"
                    className="font-medium text-accent-text underline-offset-2 hover:underline"
                >
                    Registrate
                </Link>
            </p>
        </form>
    );
}

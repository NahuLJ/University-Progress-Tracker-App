import { useCallback, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { cn } from '../../utils/cn';
import { FieldError } from './FieldError';
import { useFieldErrorShake } from '../../hooks/useFieldErrorShake';

interface PasswordInputProps extends React.InputHTMLAttributes<HTMLInputElement> {
    label?: string;
    error?: string;
    helperText?: string;
}

export function PasswordInput({ label, error, helperText, className, id, autoComplete = 'current-password', ...props }: PasswordInputProps) {
    const [showPassword, setShowPassword] = useState(false);
    const inputId = id || label?.toLowerCase().replace(/\s+/g, '-');
    const inputRef = useRef<HTMLInputElement>(null);
    const forwardedRef = (props as { ref?: React.Ref<HTMLInputElement> }).ref;
    const setInputRef = useCallback(
        (node: HTMLInputElement | null) => {
            inputRef.current = node;
            if (typeof forwardedRef === 'function') forwardedRef(node);
            else if (forwardedRef) {
                (forwardedRef as React.MutableRefObject<HTMLInputElement | null>).current = node;
            }
        },
        [forwardedRef],
    );
    const shakeControls = useFieldErrorShake(error, inputRef);

    return (
        <div className="w-full">
            {label && (
                <label htmlFor={inputId} className="block mb-1">
                    {label}
                </label>
            )}
            <motion.div animate={shakeControls}>
                <div className="relative">
                    <input
                        id={inputId}
                        type={showPassword ? 'text' : 'password'}
                        autoComplete={autoComplete}
                        className={cn(
                            'min-h-11 w-full px-3 py-2 text-sm rounded-control bg-bg-surface-secondary border border-hairline text-text-default placeholder:text-text-muted/50 transition-colors duration-150',
                            'focus-visible:ring-2 focus-visible:ring-accent-text focus-visible:ring-offset-2 focus-visible:ring-offset-bg-page',
                            'disabled:bg-bg-surface-secondary disabled:text-text-muted disabled:cursor-not-allowed',
                            'pr-12',
                            error ? 'border-status-danger/70 focus:border-status-danger focus-visible:ring-status-danger/40' : '',
                            className,
                        )}
                        aria-invalid={error ? 'true' : 'false'}
                        aria-describedby={error ? `${inputId}-error` : helperText ? `${inputId}-helper` : undefined}
                        {...props}
                        ref={setInputRef}
                    />
                    <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-0.5 top-1/2 inline-flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-control text-text-muted transition-colors hover:text-text-default focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-text"
                        aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                        aria-pressed={showPassword}
                    >
                        {showPassword ? (
                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" />
                            </svg>
                        ) : (
                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                            </svg>
                        )}
                    </button>
                </div>
            </motion.div>
            <FieldError id={`${inputId}-error`} message={error} />
            {helperText && !error && (
                <p id={`${inputId}-helper`} className="mt-1 text-xs text-text-muted">
                    {helperText}
                </p>
            )}
        </div>
    );
}

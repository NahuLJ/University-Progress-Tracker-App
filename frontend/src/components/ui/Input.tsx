import { useCallback, useRef } from 'react';
import { motion } from 'motion/react';
import { cn } from '../../utils/cn';
import { FieldError } from './FieldError';
import { useFieldErrorShake } from '../../hooks/useFieldErrorShake';

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
    label?: string;
    error?: string;
    helperText?: string;
    textarea?: boolean;
}

export function Input({ label, error, helperText, className, id, textarea, ...props }: InputProps) {
    const inputId = id || label?.toLowerCase().replace(/\s+/g, '-');
    const controlRef = useRef<HTMLInputElement | HTMLTextAreaElement>(null);
    const forwardedRef = (props as { ref?: React.Ref<HTMLInputElement | HTMLTextAreaElement> }).ref;
    const setControlRef = useCallback(
        (node: HTMLInputElement | HTMLTextAreaElement | null) => {
            controlRef.current = node;
            if (typeof forwardedRef === 'function') forwardedRef(node);
            else if (forwardedRef) {
                (forwardedRef as React.MutableRefObject<HTMLInputElement | HTMLTextAreaElement | null>).current =
                    node;
            }
        },
        [forwardedRef],
    );
    const shakeControls = useFieldErrorShake(error, controlRef);

    const baseInputClass = cn(
        'min-h-11 w-full px-3 py-2 text-sm rounded-control bg-bg-surface-secondary border border-hairline text-text-default placeholder:text-text-muted/50 transition-colors duration-150',
        'focus-visible:ring-2 focus-visible:ring-accent-text focus-visible:ring-offset-2 focus-visible:ring-offset-bg-page focus:border-accent-primary',
        'disabled:bg-bg-surface-secondary disabled:text-text-muted disabled:cursor-not-allowed',
        error ? 'border-status-danger/70 focus:border-status-danger focus-visible:ring-status-danger/40' : '',
    );

    return (
        <div className="w-full">
            {label && (
                <label htmlFor={inputId} className="block mb-1">
                    {label}
                </label>
            )}
            <motion.div animate={shakeControls} className="w-full">
                {textarea ? (
                    <textarea
                        {...(props as any)}
                        ref={setControlRef}
                        id={inputId}
                        className={cn(
                            baseInputClass,
                            'resize-none overflow-hidden',
                            className,
                        )}
                        aria-invalid={error ? true : false}
                        aria-describedby={error ? `${inputId}-error` : helperText ? `${inputId}-helper` : undefined}
                        onInput={(e) => {
                            const target = e.currentTarget;
                            target.style.height = 'auto';
                            target.style.height = target.scrollHeight + 'px';
                        }}
                    />
                ) : (
                    <input
                        id={inputId}
                        className={cn(baseInputClass, className)}
                        aria-invalid={error ? true : false}
                        aria-describedby={error ? `${inputId}-error` : helperText ? `${inputId}-helper` : undefined}
                        {...props}
                        ref={setControlRef}
                    />
                )}
            </motion.div>
            <FieldError id={`${inputId}-error`} message={error} />
            {helperText && !error && (
                <p id={`${inputId}-helper`} className="mt-1 text-xs text-text-muted">
                    {helperText}
                </p>
            )}
            {props.maxLength && !error && (
                <p className="mt-1 text-xs text-text-muted text-right">
                    Límite: {props.maxLength} caracteres
                </p>
            )}
        </div>
    );
}

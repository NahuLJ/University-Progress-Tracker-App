import React, { forwardRef, useState, useRef, useEffect, useLayoutEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'motion/react';
import { cn } from '../../utils/cn';
import { MOTION_DURATION, MOTION_EASE, MOTION_SPRING } from '../../lib/motion';
import { FieldError } from './FieldError';
import { useFieldErrorShake } from '../../hooks/useFieldErrorShake';

interface SelectProps extends Omit<React.SelectHTMLAttributes<HTMLSelectElement>, 'size'> {
    label?: string;
    error?: string;
    placeholder?: string;
}

interface OptionProps {
    value: string;
    children: React.ReactNode;
    disabled?: boolean;
}

function getChildrenText(children: React.ReactNode): string {
    return React.Children.toArray(children)
        .map((child) => {
            if (typeof child === 'string' || typeof child === 'number') {
                return String(child);
            }
            if (React.isValidElement(child)) {
                return getChildrenText((child as any).props.children);
            }
            return '';
        })
        .join('');
}

function parseOptions(children: React.ReactNode): { value: string; label: string; disabled: boolean }[] {
    return React.Children.toArray(children).filter(
        (child): child is React.ReactElement<OptionProps> =>
            React.isValidElement(child) && child.type === 'option',
    ).map((option) => ({
        value: String(option.props.value ?? ''),
        label: getChildrenText(option.props.children),
        disabled: option.props.disabled ?? false,
    }));
}

export const Select = forwardRef<HTMLSelectElement, SelectProps>(
    (
        {
            className,
            label,
            error,
            placeholder,
            id,
            children,
            value,
            onChange,
            disabled,
            'aria-label': ariaLabel,
            'aria-describedby': ariaDescribedBy,
        },
        ref,
    ) => {
        const selectId = id || label?.toLowerCase().replace(/\s+/g, '-');
        const listboxId = `${selectId}-listbox`;
        const [open, setOpen] = useState(false);
        const [activeIndex, setActiveIndex] = useState(-1);
        const [posicion, setPosicion] = useState<{
            left: number;
            top?: number;
            bottom?: number;
            width: number;
        } | null>(null);
        const containerRef = useRef<HTMLDivElement>(null);
        const listboxRef = useRef<HTMLDivElement>(null);
        const buttonRef = useRef<HTMLButtonElement>(null);
        const shakeControls = useFieldErrorShake(error, buttonRef);

        const options = parseOptions(children);
        const selectedIndex = options.findIndex((o) => o.value === String(value));
        const selectedOption = selectedIndex >= 0 ? options[selectedIndex] : undefined;
        const displayText = selectedOption ? selectedOption.label : (placeholder || '');

        const firstEnabledIndex = options.findIndex((o) => !o.disabled);
        const lastEnabledIndex = (() => {
            for (let i = options.length - 1; i >= 0; i--) {
                if (!options[i].disabled) return i;
            }
            return -1;
        })();

        const findEnabled = (from: number, dir: 1 | -1): number => {
            if (options.length === 0) return -1;
            let idx = from;
            for (let step = 0; step < options.length; step++) {
                idx = (idx + dir + options.length) % options.length;
                if (!options[idx].disabled) return idx;
            }
            return -1;
        };

        const optionsCount = options.length;
        const actualizarPosicion = useCallback(() => {
            const trigger = buttonRef.current;
            if (!trigger) return;
            const rect = trigger.getBoundingClientRect();
            const listbox = listboxRef.current;
            const listHeight = listbox
                ? listbox.offsetHeight
                : Math.min(optionsCount * 36 + 2, 192);
            const gap = 4;
            const spaceBelow = window.innerHeight - rect.bottom - gap;
            const spaceAbove = rect.top - gap;
            const openUp = spaceBelow < listHeight && spaceAbove > spaceBelow;
            const maxLeft = Math.max(4, window.innerWidth - rect.width - 4);
            const left = Math.min(Math.max(4, rect.left), maxLeft);
            if (openUp) {
                setPosicion({
                    left,
                    bottom: window.innerHeight - rect.top + gap,
                    width: rect.width,
                });
            } else {
                setPosicion({
                    left,
                    top: rect.bottom + gap,
                    width: rect.width,
                });
            }
            // optionsCount define la altura estimada cuando el listbox aún no está montado.
        }, [optionsCount]);

        useEffect(() => {
            const handleClick = (e: MouseEvent) => {
                const objetivo = e.target as Node;
                if (
                    containerRef.current &&
                    !containerRef.current.contains(objetivo) &&
                    !listboxRef.current?.contains(objetivo)
                ) {
                    setOpen(false);
                }
            };
            document.addEventListener('mousedown', handleClick);
            return () => document.removeEventListener('mousedown', handleClick);
        }, []);

        useLayoutEffect(() => {
            if (!open) return;
            actualizarPosicion();
            const handleReposition = () => actualizarPosicion();
            window.addEventListener('resize', handleReposition);
            window.addEventListener('scroll', handleReposition, true);
            return () => {
                window.removeEventListener('resize', handleReposition);
                window.removeEventListener('scroll', handleReposition, true);
            };
        }, [open, actualizarPosicion]);

        useEffect(() => {
            if (!open) return;
            // En captura sobre window para cerrar solo el listbox y no el Modal que lo contiene.
            const handleEscape = (e: KeyboardEvent) => {
                if (e.key === 'Escape') {
                    e.preventDefault();
                    e.stopPropagation();
                    setOpen(false);
                    buttonRef.current?.focus();
                }
            };
            window.addEventListener('keydown', handleEscape, true);
            return () => window.removeEventListener('keydown', handleEscape, true);
        }, [open]);

        // AnimatePresence congela las props del hijo que sale; aplicar inert/pointer-events al DOM garantiza que el listbox saliente no capture foco ni clics.
        useLayoutEffect(() => {
            const listbox = listboxRef.current;
            if (!listbox) return;
            if (open) {
                listbox.style.pointerEvents = '';
                listbox.removeAttribute('inert');
            } else {
                listbox.style.pointerEvents = 'none';
                listbox.setAttribute('inert', '');
            }
        }, [open]);

        const openListbox = () => {
            if (disabled) return;
            setActiveIndex(
                selectedIndex >= 0 && !options[selectedIndex]?.disabled ? selectedIndex : firstEnabledIndex,
            );
            setOpen(true);
        };

        const handleSelect = (optionValue: string) => {
            onChange?.({ target: { value: optionValue } } as React.ChangeEvent<HTMLSelectElement>);
            setOpen(false);
            buttonRef.current?.focus();
        };

        const handleButtonKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>) => {
            if (disabled) return;
            if (e.key === 'ArrowDown') {
                e.preventDefault();
                if (!open) openListbox();
                else setActiveIndex((i) => findEnabled(i, 1));
            } else if (e.key === 'ArrowUp') {
                e.preventDefault();
                if (!open) openListbox();
                else setActiveIndex((i) => findEnabled(i, -1));
            } else if (e.key === 'Home' && open) {
                e.preventDefault();
                setActiveIndex(firstEnabledIndex);
            } else if (e.key === 'End' && open) {
                e.preventDefault();
                setActiveIndex(lastEnabledIndex);
            } else if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                if (!open) {
                    openListbox();
                } else if (activeIndex >= 0 && options[activeIndex] && !options[activeIndex].disabled) {
                    handleSelect(options[activeIndex].value);
                }
            } else if (e.key === 'Escape' && open) {
                e.preventDefault();
                setOpen(false);
            } else if (e.key === 'Tab') {
                setOpen(false);
            }
        };

        return (
            <div ref={containerRef} className="space-y-1 relative">
                {label && (
                    <label htmlFor={selectId} className="block">
                        {label}
                    </label>
                )}
                <motion.div animate={shakeControls} className="w-full">
                    <button
                        type="button"
                        id={selectId}
                        ref={(node) => {
                            buttonRef.current = node;
                            if (typeof ref === 'function') {
                                ref(node as unknown as HTMLSelectElement);
                            } else if (ref) {
                                (ref as React.MutableRefObject<HTMLSelectElement | null>).current =
                                    node as unknown as HTMLSelectElement;
                            }
                        }}
                        role="combobox"
                        className={cn(
                            'w-full px-3 py-2 text-sm rounded-md bg-bg-surface-secondary border border-hairline text-text-default transition-colors duration-150 flex items-center justify-between',
                            'focus-visible:ring-2 focus-visible:ring-accent-text focus-visible:ring-offset-2 focus-visible:ring-offset-bg-page',
                            error ? 'border-status-danger/70 focus:border-status-danger focus-visible:ring-status-danger/40' : '',
                            disabled && 'opacity-50 cursor-not-allowed',
                            className,
                        )}
                        onClick={() => {
                            if (disabled) return;
                            if (open) setOpen(false);
                            else openListbox();
                        }}
                        onKeyDown={handleButtonKeyDown}
                        disabled={disabled}
                        aria-haspopup="listbox"
                        aria-expanded={open}
                        aria-controls={listboxId}
                        aria-activedescendant={open && activeIndex >= 0 ? `${selectId}-opt-${activeIndex}` : undefined}
                        aria-label={!label ? (ariaLabel || 'Seleccionar opción') : undefined}
                        aria-invalid={error ? true : undefined}
                        aria-describedby={error ? `${selectId}-error` : ariaDescribedBy}
                    >
                        <span className="truncate">{displayText}</span>
                        <motion.svg
                            className="w-4 h-4 text-text-muted flex-shrink-0 ml-2"
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                            aria-hidden="true"
                            animate={{ rotate: open ? 180 : 0 }}
                            transition={MOTION_SPRING}
                        >
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                        </motion.svg>
                    </button>
                </motion.div>
                {createPortal(
                    <AnimatePresence>
                        {open && (
                            <motion.div
                                ref={listboxRef}
                                id={listboxId}
                                role="listbox"
                                aria-label={label || ariaLabel || 'Opciones'}
                                initial={{ opacity: 0, y: -4, scale: 0.98 }}
                                animate={{ opacity: 1, y: 0, scale: 1 }}
                                exit={{ opacity: 0, y: -4, scale: 0.98 }}
                                transition={{ duration: MOTION_DURATION.fast, ease: MOTION_EASE }}
                                style={{
                                    left: posicion?.left ?? 0,
                                    ...(posicion?.bottom !== undefined
                                        ? { bottom: posicion.bottom }
                                        : { top: posicion?.top ?? 0 }),
                                    width: posicion?.width,
                                    transformOrigin: posicion?.bottom !== undefined ? 'bottom' : 'top',
                                }}
                                className="fixed z-[70] bg-bg-surface border border-hairline rounded-md max-h-48 overflow-y-auto shadow-lg shadow-black/20"
                            >
                                {options.map((option, index) => (
                                    <button
                                        key={option.value + index}
                                        type="button"
                                        id={`${selectId}-opt-${index}`}
                                        role="option"
                                        tabIndex={-1}
                                        aria-selected={option.value === String(value)}
                                        aria-disabled={option.disabled || undefined}
                                        className={cn(
                                            'block w-full px-3 py-2 text-left text-sm cursor-pointer transition-colors',
                                            index === activeIndex && 'bg-bg-surface-secondary',
                                            option.value === String(value)
                                                ? 'bg-accent-primary/10 text-accent-text'
                                                : 'text-text-default',
                                            option.disabled && 'opacity-40 cursor-not-allowed',
                                        )}
                                        onMouseEnter={() => !option.disabled && setActiveIndex(index)}
                                        onMouseDown={(e) => e.preventDefault()}
                                        onClick={() => !option.disabled && handleSelect(option.value)}
                                    >
                                        {option.label}
                                    </button>
                                ))}
                            </motion.div>
                        )}
                    </AnimatePresence>,
                    document.body,
                )}
                <FieldError id={`${selectId}-error`} message={error} className="mt-0" />
            </div>
        );
    },
);

Select.displayName = 'Select';

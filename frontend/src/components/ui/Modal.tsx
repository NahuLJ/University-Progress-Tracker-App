import { createPortal } from 'react-dom';
import { useEffect, useId, useRef } from 'react';
import { cn } from '../../utils/cn';

interface ModalProps {
    isOpen: boolean;
    onClose: () => void;
    title: string;
    children: React.ReactNode;
    size?: 'sm' | 'md' | 'lg' | 'xl';
    className?: string;
}

const FOCUSABLE_SELECTOR = [
    'a[href]',
    'button:not([disabled])',
    'input:not([disabled])',
    'select:not([disabled])',
    'textarea:not([disabled])',
    '[tabindex]:not([tabindex="-1"])',
].join(',');

const openModalIds: string[] = [];
let savedScrollState: {
    htmlOverflow: string;
    bodyOverflow: string;
    bodyPaddingRight: string;
    scrollX: number;
    scrollY: number;
} | null = null;

function getFocusableElements(root: HTMLElement): HTMLElement[] {
    return Array.from(root.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)).filter(
        (element) => element.getClientRects().length > 0 && element.getAttribute('aria-hidden') !== 'true',
    );
}

function lockPageScroll() {
    if (savedScrollState) return;

    const scrollbarWidth = Math.max(0, window.innerWidth - document.documentElement.clientWidth);
    savedScrollState = {
        htmlOverflow: document.documentElement.style.overflow,
        bodyOverflow: document.body.style.overflow,
        bodyPaddingRight: document.body.style.paddingRight,
        scrollX: window.scrollX,
        scrollY: window.scrollY,
    };

    document.documentElement.style.overflow = 'hidden';
    document.body.style.overflow = 'hidden';
    if (scrollbarWidth > 0) {
        const currentPadding = parseFloat(window.getComputedStyle(document.body).paddingRight) || 0;
        document.body.style.paddingRight = `${currentPadding + scrollbarWidth}px`;
    }
}

function unlockPageScroll() {
    if (!savedScrollState) return;

    const state = savedScrollState;
    savedScrollState = null;
    document.documentElement.style.overflow = state.htmlOverflow;
    document.body.style.overflow = state.bodyOverflow;
    document.body.style.paddingRight = state.bodyPaddingRight;
    window.scrollTo(state.scrollX, state.scrollY);
}

function registerOpenModal(id: string) {
    if (!openModalIds.includes(id)) {
        openModalIds.push(id);
    }
    if (openModalIds.length === 1) {
        lockPageScroll();
    }
}

function unregisterOpenModal(id: string) {
    const index = openModalIds.indexOf(id);
    if (index !== -1) {
        openModalIds.splice(index, 1);
    }
    if (openModalIds.length === 0) {
        unlockPageScroll();
    }
}

export function Modal({ isOpen, onClose, title, children, size = 'md', className }: ModalProps) {
    const titleId = useId();
    const dialogRef = useRef<HTMLDivElement>(null);
    const onCloseRef = useRef(onClose);

    useEffect(() => {
        onCloseRef.current = onClose;
    }, [onClose]);

    useEffect(() => {
        if (!isOpen) return;

        const dialog = dialogRef.current;
        if (!dialog) return;

        const previouslyFocused =
            document.activeElement instanceof HTMLElement ? document.activeElement : null;

        registerOpenModal(titleId);

        if (!dialog.contains(document.activeElement)) {
            const body = dialog.querySelector<HTMLElement>('[data-modal-body]');
            const firstBodyFocusable = body ? getFocusableElements(body)[0] : undefined;
            const target = firstBodyFocusable ?? dialog;
            target.focus({ preventScroll: true });
        }

        const handleKeyDown = (event: KeyboardEvent) => {
            if (openModalIds[openModalIds.length - 1] !== titleId) return;

            if (event.key === 'Escape') {
                event.preventDefault();
                event.stopPropagation();
                onCloseRef.current();
                return;
            }

            if (event.key !== 'Tab') return;

            const focusableElements = getFocusableElements(dialog);
            if (focusableElements.length === 0) {
                event.preventDefault();
                dialog.focus({ preventScroll: true });
                return;
            }

            const firstFocusable = focusableElements[0];
            const lastFocusable = focusableElements[focusableElements.length - 1];
            const activeElement = document.activeElement;

            if (activeElement === dialog || !dialog.contains(activeElement)) {
                event.preventDefault();
                (event.shiftKey ? lastFocusable : firstFocusable).focus();
                return;
            }

            if (event.shiftKey && activeElement === firstFocusable) {
                event.preventDefault();
                lastFocusable.focus();
            } else if (!event.shiftKey && activeElement === lastFocusable) {
                event.preventDefault();
                firstFocusable.focus();
            }
        };

        document.addEventListener('keydown', handleKeyDown, true);

        return () => {
            document.removeEventListener('keydown', handleKeyDown, true);
            unregisterOpenModal(titleId);
            if (previouslyFocused && document.contains(previouslyFocused)) {
                previouslyFocused.focus({ preventScroll: true });
            }
        };
    }, [isOpen, titleId]);

    if (!isOpen) return null;

    const sizes = {
        sm: 'sm:max-w-md',
        md: 'sm:max-w-lg',
        lg: 'sm:max-w-2xl',
        xl: 'sm:max-w-4xl',
    };

    return createPortal(
        <div className="fixed inset-0 z-50 flex items-end justify-center overscroll-contain sm:items-center sm:p-4">
            <button
                type="button"
                className="fixed inset-0 bg-black/60 backdrop-blur-sm transition-opacity"
                onClick={onClose}
                tabIndex={-1}
                aria-hidden="true"
            />
            <div
                ref={dialogRef}
                role="dialog"
                aria-modal="true"
                aria-labelledby={titleId}
                tabIndex={-1}
                className={cn(
                    'relative flex h-[100dvh] w-full flex-col overflow-hidden card rounded-none focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-text focus-visible:ring-offset-2 focus-visible:ring-offset-bg-page sm:h-auto sm:max-h-[calc(100dvh-2rem)] sm:rounded-card',
                    sizes[size],
                    className,
                )}
            >
                <div className="sticky top-0 z-10 flex shrink-0 items-center justify-between gap-3 border-b border-hairline bg-bg-surface px-4 py-3 sm:px-6 sm:py-4">
                    <h2 id={titleId} className="text-base font-semibold text-text-default">
                        {title}
                    </h2>
                    <button
                        type="button"
                        onClick={onClose}
                        className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-control text-text-muted hover:bg-bg-surface-secondary hover:text-text-default transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-text sm:h-10 sm:w-10"
                        aria-label="Cerrar modal"
                    >
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                        </svg>
                    </button>
                </div>
                <div data-modal-body className="min-h-0 flex-1 overflow-y-auto p-4 sm:p-6">
                    {children}
                </div>
            </div>
        </div>,
        document.body,
    );
}

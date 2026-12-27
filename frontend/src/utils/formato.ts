const locale =
    typeof navigator !== 'undefined' && navigator.language ? navigator.language : 'es-AR';

const numberFormatter = new Intl.NumberFormat(locale);
const decimalFormatter = new Intl.NumberFormat(locale, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
});
const dateFormatter = new Intl.DateTimeFormat(locale, {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
});

export function formatearFecha(fecha: string | Date | null | undefined): string {
    if (!fecha) return '—';
    const date = new Date(fecha);
    if (Number.isNaN(date.getTime())) return '—';
    return dateFormatter.format(date);
}

export function formatearPromedio(promedio: number | null): string {
    if (promedio === null || promedio === undefined) return '—';
    return decimalFormatter.format(promedio);
}

export function formatearNumero(valor: number): string {
    return numberFormatter.format(valor);
}

export function formatearDuracion(anios: number | string | null | undefined): string {
    if (anios === null || anios === undefined) return '—';
    const num = Number(anios);
    if (Number.isNaN(num)) return '—';
    if (Number.isInteger(num)) return numberFormatter.format(num);
    return numberFormatter.format(num);
}

export function obtenerColorPromedio(promedio: number | null): string {
    if (promedio === null || promedio === undefined) return 'text-gray-500';
    if (promedio >= 8.5) return 'text-blue-600';
    if (promedio >= 7) return 'text-green-600';
    if (promedio >= 6) return 'text-yellow-600';
    return 'text-orange-600';
}

export function obtenerEtiquetaPromedio(promedio: number | null): string {
    if (promedio === null || promedio === undefined) return 'Sin datos';
    if (promedio >= 8.5) return 'Excelente';
    if (promedio >= 7) return 'Bueno';
    if (promedio >= 6) return 'Aceptable';
    return 'Bajo';
}

export function formatearCuatrimestres(cuatrimestres: number | null): string {
    if (cuatrimestres === null || cuatrimestres === undefined) return '—';
    const anios = Math.floor(cuatrimestres / 2);
    const cuats = cuatrimestres % 2;
    const aniosFmt = numberFormatter.format(anios);
    const cuatsFmt = numberFormatter.format(cuats);
    if (anios > 0 && cuats > 0) return `≈ ${aniosFmt} años y ${cuatsFmt} cuatrimestre`;
    if (anios > 0) return `≈ ${aniosFmt} años`;
    return `${cuatsFmt} cuatrimestre${cuats > 1 ? 's' : ''}`;
}

export function debounce<T extends (...args: unknown[]) => unknown>(
    fn: T,
    ms: number
): (...args: Parameters<T>) => void {
    let timeoutId: ReturnType<typeof setTimeout>;
    return (...args: Parameters<T>) => {
        clearTimeout(timeoutId);
        timeoutId = setTimeout(() => fn(...args), ms);
    };
}

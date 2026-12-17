import { useQuery } from '@tanstack/react-query';
import { planificacionService } from '../services/planificacion.service';

export function useProgresoPlanificacion(periodoId: number | null) {
    return useQuery({
        queryKey: ['planificacion', 'progreso-plan', periodoId],
        queryFn: () =>
            planificacionService.obtenerProgresoPlanificacion(periodoId!),
        enabled: !!periodoId,
    });
}

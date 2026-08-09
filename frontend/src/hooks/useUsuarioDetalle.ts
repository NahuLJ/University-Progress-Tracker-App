import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { carrerasService } from '../services/carreras.service';
import { usuariosAdminService } from '../services/usuarios.service';
import { useNotificationStore } from '../store/notification.store';
import type { InscribirCarreraDto } from '../types/carrera.types';

export function useUsuarioDetalle(usuarioId: number) {
    const queryClient = useQueryClient();
    const addNotification = useNotificationStore((s) => s.addNotification);

    const perfil = useQuery({
        queryKey: ['usuarios', 'detalle', usuarioId],
        queryFn: () => usuariosAdminService.obtenerUsuario(usuarioId),
        enabled: !!usuarioId,
    });

    const activas = useQuery({
        queryKey: ['carreras', 'activas', usuarioId, 'admin'],
        queryFn: async () => {
            const res = await carrerasService.obtenerCarrerasActivasDelUsuarioPaginado(usuarioId, 1, 100);
            return res.data;
        },
        enabled: !!usuarioId,
    });

    const inactivas = useQuery({
        queryKey: ['carreras', 'inactivas', usuarioId, 'admin'],
        queryFn: async () => {
            const res = await carrerasService.obtenerCarrerasInactivasDelUsuarioPaginado(usuarioId, 1, 100);
            return res.data;
        },
        enabled: !!usuarioId,
    });

    const disponibles = useQuery({
        queryKey: ['carreras', 'disponibles', usuarioId, 'admin'],
        queryFn: async () => {
            const res = await carrerasService.obtenerCarrerasDisponiblesParaUsuario(usuarioId, 1, 100);
            return res.data;
        },
        enabled: !!usuarioId,
    });

    const invalidar = () => {
        queryClient.invalidateQueries({ queryKey: ['carreras', usuarioId] });
        queryClient.invalidateQueries({ queryKey: ['carreras', 'activas', usuarioId] });
        queryClient.invalidateQueries({ queryKey: ['carreras', 'inactivas', usuarioId] });
        queryClient.invalidateQueries({ queryKey: ['carreras', 'disponibles', usuarioId] });
        queryClient.invalidateQueries({ queryKey: ['estadisticas', 'carreras-resumen', usuarioId] });
        queryClient.invalidateQueries({ queryKey: ['usuarios', 'admin'], refetchType: 'all' });
    };

    const inscribirCarrera = useMutation({
        mutationFn: (data: InscribirCarreraDto) => carrerasService.inscribirCarrera(usuarioId, data),
        onSuccess: () => {
            invalidar();
            addNotification('Carrera inscripta correctamente', 'success');
        },
        onError: (error) => {
            addNotification((error as any)?.response?.data?.message || 'Error al inscribir en la carrera', 'error');
        },
    });

    const desinscribirCarrera = useMutation({
        mutationFn: (usuarioCarreraId: number) => carrerasService.desinscribirCarrera(usuarioId, usuarioCarreraId),
        onSuccess: () => {
            invalidar();
            addNotification('Inscripción desactivada', 'success');
        },
        onError: (error) => {
            addNotification((error as any)?.response?.data?.message || 'Error al desactivar la inscripción', 'error');
        },
    });

    const reactivarCarrera = useMutation({
        mutationFn: (usuarioCarreraId: number) => carrerasService.reactivarCarrera(usuarioId, usuarioCarreraId),
        onSuccess: () => {
            invalidar();
            addNotification('Inscripción reactivada', 'success');
        },
        onError: (error) => {
            addNotification((error as any)?.response?.data?.message || 'Error al reactivar la inscripción', 'error');
        },
    });

    const eliminarCarreraDefinitivamente = useMutation({
        mutationFn: (usuarioCarreraId: number) =>
            carrerasService.eliminarCarreraDefinitivamente(usuarioId, usuarioCarreraId),
        onSuccess: () => {
            invalidar();
            addNotification('Inscripción eliminada definitivamente', 'success');
        },
        onError: (error) => {
            addNotification((error as any)?.response?.data?.message || 'Error al eliminar la inscripción', 'error');
        },
    });

    return {
        perfil,
        activas,
        inactivas,
        disponibles,
        inscribirCarrera,
        desinscribirCarrera,
        reactivarCarrera,
        eliminarCarreraDefinitivamente,
    };
}

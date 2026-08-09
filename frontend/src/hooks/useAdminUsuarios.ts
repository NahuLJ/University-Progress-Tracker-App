import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { usuariosAdminService } from '../services/usuarios.service';
import { useNotificationStore } from '../store/notification.store';
import type { UsuarioAdminFilters } from '../types/usuario.types';

export function useAdminUsuarios(filters?: UsuarioAdminFilters, page?: number, limit?: number) {
    const queryClient = useQueryClient();
    const addNotification = useNotificationStore((s) => s.addNotification);

    const listarUsuarios = useQuery({
        queryKey: ['usuarios', 'admin', filters, page, limit],
        queryFn: () => usuariosAdminService.listarUsuariosAdmin({ ...filters, page, limit }),
    });

    const actualizarUsuario = useMutation({
        mutationFn: ({ id, data }: { id: number; data: { nombre?: string } }) =>
            usuariosAdminService.actualizarUsuario(id, data),
        onSuccess: (_data, variables) => {
            queryClient.invalidateQueries({ queryKey: ['usuarios', 'admin'] });
            queryClient.invalidateQueries({ queryKey: ['usuario', variables.id] });
            addNotification('Usuario actualizado correctamente', 'success');
        },
        onError: (error) => {
            addNotification((error as any)?.response?.data?.message || 'Error al actualizar el usuario', 'error');
        },
    });

    const eliminarUsuario = useMutation({
        mutationFn: (id: number) => usuariosAdminService.eliminarUsuario(id),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['usuarios', 'admin'] });
            queryClient.invalidateQueries({ queryKey: ['usuario'] });
            addNotification('Usuario desactivado. El progreso se conserva.', 'success');
        },
        onError: (error) => {
            addNotification((error as any)?.response?.data?.message || 'Error al desactivar el usuario', 'error');
        },
    });

    const restaurarUsuario = useMutation({
        mutationFn: (id: number) => usuariosAdminService.restaurarUsuario(id),
        onSuccess: (_data, variables) => {
            queryClient.invalidateQueries({ queryKey: ['usuarios', 'admin'] });
            queryClient.invalidateQueries({ queryKey: ['usuario', variables] });
            addNotification('Usuario restaurado correctamente', 'success');
        },
        onError: (error) => {
            addNotification((error as any)?.response?.data?.message || 'Error al restaurar el usuario', 'error');
        },
    });

    return {
        listarUsuarios,
        actualizarUsuario,
        eliminarUsuario,
        restaurarUsuario,
    };
}

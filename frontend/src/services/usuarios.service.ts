import api from './api';
import type { UsuarioAdminRow, UsuarioAdminFilters } from '../types/usuario.types';
import type { PaginatedResponse } from '../types/api.types';

export const usuariosAdminService = {
    async listarUsuariosAdmin(params?: UsuarioAdminFilters): Promise<PaginatedResponse<UsuarioAdminRow>> {
        const response = await api.get('/usuarios', { params });
        return response.data;
    },

    async obtenerUsuario(id: number): Promise<UsuarioAdminRow> {
        const response = await api.get(`/usuarios/${id}`);
        return response.data;
    },

    async actualizarUsuario(id: number, data: { nombre?: string }): Promise<UsuarioAdminRow> {
        const response = await api.patch(`/usuarios/${id}`, data);
        return response.data;
    },

    async eliminarUsuario(id: number): Promise<void> {
        await api.delete(`/usuarios/${id}`);
    },

    async restaurarUsuario(id: number): Promise<UsuarioAdminRow> {
        const response = await api.patch(`/usuarios/${id}/restore`);
        return response.data;
    },
};
